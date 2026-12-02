import { useState } from 'react';
import * as forge from 'node-forge';
import { Alert, Button, Input, message, Typography } from 'antd';
import { CheckOutlined, ClearOutlined, SearchOutlined } from '@ant-design/icons';
import { LengthIndicator } from '../common';
import { checkCsrSignature, getRequestedNames } from '../../utils/csr';
import { CopyAllButton, KeyResultBlock } from './CertificateOutput';
import { useLanguage } from '../../hooks/useLanguage';
import { useTheme } from '../../hooks/useTheme';
import { getResultContainerStyle, getResultTextStyle, inputStyle, labelStyle } from './certificateToolStyles';

const { Text } = Typography;
const { TextArea } = Input;

export function ReadCsrTab({ setError, copyToClipboard }: { setError: (error: string) => void; copyToClipboard: (text: string) => void }) {
  const { t, language } = useLanguage();
  const { isDark } = useTheme();
  // Read CSR Tab 状态
  const [inputCSR, setInputCSR] = useState('');
  const [parsedCSRInfo, setParsedCSRInfo] = useState<{
    version: number;
    subject: Record<string, string>;
    subjectString: string;
    publicKey: string;
    publicKeyAlgorithm: string;
    keySize: number;
    modulus: string;
    exponent: string;
    signatureAlgorithm: string;
    altNames: string[];
    signatureStatus: ReturnType<typeof checkCsrSignature>;
  } | null>(null);

  const csrSignatureLabels = language === 'zh'
    ? { valid: '签名有效', invalid: '签名无效', unsupported: '当前不支持校验此签名算法' }
    : { valid: 'Signature valid', invalid: 'Signature invalid', unsupported: 'Signature algorithm unsupported' };

  // 解析 CSR
  const parseCSR = () => {
    setError('');
    setParsedCSRInfo(null);

    try {
      if (!inputCSR.trim()) {
        setError(t.sslCert?.errorCSRRequired || 'CSR is required');
        return;
      }

      const csr = forge.pki.certificationRequestFromPem(inputCSR);

      // 提取主体信息
      const subject: Record<string, string> = {};
      const subjectParts: string[] = [];
      csr.subject.attributes.forEach((attr) => {
        const name = attr.shortName || attr.name || 'Unknown';
        subject[name] = attr.value as string;
        subjectParts.push(`${name}=${attr.value}`);
      });

      // 提取公钥信息
      if (!csr.publicKey) {
        setError(t.sslCert?.errorCSRParse || 'Failed to parse CSR: no public key');
        return;
      }
      const publicKeyPem = forge.pki.publicKeyToPem(csr.publicKey);
      const rsaPublicKey = csr.publicKey as forge.pki.rsa.PublicKey;

      // 获取 modulus（十六进制格式，带冒号分隔）
      const modulusHex = rsaPublicKey.n.toString(16);
      const modulusFormatted = modulusHex.match(/.{1,2}/g)?.join(':') || modulusHex;

      // 获取 exponent
      const exponentDec = rsaPublicKey.e.toString(10);
      const exponentHex = rsaPublicKey.e.toString(16);

      // 获取 key size
      const keySize = rsaPublicKey.n.bitLength();

      // 获取签名算法 OID 并转换为名称
      const signatureOid = csr.signatureOid || '';
      const signatureAlgorithmMap: Record<string, string> = {
        '1.2.840.113549.1.1.4': 'md5WithRSAEncryption',
        '1.2.840.113549.1.1.5': 'sha1WithRSAEncryption',
        '1.2.840.113549.1.1.11': 'sha256WithRSAEncryption',
        '1.2.840.113549.1.1.12': 'sha384WithRSAEncryption',
        '1.2.840.113549.1.1.13': 'sha512WithRSAEncryption',
        '1.2.840.113549.1.1.10': 'RSASSA-PSS',
      };
      const signatureAlgorithm = signatureAlgorithmMap[signatureOid] || signatureOid || 'Unknown';

      const signatureStatus = checkCsrSignature(csr);
      setParsedCSRInfo({
        version: csr.version + 1,
        subject,
        subjectString: subjectParts.join(', '),
        publicKey: publicKeyPem,
        publicKeyAlgorithm: 'rsaEncryption',
        keySize,
        modulus: modulusFormatted,
        exponent: `${exponentDec} (0x${exponentHex})`,
        signatureAlgorithm,
        altNames: getRequestedNames(csr),
        signatureStatus,
      });

      if (signatureStatus === 'valid') message.success(t.sslCert?.csrParsed || 'CSR parsed successfully');
    } catch (err) {
      setError((t.sslCert?.errorCSRParse || 'CSR parsing failed') + ': ' + (err instanceof Error ? err.message : 'Unknown error'));
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Input CSR */}
      <div>
        <div style={labelStyle}>
          <Text strong>{t.sslCert?.inputCSR || 'Input CSR'}:</Text>
          <LengthIndicator current={inputCSR.length} />
        </div>
        <TextArea
          value={inputCSR}
            onChange={e => { setInputCSR(e.target.value); setParsedCSRInfo(null); setError(''); }}
          placeholder={t.sslCert?.csrPlaceholder || 'Paste PEM encoded CSR (-----BEGIN CERTIFICATE REQUEST-----)'}
          autoSize={{ minRows: 10, maxRows: 20 }}
          style={inputStyle}
        />
      </div>

      {/* 解析按钮 */}
      <div style={{ display: 'flex', gap: 12 }}>
        <Button
          type="primary"
          icon={<SearchOutlined />}
          onClick={parseCSR}
          size="large"
        >
          {t.sslCert?.parseCSR || 'Parse CSR'}
        </Button>
        <Button
          icon={<ClearOutlined />}
          onClick={() => { setInputCSR(''); setParsedCSRInfo(null); setError(''); }}
          danger
          size="large"
        >
          {t.common?.clear || 'Clear'}
        </Button>
      </div>

      {/* 解析结果 */}
      {parsedCSRInfo && (
        <div style={getResultContainerStyle(isDark)}>
          {/* 标题 */}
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
                {t.sslCert?.csrRead || 'Certificate Signing Request Read'}
              </Text>
            </div>
            <CopyAllButton
              isDark={isDark}
              t={t}
              onCopy={() => copyToClipboard(
                ` Certificate Signing Request Read\n ****************************************\n PEM Data:\n${inputCSR}\n\n Certificate Signing Request:\n Version: ${parsedCSRInfo.version} (0x${(parsedCSRInfo.version - 1).toString(16)})\n Subject: ${parsedCSRInfo.subjectString}\n Public Key Algorithm: ${parsedCSRInfo.publicKeyAlgorithm}\n RSA Public-Key: (${parsedCSRInfo.keySize} bit)\n Modulus:\n    ${parsedCSRInfo.modulus}\n Exponent: ${parsedCSRInfo.exponent}\n Signature Algorithm: ${parsedCSRInfo.signatureAlgorithm}\n ${csrSignatureLabels[parsedCSRInfo.signatureStatus]}\n SAN: ${parsedCSRInfo.altNames.join(', ') || '—'}`
              )}
            />
          </div>

          {/* PEM Data */}
          <KeyResultBlock
            label={t.sslCert?.pemData || 'PEM Data'}
            value={inputCSR}
            isDark={isDark}
            t={t}
            onCopy={() => copyToClipboard(inputCSR)}
            color="green"
          />

          {/* Certificate Signing Request 详细信息 */}
          <div style={{ marginTop: 16 }}>
            <Alert showIcon title={csrSignatureLabels[parsedCSRInfo.signatureStatus]} style={{ marginBottom: 12 }}
              type={({ valid: 'success', invalid: 'error', unsupported: 'warning' } as const)[parsedCSRInfo.signatureStatus]} />
            <Text strong style={{ color: isDark ? '#8c8c8c' : '#595959', fontSize: 13, display: 'block', marginBottom: 8 }}>
              {t.sslCert?.certificateSigningRequest || 'Certificate Signing Request'}:
            </Text>
            <div style={getResultTextStyle(isDark)}>
              <div style={{ marginBottom: 8 }}>
                <Text style={{ color: isDark ? '#8c8c8c' : '#666' }}>Version: </Text>
                <Text style={{ color: isDark ? '#95de64' : '#237804' }}>{parsedCSRInfo.version} (0x{(parsedCSRInfo.version - 1).toString(16)})</Text>
              </div>
              <div style={{ marginBottom: 8 }}>
                <Text style={{ color: isDark ? '#8c8c8c' : '#666' }}>Subject: </Text>
                <Text style={{ color: isDark ? '#95de64' : '#237804' }}>{parsedCSRInfo.subjectString}</Text>
              </div>
              <div style={{ marginBottom: 8 }}>
                <Text strong>{language === 'zh' ? '使用者备用名称（SAN）' : 'Subject alternative names (SAN)'}</Text>
                {parsedCSRInfo.altNames.length > 0
                  ? <ul style={{ paddingInlineStart: 20, marginBlock: 4, overflowWrap: 'anywhere' }}>
                    {parsedCSRInfo.altNames.map((name, index) => <li key={`${name}-${index}`}>{name}</li>)}
                  </ul>
                  : <Text type="secondary" style={{ display: 'block' }}>—</Text>}
              </div>
              <div style={{ marginBottom: 4 }}>
                <Text style={{ color: isDark ? '#8c8c8c' : '#666' }}>Subject Public Key Info:</Text>
              </div>
              <div style={{ marginLeft: 16, marginBottom: 4 }}>
                <Text style={{ color: isDark ? '#8c8c8c' : '#666' }}>Public Key Algorithm: </Text>
                <Text style={{ color: isDark ? '#95de64' : '#237804' }}>{parsedCSRInfo.publicKeyAlgorithm}</Text>
              </div>
              <div style={{ marginLeft: 24, marginBottom: 4 }}>
                <Text style={{ color: isDark ? '#8c8c8c' : '#666' }}>RSA Public-Key: </Text>
                <Text style={{ color: isDark ? '#95de64' : '#237804' }}>({parsedCSRInfo.keySize} bit)</Text>
              </div>
              <div style={{ marginLeft: 24, marginBottom: 4 }}>
                <Text style={{ color: isDark ? '#8c8c8c' : '#666' }}>Modulus:</Text>
                <pre style={{
                  margin: '4px 0 0 24px',
                  fontSize: 11,
                  color: isDark ? '#95de64' : '#237804',
                  whiteSpace: 'pre-wrap',
                  wordBreak: 'break-all',
                  lineHeight: 1.4
                }}>
                  {parsedCSRInfo.modulus}
                </pre>
              </div>
              <div style={{ marginLeft: 24, marginBottom: 8 }}>
                <Text style={{ color: isDark ? '#8c8c8c' : '#666' }}>Exponent: </Text>
                <Text style={{ color: isDark ? '#95de64' : '#237804' }}>{parsedCSRInfo.exponent}</Text>
              </div>
              <div>
                <Text style={{ color: isDark ? '#8c8c8c' : '#666' }}>Signature Algorithm: </Text>
                <Text style={{ color: isDark ? '#95de64' : '#237804' }}>{parsedCSRInfo.signatureAlgorithm}</Text>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
