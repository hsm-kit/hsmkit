import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { decodeClearPinBlock, encodeClearPinBlock, PinBlockError, type ClearPinBlockFormat } from '../../utils/pinBlocks';
import { Card, Button, Select, Segmented, message, Divider, Typography, Input } from 'antd';
import { LockOutlined, NumberOutlined, CreditCardOutlined } from '@ant-design/icons';
import { CollapsibleInfo, ResultCard, ErrorCard, ExampleButton, FieldLabel } from '../common';
import { useLanguage } from '../../hooks/useLanguage';
import { sanitizeDigits, formatHexDisplay } from '../../utils/format';
import { cleanHex } from '../../utils/hex';
import { getLocalizedPagePath } from '../../utils/pagePath';
import { examples } from '../../data/examples';
import { clearPinVectorExample, prepareClearPinVector } from '../../utils/pinBlockVectors';
import { VectorChecks } from '../common/VectorChecks';

const { Title, Text } = Typography;
const { TextArea } = Input;

type PinBlockFormat = ClearPinBlockFormat | 'ISO-4';
type OperationMode = 'encode' | 'decode';

const PinBlockGeneralTool: React.FC = () => {
  const { t, language } = useLanguage();
  
  const [mode, setMode] = useState<OperationMode>('encode');
  const [format, setFormat] = useState<PinBlockFormat>('ISO-0');
  const [pan, setPan] = useState('');
  const [pin, setPin] = useState('');
  const [pinBlock, setPinBlock] = useState('');
  const [result, setResult] = useState('');
  const [error, setError] = useState('');

  const requiresPan = format === 'ISO-0' || format === 'ISO-3';

  const handleProcess = () => {
    if (format === 'ISO-4') return;
    setError('');
    setResult('');
    try {
      setResult(mode === 'encode' ? encodeClearPinBlock(format, pin, pan) : decodeClearPinBlock(format, pinBlock, pan));
    } catch (err) {
      const errors = {
        pin: t.pinBlockGeneral?.errorInvalidPin,
        pan: t.pinBlockGeneral?.errorInvalidPan,
        block: t.pinBlockGeneral?.errorInvalidPinBlock,
        format: t.pinBlockGeneral?.errorInvalidFormat,
        key: undefined,
      };
      setError(err instanceof PinBlockError ? errors[err.field] || err.message : t.pinBlockGeneral?.errorProcessing || 'Processing failed');
    }
  };

  return (
    <div style={{ animation: 'fadeIn 0.5s', width: '100%' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', width: '100%' }}>
        <Card style={{ boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
            <Title level={4} style={{ marginTop: 0, marginBottom: 0, fontSize: '18px' }}>
              {t.pinBlockGeneral?.title || 'PIN Blocks'}
            </Title>
            <CollapsibleInfo title={t.pinBlockGeneral?.infoTitle || 'About PIN Blocks'}>
              <div>{t.pinBlockGeneral?.info1 || 'ISO 9564 defines PIN block formats for secure PIN transmission in payment systems.'}</div>
              <div style={{ marginTop: 8 }}>{t.pinBlockGeneral?.info2 || 'Format 0: XOR with PAN (most common). Format 1: No PAN required (random padding).'}</div>
              <div style={{ marginTop: 8 }}>{t.pinBlockGeneral?.info3 || 'Format 2 uses fixed F padding and needs no PAN. Format 3 uses a PAN and random padding. Format 4 uses a separate AES tool.'}</div>
            </CollapsibleInfo>
          </div>
          <Text type="secondary" style={{ fontSize: '13px' }}>
            {t.pinBlockGeneral?.description || 'Encode and decode ISO 9564 clear PIN blocks.'}
          </Text>

          <Divider style={{ margin: '16px 0' }} />

          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', width: '100%' }}>
            {/* PIN Block Format Selection */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <Text strong>{t.pinBlockGeneral?.formatLabel || 'PIN block format:'}</Text>
                {format !== 'ISO-4' && <ExampleButton onClick={() => {
                  setError('');
                  setResult('');
                  setPin(examples.pinBlockGeneral.pin);
                  setPan(examples.pinBlockGeneral.pan);
                  setPinBlock(format === 'ISO-0' ? examples.pinBlockGeneral.pinBlock
                    : encodeClearPinBlock(format, examples.pinBlockGeneral.pin, examples.pinBlockGeneral.pan));
                }} />}
              </div>
              <Select
                value={format}
                onChange={(value) => { setFormat(value); setError(''); setResult(''); }}
                size="large"
                style={{ width: '100%' }}
                options={[
                  { label: 'Format 0 (ISO-0)', value: 'ISO-0' },
                  { label: 'Format 1 (ISO-1)', value: 'ISO-1' },
                  { label: 'Format 2 (ISO-2)', value: 'ISO-2' },
                  { label: 'Format 3 (ISO-3)', value: 'ISO-3' },
                  { label: 'Format 4 (ISO-4) - AES', value: 'ISO-4' },
                ]}
              />
            </div>

            {format === 'ISO-4' ? (
              <Link to={getLocalizedPagePath('/payments-pin-blocks-aes', language)}>{t.pinBlockAes?.title || 'AES PIN Block Format 4'} →</Link>
            ) : (
              <>
                {/* Encode/Decode Mode */}
                <div>
                  <Segmented
                    value={mode}
                    onChange={(value) => { setMode(value as OperationMode); setError(''); setResult(''); }}
                    options={[
                      { label: t.pinBlockGeneral?.encode || 'Encode', value: 'encode' },
                      { label: t.pinBlockGeneral?.decode || 'Decode', value: 'decode' },
                    ]}
                    block
                    size="large"
                  />
                </div>

                {/* PAN Input */}
                {requiresPan && (
                  <div>
                    <FieldLabel label={t.pinBlockGeneral?.panLabel || 'PAN:'} current={pan.replace(/\D/g, '').length} min={13} max={19} />
                    <Input
                      value={pan}
                      onChange={(e) => setPan(sanitizeDigits(e.target.value))}
                      placeholder={t.pinBlockGeneral?.panPlaceholder || '456789012345cccc'}
                      maxLength={19}
                      prefix={<CreditCardOutlined style={{ color: '#bfbfbf' }} />}
                      style={{ fontFamily: 'JetBrains Mono, Consolas, Monaco, monospace', fontSize: '16px' }}
                      size="large"
                    />
                  </div>
                )}

                {/* Encode Mode: PIN Input */}
                {mode === 'encode' && (
                  <div>
                    <FieldLabel label={t.pinBlockGeneral?.pinLabel || 'PIN:'} current={pin.length} min={4} max={12} />
                    <Input
                      value={pin}
                      onChange={(e) => setPin(sanitizeDigits(e.target.value))}
                      placeholder={t.pinBlockGeneral?.pinPlaceholder || '123456'}
                      maxLength={12}
                      prefix={<NumberOutlined style={{ color: '#bfbfbf' }} />}
                      style={{ fontFamily: 'JetBrains Mono, Consolas, Monaco, monospace', fontSize: '16px' }}
                      size="large"
                    />
                  </div>
                )}

                {/* Decode Mode: PIN Block Input */}
                {mode === 'decode' && (
                  <div>
                    <FieldLabel label={t.pinBlockGeneral?.pinBlockLabel || 'PIN Block:'} current={cleanHex(pinBlock).length} expected={16} valid={/^[0-9A-F]*$/.test(cleanHex(pinBlock))} />
                    <TextArea
                      value={pinBlock}
                      onChange={(e) => setPinBlock(e.target.value.toUpperCase())}
                      placeholder={t.pinBlockGeneral?.pinBlockPlaceholder || '041226FFFFFFFF1234'}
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
                    {mode === 'encode'
                      ? (t.pinBlockGeneral?.encodeButton || 'Encode')
                      : (t.pinBlockGeneral?.decodeButton || 'Decode')
                    }
                  </Button>
                </div>
              </>
            )}
          </div>
        </Card>

        {/* Error Display */}
        {error && <ErrorCard error={error} />}

        {/* Result Display */}
        {result && (
          <ResultCard
            title={t.common?.result || 'Result'}
            result={mode === 'encode' ? formatHexDisplay(result) : result}
            onCopy={() => {
              navigator.clipboard.writeText(result);
              message.success(t.common?.copied || 'Copied!');
            }}
            icon={<LockOutlined />}
          />
        )}
        <VectorChecks load={async () => [prepareClearPinVector(clearPinVectorExample)]}
          vectorImport={{ example: clearPinVectorExample, prepare: prepareClearPinVector }}
          description={language === 'zh'
            ? '格式 0–3 支持 decode（block）和 round-trip（pin），格式 0 和 2 还支持 encode（pin）。格式 0 和 3 需填写 pan。'
            : 'Formats 0–3 support decode (block) and round-trip (pin). Formats 0 and 2 also support encode (pin). Include pan for formats 0 and 3.'} />
      </div>
    </div>
  );
};

export default PinBlockGeneralTool;
