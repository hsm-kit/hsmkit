import { useEffect, useRef, useState } from 'react';
import { Button, Input, Select, Spin, message, Typography } from 'antd';
import { CheckOutlined, ClearOutlined, LockOutlined } from '@ant-design/icons';
import { LengthIndicator } from '../common';
import { useLanguage } from '../../hooks/useLanguage';
import { useTheme } from '../../hooks/useTheme';
import type { CertificateKeyRequest, CertificateKeyResponse, CertificateKeyResult } from '../../utils/certificateKeys';
import { CopyAllButton, KeyResultBlock } from './CertificateOutput';
import { readMessage } from '../../utils/toolDiagnostic';
import { getResultContainerStyle, getResultTextStyle, inputStyle, labelStyle } from './certificateToolStyles';

const { Text } = Typography;

interface Props {
  setError: (error: string) => void;
  copyToClipboard: (text: string) => void;
}

export function CertificateKeysTab({ setError, copyToClipboard }: Props) {
  const { t } = useLanguage();
  const { isDark } = useTheme();
  const [publicExponent, setPublicExponent] = useState('010001');
  const [keyLength, setKeyLength] = useState(2048);
  const [keysPassPhrase, setKeysPassPhrase] = useState('');
  const [generatedKeys, setGeneratedKeys] = useState<CertificateKeyResult>();
  const [generatingKeys, setGeneratingKeys] = useState(false);
  const workerRef = useRef<Worker | null>(null);

  useEffect(() => () => {
    workerRef.current?.terminate();
    workerRef.current = null;
  }, []);

  function generateKeyPair() {
    if (workerRef.current) return;
    setError('');
    setGeneratedKeys(undefined);
    if (!keysPassPhrase) {
      setError(t.sslCert?.errorPassPhraseRequired || 'Pass phrase is required');
      return;
    }
    const hex = publicExponent.trim();
    const exponent = /^(?:0x)?[a-f\d]+$/i.test(hex) ? parseInt(hex, 16) : NaN;
    if (!Number.isInteger(exponent) || exponent < 3 || exponent > 0xffffffff || exponent % 2 === 0) {
      setError(t.certificate.invalidExponent);
      return;
    }
    const finish = () => {
      workerRef.current?.terminate();
      workerRef.current = null;
      setGeneratingKeys(false);
    };
    const fail = (detail?: string) => {
      finish();
      setError(detail ? `${t.sslCert.errorKeyGen} · ${detail}` : t.sslCert.errorKeyGen);
    };
    try {
      const worker = new Worker(new URL('../../utils/certificateKeys.worker.ts', import.meta.url), { type: 'module' });
      workerRef.current = worker;
      setGeneratingKeys(true);
      worker.onmessage = ({ data }: MessageEvent<CertificateKeyResponse>) => {
        if (workerRef.current !== worker) return;
        if ('error' in data) {
          fail(readMessage(t.certificateErrors, data.error));
          return;
        }
        finish();
        setGeneratedKeys(data.result);
        message.success(t.sslCert?.keyGenerated || 'Key pair generated successfully');
      };
      worker.onerror = () => {
        if (workerRef.current === worker) fail(t.certificate.workerFailed);
      };
      worker.postMessage({ bits: keyLength, exponent, passPhrase: keysPassPhrase } satisfies CertificateKeyRequest);
    } catch {
      fail(t.certificate.workerFailed);
    }
  }

  function clearKeysTab() {
    workerRef.current?.terminate();
    workerRef.current = null;
    setGeneratingKeys(false);
    setPublicExponent('010001');
    setKeyLength(2048);
    setKeysPassPhrase('');
    setGeneratedKeys(undefined);
    setError('');
  }

  const exponentBytes = publicExponent.replace(/[^0-9a-f]/gi, '').length / 2;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Public Exponent */}
      <div>
        <div style={labelStyle}>
          <Text strong>{t.sslCert?.publicExponent || 'Public Exp.(e)'}:</Text>
          <LengthIndicator current={exponentBytes} />
        </div>
        <Input
          aria-label={t.sslCert?.publicExponent || 'Public exponent'}
          value={publicExponent}
          onChange={e => setPublicExponent(e.target.value)}
          placeholder={t.sslCert?.publicExponentPlaceholder || '010001'}
          style={inputStyle}
        />
      </div>

      {/* Key Length */}
      <div>
        <Text strong style={{ display: 'block', marginBottom: 8 }}>
          {t.sslCert?.keyLength || 'Key Length'}:
        </Text>
        <Select
          aria-label={t.sslCert?.keyLength || 'Key length'}
          value={keyLength}
          onChange={setKeyLength}
          style={{ width: '100%' }}
          options={[
            { label: '1024', value: 1024 },
            { label: '2048', value: 2048 },
            { label: '3072', value: 3072 },
            { label: '4096', value: 4096 },
          ]}
        />
      </div>

      {/* Pass Phrase */}
      <div>
        <div style={labelStyle}>
          <Text strong>{t.sslCert?.passPhrase || 'Pass phrase'}:</Text>
          <LengthIndicator current={keysPassPhrase.length} />
        </div>
        <Input.Password
          aria-label={t.sslCert?.passPhrase || 'Pass phrase'}
          value={keysPassPhrase}
          onChange={e => setKeysPassPhrase(e.target.value)}
          placeholder={t.sslCert?.passPhrasePlaceholder || 'Enter pass phrase to encrypt private key'}
          style={inputStyle}
        />
      </div>

      {/* 操作按钮 */}
      <div style={{ display: 'flex', gap: 12 }}>
        <Button
          type="primary"
          icon={<LockOutlined />}
          onClick={generateKeyPair}
          loading={generatingKeys}
          size="large"
        >
          {t.sslCert?.generateKeys || 'Generate Keys'}
        </Button>
        <Button
          icon={<ClearOutlined />}
          onClick={clearKeysTab}
          danger
          size="large"
        >
          {t.common?.clear || 'Clear'}
        </Button>
      </div>

      {/* 加载状态 */}
      {generatingKeys && (
        <div style={{
          ...getResultContainerStyle(isDark),
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 48,
          gap: 16
        }}>
          <Spin size="large" />
          <Text style={{ color: isDark ? '#95de64' : '#389e0d' }}>
            {t.sslCert?.generating || 'Generating RSA key pair...'}
          </Text>
        </div>
      )}

      {/* 生成的密钥对 */}
      {generatedKeys && (
        <div style={getResultContainerStyle(isDark)}>
          {/* 标题栏 */}
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 16,
            paddingBottom: 12,
            borderBottom: isDark ? '1px solid #3c5a24' : '1px solid #b7eb8f'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <CheckOutlined style={{ color: isDark ? '#52c41a' : '#389e0d', fontSize: 18 }} />
              <Text strong style={{ color: isDark ? '#52c41a' : '#389e0d', fontSize: 16 }}>
                {t.sslCert?.keyGenerated || 'Key pair generated successfully'}
              </Text>
            </div>
            <CopyAllButton
              isDark={isDark}
              t={t}
              onCopy={() => copyToClipboard(
                ` Private Key generated\n ****************************************\n Key length:\t\t${generatedKeys.bits}\n Public Exponent:\t${generatedKeys.exponent}\n ----------------------------------------\n${generatedKeys.privatePem}\n${generatedKeys.publicPem}`
              )}
            />
          </div>

          {/* 密钥信息摘要 */}
          <div style={{
            ...getResultTextStyle(isDark),
            marginBottom: 16,
            padding: 12,
            fontSize: 13,
          }}>
            <div style={{ display: 'flex', gap: 32 }}>
              <div>
                <Text type="secondary" style={{ fontSize: 12 }}>{t.sslCert?.keyLength || 'Key Length'}:</Text>
                <Text strong style={{ marginLeft: 8, color: isDark ? '#95de64' : '#237804' }}>{generatedKeys.bits} bits</Text>
              </div>
              <div>
                <Text type="secondary" style={{ fontSize: 12 }}>{t.sslCert?.publicExponent || 'Public Exponent'}:</Text>
                <Text strong style={{ marginLeft: 8, color: isDark ? '#95de64' : '#237804' }}>{generatedKeys.exponent}</Text>
              </div>
            </div>
          </div>

          {/* 私钥 */}
          <KeyResultBlock
            label={t.sslCert?.privateKey || 'Private Key'}
            value={generatedKeys.privatePem}
            isDark={isDark}
            t={t}
            onCopy={() => copyToClipboard(generatedKeys.privatePem)}
            color="green"
          />

          {/* 公钥 */}
          <KeyResultBlock
            label={t.sslCert?.publicKey || 'Public Key'}
            value={generatedKeys.publicPem}
            isDark={isDark}
            t={t}
            onCopy={() => copyToClipboard(generatedKeys.publicPem)}
            color="blue"
            style={{ marginTop: 12 }}
          />
        </div>
      )}
    </div>
  );
}
