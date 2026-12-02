import React, { useState } from 'react';
import { Card, Button, Tabs, Input, Segmented, message, Divider, Typography } from 'antd';
import { LockOutlined, CreditCardOutlined, CheckCircleOutlined } from '@ant-design/icons';
import { useLanguage } from '../../hooks/useLanguage';
import { useTheme } from '../../hooks/useTheme';
import { CollapsibleInfo, ResultCard, ExampleButton, FieldLabel } from '../common';
import { calculateCardVerificationValue, type StaticCardVerificationType } from '../../utils/cardVerification';
import { cleanHex } from '../../utils/hex';
import { examples } from '../../data/examples';

const { Title, Text } = Typography;

const keyHalfPattern = /^[0-9A-F]{16}$/;

const CVVTool: React.FC = () => {
  const { t } = useLanguage();
  const { isDark } = useTheme();
  
  // Generate tab state
  const [genCvkA, setGenCvkA] = useState('');
  const [genCvkB, setGenCvkB] = useState('');
  const [genPan, setGenPan] = useState('');
  const [genExpDate, setGenExpDate] = useState('');
  const [genServiceCode, setGenServiceCode] = useState('');
  const [genType, setGenType] = useState<StaticCardVerificationType>('CVV');
  const [genResult, setGenResult] = useState('');
  const [genError, setGenError] = useState('');
  
  // Validate tab state
  const [valCvkA, setValCvkA] = useState('');
  const [valCvkB, setValCvkB] = useState('');
  const [valPan, setValPan] = useState('');
  const [valExpDate, setValExpDate] = useState('');
  const [valServiceCode, setValServiceCode] = useState('');
  const [valType, setValType] = useState<StaticCardVerificationType>('CVV');
  const [valCvv, setValCvv] = useState('');
  const [valResult, setValResult] = useState<'valid' | 'invalid' | null>(null);
  const [valError, setValError] = useState('');

  const sanitizeDigits = (value: string) => {
    return value.replace(/[^0-9]/g, '');
  };

  const handleGenerate = () => {
    setGenError('');
    setGenResult('');
    
    // Validation
    const cleanCvkA = cleanHex(genCvkA);
    const cleanCvkB = cleanHex(genCvkB);
    
    if (!keyHalfPattern.test(cleanCvkA)) {
      setGenError(t.cvv?.errorInvalidCvkA || 'CVK A must be 16 hex characters (8 bytes)');
      return;
    }
    
    if (!keyHalfPattern.test(cleanCvkB)) {
      setGenError(t.cvv?.errorInvalidCvkB || 'CVK B must be 16 hex characters (8 bytes)');
      return;
    }
    
    const cleanPan = sanitizeDigits(genPan);
    if (cleanPan.length < 13 || cleanPan.length > 19) {
      setGenError(t.cvv?.errorInvalidPan || 'PAN must be 13-19 digits');
      return;
    }
    
    if (genExpDate.length !== 4 || !/^\d{4}$/.test(genExpDate)) {
      setGenError(t.cvv?.errorInvalidExpDate || 'Expiry must contain 4 digits in the card profile’s order');
      return;
    }
    
    if (genType === 'CVV' && !/^\d{3}$/.test(genServiceCode)) {
      setGenError(t.cvv?.errorInvalidServiceCode || 'Service code must be 3 digits');
      return;
    }
    
    try {
      const cvv = calculateCardVerificationValue(
        cleanCvkA,
        cleanCvkB,
        cleanPan,
        genExpDate,
        genServiceCode,
        genType,
      );
      setGenResult(cvv);
    } catch {
      setGenError(t.cvv?.errorGeneration || 'Failed to generate CVV');
    }
  };

  const handleValidate = () => {
    setValError('');
    setValResult(null);
    
    // Validation
    const cleanCvkA = cleanHex(valCvkA);
    const cleanCvkB = cleanHex(valCvkB);
    
    if (!keyHalfPattern.test(cleanCvkA)) {
      setValError(t.cvv?.errorInvalidCvkA || 'CVK A must be 16 hex characters (8 bytes)');
      return;
    }
    
    if (!keyHalfPattern.test(cleanCvkB)) {
      setValError(t.cvv?.errorInvalidCvkB || 'CVK B must be 16 hex characters (8 bytes)');
      return;
    }
    
    const cleanPan = sanitizeDigits(valPan);
    if (cleanPan.length < 13 || cleanPan.length > 19) {
      setValError(t.cvv?.errorInvalidPan || 'PAN must be 13-19 digits');
      return;
    }
    
    if (valExpDate.length !== 4 || !/^\d{4}$/.test(valExpDate)) {
      setValError(t.cvv?.errorInvalidExpDate || 'Expiry must contain 4 digits in the card profile’s order');
      return;
    }
    
    if (valType === 'CVV' && !/^\d{3}$/.test(valServiceCode)) {
      setValError(t.cvv?.errorInvalidServiceCode || 'Service code must be 3 digits');
      return;
    }
    
    
    if (valCvv.length !== 3 || !/^\d{3}$/.test(valCvv)) {
      setValError(t.cvv?.errorInvalidCvv || 'CVV must be 3 digits');
      return;
    }
    
    try {
      const expected = calculateCardVerificationValue(
        cleanCvkA,
        cleanCvkB,
        cleanPan,
        valExpDate,
        valServiceCode,
        valType,
      );
      setValResult(expected === valCvv ? 'valid' : 'invalid');
    } catch {
      setValError(t.cvv?.errorValidation || 'Failed to validate CVV');
    }
  };

  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      message.success(t.common?.copied || 'Copied to clipboard!');
    } catch {
      message.error(t.cvv?.copyError || 'Failed to copy');
    }
  };

  const generateTab = (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div>
        <FieldLabel label="CVK A:" current={cleanHex(genCvkA).length} expected={16} valid={/^[0-9A-F]*$/.test(cleanHex(genCvkA))} extra={
          <ExampleButton onClick={() => {
            setGenCvkA(examples.cvv.cvkA);
            setGenCvkB(examples.cvv.cvkB);
            setGenPan(examples.cvv.pan);
            setGenExpDate(examples.cvv.expDate);
            setGenServiceCode(examples.cvv.serviceCode);
          }} />
        } />
        <Input
          value={genCvkA}
          onChange={e => setGenCvkA(cleanHex(e.target.value))}
          placeholder="0123456789ABCDEF"
          style={{ 
            fontFamily: 'JetBrains Mono, Consolas, Monaco, monospace',
            fontSize: '14px'
          }}
          size="large"
        />
      </div>

      <div>
        <FieldLabel label="CVK B:" current={cleanHex(genCvkB).length} expected={16} valid={/^[0-9A-F]*$/.test(cleanHex(genCvkB))} />
        <Input
          value={genCvkB}
          onChange={e => setGenCvkB(cleanHex(e.target.value))}
          placeholder="FEDCBA9876543210"
          style={{ 
            fontFamily: 'JetBrains Mono, Consolas, Monaco, monospace',
            fontSize: '14px'
          }}
          size="large"
        />
      </div>

      <div>
        <FieldLabel label="PAN:" current={sanitizeDigits(genPan).length} min={13} max={19} />
        <Input
          value={genPan}
          onChange={e => setGenPan(sanitizeDigits(e.target.value))}
          placeholder="4999988887777000"
          maxLength={19}
          prefix={<CreditCardOutlined style={{ color: '#bfbfbf' }} />}
          style={{ 
            fontFamily: 'JetBrains Mono, Consolas, Monaco, monospace',
            fontSize: '14px'
          }}
          size="large"
        />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
        <div>
          <FieldLabel label="Exp. date:" current={genExpDate.length} expected={4} />
          <Input
            value={genExpDate}
            onChange={e => setGenExpDate(sanitizeDigits(e.target.value))}
            placeholder="9105"
            maxLength={4}
            style={{ 
              fontFamily: 'JetBrains Mono, Consolas, Monaco, monospace',
              fontSize: '14px'
            }}
            size="large"
          />
        </div>

        {genType === 'CVV' && (
          <div>
            <FieldLabel label="Service Code:" current={genServiceCode.length} expected={3} />
            <Input
              value={genServiceCode}
              onChange={e => setGenServiceCode(sanitizeDigits(e.target.value))}
              placeholder="101"
              maxLength={3}
              style={{
                fontFamily: 'JetBrains Mono, Consolas, Monaco, monospace',
                fontSize: '14px'
              }}
              size="large"
            />
          </div>
        )}
      </div>

      <div>
        <Text strong style={{ display: 'block', marginBottom: 8 }}>
          {t.cvv?.verificationType || 'Verification Value Type'}:
        </Text>
        <Segmented
          value={genType}
          onChange={value => {
            if (value !== 'CVV' && value !== 'CVV2' && value !== 'iCVV') return;
            setGenType(value);
            setGenResult('');
            setGenError('');
          }}
          options={[
            { label: 'CVV/CVC', value: 'CVV' },
            { label: 'iCVV', value: 'iCVV' },
            { label: 'CVV2/CVC2', value: 'CVV2' },
            { label: 'dCVV', value: 'dCVV', disabled: true, title: t.cvv?.dynamicUnavailable },
          ]}
          block
        />
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'flex-start', gap: 12, paddingLeft: 4 }}>
        <Button
          type="primary"
          size="large"
          icon={<LockOutlined />}
          onClick={handleGenerate}
        >
          {t.common?.generate || 'Generate'}
        </Button>
      </div>

      {genError && (
        <div style={{ 
          padding: '12px 16px', 
          background: isDark ? '#2a1215' : '#fff2f0',
          border: `1px solid ${isDark ? '#58181c' : '#ffccc7'}`,
          borderRadius: '6px'
        }}>
          <Text type="danger" style={{ fontSize: '13px' }}>{genError}</Text>
        </div>
      )}

      {genResult && (
        <ResultCard
          title={`${t.cvv?.cvvLabel || 'CVV/CVC'}: [3]`}
          result={genResult}
          onCopy={() => handleCopy(genResult)}
          icon={<LockOutlined />}
        />
      )}
    </div>
  );

  const validateTab = (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div>
        <FieldLabel label="CVK A:" current={cleanHex(valCvkA).length} expected={16} valid={/^[0-9A-F]*$/.test(cleanHex(valCvkA))} />
        <Input
          value={valCvkA}
          onChange={e => setValCvkA(cleanHex(e.target.value))}
          placeholder="0123456789ABCDEF"
          style={{ 
            fontFamily: 'JetBrains Mono, Consolas, Monaco, monospace',
            fontSize: '14px'
          }}
          size="large"
        />
      </div>

      <div>
        <FieldLabel label="CVK B:" current={cleanHex(valCvkB).length} expected={16} valid={/^[0-9A-F]*$/.test(cleanHex(valCvkB))} />
        <Input
          value={valCvkB}
          onChange={e => setValCvkB(cleanHex(e.target.value))}
          placeholder="FEDCBA9876543210"
          style={{ 
            fontFamily: 'JetBrains Mono, Consolas, Monaco, monospace',
            fontSize: '14px'
          }}
          size="large"
        />
      </div>

      <div>
        <FieldLabel label="PAN:" current={sanitizeDigits(valPan).length} min={13} max={19} />
        <Input
          value={valPan}
          onChange={e => setValPan(sanitizeDigits(e.target.value))}
          placeholder="4999988887777000"
          maxLength={19}
          prefix={<CreditCardOutlined style={{ color: '#bfbfbf' }} />}
          style={{ 
            fontFamily: 'JetBrains Mono, Consolas, Monaco, monospace',
            fontSize: '14px'
          }}
          size="large"
        />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
        <div>
          <FieldLabel label="Exp. date:" current={valExpDate.length} expected={4} />
          <Input
            value={valExpDate}
            onChange={e => setValExpDate(sanitizeDigits(e.target.value))}
            placeholder="9105"
            maxLength={4}
            style={{ 
              fontFamily: 'JetBrains Mono, Consolas, Monaco, monospace',
              fontSize: '14px'
            }}
            size="large"
          />
        </div>

        {valType === 'CVV' && (
          <div>
            <FieldLabel label="Service Code:" current={valServiceCode.length} expected={3} />
            <Input
              value={valServiceCode}
              onChange={e => setValServiceCode(sanitizeDigits(e.target.value))}
              placeholder="101"
              maxLength={3}
              style={{
                fontFamily: 'JetBrains Mono, Consolas, Monaco, monospace',
                fontSize: '14px'
              }}
              size="large"
            />
          </div>
        )}
      </div>

      <div>
        <FieldLabel label="Ver.Val.:" current={valCvv.length} expected={3} />
        <Input
          value={valCvv}
          onChange={e => setValCvv(sanitizeDigits(e.target.value))}
          placeholder="539"
          maxLength={3}
          style={{ 
            fontFamily: 'JetBrains Mono, Consolas, Monaco, monospace',
            fontSize: '14px'
          }}
          size="large"
        />
      </div>

      <div>
        <Text strong style={{ display: 'block', marginBottom: 8 }}>
          {t.cvv?.verificationType || 'Verification Value Type'}:
        </Text>
        <Segmented
          value={valType}
          onChange={value => {
            if (value !== 'CVV' && value !== 'CVV2' && value !== 'iCVV') return;
            setValType(value);
            setValResult(null);
            setValError('');
          }}
          options={[
            { label: 'CVV/CVC', value: 'CVV' },
            { label: 'iCVV', value: 'iCVV' },
            { label: 'CVV2/CVC2', value: 'CVV2' },
            { label: 'dCVV', value: 'dCVV', disabled: true, title: t.cvv?.dynamicUnavailable },
          ]}
          block
        />
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'flex-start', gap: 12, paddingLeft: 4 }}>
        <Button
          type="primary"
          size="large"
          icon={<CheckCircleOutlined />}
          onClick={handleValidate}
        >
          {t.common?.parse || 'Validate'}
        </Button>
      </div>

      {valError && (
        <div style={{ 
          padding: '12px 16px', 
          background: isDark ? '#2a1215' : '#fff2f0',
          border: `1px solid ${isDark ? '#58181c' : '#ffccc7'}`,
          borderRadius: '6px'
        }}>
          <Text type="danger" style={{ fontSize: '13px' }}>{valError}</Text>
        </div>
      )}

      {valResult && (
        <div style={{ 
          padding: '16px', 
          background: valResult === 'valid' 
            ? (isDark ? '#162312' : '#f6ffed') 
            : (isDark ? '#2a1215' : '#fff2f0'),
          border: `1px solid ${valResult === 'valid' 
            ? (isDark ? '#274916' : '#b7eb8f') 
            : (isDark ? '#58181c' : '#ffccc7')}`,
          borderRadius: '6px',
          textAlign: 'center'
        }}>
          <Text 
            style={{ 
              fontSize: '16px',
              fontWeight: 600,
              color: valResult === 'valid' ? '#52c41a' : '#ff4d4f'
            }}
          >
            {valResult === 'valid' 
              ? (t.cvv?.validResult || '✓ Valid - CVV is correct')
              : (t.cvv?.invalidResult || '✗ Invalid - CVV does not match')}
          </Text>
        </div>
      )}
    </div>
  );

  return (
    <div style={{ animation: 'fadeIn 0.5s', width: '100%' }}>
      <Card style={{ boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
          <Title level={4} style={{ marginTop: 0, marginBottom: 0, fontSize: '18px' }}>
            {t.cvv?.title || 'Card Verification Value'}
          </Title>
          <CollapsibleInfo title={t.cvv?.infoTitle || 'About CVV/CVC'}>
            <div>{t.cvv?.info1 || 'CVV (Card Verification Value) and CVC (Card Verification Code) are security features for card-not-present transactions.'}</div>
            <div style={{ marginTop: 8 }}>{t.cvv?.info2 || 'CVV/CVC uses the track service code. CVV2/CVC2 and iCVV use fixed service codes.'}</div>
            <div style={{ marginTop: 8 }}>{t.cvv?.info3 || 'Generated using card data (PAN, expiry, service code) encrypted with issuer CVK keys.'}</div>
          </CollapsibleInfo>
        </div>
        <Text type="secondary" style={{ fontSize: '13px' }}>
          {t.cvv?.description || 'Generate and validate CVV/CVC, CVV2/CVC2, and iCVV.'}
        </Text>

        <Divider style={{ margin: '16px 0' }} />

        <Tabs
          defaultActiveKey="generate"
          items={[
            {
              key: 'generate',
              label: t.cvv?.tabGenerate || 'Generate',
              children: generateTab,
            },
            {
              key: 'validate',
              label: t.cvv?.tabValidate || 'Validate',
              children: validateTab,
            },
          ]}
        />
      </Card>
    </div>
  );
};

export default CVVTool;
