import React, { useState } from 'react';
import { Card, Button, Segmented, message, Divider, Typography, Input } from 'antd';
import { LockOutlined, KeyOutlined, CreditCardOutlined } from '@ant-design/icons';
import { decryptFormat4PinBlock, encryptFormat4PinBlock, PinBlockError } from '../../utils/pinBlocks';
import { CollapsibleInfo, ResultCard, ExampleButton, FieldLabel } from '../common';
import { useLanguage } from '../../hooks/useLanguage';
import { sanitizeDigits, formatHexDisplay } from '../../utils/format';
import { cleanHex } from '../../utils/hex';
import { examples } from '../../data/examples';
import { format4PinVectorExample, prepareFormat4PinVector } from '../../utils/pinBlockVectors';
import { VectorChecks } from '../common/VectorChecks';

const { Title, Text } = Typography;
const { TextArea } = Input;

type OperationMode = 'encrypt' | 'decrypt';

const PinBlockAESTool: React.FC = () => {
  const { t, language } = useLanguage();
  
  const [mode, setMode] = useState<OperationMode>('encrypt');
  const [aesKey, setAesKey] = useState('');
  const [pan, setPan] = useState('');
  const [pin, setPin] = useState('');
  const [encryptedBlock, setEncryptedBlock] = useState('');
  const [result, setResult] = useState('');
  const [error, setError] = useState('');

  const handleProcess = () => {
    setError('');
    setResult('');
    try {
      setResult(mode === 'encrypt' ? encryptFormat4PinBlock(pin, pan, aesKey) : decryptFormat4PinBlock(encryptedBlock, pan, aesKey));
    } catch (err) {
      const errors = {
        pin: t.pinBlockAes?.errorInvalidPin,
        pan: t.pinBlockAes?.errorInvalidPan,
        key: t.pinBlockAes?.errorInvalidKey,
        block: t.pinBlockAes?.errorInvalidBlock,
        format: t.pinBlockAes?.errorInvalidFormat,
      };
      setError(err instanceof PinBlockError ? errors[err.field] || err.message : t.pinBlockAes?.errorProcessing || 'Processing failed');
    }
  };

  return (
    <div style={{ animation: 'fadeIn 0.5s', width: '100%' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', width: '100%' }}>
        <Card style={{ boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
            <Title level={4} style={{ marginTop: 0, marginBottom: 0, fontSize: '18px' }}>
              {t.pinBlockAes?.title || 'AES PIN Block Format 4'}
            </Title>
            <CollapsibleInfo title={t.pinBlockAes?.infoTitle || 'About AES PIN Block'}>
              <div>{t.pinBlockAes?.info1 || 'PIN Block Format 4 is designed specifically for AES encryption with 128-bit block size.'}</div>
              <div style={{ marginTop: 8 }}>{t.pinBlockAes?.info2 || 'Unlike older formats, Format 4 uses a 32 hex character block (16 bytes) suitable for AES.'}</div>
              <div style={{ marginTop: 8 }}>{t.pinBlockAes?.info3 || 'Format 4 combines two AES operations with PAN binding and a random PIN field suffix.'}</div>
            </CollapsibleInfo>
          </div>
          <Text type="secondary" style={{ fontSize: '13px' }}>
            {t.pinBlockAes?.description || 'Generate and process AES PIN blocks using Format 4 for secure PIN encryption.'}
          </Text>

          <Divider style={{ margin: '16px 0' }} />

          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', width: '100%' }}>
            {/* Encrypt/Decrypt Mode */}
            <div>
              <Segmented
                value={mode}
                onChange={(value) => { setMode(value as OperationMode); setError(''); setResult(''); }}
                options={[
                  { label: t.pinBlockAes?.encrypt || 'Encrypt', value: 'encrypt' },
                  { label: t.pinBlockAes?.decrypt || 'Decrypt', value: 'decrypt' },
                ]}
                block
                size="large"
              />
            </div>

            {/* AES Key Input */}
            <div>
              <FieldLabel label={t.pinBlockAes?.keyLabel || 'Key:'} current={cleanHex(aesKey).length} expected={[32, 48, 64]} valid={/^[0-9A-F]*$/.test(cleanHex(aesKey))} extra={
                <ExampleButton onClick={() => {
                  setError('');
                  setResult('');
                  setAesKey(examples.pinBlockAes.key);
                  setPin(examples.pinBlockAes.pin);
                  setPan(examples.pinBlockAes.pan);
                  setEncryptedBlock(examples.pinBlockAes.encryptedBlock);
                }} />
              } />
              <TextArea
                value={aesKey}
                onChange={(e) => setAesKey(cleanHex(e.target.value))}
                placeholder={t.pinBlockAes?.keyPlaceholder || 'C1D0F8FB4958670DBA40AB1F3752EF0D'}
                autoSize={{ minRows: 2, maxRows: 3 }}
                style={{ fontFamily: 'JetBrains Mono, Consolas, Monaco, monospace', fontSize: '16px' }}
              />
              <Text type="secondary" style={{ fontSize: '11px', marginTop: 4, display: 'block' }}>
                {t.pinBlockAes?.keyHint || 'AES key: 32, 48 or 64 hex characters'}
              </Text>
            </div>

            {/* PAN Input */}
            <div>
              <FieldLabel label={t.pinBlockAes?.panLabel || 'PAN:'} current={pan.replace(/\D/g, '').length} min={1} max={19} />
              <Input
                value={pan}
                onChange={(e) => setPan(sanitizeDigits(e.target.value))}
                placeholder={t.pinBlockAes?.panPlaceholder || '6432198765432109870'}
                maxLength={19}
                prefix={<CreditCardOutlined style={{ color: '#bfbfbf' }} />}
                style={{ fontFamily: 'JetBrains Mono, Consolas, Monaco, monospace', fontSize: '16px' }}
                size="large"
              />
            </div>

            {/* Encrypt Mode: PIN Input */}
            {mode === 'encrypt' && (
              <div>
                <FieldLabel label={t.pinBlockAes?.pinLabel || 'PIN:'} current={pin.length} min={4} max={12} />
                <Input
                  value={pin}
                  onChange={(e) => setPin(sanitizeDigits(e.target.value))}
                  placeholder={t.pinBlockAes?.pinPlaceholder || '441234'}
                  maxLength={12}
                  prefix={<KeyOutlined style={{ color: '#bfbfbf' }} />}
                  style={{ fontFamily: 'JetBrains Mono, Consolas, Monaco, monospace', fontSize: '16px' }}
                  size="large"
                />
              </div>
            )}

            {/* Decrypt Mode: Encrypted Block Input */}
            {mode === 'decrypt' && (
              <div>
                <FieldLabel label={t.pinBlockAes?.encryptedBlockLabel || 'Encrypted PIN Block:'} current={cleanHex(encryptedBlock).length} expected={32} valid={/^[0-9A-F]*$/.test(cleanHex(encryptedBlock))} />
                <TextArea
                  value={encryptedBlock}
                  onChange={(e) => setEncryptedBlock(cleanHex(e.target.value))}
                  placeholder={t.pinBlockAes?.encryptedBlockPlaceholder || 'Enter encrypted PIN block (32 hex chars)'}
                  autoSize={{ minRows: 2, maxRows: 4 }}
                  style={{ fontFamily: 'JetBrains Mono, Consolas, Monaco, monospace', fontSize: '16px' }}
                />
              </div>
            )}

            {/* Process Button */}
            <div style={{ display: 'flex', justifyContent: 'flex-start', paddingLeft: 4 }}>
              <Button 
                type="primary"
                icon={<LockOutlined />}
                onClick={handleProcess}
                size="large"
              >
                {mode === 'encrypt' 
                  ? (t.pinBlockAes?.encryptButton || 'Encrypt') 
                  : (t.pinBlockAes?.decryptButton || 'Decrypt')
                }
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
            title={t.common?.result || 'Result'}
            result={mode === 'encrypt' ? formatHexDisplay(result) : result}
            onCopy={() => {
              navigator.clipboard.writeText(result);
              message.success(t.common?.copied || 'Copied!');
            }}
            icon={<LockOutlined />}
          />
        )}
        <VectorChecks load={async () => [prepareFormat4PinVector(format4PinVectorExample)]}
          vectorImport={{ example: format4PinVectorExample, prepare: prepareFormat4PinVector }}
          description={language === 'zh'
            ? '格式 4 支持 decrypt（block）或 round-trip（pin）。两种操作均需填写 key 和 pan，expected 是预期的 PIN 字符串。'
            : 'Format 4 supports decrypt (block) and round-trip (pin). Both require key and pan. Set expected to the PIN string.'} />
      </div>
    </div>
  );
};

export default PinBlockAESTool;
