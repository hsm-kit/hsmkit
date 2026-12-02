import React, { useState } from 'react';
import { Alert, Card, Button, Tabs, Typography, Input, Divider, Tag, message } from 'antd';
import { LockOutlined, CopyOutlined } from '@ant-design/icons';
import { useLanguage } from '../../hooks/useLanguage';
import { useTheme } from '../../hooks/useTheme';
import CryptoJS from 'crypto-js';
import { formatHexDisplay } from '../../utils/format';
import { cleanHexInput, isValidHex } from '../../utils/crypto';
import { CollapsibleInfo, ExampleButton, FieldLabel } from '../common';
import { examples } from '../../data/examples';

const { Title, Text } = Typography;
const { TextArea } = Input;

const padIso9797M2 = (hex: string, blockBytes: number): string => {
  const clean = hex.replace(/[\s\r\n]/g, '').toUpperCase();
  const bytes = clean.length / 2;
  const padLen = blockBytes - ((bytes + 1) % blockBytes);
  return clean + '80' + '00'.repeat(padLen === blockBytes ? 0 : padLen);
};

const tdesCbcMac = (keyHex: string, dataHex: string): string => {
  const key = CryptoJS.enc.Hex.parse(cleanHexInput(keyHex));
  const iv = CryptoJS.enc.Hex.parse('0000000000000000');
  const data = CryptoJS.enc.Hex.parse(dataHex);
  const enc = CryptoJS.TripleDES.encrypt(data, key, {
    mode: CryptoJS.mode.CBC,
    iv,
    padding: CryptoJS.pad.NoPadding,
  });
  const ct = enc.ciphertext.toString().toUpperCase();
  return ct.slice(ct.length - 16);
};

const hmacSha256Hex = (keyHex: string, dataHex: string): string => {
  const key = CryptoJS.enc.Hex.parse(cleanHexInput(keyHex));
  const data = CryptoJS.enc.Hex.parse(cleanHexInput(dataHex));
  const mac = CryptoJS.HmacSHA256(data, key);
  return mac.toString(CryptoJS.enc.Hex).toUpperCase();
};

