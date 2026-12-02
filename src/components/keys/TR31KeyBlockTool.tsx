import React, { useState } from 'react';
import { Alert, Card, Button, Tabs, message, Divider, Typography, Input, Select, Tag } from 'antd';
import { LockOutlined, UnlockOutlined, CopyOutlined } from '@ant-design/icons';
import { CollapsibleInfo, ExampleButton, FieldLabel } from '../common';
import { examples } from '../../data/examples';
import { useLanguage } from '../../hooks/useLanguage';
import { useTheme } from '../../hooks/useTheme';
import CryptoJS from 'crypto-js';
import { isValidHex, cleanHexInput, adjustDesKeyParity } from '../../utils/crypto';
import { readTr31, unwrapTr31D, wrapTr31D } from '../../utils/tr31';
import { prepareTr31Vector, tr31VectorExample } from '../../utils/tr31Vectors';
import { VectorChecks } from '../common/VectorChecks';

const { Title, Text } = Typography;

// Version ID options
const VERSION_OPTIONS = [
  { value: 'A', label: 'A - Key Variant Binding Method' },
  { value: 'B', label: 'B - TDEA Key Derivation Binding Method' },
  { value: 'C', label: 'C - TDEA Key Variant Binding Method' },
  { value: 'D', label: 'D - AES Key Derivation Binding Method' },
  { value: 'E', label: 'E - AES Key Derivation Binding Method (CMAC)' },
];

// Key Usage options (TR-31 specific)
const KEY_USAGE_OPTIONS = [
  { value: 'B0', label: 'B0 - BDK Base Derivation Key' },
  { value: 'B1', label: 'B1 - Initial DUKPT Key' },
  { value: 'B2', label: 'B2 - Base Key Variant Key' },
  { value: 'C0', label: 'C0 - CVK Card Verification Key' },
  { value: 'D0', label: 'D0 - Symmetric Key for Data Encryption' },
  { value: 'D1', label: 'D1 - Asymmetric Key for Data Encryption' },
  { value: 'D2', label: 'D2 - Data Encryption Key for Decimalization Table' },
  { value: 'D3', label: 'D3 - Data Encryption Key for EMV/Chip Card' },
  { value: 'E0', label: 'E0 - EMV/Chip Issuer Master Key: Application Cryptograms' },
  { value: 'E1', label: 'E1 - EMV/Chip Issuer Master Key: Secure Messaging for Confidentiality' },
  { value: 'E2', label: 'E2 - EMV/Chip Issuer Master Key: Secure Messaging for Integrity' },
  { value: 'E3', label: 'E3 - EMV/Chip Issuer Master Key: Data Authentication Code' },
  { value: 'E4', label: 'E4 - EMV/Chip Issuer Master Key: Dynamic Numbers' },
  { value: 'E5', label: 'E5 - EMV/Chip Issuer Master Key: Card Personalization' },
  { value: 'E6', label: 'E6 - EMV/Chip Issuer Master Key: Other' },
  { value: 'I0', label: 'I0 - Initialization Vector (IV)' },
  { value: 'K0', label: 'K0 - Key Encryption or Wrapping' },
  { value: 'K1', label: 'K1 - TR-31 Key Block Protection Key' },
  { value: 'K2', label: 'K2 - TR-34 Asymmetric Key' },
  { value: 'K3', label: 'K3 - Asymmetric Key for Key Agreement/Wrapping' },
  { value: 'K4', label: 'K4 - Key Block Protection Key, ISO 20038' },
  { value: 'M0', label: 'M0 - ISO 16609 MAC Algorithm 1' },
  { value: 'M1', label: 'M1 - ISO 9797-1 MAC Algorithm 1' },
  { value: 'M2', label: 'M2 - ISO 9797-1 MAC Algorithm 2' },
  { value: 'M3', label: 'M3 - ISO 9797-1 MAC Algorithm 3' },
  { value: 'M4', label: 'M4 - ISO 9797-1 MAC Algorithm 4' },
  { value: 'M5', label: 'M5 - ISO 9797-1:2011 MAC Algorithm 5' },
  { value: 'M6', label: 'M6 - ISO 9797-1:2011 MAC Algorithm 5/CMAC' },
  { value: 'M7', label: 'M7 - HMAC' },
  { value: 'M8', label: 'M8 - ISO 9797-1:2011 MAC Algorithm 6' },
  { value: 'P0', label: 'P0 - PIN Encryption' },
  { value: 'P1', label: 'P1 - PIN Generation Key' },
  { value: 'S0', label: 'S0 - Asymmetric Key Pair for Digital Signature' },
  { value: 'S1', label: 'S1 - Asymmetric Key Pair, CA Key' },
  { value: 'S2', label: 'S2 - Asymmetric Key Pair, nonX9.24 Key' },
  { value: 'V0', label: 'V0 - PIN Verification, KPV, Other Algorithm' },
  { value: 'V1', label: 'V1 - PIN Verification, IBM 3624' },
  { value: 'V2', label: 'V2 - PIN Verification, VISA PVV' },
  { value: 'V3', label: 'V3 - PIN Verification, X9.132 Algorithm 1' },
  { value: 'V4', label: 'V4 - PIN Verification, X9.132 Algorithm 2' },
];

