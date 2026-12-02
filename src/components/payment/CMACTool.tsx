import React, { useState } from 'react';
import { Card, Input, Button, Segmented, Checkbox, message, Typography, Divider } from 'antd';
import { ThunderboltOutlined } from '@ant-design/icons';
import { calculateCmac } from '../../utils/cmac';
import { VectorChecks } from '../common/VectorChecks';
import { readVectorChoice, readVectorHex } from '../../utils/toolVectors';
import { isValidHex } from '../../utils/hex';
import { asciiToWordArray, hexToWordArray } from '../../utils/cryptoHex';
import { CollapsibleInfo, ResultCard, ExampleButton, FieldLabel } from '../common';
import { useLanguage } from '../../hooks/useLanguage';
import { useTheme } from '../../hooks/useTheme';
import { examples } from '../../data/examples';

const { TextArea } = Input;
const { Title, Text } = Typography;

type EncryptionType = 'AES' | 'TDES';
type InputType = 'ASCII' | 'Hexadecimal';

const CMACTool: React.FC = () => {
  const { t } = useLanguage();
  useTheme();
  const [encryptionType, setEncryptionType] = useState<EncryptionType>('AES');
  const [keyType, setKeyType] = useState<InputType>('Hexadecimal');
  const [keyInput, setKeyInput] = useState<string>('');
  const [dataType, setDataType] = useState<InputType>('Hexadecimal');
  const [dataInput, setDataInput] = useState<string>('');
  const [useCMAC96, setUseCMAC96] = useState<boolean>(false);
  const [result, setResult] = useState<string>('');
  const [error, setError] = useState<string>('');

  const keyByteLengths = encryptionType === 'AES' ? [16, 24, 32] : [16, 24];

  // Handle calculate
  const handleCalculate = () => {
    setResult('');
    setError('');

    try {
      // Validate key
      if (!keyInput) {
        throw new Error(t.mac?.cmac?.error?.emptyKey);
      }
      if (keyType === 'Hexadecimal' && !isValidHex(keyInput)) {
        throw new Error(t.mac?.cmac?.error?.invalidKeyFormat);
      }
      if (dataType === 'Hexadecimal' && !isValidHex(dataInput)) {
        throw new Error(t.mac?.cmac?.error?.invalidDataFormat);
      }

      const key = keyType === 'Hexadecimal' ? hexToWordArray(keyInput) : asciiToWordArray(keyInput);
      if (!keyByteLengths.includes(key.sigBytes)) {
        throw new Error(t.mac?.cmac?.error?.invalidKeyLength);
      }
      const data = dataType === 'Hexadecimal' ? hexToWordArray(dataInput) : asciiToWordArray(dataInput);
      const cmac = calculateCmac(encryptionType, key, data);
      setResult(useCMAC96 && encryptionType === 'AES' ? cmac.slice(0, 24) : cmac);
      message.success(t.mac?.cmac?.success);
    } catch (err) {
      const errorMsg = (err as Error).message;
      setError(errorMsg);
      message.error(errorMsg);
    }
  };

  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      message.success(t.common?.copied || 'Copied!');
    } catch {
      message.error(t.common?.copyFailed || 'Failed to copy');
    }
  };

  return (
    <div style={{ animation: 'fadeIn 0.5s', width: '100%' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', width: '100%' }}>
        <Card style={{ boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
            <Title level={4} style={{ marginTop: 0, marginBottom: 0, fontSize: '18px' }}>
              {t.mac?.cmac?.title}
            </Title>
            <CollapsibleInfo title={t.mac?.cmac?.infoTitle || 'About CMAC'}>
              <div>{t.mac?.cmac?.info || 'Calculate cipher-based MAC using AES or TDES with NIST SP 800-38B standard'}</div>
            </CollapsibleInfo>
          </div>
          <Text type="secondary" style={{ fontSize: '13px' }}>
            {t.mac?.cmac?.description}
          </Text>

          <Divider style={{ margin: '16px 0' }} />

          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', width: '100%' }}>

            {/* Encryption Type */}
            <div>
              <Text strong style={{ display: 'block', marginBottom: 8 }}>
                {t.mac?.cmac?.encryptionType}:
              </Text>
              <Segmented
                value={encryptionType}
                onChange={(value) => setEncryptionType(value as 'AES' | 'TDES')}
                options={[
                  { label: 'AES', value: 'AES' },
                  { label: 'TDES', value: 'TDES' }
                ]}
                block
              />
            </div>

            {/* CMAC Key */}
            <div>
              <FieldLabel
                label={`${t.mac?.cmac?.inputTypeLabel || 'Key Input'}:`}
                current={keyInput.length}
                expected={keyType === 'Hexadecimal' ? keyByteLengths.map(length => length * 2) : undefined}
                valid={keyType === 'Hexadecimal' ? isValidHex(keyInput) : undefined}
                extra={<ExampleButton onClick={() => {
                  setKeyInput(examples.cmac.key);
                  setDataInput(examples.cmac.data);
                }} />}
              />
              <Segmented
                value={keyType}
                onChange={(value) => setKeyType(value as InputType)}
                options={[
                  { label: 'ASCII', value: 'ASCII' },
                  { label: 'Hexadecimal', value: 'Hexadecimal' }
                ]}
                block
                style={{ marginBottom: 8 }}
              />
                <Text strong style={{ display: 'block', marginBottom: 8 }}>
                  {t.mac?.cmac?.cmacKey}:
                </Text>
              <TextArea
                value={keyInput}
                onChange={(e) => setKeyInput(keyType === 'Hexadecimal' ? e.target.value.toUpperCase() : e.target.value)}
                placeholder={
                  keyType === 'Hexadecimal'
                    ? (encryptionType === 'AES' ? t.mac?.cmac?.keyPlaceholderHex : t.mac?.cmac?.keyPlaceholderHex)
                    : t.mac?.cmac?.keyPlaceholderAscii
                }
                autoSize={{ minRows: 3, maxRows: 6 }}
                maxLength={keyType === 'Hexadecimal' ? 64 : undefined}
                style={{ fontFamily: 'JetBrains Mono, Consolas, Monaco, monospace' }}
              />
            </div>

            {/* Data */}
            <div>
              <Text strong style={{ display: 'block', marginBottom: 8 }}>
                  {t.mac?.cmac?.inputTypeLabel || 'Data Input'}:
              </Text>
              <Segmented
                value={dataType}
                onChange={(value) => setDataType(value as InputType)}
                options={[
                  { label: 'ASCII', value: 'ASCII' },
                  { label: 'Hexadecimal', value: 'Hexadecimal' }
                ]}
                block
                style={{ marginBottom: 8 }}
              />
                <FieldLabel label={`${t.mac?.cmac?.data}:`} current={dataInput.length} />
              <TextArea
                value={dataInput}
                onChange={(e) => setDataInput(dataType === 'Hexadecimal' ? e.target.value.toUpperCase() : e.target.value)}
                placeholder={dataType === 'Hexadecimal' ? t.mac?.cmac?.dataPlaceholderHex : t.mac?.cmac?.dataPlaceholderAscii}
                autoSize={{ minRows: 4, maxRows: 8 }}
                style={{ fontFamily: 'JetBrains Mono, Consolas, Monaco, monospace' }}
              />
            </div>

            {/* AES CMAC 96 Checkbox */}
            {encryptionType === 'AES' && (
              <div>
                <Checkbox
                  checked={useCMAC96}
                  onChange={(e) => setUseCMAC96(e.target.checked)}
                >
                  {t.mac?.cmac?.aesCmac96}
                </Checkbox>
              </div>
            )}

            {/* Calculate Button */}
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'flex-start', gap: 12, paddingLeft: 4 }}>
              <Button 
                type="primary" 
                icon={<ThunderboltOutlined />}
                onClick={handleCalculate}
                size="large"
              >
                {t.mac?.cmac?.calculate}
              </Button>
            </div>
          </div>
        </Card>

        {/* Error Display */}
        {error && (
          <Card style={{ borderLeft: '4px solid #ff4d4f' }}>
            <Text type="danger">{error}</Text>
          </Card>
        )}

        {/* Result Display */}
        {result && (
          <ResultCard
            title={t.mac?.cmac?.result}
            result={result}
            onCopy={() => handleCopy(result)}
            icon={<ThunderboltOutlined />}
          />
        )}
        <VectorChecks load={async () => [
          { id: 'RFC 4493 · 0 B', data: '', expected: 'BB1D6929E95937287FA37D129B756746' },
          { id: 'RFC 4493 · 16 B', data: '6BC1BEE22E409F96E93D7E117393172A', expected: '070A16B46B4D4144F79BDD9DD04A287C' },
        ].map(vector => ({
          id: vector.id, expected: vector.expected,
          run: () => calculateCmac('AES', hexToWordArray('2B7E151628AED2A6ABF7158809CF4F3C'), hexToWordArray(vector.data)),
          load: () => {
            setEncryptionType('AES'); setKeyType('Hexadecimal'); setDataType('Hexadecimal');
            setKeyInput('2B7E151628AED2A6ABF7158809CF4F3C'); setDataInput(vector.data); setUseCMAC96(false); setResult(''); setError('');
          },
        }))} vectorImport={{
          example: { id: 'RFC 4493 · 16 B', algorithm: 'AES', key: '2B7E151628AED2A6ABF7158809CF4F3C', data: '6BC1BEE22E409F96E93D7E117393172A', expected: '070A16B46B4D4144F79BDD9DD04A287C' },
          prepare: vector => {
            const algorithm = readVectorChoice(vector, 'algorithm', ['AES', 'TDES']);
            const key = readVectorHex(vector, 'key', algorithm === 'AES' ? [16, 24, 32] : [16, 24]);
            const data = readVectorHex(vector, 'data');
            const expected = readVectorHex(vector, 'expected', algorithm === 'AES' ? [12, 16] : [8]);
            return { id: vector.id, expected,
              run: () => calculateCmac(algorithm, hexToWordArray(key), hexToWordArray(data)).slice(0, expected.length),
              load: () => {
                setEncryptionType(algorithm); setKeyType('Hexadecimal'); setDataType('Hexadecimal');
                setKeyInput(key); setDataInput(data); setUseCMAC96(expected.length === 24); setResult(''); setError('');
              },
            };
          },
        }} />
      </div>
    </div>
  );
};

export default CMACTool;
