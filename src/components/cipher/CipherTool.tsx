import React, { useState } from 'react';
import { Card, Button, Segmented, message, Divider, Typography, Input } from 'antd';
import { LockOutlined, UnlockOutlined, CopyOutlined } from '@ant-design/icons';
import { CollapsibleInfo, ErrorCard, ExampleButton, FieldLabel } from '../common';
import { useLanguage } from '../../hooks/useLanguage';
import { useTheme } from '../../hooks/useTheme';
import CryptoJS from 'crypto-js';
import { aesWebCrypto, aesWithoutPadding, type AesMode } from '../../utils/aes';
import { cmacAES } from '../../utils/crypto';
import { cleanHex, isValidHex } from '../../utils/hex';
import { hexToWordArray, asciiToWordArray } from '../../utils/cryptoHex';
import { examples } from '../../data/examples';
import { arrayBufferToHex, hexToArrayBuffer, stringToArrayBuffer } from '../../utils/webCrypto';
import { VectorChecks, type VectorCheck } from '../common/VectorChecks';
import { readVectorChoice, readVectorHex } from '../../utils/toolVectors';
import vectorUrl from '/test-vectors/aes.json?url';

const { Title, Text } = Typography;
const { TextArea } = Input;

type AESAlgorithm = 'AES-128' | 'AES-192' | 'AES-256';
type AESMode = AesMode | 'GCM' | 'CTR' | 'KCV';

interface AesVector {
  id: string;
  algorithm: AESAlgorithm;
  mode: AesMode | 'CTR' | 'GCM';
  keyHex: string;
  plaintextHex: string;
  ciphertextHex: string;
  ivHex?: string;
  aadHex?: string;
  tagHex?: string;
}

const webCryptoVectors: AesVector[] = [
  { id: 'sp800-38a-aes-128-ctr', algorithm: 'AES-128', mode: 'CTR', keyHex: '2B7E151628AED2A6ABF7158809CF4F3C',
    ivHex: 'F0F1F2F3F4F5F6F7F8F9FAFBFCFDFEFF', plaintextHex: '6BC1BEE22E409F96E93D7E117393172A',
    ciphertextHex: '874D6191B620E3261BEF6864990DB6CE' },
  { id: 'aes-128-gcm-zero-block', algorithm: 'AES-128', mode: 'GCM', keyHex: '00'.repeat(16), ivHex: '00'.repeat(12),
    plaintextHex: '00'.repeat(16), ciphertextHex: '0388DACE60B6A392F328C2B971B2FE78', tagHex: 'AB6E47D42CEC13BDF53A67B21257BDDF' },
];
type InputType = 'ASCII' | 'Hex';

// KCV 结果类型
interface KCVResult {
  sha256: string;
  cmac: string;
  aes: string;
}