// Algorithm options
const ALGORITHM_OPTIONS = [
  { value: 'A', label: 'A - AES' },
  { value: 'D', label: 'D - DEA' },
  { value: 'E', label: 'E - Elliptic Curve' },
  { value: 'H', label: 'H - HMAC' },
  { value: 'R', label: 'R - RSA' },
  { value: 'S', label: 'S - DSA' },
  { value: 'T', label: 'T - Triple DEA (TDES)' },
];

// Mode of Use options
const MODE_OF_USE_OPTIONS = [
  { value: 'B', label: 'B - Both Encrypt & Decrypt / Wrap & Unwrap' },
  { value: 'C', label: 'C - Both Generate and Verify' },
  { value: 'D', label: 'D - Decrypt / Unwrap Only' },
  { value: 'E', label: 'E - Encrypt / Wrap Only' },
  { value: 'G', label: 'G - Generate Only' },
  { value: 'N', label: 'N - No Special Restrictions' },
  { value: 'S', label: 'S - Signature Only' },
  { value: 'T', label: 'T - Both Sign and Decrypt' },
  { value: 'V', label: 'V - Verify Only' },
  { value: 'X', label: 'X - Key Used to Derive Other Key(s)' },
  { value: 'Y', label: 'Y - Key Used to Create Key Variants' },
];

// Exportability options
const EXPORTABILITY_OPTIONS = [
  { value: 'E', label: 'E - Exportable u. a KEK (meeting req. of X9.24 Pt. 1 or 2)' },
  { value: 'N', label: 'N - Non-exportable' },
  { value: 'S', label: 'S - Sensitive, Exportable u. KEK (non-ANSI exportability)' },
];

