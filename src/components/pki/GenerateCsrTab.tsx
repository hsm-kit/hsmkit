import { useState } from 'react';
import * as forge from 'node-forge';
import { Button, Input, Select, Spin, message, Typography } from 'antd';
import { CheckOutlined, ClearOutlined, CopyOutlined, LockOutlined } from '@ant-design/icons';
import { LengthIndicator } from '../common';
import { readRequestedNames, setRequestedNames } from '../../utils/csr';
import { KeyResultBlock } from './CertificateOutput';
import { useLanguage } from '../../hooks/useLanguage';
import { useTheme } from '../../hooks/useTheme';
import { getResultContainerStyle, getResultTextStyle, inputStyle, labelStyle } from './certificateToolStyles';

const { Text } = Typography;
const { TextArea } = Input;

export function GenerateCsrTab({ setError, copyToClipboard }: { setError: (error: string) => void; copyToClipboard: (text: string) => void }) {
  const { t, language } = useLanguage();
  const { isDark } = useTheme();
  // CSRs Tab 状态
  const [csrPrivateKey, setCsrPrivateKey] = useState('');
  const [csrVersion, setCsrVersion] = useState<number>(2);
  const [csrCountry, setCsrCountry] = useState('AU');
  const [csrState, setCsrState] = useState('Queensland');
  const [csrLocality, setCsrLocality] = useState('Brisbane');
  const [csrOrganization, setCsrOrganization] = useState('');
  const [csrUnit, setCsrUnit] = useState('');
  const [csrCommonName, setCsrCommonName] = useState('');
  const [csrEmail, setCsrEmail] = useState('');
  const [csrAltNames, setCsrAltNames] = useState('');
  const [csrPassPhrase, setCsrPassPhrase] = useState('');
  const [generatedCSR, setGeneratedCSR] = useState('');
  const [generatingCSR, setGeneratingCSR] = useState(false);

  // 生成 CSR
  const generateCSR = async () => {
    setGeneratingCSR(true);
    setError('');
    setGeneratedCSR('');

    try {
      if (!csrPrivateKey) {
        setError(t.sslCert?.errorPrivateKeyRequired || 'Private key is required');
        setGeneratingCSR(false);
        return;
      }
      if (!csrPassPhrase) {
        setError(t.sslCert?.errorPassPhraseRequired || 'Pass phrase is required');
        setGeneratingCSR(false);
        return;
      }
      if (!csrCommonName) {
        setError(t.sslCert?.errorCommonNameRequired || 'Common Name is required');
        setGeneratingCSR(false);
        return;
      }

      // 解密私钥
      let privateKey;
      try {
        privateKey = forge.pki.decryptRsaPrivateKey(csrPrivateKey, csrPassPhrase);
        if (!privateKey) {
          throw new Error('Invalid pass phrase or key format');
        }
      } catch {
        setError(t.sslCert?.errorInvalidPrivateKey || 'Invalid private key or pass phrase');
        setGeneratingCSR(false);
        return;
      }

      // 创建 CSR
      const csr = forge.pki.createCertificationRequest();
      csr.publicKey = forge.pki.rsa.setPublicKey(privateKey.n, privateKey.e);

      // 设置主体属性
      const attrs: forge.pki.CertificateField[] = [];
      if (csrCountry) attrs.push({ shortName: 'C', value: csrCountry });
      if (csrState) attrs.push({ shortName: 'ST', value: csrState });
      if (csrLocality) attrs.push({ shortName: 'L', value: csrLocality });
      if (csrOrganization) attrs.push({ shortName: 'O', value: csrOrganization });
      if (csrUnit) attrs.push({ shortName: 'OU', value: csrUnit });
      if (csrCommonName) attrs.push({ shortName: 'CN', value: csrCommonName });
      if (csrEmail) attrs.push({ shortName: 'E', value: csrEmail });

      csr.setSubject(attrs);
      setRequestedNames(csr, readRequestedNames(csrAltNames));

      // 签名 CSR
      csr.sign(privateKey, forge.md.sha256.create());

      // 转换为 PEM 格式
      const csrPem = forge.pki.certificationRequestToPem(csr);

      setGeneratedCSR(csrPem);
      message.success(t.sslCert?.csrGenerated || 'CSR generated successfully');
    } catch (err) {
      setError((t.sslCert?.errorCSRGen || 'CSR generation failed') + ': ' + (err instanceof Error ? err.message : 'Unknown error'));
    } finally {
      setGeneratingCSR(false);
    }
  };

  // 清除CSR tab
  const clearCSRTab = () => {
    setCsrPrivateKey('');
    setCsrVersion(2);
    setCsrCountry('AU');
    setCsrState('Queensland');
    setCsrLocality('Brisbane');
    setCsrOrganization('');
    setCsrUnit('');
    setCsrCommonName('');
    setCsrEmail('');
    setCsrAltNames('');
    setCsrPassPhrase('');
    setGeneratedCSR('');
    setError('');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Private Key */}
      <div>
        <div style={labelStyle}>
          <Text strong>{t.sslCert?.privateKey || 'Private Key'}:</Text>
          <LengthIndicator current={csrPrivateKey.length} />
        </div>
        <TextArea
          value={csrPrivateKey}
          onChange={e => setCsrPrivateKey(e.target.value)}
          placeholder={t.sslCert?.privateKeyPlaceholder || 'Paste encrypted PEM private key'}
          autoSize={{ minRows: 6, maxRows: 10 }}
          style={inputStyle}
        />
      </div>

      {/* Version */}
      <div>
        <Text strong style={{ display: 'block', marginBottom: 8 }}>
          {t.sslCert?.version || 'Version'}:
        </Text>
        <Select
          value={csrVersion}
          onChange={setCsrVersion}
          style={{ width: '100%' }}
          options={[
            { label: '1', value: 1 },
            { label: '2', value: 2 },
            { label: '3', value: 3 },
          ]}
        />
      </div>

      {/* Subject Information */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 16 }}>
        <div>
          <div style={labelStyle}>
            <Text strong>{t.sslCert?.country || 'Country Name'}:</Text>
            <LengthIndicator current={csrCountry.length} />
          </div>
          <Input value={csrCountry} onChange={e => setCsrCountry(e.target.value)} placeholder={t.sslCert?.countryPlaceholder || 'AU'} style={inputStyle} />
        </div>
        <div>
          <div style={labelStyle}>
            <Text strong>{t.sslCert?.state || 'State (Province)'}:</Text>
            <LengthIndicator current={csrState.length} />
          </div>
          <Input value={csrState} onChange={e => setCsrState(e.target.value)} placeholder={t.sslCert?.statePlaceholder || 'Queensland'} style={inputStyle} />
        </div>
        <div>
          <div style={labelStyle}>
            <Text strong>{t.sslCert?.locality || 'Locality Name'}:</Text>
            <LengthIndicator current={csrLocality.length} />
          </div>
          <Input value={csrLocality} onChange={e => setCsrLocality(e.target.value)} placeholder={t.sslCert?.localityPlaceholder || 'Brisbane'} style={inputStyle} />
        </div>
        <div>
          <div style={labelStyle}>
            <Text strong>{t.sslCert?.organization || 'Organization'}:</Text>
            <LengthIndicator current={csrOrganization.length} />
          </div>
          <Input value={csrOrganization} onChange={e => setCsrOrganization(e.target.value)} placeholder={t.sslCert?.organizationPlaceholder || 'My Company PTY'} style={inputStyle} />
        </div>
        <div>
          <div style={labelStyle}>
            <Text strong>{t.sslCert?.unit || 'Unit'}:</Text>
            <LengthIndicator current={csrUnit.length} />
          </div>
          <Input value={csrUnit} onChange={e => setCsrUnit(e.target.value)} placeholder={t.sslCert?.unitPlaceholder || 'DEV team'} style={inputStyle} />
        </div>
        <div>
          <div style={labelStyle}>
            <Text strong>{t.sslCert?.commonName || 'Common Name'}:</Text>
            <LengthIndicator current={csrCommonName.length} />
          </div>
          <Input value={csrCommonName} onChange={e => setCsrCommonName(e.target.value)} placeholder={t.sslCert?.commonNamePlaceholder || 'example.com'} style={inputStyle} />
        </div>
        <div>
          <div style={labelStyle}>
            <Text strong>{t.sslCert?.email || 'Email address'}:</Text>
            <LengthIndicator current={csrEmail.length} />
          </div>
          <Input value={csrEmail} onChange={e => setCsrEmail(e.target.value)} placeholder={t.sslCert?.emailPlaceholder || 'info@example.com'} style={inputStyle} />
        </div>
        <div>
          <div style={labelStyle}>
            <Text strong>{t.sslCert?.passPhrase || 'Pass phrase'}:</Text>
            <LengthIndicator current={csrPassPhrase.length} />
          </div>
          <Input.Password value={csrPassPhrase} onChange={e => setCsrPassPhrase(e.target.value)} placeholder={t.sslCert?.passPhraseInputPlaceholder || 'Private key password'} style={inputStyle} />
        </div>
      </div>

      <div>
        <label htmlFor="csr-alt-names">{language === 'zh' ? '使用者备用名称（SAN，可选）' : 'Subject alternative names (SAN, optional)'}</label>
        <TextArea id="csr-alt-names" aria-describedby="csr-alt-names-hint" value={csrAltNames} onChange={e => {
          setCsrAltNames(e.target.value);
          setGeneratedCSR('');
        }} placeholder={'example.com\nwww.example.com\n192.0.2.1\n2001:db8::1'} rows={3} style={inputStyle} />
        <Text id="csr-alt-names-hint" type="secondary">{language === 'zh'
          ? '支持 DNS、IPv4 和 IPv6。使用换行或逗号分隔，国际化域名请使用 Punycode。'
          : 'Separate DNS names, IPv4, or IPv6 addresses with commas or newlines. Use Punycode for international domain names.'}</Text>
      </div>

      {/* 操作按钮 */}
      <div style={{ display: 'flex', gap: 12 }}>
        <Button
          type="primary"
          icon={<LockOutlined />}
          onClick={generateCSR}
          loading={generatingCSR}
          size="large"
        >
          {t.sslCert?.generateCSR || 'Generate CSR'}
        </Button>
        <Button
          icon={<ClearOutlined />}
          onClick={clearCSRTab}
          danger
          size="large"
        >
          {t.common?.clear || 'Clear'}
        </Button>
      </div>

      {/* 加载状态 */}
      {generatingCSR && (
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
            {t.sslCert?.generatingCSR || 'Generating CSR...'}
          </Text>
        </div>
      )}

      {/* 生成的 CSR */}
      {!generatingCSR && generatedCSR && (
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
                {t.sslCert?.csrGenerated || 'Certificate Signing Request generated'}
              </Text>
            </div>
            <Button size="small" icon={<CopyOutlined />} onClick={() => copyToClipboard(generatedCSR)}>
              {language === 'zh' ? '复制 CSR' : 'Copy CSR'}
            </Button>
          </div>

          {/* 主体信息摘要 */}
          <div style={{
            ...getResultTextStyle(isDark),
            marginBottom: 16,
            padding: 12,
            fontSize: 13,
          }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontFamily: 'inherit', fontSize: 'inherit' }}>
              <tbody>
                {csrCountry && (
                  <tr>
                    <td style={{ padding: '4px 16px 4px 0', color: isDark ? '#8c8c8c' : '#666', whiteSpace: 'nowrap', width: '150px' }}>{t.sslCert?.country || 'Country Name'}:</td>
                    <td style={{ padding: '4px 0', color: isDark ? '#95de64' : '#237804' }}>{csrCountry}</td>
                  </tr>
                )}
                {csrState && (
                  <tr>
                    <td style={{ padding: '4px 16px 4px 0', color: isDark ? '#8c8c8c' : '#666', whiteSpace: 'nowrap' }}>{t.sslCert?.state || 'State (Province)'}:</td>
                    <td style={{ padding: '4px 0', color: isDark ? '#95de64' : '#237804' }}>{csrState}</td>
                  </tr>
                )}
                {csrLocality && (
                  <tr>
                    <td style={{ padding: '4px 16px 4px 0', color: isDark ? '#8c8c8c' : '#666', whiteSpace: 'nowrap' }}>{t.sslCert?.locality || 'Locality Name'}:</td>
                    <td style={{ padding: '4px 0', color: isDark ? '#95de64' : '#237804' }}>{csrLocality}</td>
                  </tr>
                )}
                {csrOrganization && (
                  <tr>
                    <td style={{ padding: '4px 16px 4px 0', color: isDark ? '#8c8c8c' : '#666', whiteSpace: 'nowrap' }}>{t.sslCert?.organization || 'Organization'}:</td>
                    <td style={{ padding: '4px 0', color: isDark ? '#95de64' : '#237804' }}>{csrOrganization}</td>
                  </tr>
                )}
                {csrUnit && (
                  <tr>
                    <td style={{ padding: '4px 16px 4px 0', color: isDark ? '#8c8c8c' : '#666', whiteSpace: 'nowrap' }}>{t.sslCert?.unit || 'Unit'}:</td>
                    <td style={{ padding: '4px 0', color: isDark ? '#95de64' : '#237804' }}>{csrUnit}</td>
                  </tr>
                )}
                {csrCommonName && (
                  <tr>
                    <td style={{ padding: '4px 16px 4px 0', color: isDark ? '#8c8c8c' : '#666', whiteSpace: 'nowrap' }}>{t.sslCert?.commonName || 'Common Name'}:</td>
                    <td style={{ padding: '4px 0', color: isDark ? '#95de64' : '#237804' }}>{csrCommonName}</td>
                  </tr>
                )}
                {csrEmail && (
                  <tr>
                    <td style={{ padding: '4px 16px 4px 0', color: isDark ? '#8c8c8c' : '#666', whiteSpace: 'nowrap' }}>{t.sslCert?.email || 'Email address'}:</td>
                    <td style={{ padding: '4px 0', color: isDark ? '#95de64' : '#237804' }}>{csrEmail}</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* 生成的 CSR */}
          <KeyResultBlock
            label={t.sslCert?.certificateSigningRequest || 'Certificate Signing Request'}
            value={generatedCSR}
            isDark={isDark}
            t={t}
            onCopy={() => copyToClipboard(generatedCSR)}
            color="green"
            style={{ marginTop: 12 }}
          />
        </div>
      )}
    </div>
  );
}