const CipherTool: React.FC = () => {
  const { t } = useLanguage();
  const { isDark } = useTheme();
  const [algorithm, setAlgorithm] = useState<AESAlgorithm>('AES-128');
  const [mode, setMode] = useState<AESMode>('ECB');
  const [inputType, setInputType] = useState<InputType>('Hex');
  const [key, setKey] = useState('');
  const [data, setData] = useState('');
  const [iv, setIv] = useState('');
  const [aad, setAad] = useState('');
  const [tag, setTag] = useState('');
  const [tagBits, setTagBits] = useState(128);
  const [outputTag, setOutputTag] = useState('');
  const [pendingOperation, setPendingOperation] = useState<'cipher' | 'example' | null>(null);
  const [result, setResult] = useState('');
  const [kcvResult, setKcvResult] = useState<KCVResult | null>(null);
  const [error, setError] = useState('');
  const [lastOperation, setLastOperation] = useState<'encrypt' | 'decrypt' | 'kcv' | null>(null);
  const pending = pendingOperation !== null;

  // 是否需要 IV（ECB 和 KCV 模式不需要）
  const needsIv = mode !== 'ECB' && mode !== 'KCV';
  
  // KCV 模式下禁用 Data 输入
  const isKcvMode = mode === 'KCV';
  const isGcm = mode === 'GCM';
  const isWebCryptoMode = isGcm || mode === 'CTR';
  const ivLabel = isGcm ? 'Nonce' : mode === 'CTR' ? t.aesControls.initialCounter : 'IV';
  const expectedIvLength = isGcm ? 12 : 16;

  // 获取期望的密钥长度（字节数）
  const getExpectedKeyLength = (): number => {
    switch (algorithm) {
      case 'AES-128': return 16;
      case 'AES-192': return 24;
      case 'AES-256': return 32;
      default: return 16;
    }
  };

  // 验证输入
  const validateKey = (): boolean => {
    setError('');
    
    // 验证密钥
    const cleanKey = cleanHex(key);
    if (!isValidHex(cleanKey)) {
      setError(t.cipher?.errorInvalidKeyHex || 'Key must be valid hexadecimal');
      return false;
    }
    
    const expectedKeyLen = getExpectedKeyLength();
    if (cleanKey.length / 2 !== expectedKeyLen) {
      setError((t.cipher?.errorKeyLength || 'Key length must be {length} bytes for {algorithm}')
        .replace('{length}', expectedKeyLen.toString())
        .replace('{algorithm}', algorithm));
      return false;
    }

    return true;
  };

  const validateIv = (): boolean => {
    if (!needsIv) return true;
    const cleanIv = cleanHex(iv);
    if (!isValidHex(cleanIv)) {
      setError(t.cipher?.errorInvalidIvHex || 'IV must be valid hexadecimal');
      return false;
    }
    if (cleanIv.length / 2 !== expectedIvLength) {
      setError((t.cipher?.errorIvLength || 'IV length must be {length} bytes')
        .replace('{length}', expectedIvLength.toString()));
      return false;
    }
    return true;
  };

  // 计算 KCV（三种方式）
  const handleCalculateKcv = () => {
    setResult('');
    setKcvResult(null);
    if (!validateKey()) return;

    try {
      const cleanKey = cleanHex(key);
      const keyWordArray = hexToWordArray(cleanKey);
      const zero16 = CryptoJS.enc.Hex.parse('00000000000000000000000000000000');

      // KCV (SHA256) - SHA256哈希前3字节
      const sha256Hash = CryptoJS.SHA256(keyWordArray);
      const kcvSha256 = sha256Hash.toString().toUpperCase().substring(0, 6);

      // KCV (CMAC) - 使用 AES-CMAC 计算
      const cmacResult = cmacAES(cleanKey, '00000000000000000000000000000000');
      const kcvCmac = cmacResult.substring(0, 6);

      // KCV (AES) - AES ECB 加密 16 字节 0
      const encryptedAes = CryptoJS.AES.encrypt(zero16, keyWordArray, {
        mode: CryptoJS.mode.ECB,
        padding: CryptoJS.pad.NoPadding
      });
      const kcvAes = encryptedAes.ciphertext.toString().toUpperCase().substring(0, 6);

      setKcvResult({ sha256: kcvSha256, cmac: kcvCmac, aes: kcvAes });
      setLastOperation('kcv');
    } catch (err) {
      setError((t.cipher?.errorKcvCalculation || 'KCV calculation failed') + ': ' + (err instanceof Error ? err.message : 'Unknown error'));
    }
  };

  const runCipher = async (operation: 'encrypt' | 'decrypt') => {
    if (pending) return;
    setResult('');
    setOutputTag('');
    setLastOperation(null);
    setKcvResult(null);
    if (mode === 'KCV' || !validateKey()) return;
    if (!isWebCryptoMode && !data.trim()) {
      setError(t.cipher?.errorDataRequired || 'Data is required');
      return;
    }

    const hexInput = inputType === 'Hex' || operation === 'decrypt';
    if (hexInput && !isValidHex(cleanHex(data))) {
      setError(inputType === 'Hex'
        ? (t.cipher?.errorInvalidDataHex || 'Data must be valid hexadecimal')
        : (t.cipher?.errorInvalidCiphertext || 'Ciphertext must be valid hexadecimal'));
      return;
    }

    if (!validateIv()) return;
    if (isWebCryptoMode) {
      const cleanAad = cleanHex(aad);
      const cleanTag = cleanHex(tag);
      if (isGcm && (!isValidHex(cleanAad) || (operation === 'decrypt' && (!isValidHex(cleanTag) || cleanTag.length !== tagBits / 4)))) {
        setError(t.aesControls.aadTagError);
        return;
      }
      setPendingOperation('cipher');
      try {
        const input = hexInput
          ? hexToArrayBuffer(cleanHex(data) + (isGcm && operation === 'decrypt' ? cleanTag : ''))
          : stringToArrayBuffer(data);
        const output = await aesWebCrypto(operation, mode, hexToArrayBuffer(cleanHex(key)), input,
          hexToArrayBuffer(cleanHex(iv)), isGcm ? hexToArrayBuffer(cleanAad) : undefined, tagBits);
        let formatted = arrayBufferToHex(output);
        if (isGcm && operation === 'encrypt') {
          setOutputTag(formatted.slice(-tagBits / 4));
          formatted = formatted.slice(0, -tagBits / 4);
        }
        if (operation === 'decrypt' && inputType === 'ASCII') {
          try { formatted = new TextDecoder('utf-8', { fatal: true }).decode(output); } catch { /* Show raw Hex. */ }
        }
        setResult(formatted);
        setLastOperation(operation);
      } catch (error) {
        setError(isGcm && operation === 'decrypt' && error instanceof Error && error.name === 'OperationError'
          ? (t.aesControls.authError)
          : (error instanceof Error ? error.message : String(error)));
      } finally {
        setPendingOperation(null);
      }
      return;
    }

    try {
      const input = hexInput ? hexToWordArray(data) : asciiToWordArray(data);
      if ((mode === 'ECB' || mode === 'CBC' || inputType === 'Hex') && input.sigBytes % 16 !== 0) {
        setError(t.cipher?.errorDataLength || `Data length must be multiple of 16 bytes (current: ${input.sigBytes} bytes)`);
        return;
      }
      const output = aesWithoutPadding(operation, mode, hexToWordArray(key), input, needsIv ? hexToWordArray(iv) : undefined);
      let formatted = output.toString().toUpperCase();
      if (operation === 'decrypt' && inputType === 'ASCII') {
        try {
          formatted = output.toString(CryptoJS.enc.Utf8);
        } catch {
          // 如果 UTF-8 解码失败，显示十六进制
        }
      }
      setResult(formatted);
      setLastOperation(operation);
    } catch (err) {
      const errorLabel = operation === 'encrypt'
        ? (t.cipher?.errorEncryption || 'Encryption failed')
        : (t.cipher?.errorDecryption || 'Decryption failed');
      setError(`${errorLabel}: ${err instanceof Error ? err.message : 'Unknown error'}`);
    }
  };

  const fillVector = (vector: AesVector, operation: 'encrypt' | 'decrypt') => {
    setAlgorithm(vector.algorithm);
    setMode(vector.mode);
    setInputType('Hex');
    setKey(vector.keyHex);
    setData(operation === 'decrypt' ? vector.ciphertextHex : vector.plaintextHex);
    setIv(vector.ivHex ?? '');
    setTag(vector.tagHex ?? '');
    setTagBits(vector.tagHex ? vector.tagHex.length * 4 : 128);
    setAad(vector.aadHex ?? '');
    setResult('');
    setOutputTag('');
    setKcvResult(null);
    setLastOperation(null);
    setError('');
  };

  const prepareVector = (vector: AesVector): VectorCheck => {
    const format = (ciphertext: string, tag?: string) => tag ? `${ciphertext} · ${tag}` : ciphertext;
    return {
      id: vector.id,
      expected: format(vector.ciphertextHex, vector.tagHex),
      run: async () => {
        if (vector.mode === 'GCM' || vector.mode === 'CTR') {
          const tagChars = vector.tagHex?.length ?? 0;
          const bytes = await aesWebCrypto('encrypt', vector.mode, hexToArrayBuffer(vector.keyHex),
            hexToArrayBuffer(vector.plaintextHex), hexToArrayBuffer(vector.ivHex ?? ''),
            vector.aadHex ? hexToArrayBuffer(vector.aadHex) : undefined, tagChars ? tagChars * 4 : 128);
          const output = arrayBufferToHex(bytes);
          return tagChars ? format(output.slice(0, -tagChars), output.slice(-tagChars)) : output;
        }
        return aesWithoutPadding('encrypt', vector.mode, hexToWordArray(vector.keyHex), hexToWordArray(vector.plaintextHex),
          vector.ivHex ? hexToWordArray(vector.ivHex) : undefined).toString().toUpperCase();
      },
      load: () => {
        if (!pending) fillVector(vector, 'encrypt');
      },
    };
  };

  const fetchVectors = async (): Promise<AesVector[]> => {
    const response = await fetch(vectorUrl);
    if (!response.ok) throw new Error(`${t.aesControls.vectorsError} (${response.status})`);
    const { vectors } = await response.json() as { vectors: AesVector[] };
    return vectors;
  };

  const loadVectors = async (): Promise<VectorCheck[]> => {
    const vectors = await fetchVectors();
    return [...vectors, ...webCryptoVectors].map(prepareVector);
  };

  const loadDecryptionExample = async () => {
    if (pending) return;
    setPendingOperation('example');
    setError('');
    try {
      const vector = (await fetchVectors()).find(({ id }) => id === 'sp800-38a-aes-128-cbc');
      if (!vector) throw new Error(t.aesControls.vectorsError);
      fillVector(vector, 'decrypt');
    } catch {
      setError(t.aesControls.vectorsError);
    } finally {
      setPendingOperation(null);
    }
  };

  // 复制结果
  const copyResult = () => {
    navigator.clipboard.writeText(result);
    message.success(t.common.copied);
  };

  return (
    <div style={{ animation: 'fadeIn 0.5s', width: '100%' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', width: '100%' }}>
        <Card  style={{ boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
            <Title level={4} style={{ marginTop: 0, marginBottom: 0, fontSize: '18px' }}>
            {t.cipher?.title || 'AES Encryption/Decryption'}
          </Title>
            <CollapsibleInfo title={t.cipher?.aesInfo || 'AES Information'}>
              <div>• {t.cipher?.keyLengthInfo || `${algorithm} requires a ${getExpectedKeyLength()}-byte (${getExpectedKeyLength() * 8}-bit) key`}</div>
              {needsIv && <div>• {ivLabel} · {expectedIvLength} {t.common.bytes}</div>}
              {mode === 'KCV' ? (
                <div>• {t.cipher?.kcvInfo || 'KCV: Encrypt zeros and take first 6 hex characters'}</div>
              ) : isWebCryptoMode ? (
                <div>• {t.aesControls.freshNonce}</div>
              ) : (
                <div>• {t.cipher?.noPaddingInfo || 'No padding - data length must be multiple of 16 bytes'}</div>
              )}
            </CollapsibleInfo>
          </div>
          <Text type="secondary" style={{ fontSize: '13px' }}>
            {t.cipher?.description || 'Encrypt and decrypt data using AES algorithm with various modes'}
          </Text>
          <div style={{ marginTop: 12 }}>
            <ExampleButton
              size="middle"
              label={t.aesControls.decryptionExample}
              loading={pendingOperation === 'example'}
              disabled={pendingOperation === 'cipher'}
              onClick={() => void loadDecryptionExample()}
            />
          </div>

          <Divider style={{ margin: '16px 0' }} />

          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', width: '100%' }}>
            {/* 算法选择 */}
            <div>
              <Text strong style={{ display: 'block', marginBottom: 8 }}>
                {t.cipher?.algorithm || 'Algorithm'}:
              </Text>
              <Segmented
                value={algorithm}
                onChange={(value) => setAlgorithm(value as AESAlgorithm)}
                disabled={pending}
                options={[
                  { label: 'AES-128', value: 'AES-128' },
                  { label: 'AES-192', value: 'AES-192' },
                  { label: 'AES-256', value: 'AES-256' },
                ]}
                block
              />
            </div>

            {/* 模式选择 */}
            <div>
              <Text strong style={{ display: 'block', marginBottom: 8 }}>
                {t.cipher?.mode || 'Mode'}:
              </Text>
              <Segmented
                value={mode}
                onChange={(value) => { setMode(value as AESMode); setLastOperation(null); setKcvResult(null); setError(''); }}
                disabled={pending}
                options={[
                  { label: 'ECB', value: 'ECB' },
                  { label: 'CBC', value: 'CBC' },
                  { label: 'CFB', value: 'CFB' },
                  { label: 'OFB', value: 'OFB' },
                  { label: 'CTR', value: 'CTR' },
                  { label: 'GCM', value: 'GCM' },
                  { label: 'KCV', value: 'KCV' },
                ]}
                block
              />
            </div>

            {/* 输入类型选择 */}
            <div>
              <Text strong style={{ display: 'block', marginBottom: 8, color: isKcvMode ? '#999' : undefined }}>
                {t.cipher?.dataInput || 'Data Input'}:
              </Text>
              <Segmented
                value={inputType}
                onChange={(value) => setInputType(value as InputType)}
                options={[
                  { label: 'ASCII', value: 'ASCII' },
                  { label: t.cipher?.hexadecimal || 'Hexadecimal', value: 'Hex' },
                ]}
                block
                disabled={isKcvMode || pending}
              />
            </div>

            {/* Key 输入 */}
            <div>
              <FieldLabel
                label={`${t.cipher?.key || 'Key'}:`}
                current={cleanHex(key).length / 2}
                expected={getExpectedKeyLength()}
                valid={isValidHex(cleanHex(key))}
                extra={<ExampleButton disabled={pending} onClick={() => {
                    if (pending) return;
                    setKey(examples.aes.key.padEnd(getExpectedKeyLength() * 2, '0'));
                    if (isGcm) { setAad(''); setTag(''); }
                    if (!isKcvMode) {
                      setData(inputType === 'Hex' ? examples.aes.data : 'Hello, World!!!!');
                    }
                    if (needsIv) {
                      setIv(examples.aes.iv.slice(0, expectedIvLength * 2));
                    }
                  }} />}
              />
              <Input
                value={key}
                disabled={pending}
                onChange={e => setKey(e.target.value)}
                placeholder={`${getExpectedKeyLength() * 2} ${t.cipher?.hexChars || 'hex characters'}`}
                style={{ fontFamily: 'JetBrains Mono, Consolas, Monaco, monospace' }}
              />
            </div>

            {/* Data 输入 */}
            <div>
              <FieldLabel
                label={`${t.cipher?.data || 'Data'}:`}
                current={inputType === 'Hex' ? cleanHex(data).length / 2 : data.length}
                valid={inputType === 'Hex' ? isValidHex(cleanHex(data)) && (isWebCryptoMode || cleanHex(data).length / 2 % 16 === 0) : undefined}
                disabled={isKcvMode}
              />
              <TextArea
                value={isKcvMode ? '' : data}
                onChange={e => setData(e.target.value)}
                placeholder={isKcvMode 
                  ? (t.cipher?.kcvNoDataNeeded || 'No data needed for KCV calculation')
                  : (inputType === 'Hex' 
                    ? (t.cipher?.dataPlaceholderHex || 'Enter hexadecimal data')
                    : (t.cipher?.dataPlaceholderAscii || 'Enter ASCII text'))}
                autoSize={{ minRows: 3, maxRows: 8 }}
                style={{ 
                  fontFamily: 'JetBrains Mono, Consolas, Monaco, monospace',
                  backgroundColor: isKcvMode ? '#f5f5f5' : undefined
                }}
                disabled={isKcvMode || pending}
              />
              {isKcvMode && (
                <Text type="secondary" style={{ fontSize: '11px', display: 'block', marginTop: 4 }}>
                  {t.cipher?.kcvDataHint || 'KCV is calculated using zeros, no data input needed'}
                </Text>
              )}
            </div>

            {/* IV 输入 */}
            <div>
              <FieldLabel label={`${ivLabel}:`} current={cleanHex(iv).length / 2} expected={expectedIvLength} valid={isValidHex(cleanHex(iv))} disabled={!needsIv} />
              <Input
                value={iv}
                onChange={e => setIv(e.target.value)}
                placeholder={`${expectedIvLength * 2} ${t.cipher?.hexChars || 'hex characters'} (${expectedIvLength} bytes)`}
                disabled={!needsIv || pending}
                style={{ 
                  fontFamily: 'JetBrains Mono, Consolas, Monaco, monospace',
                  backgroundColor: needsIv ? undefined : '#f5f5f5'
                }}
              />
              {!needsIv && (
                <Text type="secondary" style={{ fontSize: '11px', display: 'block', marginTop: 4 }}>
                  {t.cipher?.ivNotRequired || 'IV is not required for ECB/KCV mode'}
                </Text>
              )}
            </div>

            {isGcm && <>
              <div><label htmlFor="aes-aad">AAD (Hex)</label><Input id="aes-aad" disabled={pending} value={aad} onChange={event => setAad(event.target.value)} /></div>
              <div>
                <Text strong>{t.aesControls.tagLength}</Text>
                <Segmented style={{ display: 'block', marginTop: 6 }} value={tagBits} disabled={pending} onChange={setTagBits}
                  options={[96, 104, 112, 120, 128].map(value => ({ value, label: `${value} bit` }))} />
              </div>
              <div><label htmlFor="aes-tag">{t.aesControls.decryptTag}</label>
                <Input id="aes-tag" disabled={pending} value={tag} onChange={event => setTag(event.target.value)} />
              </div>
            </>}

            {/* 操作按钮 */}
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'flex-start', gap: 12, paddingLeft: 4 }}>
              <Button 
                type="primary" 
                icon={<LockOutlined />}
                onClick={() => isKcvMode ? handleCalculateKcv() : void runCipher('encrypt')}
                loading={pendingOperation === 'cipher'}
                disabled={pendingOperation === 'example'}
                size="large"
              >
                {mode === 'KCV' ? (t.cipher?.calculateKcv || 'Calculate KCV') : (t.cipher?.encrypt || 'Encrypt')}
              </Button>
              <Button 
                type="default" 
                icon={<UnlockOutlined />}
                onClick={() => void runCipher('decrypt')}
                size="large"
                disabled={mode === 'KCV' || pending}
              >
                {t.cipher?.decrypt || 'Decrypt'}
              </Button>
            </div>
          </div>
        </Card>

        {/* 错误提示 */}
        {error && <ErrorCard error={error} />}

        {/* KCV 结果显示 */}
        {kcvResult && lastOperation === 'kcv' && (
          <Card 
            title={
              <span style={{ color: isDark ? '#52c41a' : '#389e0d', fontWeight: 600 }}>
                <LockOutlined />
                {' '}
                {t.cipher?.kcvResult || 'KCV Result'}
              </span>
            }
            
            style={{ 
              background: isDark 
                ? 'linear-gradient(135deg, #162312 0%, #1a2e1a 100%)'
                : 'linear-gradient(135deg, #f6ffed 0%, #d9f7be 100%)',
              border: isDark ? '1px solid #274916' : '2px solid #95de64',
              boxShadow: isDark 
                ? '0 4px 16px rgba(82, 196, 26, 0.15)' 
                : '0 4px 16px rgba(82, 196, 26, 0.2)',
            }}
          >
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <div style={{ 
                display: 'flex', 
                alignItems: 'center', 
                gap: 10,
                padding: '8px 14px',
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                borderRadius: 6,
                color: '#fff'
              }}>
                <span style={{ fontSize: '11px', opacity: 0.9 }}>KCV (SHA256)</span>
                <span style={{ 
                  fontFamily: 'JetBrains Mono, Consolas, Monaco, monospace',
                  fontSize: '20px',
                  fontWeight: 700,
                  letterSpacing: '1px'
                }}>
                  {kcvResult.sha256}
                </span>
              </div>
              
              <div style={{ 
                display: 'flex', 
                alignItems: 'center', 
                gap: 10,
                padding: '8px 14px',
                background: 'linear-gradient(135deg, #11998e 0%, #38ef7d 100%)',
                borderRadius: 6,
                color: '#fff'
              }}>
                <span style={{ fontSize: '11px', opacity: 0.9 }}>KCV (CMAC)</span>
                <span style={{ 
                  fontFamily: 'JetBrains Mono, Consolas, Monaco, monospace',
                  fontSize: '20px',
                  fontWeight: 700,
                  letterSpacing: '1px'
                }}>
                  {kcvResult.cmac}
                </span>
              </div>
              
              <div style={{ 
                display: 'flex', 
                alignItems: 'center', 
                gap: 10,
                padding: '8px 14px',
                background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
                borderRadius: 6,
                color: '#fff'
              }}>
                <span style={{ fontSize: '11px', opacity: 0.9 }}>KCV (AES)</span>
                <span style={{ 
                  fontFamily: 'JetBrains Mono, Consolas, Monaco, monospace',
                  fontSize: '20px',
                  fontWeight: 700,
                  letterSpacing: '1px'
                }}>
                  {kcvResult.aes}
                </span>
              </div>
            </div>
          </Card>
        )}

        {/* 加密/解密结果显示 */}
        {(lastOperation === 'encrypt' || lastOperation === 'decrypt') && (
          <Card 
            title={
              <span style={{ color: isDark ? '#52c41a' : '#389e0d', fontWeight: 600 }}>
                {lastOperation === 'encrypt' ? <LockOutlined /> : <UnlockOutlined />}
                {' '}
                {lastOperation === 'encrypt' 
                  ? (t.cipher?.encryptResult || 'Encrypted Result')
                  : (t.cipher?.decryptResult || 'Decrypted Result')}
              </span>
            }
            
            style={{ 
              background: isDark 
                ? 'linear-gradient(135deg, #162312 0%, #1a2e1a 100%)'
                : 'linear-gradient(135deg, #f6ffed 0%, #d9f7be 100%)',
              border: isDark ? '1px solid #274916' : '2px solid #95de64',
              boxShadow: isDark 
                ? '0 4px 16px rgba(82, 196, 26, 0.15)' 
                : '0 4px 16px rgba(82, 196, 26, 0.2)',
            }}
            extra={
              <Button 
                type={isDark ? 'primary' : 'default'}
                icon={<CopyOutlined />}
                onClick={copyResult}
                size="small"
                style={{
                  background: isDark ? '#52c41a' : undefined,
                  borderColor: '#52c41a',
                  color: isDark ? '#fff' : '#52c41a',
                }}
              >
                {t.common.copy}
              </Button>
            }
          >
            <div style={{ 
              background: isDark ? 'rgba(0, 0, 0, 0.3)' : 'rgba(255, 255, 255, 0.8)', 
              padding: '16px', 
              borderRadius: '8px', 
              border: isDark ? '1px solid #3c5a24' : '1px solid #b7eb8f',
              wordBreak: 'break-all',
              fontFamily: 'JetBrains Mono, Consolas, Monaco, monospace',
              fontSize: '14px',
              lineHeight: '1.6',
              color: isDark ? '#95de64' : '#237804',
              fontWeight: 600
            }}>
              {result}
            </div>
            {outputTag && <div style={{ marginTop: 12 }}>
              <strong>{t.aesControls.authTag}</strong> · <code>{outputTag}</code>
              <Button type="text" icon={<CopyOutlined />} aria-label={t.aesControls.copyTag}
                onClick={async () => { await navigator.clipboard.writeText(outputTag); message.success(t.common.copied); }} />
            </div>}
          </Card>
        )}
        <VectorChecks load={loadVectors} vectorImport={{
          example: webCryptoVectors[0],
          prepare: vector => {
            const algorithm = readVectorChoice(vector, 'algorithm', ['AES-128', 'AES-192', 'AES-256']);
            const mode = readVectorChoice(vector, 'mode', ['ECB', 'CBC', 'CFB', 'OFB', 'CTR', 'GCM']);
            const keyHex = readVectorHex(vector, 'keyHex', [Number(algorithm.slice(4)) / 8]);
            const plaintextHex = readVectorHex(vector, 'plaintextHex');
            const ciphertextHex = readVectorHex(vector, 'ciphertextHex', [plaintextHex.length / 2]);
            if (mode !== 'GCM' && mode !== 'CTR' && (!plaintextHex || plaintextHex.length % 32 !== 0)) {
              throw new Error('plaintextHex: expected complete AES blocks');
            }
            const ivHex = mode === 'ECB' ? undefined : readVectorHex(vector, 'ivHex', [mode === 'GCM' ? 12 : 16]);
            const tagHex = mode === 'GCM' ? readVectorHex(vector, 'tagHex', [12, 13, 14, 15, 16]) : undefined;
            const aadHex = mode === 'GCM' && vector.aadHex !== undefined ? readVectorHex(vector, 'aadHex') : undefined;
            return prepareVector({ id: vector.id, algorithm, mode, keyHex, plaintextHex, ciphertextHex, ivHex, aadHex, tagHex });
          },
        }} />
      </div>
    </div>
  );
};

export default CipherTool;