const AS2805Tool: React.FC = () => {
  const { t } = useLanguage();
  const { isDark } = useTheme();

  const [macKey, setMacKey] = useState('');
  const [macData, setMacData] = useState('');
  const [macResult, setMacResult] = useState('');
  const [macError, setMacError] = useState('');

  const [owfKey, setOwfKey] = useState('');
  const [owfData, setOwfData] = useState('');
  const [owfResult, setOwfResult] = useState('');
  const [owfError, setOwfError] = useState('');

  const runMac = () => {
    setMacError('');
    setMacResult('');
    const key = cleanHexInput(macKey);
    const data = cleanHexInput(macData);
    if (!isValidHex(key) || ![16, 32, 48].includes(key.length)) {
      setMacError(t.as2805?.errorKeyLength || 'Invalid key length');
      return;
    }
    if (!isValidHex(data)) {
      setMacError(t.as2805?.errorInvalidHex || 'Invalid hexadecimal input');
      return;
    }
    const padded = padIso9797M2(data, 8);
    try {
      const mac = tdesCbcMac(key, padded);
      setMacResult(mac);
    } catch {
      setMacError(t.as2805?.errorCalculation || 'Calculation failed');
    }
  };

  const runOwf = () => {
    setOwfError('');
    setOwfResult('');
    const key = cleanHexInput(owfKey);
    const data = cleanHexInput(owfData);
    if (!isValidHex(key) || ![16, 32, 48, 64].includes(key.length)) {
      setOwfError(t.as2805?.errorKeyLength || 'Invalid key length');
      return;
    }
    if (!isValidHex(data)) {
      setOwfError(t.as2805?.errorInvalidHex || 'Invalid hexadecimal input');
      return;
    }
    try {
      const r = hmacSha256Hex(key, data);
      setOwfResult(r);
    } catch {
      setOwfError(t.as2805?.errorCalculation || 'Calculation failed');
    }
  };

  const resultCard = (title: string, value: string, extraTags?: React.ReactNode) => (
    <Card
      title={<span style={{ color: isDark ? '#52c41a' : '#389e0d', fontWeight: 600 }}>{title}</span>}
      style={{
        background: isDark ? 'linear-gradient(135deg, #162312 0%, #1a2e1a 100%)' : 'linear-gradient(135deg, #f6ffed 0%, #d9f7be 100%)',
        border: isDark ? '1px solid #274916' : '2px solid #95de64',
        boxShadow: isDark ? '0 4px 16px rgba(82, 196, 26, 0.15)' : '0 4px 16px rgba(82, 196, 26, 0.2)',
      }}
      extra={
        <Button
          type={isDark ? 'primary' : 'default'}
          icon={<CopyOutlined />}
          onClick={() => {
            navigator.clipboard.writeText(value);
            message.success(t.common.copied);
          }}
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
      <div
        style={{
          background: isDark ? 'rgba(0, 0, 0, 0.3)' : 'rgba(255, 255, 255, 0.8)',
          padding: '16px',
          borderRadius: '8px',
          border: isDark ? '1px solid #3c5a24' : '1px solid #b7eb8f',
          fontFamily: 'JetBrains Mono, Consolas, Monaco, monospace',
          fontSize: '14px',
          lineHeight: '1.8',
          color: isDark ? '#95de64' : '#237804',
          fontWeight: 600,
          letterSpacing: '0.5px',
          wordBreak: 'break-all',
        }}
      >
        {formatHexDisplay(value, 4)}
      </div>
      {extraTags && <div style={{ marginTop: 12 }}>{extraTags}</div>}
    </Card>
  );

  return (
    <div style={{ animation: 'fadeIn 0.5s', width: '100%' }}>
      <Card style={{ boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
          <Title level={4} style={{ marginTop: 0, marginBottom: 0, fontSize: '18px' }}>
            {t.menu?.as2805 || 'AS2805'}
          </Title>
          <CollapsibleInfo title={t.as2805?.infoTitle || 'AS2805'}>
            <div>{t.as2805?.info1 || 'Calculate ISO 9797-1 Method 2 TDES-CBC MAC and HMAC-SHA256 locally.'}</div>
          </CollapsibleInfo>
        </div>
        <Text type="secondary" style={{ fontSize: '13px' }}>
          {t.as2805?.description || 'Client-side implementations for common payment operations'}
        </Text>

        <Divider style={{ margin: '16px 0' }} />

        <Alert type="info" showIcon title={t.as2805?.deviceOperationsUnavailable || 'Terminal key generation and PIN block translation are unavailable pending HSM verification.'} />

        <Tabs
          defaultActiveKey="mac"
          items={[
            {
              key: 'mac',
              label: 'MAC',
              children: (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  <div>
                    <FieldLabel label={`${t.as2805?.key || 'Key'}:`} current={cleanHexInput(macKey).length} expected={[16, 32, 48]} valid={isValidHex(cleanHexInput(macKey))} extra={
                      <ExampleButton onClick={() => {
                        setMacKey(examples.as2805.macKey);
                        setMacData(examples.as2805.macData);
                      }} />
                    } />
                    <Input value={macKey} onChange={e => setMacKey(e.target.value)} style={{ fontFamily: 'JetBrains Mono, monospace' }} />
                  </div>
                  <div>
                    <FieldLabel label={`${t.as2805?.data || 'Data'}:`} current={cleanHexInput(macData).length} valid={isValidHex(cleanHexInput(macData))} />
                    <TextArea value={macData} onChange={e => setMacData(e.target.value)} autoSize={{ minRows: 6, maxRows: 16 }} style={{ fontFamily: 'JetBrains Mono, monospace' }} />
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'flex-start', gap: 12, paddingLeft: 4 }}>
                    <Button type="primary" icon={<LockOutlined />} onClick={runMac} size="large">
                      {t.common.calculate}
                    </Button>
                  </div>
                  {macError && <Card style={{ borderLeft: '4px solid #ff4d4f' }}><Text type="danger">{macError}</Text></Card>}
                  {macResult && resultCard('MAC', macResult, <Tag color="blue">ISO9797-1 M2 + TDES-CBC</Tag>)}
                </div>
              ),
            },
            {
              key: 'owf',
              label: 'OWF',
              children: (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  <div>
                    <FieldLabel label={`${t.as2805?.key || 'Key'}:`} current={cleanHexInput(owfKey).length} expected={[16, 32, 48, 64]} valid={isValidHex(cleanHexInput(owfKey))} extra={
                      <ExampleButton onClick={() => {
                        setOwfKey(examples.as2805.owfKey);
                        setOwfData(examples.as2805.owfData);
                      }} />
                    } />
                    <Input value={owfKey} onChange={e => setOwfKey(e.target.value)} style={{ fontFamily: 'JetBrains Mono, monospace' }} />
                  </div>
                  <div>
                    <FieldLabel label={`${t.as2805?.data || 'Data'}:`} current={cleanHexInput(owfData).length} valid={isValidHex(cleanHexInput(owfData))} />
                    <TextArea value={owfData} onChange={e => setOwfData(e.target.value)} autoSize={{ minRows: 6, maxRows: 16 }} style={{ fontFamily: 'JetBrains Mono, monospace' }} />
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'flex-start', gap: 12, paddingLeft: 4 }}>
                    <Button type="primary" icon={<LockOutlined />} onClick={runOwf} size="large">
                      {t.common.calculate}
                    </Button>
                  </div>
                  {owfError && <Card style={{ borderLeft: '4px solid #ff4d4f' }}><Text type="danger">{owfError}</Text></Card>}
                  {owfResult && resultCard('OWF', owfResult, <Tag color="blue">HMAC-SHA256</Tag>)}
                </div>
              ),
            },
          ]}
        />
      </Card>
    </div>
  );
};

export default AS2805Tool;