const TR31KeyBlockTool: React.FC = () => {
  const { t, language } = useLanguage();
  const { isDark } = useTheme();
  
  // 检测移动端
  const [isMobile, setIsMobile] = useState(false);
  React.useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);
  
  // KBPK state
  const [kbpk, setKbpk] = useState('');

  // Encode state
  const [plainKey, setPlainKey] = useState('');
  const [keyUsage, setKeyUsage] = useState('B0');
  const [algorithm, setAlgorithm] = useState('A');
  const [modeOfUse, setModeOfUse] = useState('B');
  const [keyVersion, setKeyVersion] = useState('00');
  const [exportability, setExportability] = useState('E');
  const [optionalHeaders, setOptionalHeaders] = useState('');
  const [encodeResult, setEncodeResult] = useState('');
  const [encodeError, setEncodeError] = useState('');

  // Decode state
  const [keyBlock, setKeyBlock] = useState('');
  const [decodeResult, setDecodeResult] = useState<Record<string, string> | null>(null);
  const [decodeError, setDecodeError] = useState('');

  // Calculate KCV for key
  const calculateKCV = (keyHex: string, algo: string = 'T'): string => {
    try {
      const cleaned = cleanHexInput(keyHex);
      if (!isValidHex(cleaned) || cleaned.length < 16) return '';
      
      if (algo === 'A') {
        // AES KCV
        const zeros = CryptoJS.enc.Hex.parse('00000000000000000000000000000000');
        const keyForKcv = cleaned;
        // Pad to valid AES key length
        if (cleaned.length === 32) {
          // 128-bit key
        } else if (cleaned.length === 48) {
          // 192-bit key
        } else if (cleaned.length === 64) {
          // 256-bit key
        } else {
          return '';
        }
        const keyWordArray = CryptoJS.enc.Hex.parse(keyForKcv);
        const encrypted = CryptoJS.AES.encrypt(zeros, keyWordArray, {
          mode: CryptoJS.mode.ECB,
          padding: CryptoJS.pad.NoPadding
        });
        return encrypted.ciphertext.toString().substring(0, 6).toUpperCase();
      } else {
        // 3DES KCV
        let tripleKey = cleaned;
        if (cleaned.length === 16) {
          tripleKey = cleaned + cleaned + cleaned;
        } else if (cleaned.length === 32) {
          tripleKey = cleaned + cleaned.substring(0, 16);
        } else if (cleaned.length === 48) {
          // Already triple length
        } else {
          return '';
        }
        
        const parityKey = adjustDesKeyParity(tripleKey);
        const zeros = CryptoJS.enc.Hex.parse('0000000000000000');
        const keyWordArray = CryptoJS.enc.Hex.parse(parityKey);
        
        const encrypted = CryptoJS.TripleDES.encrypt(zeros, keyWordArray, {
          mode: CryptoJS.mode.ECB,
          padding: CryptoJS.pad.NoPadding
        });
        
        return encrypted.ciphertext.toString().substring(0, 6).toUpperCase();
      }
    } catch {
      return '';
    }
  };


  // Copy to clipboard
  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    message.success(t.common.copied);
  };

  const handleEncode = () => {
    setEncodeError('');
    setEncodeResult('');
    try {
      const attributes = `${keyUsage}${algorithm}${modeOfUse}${keyVersion}${exportability}`;
      setEncodeResult(wrapTr31D(kbpk, plainKey, attributes, optionalHeaders));
      message.success(t.tr31KeyBlock?.encodeSuccess || 'Key block encoded successfully');
    } catch (error) {
      setEncodeError(error instanceof Error ? error.message : String(error));
    }
  };

  const handleDecode = () => {
    setDecodeError('');
    setDecodeResult(null);
    try {
      const block = readTr31(keyBlock);
      const { header } = block;
      const algorithm = header[7];
      const decryptedKey = block.version === 'D' && kbpk.trim() ? unwrapTr31D(kbpk, block) : '';
      setDecodeResult({
        versionCode: block.version,
        length: header.slice(1, 5),
        keyUsageCode: header.slice(5, 7),
        algorithmCode: algorithm,
        modeCode: header[8],
        keyVersion: header.slice(9, 11),
        exportCode: header[11],
        numOptBlocks: String(block.blocks.length),
        optionalHeaders: block.blocks.map(option => option.raw).join(' '),
        encryptedData: block.encryptedKey,
        mac: block.mac,
        decryptedKey,
        keyKcv: decryptedKey && ['A', 'D', 'T'].includes(algorithm) ? calculateKCV(decryptedKey, algorithm) : '',
        header: block.authenticatedHeader,
      });
    } catch (error) {
      setDecodeError(error instanceof Error ? error.message : String(error));
    }
  };

  // Tab items
  const tabItems = [
    {
      key: 'encode',
      label: t.tr31KeyBlock?.tabEncode || 'Encode',
      children: (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Plain Key */}
          <div>
            <FieldLabel label={`${t.tr31KeyBlock?.plainKey || 'Plain Key'}:`} current={cleanHexInput(plainKey).length} min={16} valid={isValidHex(cleanHexInput(plainKey))} extra={
              <ExampleButton onClick={() => {
                setPlainKey(examples.tr31.key);
                setKbpk('000102030405060708090A0B0C0D0E0F');
              }} />
            } />
            <Input
              value={plainKey}
              onChange={e => setPlainKey(e.target.value)}
              placeholder={t.tr31KeyBlock?.plainKeyPlaceholder || 'Enter plain key in hex'}
              style={{ fontFamily: 'JetBrains Mono, Consolas, Monaco, monospace' }}
            />
          </div>

          {/* Header Section */}
          <div>
            <Text strong style={{ display: 'block', marginBottom: 12 }}>
              {t.tr31KeyBlock?.header || 'Header'}:
            </Text>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', paddingLeft: 0 }}>
              <Text>{t.tr31KeyBlock?.versionId || 'Version'} · {VERSION_OPTIONS[3].label}</Text>

              {/* Key Usage */}
              <div style={{ 
                display: 'flex', 
                flexDirection: isMobile ? 'column' : 'row',
                alignItems: isMobile ? 'flex-start' : 'center', 
                gap: 12 
              }}>
                <Text style={{ 
                  minWidth: isMobile ? 'auto' : 120,
                  marginBottom: isMobile ? 4 : 0,
                  fontSize: isMobile ? '13px' : '14px'
                }}>
                  {t.tr31KeyBlock?.keyUsage || 'Key Usage'}:
                </Text>
                <Select
                  value={keyUsage}
                  onChange={setKeyUsage}
                  options={KEY_USAGE_OPTIONS}
                  style={{ flex: 1, width: isMobile ? '100%' : 'auto' }}
                  showSearch
                  filterOption={(input, option) =>
                    (option?.label ?? '').toLowerCase().includes(input.toLowerCase())
                  }
                />
              </div>

              {/* Algorithm */}
              <div style={{ 
                display: 'flex', 
                flexDirection: isMobile ? 'column' : 'row',
                alignItems: isMobile ? 'flex-start' : 'center', 
                gap: 12 
              }}>
                <Text style={{ 
                  minWidth: isMobile ? 'auto' : 120,
                  marginBottom: isMobile ? 4 : 0,
                  fontSize: isMobile ? '13px' : '14px'
                }}>
                  {t.tr31KeyBlock?.algorithm || 'Algorithm'}:
                </Text>
                <Select
                  value={algorithm}
                  onChange={setAlgorithm}
                  options={ALGORITHM_OPTIONS.filter(option => ['A', 'D', 'T'].includes(option.value))}
                  style={{ flex: 1, width: isMobile ? '100%' : 'auto' }}
                />
              </div>

              {/* Mode of Use */}
              <div style={{ 
                display: 'flex', 
                flexDirection: isMobile ? 'column' : 'row',
                alignItems: isMobile ? 'flex-start' : 'center', 
                gap: 12 
              }}>
                <Text style={{ 
                  minWidth: isMobile ? 'auto' : 120,
                  marginBottom: isMobile ? 4 : 0,
                  fontSize: isMobile ? '13px' : '14px'
                }}>
                  {t.tr31KeyBlock?.modeOfUse || 'Mode of Use'}:
                </Text>
                <Select
                  value={modeOfUse}
                  onChange={setModeOfUse}
                  options={MODE_OF_USE_OPTIONS}
                  style={{ flex: 1, width: isMobile ? '100%' : 'auto' }}
                />
              </div>

              {/* Key Version */}
              <div style={{ 
                display: 'flex', 
                flexDirection: isMobile ? 'column' : 'row',
                alignItems: isMobile ? 'flex-start' : 'center', 
                gap: 12 
              }}>
                <Text style={{ 
                  minWidth: isMobile ? 'auto' : 120,
                  marginBottom: isMobile ? 4 : 0,
                  fontSize: isMobile ? '13px' : '14px'
                }}>
                  {t.tr31KeyBlock?.keyVersionNum || 'Key version#'}:
                </Text>
                <Input
                  value={keyVersion}
                  onChange={e => setKeyVersion(e.target.value.substring(0, 2))}
                  placeholder="00"
                  maxLength={2}
                  style={{ 
                    width: isMobile ? '100%' : 100, 
                    fontFamily: 'JetBrains Mono, Consolas, Monaco, monospace' 
                  }}
                />
              </div>

              {/* Exportability */}
              <div style={{ 
                display: 'flex', 
                flexDirection: isMobile ? 'column' : 'row',
                alignItems: isMobile ? 'flex-start' : 'center', 
                gap: 12 
              }}>
                <Text style={{ 
                  minWidth: isMobile ? 'auto' : 120,
                  marginBottom: isMobile ? 4 : 0,
                  fontSize: isMobile ? '13px' : '14px'
                }}>
                  {t.tr31KeyBlock?.exportability || 'Exportability'}:
                </Text>
                <Select
                  value={exportability}
                  onChange={setExportability}
                  options={EXPORTABILITY_OPTIONS}
                  style={{ flex: 1, width: isMobile ? '100%' : 'auto' }}
                />
              </div>

            </div>
          </div>

          {/* Optional Headers Section */}
          <div>
            <Text strong style={{ display: 'block', marginBottom: 8 }}>
              {t.tr31KeyBlock?.optionalHeadersSection || 'Optional Headers'}:
            </Text>
            <div style={{ 
              display: 'flex', 
              flexDirection: isMobile ? 'column' : 'row',
              alignItems: isMobile ? 'flex-start' : 'center', 
              gap: 12,
              paddingLeft: 0
            }}>
              <div style={{ flex: 1, width: '100%' }}>
                <FieldLabel label={`${t.tr31KeyBlock?.optionalHeaders || 'Optional Headers'}:`} current={optionalHeaders.length} />
                <Input
                  value={optionalHeaders}
                  onChange={e => setOptionalHeaders(e.target.value)}
                  placeholder="LB0BExample"
                  style={{ width: '100%', fontFamily: 'JetBrains Mono, Consolas, Monaco, monospace' }}
                />
              </div>
            </div>
          </div>

          {/* Encode Button */}
          <div style={{ display: 'flex', justifyContent: 'flex-start', paddingLeft: 4 }}>
            <Button
              type="primary"
              icon={<LockOutlined />}
              onClick={handleEncode}
              size="large"
            >
              {t.tr31KeyBlock?.encode || 'Encode'}
            </Button>
          </div>

          {/* Error */}
          {encodeError && (
            <Card style={{ borderLeft: '4px solid #ff4d4f', border: 'none' }}>
              <Text type="danger">{encodeError}</Text>
            </Card>
          )}

          {/* Result */}
          {encodeResult && (
            <Card 
              title={
                <span style={{ color: isDark ? '#52c41a' : '#389e0d', fontWeight: 600 }}>
                  <LockOutlined /> {t.tr31KeyBlock?.encodeResult || 'Encoded Key Block'}
                </span>
              }
              style={{ 
                background: isDark 
                  ? 'linear-gradient(135deg, #162312 0%, #1a2e1a 100%)'
                  : 'linear-gradient(135deg, #f6ffed 0%, #d9f7be 100%)',
                border: isDark ? '1px solid #274916' : '2px solid #95de64',
              }}
              extra={
                <Button 
                  type={isDark ? 'primary' : 'default'}
                  icon={<CopyOutlined />}
                  onClick={() => copyToClipboard(encodeResult)}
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
                fontFamily: 'JetBrains Mono, Consolas, Monaco, monospace',
                fontSize: '13px',
                wordBreak: 'break-all',
                color: isDark ? '#95de64' : '#237804',
              }}>
                {encodeResult}
              </div>
            </Card>
          )}
        </div>
      ),
    },
    {
      key: 'decode',
      label: t.tr31KeyBlock?.tabDecode || 'Decode',
      children: (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Key Block Input */}
          <div>
            <FieldLabel label={`${t.tr31KeyBlock?.keyBlock || 'Key block'}:`} current={keyBlock.replace(/\s/g, '').length} min={32} />
            <Input.TextArea
              value={keyBlock}
              onChange={e => { setKeyBlock(e.target.value); setDecodeResult(null); setDecodeError(''); }}
              placeholder={t.tr31KeyBlock?.keyBlockPlaceholder || 'Enter TR-31 key block data'}
              rows={6}
              style={{ fontFamily: 'JetBrains Mono, Consolas, Monaco, monospace' }}
            />
          </div>

          {/* Decode Button */}
          <div style={{ display: 'flex', justifyContent: 'flex-start', paddingLeft: 4 }}>
            <Button
              type="primary"
              icon={<UnlockOutlined />}
              onClick={handleDecode}
              size="large"
            >
              {t.tr31KeyBlock?.decode || 'Decode'}
            </Button>
          </div>

          {/* Error */}
          {decodeError && (
            <Card style={{ borderLeft: '4px solid #ff4d4f', border: 'none' }}>
              <Text type="danger">{decodeError}</Text>
            </Card>
          )}

          {/* Decode Result */}
          {decodeResult && (
            <Card 
              title={
                <span style={{ color: isDark ? '#52c41a' : '#389e0d', fontWeight: 600 }}>
                  <UnlockOutlined /> {t.tr31KeyBlock?.decodeResult || 'Decoded Key Block'}
                </span>
              }
              style={{ 
                background: isDark 
                  ? 'linear-gradient(135deg, #162312 0%, #1a2e1a 100%)'
                  : 'linear-gradient(135deg, #f6ffed 0%, #d9f7be 100%)',
                border: isDark ? '1px solid #274916' : '2px solid #95de64',
              }}
            >
              <div style={{ 
                background: isDark ? 'rgba(0, 0, 0, 0.3)' : 'rgba(255, 255, 255, 0.8)', 
                padding: '16px', 
                borderRadius: '8px', 
                border: isDark ? '1px solid #3c5a24' : '1px solid #b7eb8f',
              }}>
                <Alert
                  showIcon
                  type={decodeResult.decryptedKey ? 'success' : 'info'}
                  title={decodeResult.decryptedKey
                    ? (language === 'zh' ? 'MAC 已验证' : 'MAC verified')
                    : (language === 'zh' ? '仅解析结构，MAC 未验证。认证解包支持版本 D。' : 'Structure only. The MAC is unverified. Authenticated unwrapping supports version D.')}
                  style={{ marginBottom: 16 }}
                />
                {/* Header Info */}
                <div style={{ marginBottom: 16 }}>
                  <Text type="secondary" style={{ fontSize: '12px', display: 'block', marginBottom: 4 }}>
                    {t.tr31KeyBlock?.headerInfo || 'Header'}
                  </Text>
                  <div style={{
                    fontFamily: 'JetBrains Mono, Consolas, Monaco, monospace',
                    fontSize: '13px',
                    color: isDark ? '#69b1ff' : '#1677ff',
                    wordBreak: 'break-all',
                  }}>
                    {decodeResult.header}
                  </div>
                </div>

                <Divider style={{ margin: '12px 0' }} />

                {/* Parsed Fields */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <Text type="secondary" style={{ fontSize: '12px', minWidth: 100 }}>Version</Text>
                    <Tag color="blue">{decodeResult.versionCode}</Tag>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <Text type="secondary" style={{ fontSize: '12px', minWidth: 100 }}>Length</Text>
                    <Tag color="purple">{decodeResult.length}</Tag>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <Text type="secondary" style={{ fontSize: '12px', minWidth: 100 }}>Key Usage</Text>
                    <Tag color="green">{decodeResult.keyUsageCode}</Tag>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <Text type="secondary" style={{ fontSize: '12px', minWidth: 100 }}>Algorithm</Text>
                    <Tag color="orange">{decodeResult.algorithmCode}</Tag>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <Text type="secondary" style={{ fontSize: '12px', minWidth: 100 }}>Mode of Use</Text>
                    <Tag color="cyan">{decodeResult.modeCode}</Tag>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <Text type="secondary" style={{ fontSize: '12px', minWidth: 100 }}>Key Version</Text>
                    <Tag>{decodeResult.keyVersion}</Tag>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <Text type="secondary" style={{ fontSize: '12px', minWidth: 100 }}>Exportability</Text>
                    <Tag color="red">{decodeResult.exportCode}</Tag>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <Text type="secondary" style={{ fontSize: '12px', minWidth: 100 }}>Opt. Blocks</Text>
                    <Tag>{decodeResult.numOptBlocks}</Tag>
                  </div>

                  {decodeResult.optionalHeaders && (
                    <div>
                      <Text type="secondary" style={{ fontSize: '12px', display: 'block' }}>Optional Headers</Text>
                      <Text style={{ fontFamily: 'JetBrains Mono, Consolas, Monaco, monospace', fontSize: '12px' }}>
                        {decodeResult.optionalHeaders}
                      </Text>
                    </div>
                  )}

                  <Divider style={{ margin: '8px 0' }} />

                  <div>
                    <Text type="secondary" style={{ fontSize: '12px', display: 'block' }}>Encrypted Key Data</Text>
                    <Text style={{ 
                      fontFamily: 'JetBrains Mono, Consolas, Monaco, monospace', 
                      fontSize: '12px',
                      wordBreak: 'break-all',
                    }}>
                      {decodeResult.encryptedData}
                    </Text>
                  </div>

                  <div>
                    <Text type="secondary" style={{ fontSize: '12px', display: 'block' }}>MAC</Text>
                    <Text style={{ fontFamily: 'JetBrains Mono, Consolas, Monaco, monospace', fontSize: '12px' }}>
                      {decodeResult.mac}
                    </Text>
                  </div>

                  {decodeResult.decryptedKey && (
                    <>
                      <Divider style={{ margin: '8px 0' }} />
                      <div>
                        <Text type="secondary" style={{ fontSize: '12px', display: 'block' }}>Decrypted Key</Text>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <Text style={{ 
                            fontFamily: 'JetBrains Mono, Consolas, Monaco, monospace', 
                            fontSize: '13px',
                            color: isDark ? '#95de64' : '#237804',
                            fontWeight: 600,
                          }}>
                            {decodeResult.decryptedKey}
                          </Text>
                          <Button type="text" icon={<CopyOutlined />} size="small"
                            onClick={() => copyToClipboard(decodeResult.decryptedKey)} />
                        </div>
                      </div>
                      {decodeResult.keyKcv && (
                        <div>
                          <Text type="secondary" style={{ fontSize: '12px', display: 'block' }}>Key KCV</Text>
                          <Text style={{ fontFamily: 'JetBrains Mono, Consolas, Monaco, monospace', fontSize: '12px' }}>
                            {decodeResult.keyKcv}
                          </Text>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
            </Card>
          )}
        </div>
      ),
    },
  ];

  return (
    <div style={{ animation: 'fadeIn 0.5s', width: '100%' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', width: '100%' }}>
        <Card style={{ boxShadow: '0 2px 8px rgba(0,0,0,0.05)', border: 'none' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
            <Title level={4} style={{ marginTop: 0, marginBottom: 0, fontSize: '18px' }}>
              {t.tr31KeyBlock?.title || 'TR-31 Key Block'}
            </Title>
            <CollapsibleInfo title={t.tr31KeyBlock?.infoTitle || 'About TR-31 Key Block'}>
              <div>• {t.tr31KeyBlock?.infoContent1 || 'TR-31 (ANSI X9.143) is a standard for secure key exchange.'}</div>
              <div>• {t.tr31KeyBlock?.infoContent2 || 'Key blocks contain encrypted key data with metadata.'}</div>
              <div>• {t.tr31KeyBlock?.infoContent3 || 'KBPK (Key Block Protection Key) is used for encryption.'}</div>
            </CollapsibleInfo>
          </div>
          <Text type="secondary" style={{ fontSize: '13px' }}>
            {t.tr31KeyBlock?.description || 'Encode and decode TR-31/ANSI X9.143 key blocks'}
          </Text>

          <Divider style={{ margin: '16px 0' }} />

          <Alert type="info" showIcon title={t.tr31KeyBlock.compatibilityNotice} style={{ marginBottom: 16 }} />

          {/* KBPK Input */}
          <div style={{ marginBottom: 16 }}>
            <FieldLabel label="KBPK:" current={cleanHexInput(kbpk).length} expected={[32, 48, 64]} valid={isValidHex(cleanHexInput(kbpk))} />
            <div>
              <Input
                value={kbpk}
                onChange={e => { setKbpk(e.target.value); setDecodeResult(null); setDecodeError(''); setEncodeResult(''); }}
                placeholder={t.tr31KeyBlock?.kbpkPlaceholder || 'Enter KBPK (Key Block Protection Key)'}
                style={{ 
                  width: '100%',
                  fontFamily: 'JetBrains Mono, Consolas, Monaco, monospace' 
                }}
              />
            </div>
          </div>

          <Tabs items={tabItems} />
        </Card>
        <VectorChecks load={async () => [prepareTr31Vector(tr31VectorExample)]}
          vectorImport={{ example: tr31VectorExample, prepare: prepareTr31Vector }}
          description={language === 'zh'
            ? 'D 版向量支持 unwrap（block 和 kbpk）或 round-trip（key、kbpk、attributes，可选 optionalBlocks）。expected 是预期的明文密钥。'
            : 'Version D vectors support unwrap (block and kbpk) or round-trip (key, kbpk, attributes, and optional optionalBlocks). Set expected to the clear key.'} />
      </div>
    </div>
  );
};

export default TR31KeyBlockTool;

