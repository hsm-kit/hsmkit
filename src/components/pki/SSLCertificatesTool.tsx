import React, { useState } from 'react';
import { Card, Button, Tabs, message, Divider, Typography, Input, Select, InputNumber, Alert, Spin } from 'antd';
import { KeyOutlined, FileTextOutlined, SafetyCertificateOutlined, ClearOutlined, SearchOutlined, CheckOutlined } from '@ant-design/icons';
import { CollapsibleInfo, LengthIndicator } from '../common';
import { useLanguage } from '../../hooks/useLanguage';
import { useTheme } from '../../hooks/useTheme';
import * as forge from 'node-forge';
import { CertificateChainTool, CertificateSummaries } from './CertificateChainTool';
import { readCertificateBundle } from '../../utils/certificateChain';
import { CertificateKeysTab } from './CertificateKeysTab';
import { GenerateCsrTab } from './GenerateCsrTab';
import { ReadCsrTab } from './ReadCsrTab';
import { CopyAllButton, KeyResultBlock } from './CertificateOutput';
import { getResultContainerStyle, getResultTextStyle, inputStyle, labelStyle } from './certificateToolStyles';

const { Title, Text } = Typography;
const { TextArea } = Input;

const SSLCertificatesTool: React.FC = () => {
  const { t } = useLanguage();
  const { isDark } = useTheme();
  
  // Self-signed Certificate Tab 状态
  const [certPrivateKey, setCertPrivateKey] = useState('');
  const [certVersion, setCertVersion] = useState<number>(3);
  const [certValidityBefore, setCertValidityBefore] = useState<number>(0);
  const [certValidityAfter, setCertValidityAfter] = useState<number>(365);
  const [certSerialNumber, setCertSerialNumber] = useState('42');
  const [certCountry, setCertCountry] = useState('AU');
  const [certState, setCertState] = useState('Queensland');
  const [certLocality, setCertLocality] = useState('Brisbane');
  const [certOrganization, setCertOrganization] = useState('');
  const [certUnit, setCertUnit] = useState('');
  const [certCommonName, setCertCommonName] = useState('');
  const [certEmail, setCertEmail] = useState('');
  const [certPassPhrase, setCertPassPhrase] = useState('');
  const [generatedCert, setGeneratedCert] = useState('');
  const [generatingCert, setGeneratingCert] = useState(false);
  
  // Read Certificate Tab 状态
  const [inputCert, setInputCert] = useState('');
  const [parsedBundle, setParsedBundle] = useState<ReturnType<typeof readCertificateBundle>>([]);
  const [parsedCertInfo, setParsedCertInfo] = useState<{
    version: number;
    serialNumber: string;
    serialNumberHex: string;
    signatureAlgorithm: string;
    issuer: Record<string, string>;
    issuerString: string;
    subject: Record<string, string>;
    subjectString: string;
    validFrom: string;
    validTo: string;
    publicKeyAlgorithm: string;
    keySize: number;
    modulus: string;
    exponent: string;
    publicKey: string;
    extensions: Array<{
      name: string;
      value: string;
      critical?: boolean;
    }>;
    signature: string;
  } | null>(null);
  
  const [error, setError] = useState('');

  // 生成自签名证书
  const generateSelfSignedCert = async () => {
    setGeneratingCert(true);
    setError('');
    setGeneratedCert('');
    
    try {
      if (!certPrivateKey) {
        setError(t.sslCert?.errorPrivateKeyRequired || 'Private key is required');
        setGeneratingCert(false);
        return;
      }
      if (!certPassPhrase) {
        setError(t.sslCert?.errorPassPhraseRequired || 'Pass phrase is required');
        setGeneratingCert(false);
        return;
      }
      if (!certCommonName) {
        setError(t.sslCert?.errorCommonNameRequired || 'Common Name is required');
        setGeneratingCert(false);
        return;
      }

      // 解密私钥
      let privateKey;
      try {
        privateKey = forge.pki.decryptRsaPrivateKey(certPrivateKey, certPassPhrase);
        if (!privateKey) {
          throw new Error('Invalid pass phrase or key format');
        }
      } catch {
        setError(t.sslCert?.errorInvalidPrivateKey || 'Invalid private key or pass phrase');
        setGeneratingCert(false);
        return;
      }

      // 创建证书
      const cert = forge.pki.createCertificate();
      cert.publicKey = forge.pki.rsa.setPublicKey(privateKey.n, privateKey.e);
      cert.serialNumber = certSerialNumber;
      
      // 设置有效期
      const now = new Date();
      const notBefore = new Date(now);
      notBefore.setDate(notBefore.getDate() - certValidityBefore);
      const notAfter = new Date(now);
      notAfter.setDate(notAfter.getDate() + certValidityAfter);
      
      cert.validity.notBefore = notBefore;
      cert.validity.notAfter = notAfter;
      
      // 设置主体和颁发者属性（自签名，所以相同）
      const attrs: forge.pki.CertificateField[] = [];
      if (certCountry) attrs.push({ shortName: 'C', value: certCountry });
      if (certState) attrs.push({ shortName: 'ST', value: certState });
      if (certLocality) attrs.push({ shortName: 'L', value: certLocality });
      if (certOrganization) attrs.push({ shortName: 'O', value: certOrganization });
      if (certUnit) attrs.push({ shortName: 'OU', value: certUnit });
      if (certCommonName) attrs.push({ shortName: 'CN', value: certCommonName });
      if (certEmail) attrs.push({ shortName: 'E', value: certEmail });
      
      cert.setSubject(attrs);
      cert.setIssuer(attrs);
      
      // 添加扩展
      cert.setExtensions([
        {
          name: 'basicConstraints',
          cA: true
        },
        {
          name: 'keyUsage',
          keyCertSign: true,
          digitalSignature: true,
          keyEncipherment: true
        },
        {
          name: 'subjectAltName',
          altNames: [
            { type: 2, value: certCommonName } // DNS name
          ]
        }
      ]);
      
      // 签名证书
      cert.sign(privateKey, forge.md.sha256.create());
      
      // 转换为 PEM 格式
      const certPem = forge.pki.certificateToPem(cert);
      
      setGeneratedCert(certPem);
      message.success(t.sslCert?.certGenerated || 'Certificate generated successfully');
    } catch (err) {
      setError((t.sslCert?.errorCertGen || 'Certificate generation failed') + ': ' + (err instanceof Error ? err.message : 'Unknown error'));
    } finally {
      setGeneratingCert(false);
    }
  };

  // 解析证书
  const parseCertificate = () => {
    setError('');
    setParsedCertInfo(null);
    setParsedBundle([]);
    
    try {
      if (!inputCert.trim()) {
        setError(t.sslCert?.errorCertRequired || 'Certificate is required');
        return;
      }

      const bundle = readCertificateBundle(inputCert);
      if (bundle.length !== 1 || bundle[0].key.oid !== '1.2.840.113549.1.1.1') {
        setParsedBundle(bundle);
        return;
      }
      const cert = forge.pki.certificateFromPem(inputCert);
      
      // 提取主体信息
      const subject: Record<string, string> = {};
      const subjectParts: string[] = [];
      cert.subject.attributes.forEach((attr) => {
        const name = attr.shortName || attr.name || 'Unknown';
        subject[name] = attr.value as string;
        subjectParts.push(`${name}=${attr.value}`);
      });
      
      // 提取颁发者信息
      const issuer: Record<string, string> = {};
      const issuerParts: string[] = [];
      cert.issuer.attributes.forEach((attr) => {
        const name = attr.shortName || attr.name || 'Unknown';
        issuer[name] = attr.value as string;
        issuerParts.push(`${name}=${attr.value}`);
      });
      
      // 提取公钥信息
      if (!cert.publicKey) {
        setError(t.sslCert?.errorCertParse || 'Failed to parse certificate: no public key');
        return;
      }
      const publicKeyPem = forge.pki.publicKeyToPem(cert.publicKey);
      const rsaPublicKey = cert.publicKey as forge.pki.rsa.PublicKey;
      
      // 获取 modulus（十六进制格式，带冒号分隔，每行格式化）
      const modulusHex = rsaPublicKey.n.toString(16);
      // 确保偶数长度
      const paddedModulus = modulusHex.length % 2 === 0 ? modulusHex : '0' + modulusHex;
      const modulusPairs = paddedModulus.match(/.{1,2}/g) || [];
      // 格式化为每行20字节，带缩进
      const modulusLines: string[] = [];
      for (let i = 0; i < modulusPairs.length; i += 15) {
        modulusLines.push(modulusPairs.slice(i, i + 15).join(':'));
      }
      const modulusFormatted = modulusLines.join('\n                    ');
      
      // 获取 exponent
      const exponentDec = rsaPublicKey.e.toString(10);
      const exponentHex = rsaPublicKey.e.toString(16);
      
      // 获取 key size
      const keySize = rsaPublicKey.n.bitLength();
      
      // 获取签名算法 OID 并转换为名称
      const signatureOid = (cert as unknown as { signatureOid: string }).signatureOid || '';
      const signatureAlgorithmMap: Record<string, string> = {
        '1.2.840.113549.1.1.4': 'md5WithRSAEncryption',
        '1.2.840.113549.1.1.5': 'sha1WithRSAEncryption',
        '1.2.840.113549.1.1.11': 'sha256WithRSAEncryption',
        '1.2.840.113549.1.1.12': 'sha384WithRSAEncryption',
        '1.2.840.113549.1.1.13': 'sha512WithRSAEncryption',
        '1.2.840.113549.1.1.14': 'sha224WithRSAEncryption',
        '1.2.840.10045.4.1': 'ecdsa-with-SHA1',
        '1.2.840.10045.4.3.2': 'ecdsa-with-SHA256',
        '1.2.840.10045.4.3.3': 'ecdsa-with-SHA384',
        '1.2.840.10045.4.3.4': 'ecdsa-with-SHA512',
      };
      const signatureAlgorithm = signatureAlgorithmMap[signatureOid] || signatureOid || 'Unknown';
      
      // 提取扩展信息（详细）
      const extensions: Array<{ name: string; value: string; critical?: boolean }> = [];
      if (cert.extensions) {
        cert.extensions.forEach((ext: forge.pki.Certificate['extensions'][number]) => {
          const extName = ext.name || ext.id || 'Unknown extension';
          let extValue = '';
          
          // 根据扩展类型提取值
          if (ext.name === 'subjectAltName' && (ext as { altNames?: Array<{ type: number; value: string }> }).altNames) {
            const altNames = (ext as { altNames: Array<{ type: number; value: string }> }).altNames;
            const altNameParts: string[] = [];
            altNames.forEach(an => {
              if (an.type === 2) { // DNS
                altNameParts.push(`DNS:${an.value}`);
              } else if (an.type === 7) { // IP
                altNameParts.push(`IP:${an.value}`);
              } else if (an.type === 1) { // Email
                altNameParts.push(`email:${an.value}`);
              } else if (an.type === 6) { // URI
                altNameParts.push(`URI:${an.value}`);
              } else {
                altNameParts.push(an.value);
              }
            });
            extValue = altNameParts.join(', ');
          } else if (ext.name === 'basicConstraints') {
            const bc = ext as { cA?: boolean; pathLenConstraint?: number };
            extValue = `CA:${bc.cA ? 'TRUE' : 'FALSE'}`;
            if (bc.pathLenConstraint !== undefined) {
              extValue += `, pathlen:${bc.pathLenConstraint}`;
            }
          } else if (ext.name === 'keyUsage') {
            const ku = ext as { 
              digitalSignature?: boolean;
              nonRepudiation?: boolean;
              keyEncipherment?: boolean;
              dataEncipherment?: boolean;
              keyAgreement?: boolean;
              keyCertSign?: boolean;
              cRLSign?: boolean;
              encipherOnly?: boolean;
              decipherOnly?: boolean;
            };
            const usages: string[] = [];
            if (ku.digitalSignature) usages.push('Digital Signature');
            if (ku.nonRepudiation) usages.push('Non Repudiation');
            if (ku.keyEncipherment) usages.push('Key Encipherment');
            if (ku.dataEncipherment) usages.push('Data Encipherment');
            if (ku.keyAgreement) usages.push('Key Agreement');
            if (ku.keyCertSign) usages.push('Certificate Sign');
            if (ku.cRLSign) usages.push('CRL Sign');
            if (ku.encipherOnly) usages.push('Encipher Only');
            if (ku.decipherOnly) usages.push('Decipher Only');
            extValue = usages.join(', ');
          } else if (ext.name === 'extKeyUsage') {
            const eku = ext as {
              serverAuth?: boolean;
              clientAuth?: boolean;
              codeSigning?: boolean;
              emailProtection?: boolean;
              timeStamping?: boolean;
            };
            const usages: string[] = [];
            if (eku.serverAuth) usages.push('TLS Web Server Authentication');
            if (eku.clientAuth) usages.push('TLS Web Client Authentication');
            if (eku.codeSigning) usages.push('Code Signing');
            if (eku.emailProtection) usages.push('E-mail Protection');
            if (eku.timeStamping) usages.push('Time Stamping');
            extValue = usages.join(', ');
          } else if (ext.name === 'nsCertType') {
            const nsType = ext as {
              client?: boolean;
              server?: boolean;
              email?: boolean;
              objsign?: boolean;
              sslCA?: boolean;
              emailCA?: boolean;
              objCA?: boolean;
            };
            const types: string[] = [];
            if (nsType.client) types.push('SSL Client');
            if (nsType.server) types.push('SSL Server');
            if (nsType.email) types.push('S/MIME');
            if (nsType.objsign) types.push('Object Signing');
            if (nsType.sslCA) types.push('SSL CA');
            if (nsType.emailCA) types.push('S/MIME CA');
            if (nsType.objCA) types.push('Object Signing CA');
            extValue = types.join(', ');
          } else if (ext.name === 'subjectKeyIdentifier') {
            // Subject Key Identifier - 二进制数据转换为十六进制
            const ski = ext as { subjectKeyIdentifier?: string; value?: string };
            const skiValue = ski.subjectKeyIdentifier || ski.value;
            if (skiValue) {
              // 检查是否已经是十六进制字符串（只包含hex字符）
              const isHexString = /^[0-9a-fA-F]+$/.test(skiValue);
              let hexStr: string;
              if (isHexString) {
                hexStr = skiValue;
              } else {
                // 二进制数据，需要转换
                hexStr = forge.util.bytesToHex(skiValue);
              }
              extValue = hexStr.match(/.{1,2}/g)?.join(':').toUpperCase() || hexStr;
            }
          } else if (ext.name === 'authorityKeyIdentifier') {
            // Authority Key Identifier - 二进制数据转换为十六进制
            const aki = ext as { 
              keyIdentifier?: string;
              authorityCertIssuer?: Array<{ type: number; value: string }>;
              serialNumber?: string;
              value?: string;
            };
            const parts: string[] = [];
            // keyIdentifier 可能存储在 keyIdentifier 属性或需要从 value 解析
            const keyId = aki.keyIdentifier;
            if (keyId) {
              // 检查是否已经是十六进制字符串
              const isHexString = /^[0-9a-fA-F]+$/.test(keyId);
              let hexStr: string;
              if (isHexString) {
                hexStr = keyId;
              } else {
                hexStr = forge.util.bytesToHex(keyId);
              }
              parts.push('keyid:' + (hexStr.match(/.{1,2}/g)?.join(':').toUpperCase() || hexStr));
            } else if (aki.value) {
              // 尝试从 value 属性解析（可能是 ASN.1 编码）
              try {
                // value 可能是原始的二进制 KeyIdentifier
                const isHexString = /^[0-9a-fA-F]+$/.test(aki.value);
                let hexStr: string;
                if (isHexString) {
                  hexStr = aki.value;
                } else {
                  hexStr = forge.util.bytesToHex(aki.value);
                }
                // 跳过 ASN.1 tag 和 length（通常前4个字符是 tag+length）
                // 对于 OCTET STRING [0]，tag 是 80，后面是长度
                if (hexStr.startsWith('80')) {
                  // 跳过 tag (80) 和 length byte
                  const lenByte = parseInt(hexStr.substring(2, 4), 16);
                  if (lenByte < 128) {
                    hexStr = hexStr.substring(4);
                  } else {
                    // 长格式长度
                    const lenBytes = lenByte - 128;
                    hexStr = hexStr.substring(4 + lenBytes * 2);
                  }
                }
                parts.push('keyid:' + (hexStr.match(/.{1,2}/g)?.join(':').toUpperCase() || hexStr));
              } catch {
                // 解析失败，直接显示原始值
                const hexStr = forge.util.bytesToHex(aki.value);
                parts.push('keyid:' + (hexStr.match(/.{1,2}/g)?.join(':').toUpperCase() || hexStr));
              }
            }
            if (aki.authorityCertIssuer && aki.authorityCertIssuer.length > 0) {
              const issuerParts = aki.authorityCertIssuer.map(iss => {
                if (iss.type === 4) { // directoryName
                  return `DirName:${iss.value}`;
                }
                return iss.value;
              });
              parts.push(issuerParts.join(', '));
            }
            if (aki.serialNumber) {
              parts.push('serial:' + aki.serialNumber);
            }
            extValue = parts.join('\n');
          } else if (ext.name === 'certificatePolicies') {
            // Certificate Policies
            const cp = ext as { certificatePolicies?: Array<{ policyIdentifier: string }> };
            if (cp.certificatePolicies) {
              extValue = cp.certificatePolicies.map(p => `Policy: ${p.policyIdentifier}`).join(', ');
            }
          } else if (ext.name === 'cRLDistributionPoints') {
            // CRL Distribution Points
            const cdp = ext as { 
              cRLDistributionPoints?: Array<{ 
                fullName?: Array<{ type: number; value: string }>;
              }>;
            };
            if (cdp.cRLDistributionPoints) {
              const points: string[] = [];
              cdp.cRLDistributionPoints.forEach(dp => {
                if (dp.fullName) {
                  dp.fullName.forEach(fn => {
                    if (fn.type === 6) { // URI
                      points.push(`URI:${fn.value}`);
                    } else {
                      points.push(fn.value);
                    }
                  });
                }
              });
              extValue = points.join(', ');
            }
          } else if (ext.name === 'authorityInfoAccess') {
            // Authority Information Access
            const aia = ext as {
              accessDescriptions?: Array<{
                accessMethod: string;
                accessLocation: { type: number; value: string };
              }>;
            };
            if (aia.accessDescriptions) {
              const descs: string[] = [];
              aia.accessDescriptions.forEach(desc => {
                const methodName = desc.accessMethod === '1.3.6.1.5.5.7.48.1' ? 'OCSP' :
                                   desc.accessMethod === '1.3.6.1.5.5.7.48.2' ? 'CA Issuers' :
                                   desc.accessMethod;
                const locType = desc.accessLocation.type === 6 ? 'URI' : 'other';
                descs.push(`${methodName} - ${locType}:${desc.accessLocation.value}`);
              });
              extValue = descs.join(', ');
            }
          } else if ((ext as { value?: string }).value) {
            // 其他扩展，尝试将二进制数据转换为十六进制
            const rawValue = (ext as { value: string }).value;
            // 检查是否为可打印字符串
            const isPrintable = /^[\x20-\x7E\r\n\t]*$/.test(rawValue);
            if (isPrintable && rawValue.length > 0) {
              extValue = rawValue;
            } else if (rawValue.length > 0) {
              // 非可打印字符，转换为十六进制
              const hexStr = forge.util.bytesToHex(rawValue);
              extValue = hexStr.match(/.{1,2}/g)?.join(':').toUpperCase() || hexStr;
            }
          }
          
          extensions.push({
            name: extName,
            value: extValue,
            critical: (ext as { critical?: boolean }).critical
          });
        });
      }
      
      // 提取签名值
      const signatureHex = (cert as unknown as { signature: string }).signature;
      let signatureFormatted = '';
      if (signatureHex) {
        // 将签名转换为十六进制字符串
        const sigBytes = forge.util.bytesToHex(signatureHex);
        const sigPairs = sigBytes.match(/.{1,2}/g) || [];
        const sigLines: string[] = [];
        for (let i = 0; i < sigPairs.length; i += 18) {
          sigLines.push(sigPairs.slice(i, i + 18).join(':'));
        }
        signatureFormatted = sigLines.join('\n         ');
      }
      
      // 格式化日期为 GMT 格式
      const formatDate = (date: Date): string => {
        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        const month = months[date.getUTCMonth()];
        const day = date.getUTCDate().toString().padStart(2, ' ');
        const hours = date.getUTCHours().toString().padStart(2, '0');
        const minutes = date.getUTCMinutes().toString().padStart(2, '0');
        const seconds = date.getUTCSeconds().toString().padStart(2, '0');
        const year = date.getUTCFullYear();
        return `${month} ${day} ${hours}:${minutes}:${seconds} ${year} GMT`;
      };
      
      // 处理序列号（可能很长）
      const serialNumber = cert.serialNumber;
      const serialNumberDec = parseInt(serialNumber, 16);
      const serialNumberDisplay = isNaN(serialNumberDec) || serialNumber.length > 8 
        ? serialNumber 
        : `${serialNumberDec} (0x${serialNumber.toLowerCase()})`;
      
      setParsedCertInfo({
        version: (cert as unknown as { version: number }).version + 1,
        serialNumber: serialNumberDisplay,
        serialNumberHex: serialNumber,
        signatureAlgorithm,
        issuer,
        issuerString: issuerParts.join(', '),
        subject,
        subjectString: subjectParts.join(', '),
        validFrom: formatDate(cert.validity.notBefore),
        validTo: formatDate(cert.validity.notAfter),
        publicKeyAlgorithm: 'rsaEncryption',
        keySize,
        modulus: modulusFormatted,
        exponent: `${exponentDec} (0x${exponentHex})`,
        publicKey: publicKeyPem,
        extensions,
        signature: signatureFormatted
      });
      
      message.success(t.sslCert?.certParsed || 'Certificate parsed successfully');
    } catch (err) {
      setError((t.sslCert?.errorCertParse || 'Certificate parsing failed') + ': ' + (err instanceof Error ? err.message : 'Unknown error'));
    }
  };

  // 复制到剪贴板
  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      message.success(t.common?.copied || 'Copied to clipboard!');
    } catch {
      message.error(t.common?.copyFailed || 'Failed to copy');
    }
  };

  // Tab 内容
  const tabItems = [
    {
      key: 'keys',
      label: <span><KeyOutlined /> {t.sslCert?.tabKeys || 'Keys'}</span>,
      children: <CertificateKeysTab setError={setError} copyToClipboard={copyToClipboard} />,
    },
    {
      key: 'csrs',
      label: <span><FileTextOutlined /> {t.sslCert?.tabCSRs || 'CSRs'}</span>,
      children: <GenerateCsrTab setError={setError} copyToClipboard={copyToClipboard} />,
    },
    {
      key: 'readcsr',
      label: <span><SearchOutlined /> {t.sslCert?.tabReadCSR || 'Read CSR'}</span>,
      children: <ReadCsrTab setError={setError} copyToClipboard={copyToClipboard} />,
    },
    {
      key: 'selfsigned',
      label: <span><SafetyCertificateOutlined /> {t.sslCert?.tabSelfSigned || 'Self-signed Certificates'}</span>,
      children: (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Private Key */}
          <div>
            <div style={labelStyle}>
              <Text strong>{t.sslCert?.privateKey || 'Private Key'}:</Text>
              <LengthIndicator current={certPrivateKey.length} />
            </div>
            <TextArea
              value={certPrivateKey}
              onChange={e => setCertPrivateKey(e.target.value)}
              placeholder={t.sslCert?.privateKeyPlaceholder || 'Paste encrypted PEM private key'}
              autoSize={{ minRows: 6, maxRows: 10 }}
              style={inputStyle}
            />
          </div>

          {/* Certificate Options */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 16 }}>
            <div>
              <Text strong style={{ display: 'block', marginBottom: 8 }}>
                {t.sslCert?.version || 'Version'}:
              </Text>
              <Select
                value={certVersion}
                onChange={setCertVersion}
                style={{ width: '100%' }}
                options={[
                  { label: '1', value: 1 },
                  { label: '2', value: 2 },
                  { label: '3', value: 3 },
                ]}
              />
            </div>
            <div>
              <Text strong style={{ display: 'block', marginBottom: 8 }}>
                {t.sslCert?.validityBefore || 'Validity Before'} ({t.sslCert?.days || 'days'}):
              </Text>
              <InputNumber
                value={certValidityBefore}
                onChange={v => setCertValidityBefore(v || 0)}
                min={0}
                style={{ width: '100%' }}
              />
            </div>
            <div>
              <Text strong style={{ display: 'block', marginBottom: 8 }}>
                {t.sslCert?.validityAfter || 'Validity After'} ({t.sslCert?.days || 'days'}):
              </Text>
              <InputNumber
                value={certValidityAfter}
                onChange={v => setCertValidityAfter(v || 365)}
                min={1}
                style={{ width: '100%' }}
              />
            </div>
            <div>
              <div style={labelStyle}>
                <Text strong>{t.sslCert?.serialNumber || 'Serial Number'}:</Text>
                <LengthIndicator current={certSerialNumber.length} />
              </div>
              <Input value={certSerialNumber} onChange={e => setCertSerialNumber(e.target.value)} placeholder={t.sslCert?.serialNumberPlaceholder || '42'} style={inputStyle} />
            </div>
          </div>

          {/* Subject Information */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 16 }}>
            <div>
              <div style={labelStyle}>
                <Text strong>{t.sslCert?.country || 'Country Name'}:</Text>
                <LengthIndicator current={certCountry.length} />
              </div>
              <Input value={certCountry} onChange={e => setCertCountry(e.target.value)} placeholder={t.sslCert?.countryPlaceholder || 'AU'} style={inputStyle} />
            </div>
            <div>
              <div style={labelStyle}>
                <Text strong>{t.sslCert?.state || 'State (Province)'}:</Text>
                <LengthIndicator current={certState.length} />
              </div>
              <Input value={certState} onChange={e => setCertState(e.target.value)} placeholder={t.sslCert?.statePlaceholder || 'Queensland'} style={inputStyle} />
            </div>
            <div>
              <div style={labelStyle}>
                <Text strong>{t.sslCert?.locality || 'Locality Name'}:</Text>
                <LengthIndicator current={certLocality.length} />
              </div>
              <Input value={certLocality} onChange={e => setCertLocality(e.target.value)} placeholder={t.sslCert?.localityPlaceholder || 'Brisbane'} style={inputStyle} />
            </div>
            <div>
              <div style={labelStyle}>
                <Text strong>{t.sslCert?.organization || 'Organization'}:</Text>
                <LengthIndicator current={certOrganization.length} />
              </div>
              <Input value={certOrganization} onChange={e => setCertOrganization(e.target.value)} placeholder={t.sslCert?.organizationPlaceholder || 'My Company PTY'} style={inputStyle} />
            </div>
            <div>
              <div style={labelStyle}>
                <Text strong>{t.sslCert?.unit || 'Unit'}:</Text>
                <LengthIndicator current={certUnit.length} />
              </div>
              <Input value={certUnit} onChange={e => setCertUnit(e.target.value)} placeholder={t.sslCert?.unitPlaceholder || 'DEV team'} style={inputStyle} />
            </div>
            <div>
              <div style={labelStyle}>
                <Text strong>{t.sslCert?.commonName || 'Common Name'}:</Text>
                <LengthIndicator current={certCommonName.length} />
              </div>
              <Input value={certCommonName} onChange={e => setCertCommonName(e.target.value)} placeholder={t.sslCert?.commonNamePlaceholder || 'example.com'} style={inputStyle} />
            </div>
            <div>
              <div style={labelStyle}>
                <Text strong>{t.sslCert?.email || 'Email address'}:</Text>
                <LengthIndicator current={certEmail.length} />
              </div>
              <Input value={certEmail} onChange={e => setCertEmail(e.target.value)} placeholder={t.sslCert?.emailPlaceholder || 'info@example.com'} style={inputStyle} />
            </div>
            <div>
              <div style={labelStyle}>
                <Text strong>{t.sslCert?.passPhrase || 'Pass phrase'}:</Text>
                <LengthIndicator current={certPassPhrase.length} />
              </div>
              <Input.Password value={certPassPhrase} onChange={e => setCertPassPhrase(e.target.value)} placeholder={t.sslCert?.passPhraseInputPlaceholder || 'Private key password'} style={inputStyle} />
            </div>
          </div>

          {/* 操作按钮 */}
          <div style={{ display: 'flex', gap: 12 }}>
            <Button 
              type="primary" 
              icon={<SafetyCertificateOutlined />}
              onClick={generateSelfSignedCert}
              loading={generatingCert}
              size="large"
            >
              {t.sslCert?.generateCert || 'Generate Certificate'}
            </Button>
            <Button 
              icon={<ClearOutlined />}
              onClick={() => {
                setCertPrivateKey('');
                setCertVersion(3);
                setCertValidityBefore(0);
                setCertValidityAfter(365);
                setCertSerialNumber('42');
                setCertCountry('AU');
                setCertState('Queensland');
                setCertLocality('Brisbane');
                setCertOrganization('');
                setCertUnit('');
                setCertCommonName('');
                setCertEmail('');
                setCertPassPhrase('');
                setGeneratedCert('');
                setError('');
              }}
              danger
              size="large"
            >
              {t.common?.clear || 'Clear'}
            </Button>
          </div>

          {/* 加载状态 */}
          {generatingCert && (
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
                {t.sslCert?.generatingCert || 'Generating certificate...'}
              </Text>
            </div>
          )}

          {/* 生成的证书 */}
          {!generatingCert && generatedCert && (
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
                    {t.sslCert?.certGenerated || 'Certificate generated'}
                  </Text>
                </div>
                <CopyAllButton 
                  isDark={isDark}
                  t={t}
                  onCopy={() => copyToClipboard(
                    ` Certificate generated\n ****************************************\n Serial Number:\t\t${certSerialNumber}\n Country Name:\t\t${certCountry}\n State (Province):\t${certState}\n Locality Name:\t\t${certLocality}\n Organization:\t\t${certOrganization}\n Unit:\t\t\t${certUnit}\n Common Name:\t\t${certCommonName}\n Email address:\t\t${certEmail}\n ----------------------------------------\n Input PK:\n${certPrivateKey}\n\n Certificate:\n${generatedCert}`
                  )}
                />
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
                    <tr>
                      <td style={{ padding: '4px 16px 4px 0', color: isDark ? '#8c8c8c' : '#666', whiteSpace: 'nowrap', width: '150px' }}>{t.sslCert?.serialNumber || 'Serial Number'}:</td>
                      <td style={{ padding: '4px 0', color: isDark ? '#95de64' : '#237804' }}>{certSerialNumber}</td>
                    </tr>
                    {certCountry && (
                      <tr>
                        <td style={{ padding: '4px 16px 4px 0', color: isDark ? '#8c8c8c' : '#666', whiteSpace: 'nowrap' }}>{t.sslCert?.country || 'Country Name'}:</td>
                        <td style={{ padding: '4px 0', color: isDark ? '#95de64' : '#237804' }}>{certCountry}</td>
                      </tr>
                    )}
                    {certState && (
                      <tr>
                        <td style={{ padding: '4px 16px 4px 0', color: isDark ? '#8c8c8c' : '#666', whiteSpace: 'nowrap' }}>{t.sslCert?.state || 'State (Province)'}:</td>
                        <td style={{ padding: '4px 0', color: isDark ? '#95de64' : '#237804' }}>{certState}</td>
                      </tr>
                    )}
                    {certLocality && (
                      <tr>
                        <td style={{ padding: '4px 16px 4px 0', color: isDark ? '#8c8c8c' : '#666', whiteSpace: 'nowrap' }}>{t.sslCert?.locality || 'Locality Name'}:</td>
                        <td style={{ padding: '4px 0', color: isDark ? '#95de64' : '#237804' }}>{certLocality}</td>
                      </tr>
                    )}
                    {certOrganization && (
                      <tr>
                        <td style={{ padding: '4px 16px 4px 0', color: isDark ? '#8c8c8c' : '#666', whiteSpace: 'nowrap' }}>{t.sslCert?.organization || 'Organization'}:</td>
                        <td style={{ padding: '4px 0', color: isDark ? '#95de64' : '#237804' }}>{certOrganization}</td>
                      </tr>
                    )}
                    {certUnit && (
                      <tr>
                        <td style={{ padding: '4px 16px 4px 0', color: isDark ? '#8c8c8c' : '#666', whiteSpace: 'nowrap' }}>{t.sslCert?.unit || 'Unit'}:</td>
                        <td style={{ padding: '4px 0', color: isDark ? '#95de64' : '#237804' }}>{certUnit}</td>
                      </tr>
                    )}
                    {certCommonName && (
                      <tr>
                        <td style={{ padding: '4px 16px 4px 0', color: isDark ? '#8c8c8c' : '#666', whiteSpace: 'nowrap' }}>{t.sslCert?.commonName || 'Common Name'}:</td>
                        <td style={{ padding: '4px 0', color: isDark ? '#95de64' : '#237804' }}>{certCommonName}</td>
                      </tr>
                    )}
                    {certEmail && (
                      <tr>
                        <td style={{ padding: '4px 16px 4px 0', color: isDark ? '#8c8c8c' : '#666', whiteSpace: 'nowrap' }}>{t.sslCert?.email || 'Email address'}:</td>
                        <td style={{ padding: '4px 0', color: isDark ? '#95de64' : '#237804' }}>{certEmail}</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* 输入的私钥 */}
              <KeyResultBlock
                label={t.sslCert?.inputPK || 'Input PK'}
                value={certPrivateKey}
                isDark={isDark}
                t={t}
                onCopy={() => copyToClipboard(certPrivateKey)}
                color="green"
              />

              {/* 生成的证书 */}
              <KeyResultBlock
                label={t.sslCert?.certificate || 'Certificate'}
                value={generatedCert}
                isDark={isDark}
                t={t}
                onCopy={() => copyToClipboard(generatedCert)}
                color="green"
                style={{ marginTop: 12 }}
              />
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'readcert',
      label: <span><FileTextOutlined /> {t.sslCert?.tabReadCert || 'Read Certificate'}</span>,
      children: (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Input Certificate */}
          <div>
            <div style={labelStyle}>
              <Text strong>{t.sslCert?.inputCert || 'Input Cert.'}:</Text>
              <LengthIndicator current={inputCert.length} />
            </div>
            <TextArea
              value={inputCert}
              onChange={e => { setInputCert(e.target.value); setParsedCertInfo(null); setParsedBundle([]); setError(''); }}
              placeholder={t.sslCert?.certPlaceholder || 'Paste PEM encoded certificate (-----BEGIN CERTIFICATE-----)'}
              autoSize={{ minRows: 10, maxRows: 20 }}
              style={inputStyle}
            />
          </div>

          {/* 解析按钮 */}
          <div style={{ display: 'flex', gap: 12 }}>
            <Button 
              type="primary" 
              icon={<SearchOutlined />}
              onClick={parseCertificate}
              size="large"
            >
              {t.sslCert?.parseCert || 'Parse Certificate'}
            </Button>
            <Button 
              icon={<ClearOutlined />}
              onClick={() => { setInputCert(''); setParsedCertInfo(null); setParsedBundle([]); setError(''); }}
              danger
              size="large"
            >
              {t.common?.clear || 'Clear'}
            </Button>
          </div>

          {/* 解析结果 */}
          <CertificateSummaries certificates={parsedBundle} />
          {parsedCertInfo && (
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
                    {t.sslCert?.certParsed || 'Certificate Read'}
                  </Text>
                </div>
                <CopyAllButton 
                  isDark={isDark}
                  t={t}
                  onCopy={() => copyToClipboard(
                    ` Certificate Read\n ****************************************\n ----------------------------------------\n PEM Data:\n${inputCert}\n\nCertificate:\n    Data:\n        Version: ${parsedCertInfo.version} (0x${(parsedCertInfo.version - 1).toString(16)})\n        Serial Number: ${parsedCertInfo.serialNumber}\n        Signature Algorithm: ${parsedCertInfo.signatureAlgorithm}\n        Issuer: ${parsedCertInfo.issuerString}\n        Validity\n            Not Before: ${parsedCertInfo.validFrom}\n            Not After : ${parsedCertInfo.validTo}\n        Subject: ${parsedCertInfo.subjectString}\n        Subject Public Key Info:\n            Public Key Algorithm: ${parsedCertInfo.publicKeyAlgorithm}\n                RSA Public-Key: (${parsedCertInfo.keySize} bit)\n                Modulus:\n                    ${parsedCertInfo.modulus}\n                Exponent: ${parsedCertInfo.exponent}\n        X509v3 extensions:\n${parsedCertInfo.extensions.map(ext => `            ${ext.name}${ext.critical ? ' (critical)' : ''}:\n                ${ext.value}`).join('\n')}\n    Signature Algorithm: ${parsedCertInfo.signatureAlgorithm}\n         ${parsedCertInfo.signature}`
                  )}
                />
              </div>

              {/* PEM Data */}
              <KeyResultBlock
                label={t.sslCert?.pemData || 'PEM Data'}
                value={inputCert}
                isDark={isDark}
                t={t}
                onCopy={() => copyToClipboard(inputCert)}
                color="green"
              />

              {/* Certificate 详细信息 */}
              <div style={{ marginTop: 16 }}>
                <Text strong style={{ color: isDark ? '#8c8c8c' : '#595959', fontSize: 13, display: 'block', marginBottom: 8 }}>
                  {t.sslCert?.certificate || 'Certificate'}:
                </Text>
              <div style={getResultTextStyle(isDark)}>
                  {/* Data Section */}
                  <div style={{ marginBottom: 4 }}>
                    <Text style={{ color: isDark ? '#8c8c8c' : '#666', fontWeight: 600 }}>Data:</Text>
                  </div>
                  
                  {/* Version */}
                  <div style={{ marginLeft: 16, marginBottom: 4 }}>
                    <Text style={{ color: isDark ? '#8c8c8c' : '#666' }}>Version: </Text>
                    <Text style={{ color: isDark ? '#95de64' : '#237804' }}>{parsedCertInfo.version} (0x{(parsedCertInfo.version - 1).toString(16)})</Text>
                  </div>
                  
                  {/* Serial Number */}
                  <div style={{ marginLeft: 16, marginBottom: 4 }}>
                    <Text style={{ color: isDark ? '#8c8c8c' : '#666' }}>Serial Number: </Text>
                    <Text style={{ color: isDark ? '#95de64' : '#237804' }}>{parsedCertInfo.serialNumber}</Text>
                  </div>
                  
                  {/* Signature Algorithm */}
                  <div style={{ marginLeft: 16, marginBottom: 4 }}>
                    <Text style={{ color: isDark ? '#8c8c8c' : '#666' }}>Signature Algorithm: </Text>
                    <Text style={{ color: isDark ? '#95de64' : '#237804' }}>{parsedCertInfo.signatureAlgorithm}</Text>
                  </div>
                  
                  {/* Issuer */}
                  <div style={{ marginLeft: 16, marginBottom: 4 }}>
                    <Text style={{ color: isDark ? '#8c8c8c' : '#666' }}>Issuer: </Text>
                    <Text style={{ color: isDark ? '#95de64' : '#237804', wordBreak: 'break-word' }}>{parsedCertInfo.issuerString}</Text>
                  </div>
                  
                  {/* Validity */}
                  <div style={{ marginLeft: 16, marginBottom: 4 }}>
                    <Text style={{ color: isDark ? '#8c8c8c' : '#666' }}>Validity</Text>
                  </div>
                  <div style={{ marginLeft: 32, marginBottom: 4 }}>
                    <Text style={{ color: isDark ? '#8c8c8c' : '#666' }}>Not Before: </Text>
                    <Text style={{ color: isDark ? '#95de64' : '#237804' }}>{parsedCertInfo.validFrom}</Text>
                  </div>
                  <div style={{ marginLeft: 32, marginBottom: 4 }}>
                    <Text style={{ color: isDark ? '#8c8c8c' : '#666' }}>Not After : </Text>
                    <Text style={{ color: isDark ? '#95de64' : '#237804' }}>{parsedCertInfo.validTo}</Text>
                  </div>
                  
                  {/* Subject */}
                  <div style={{ marginLeft: 16, marginBottom: 4 }}>
                    <Text style={{ color: isDark ? '#8c8c8c' : '#666' }}>Subject: </Text>
                    <Text style={{ color: isDark ? '#95de64' : '#237804', wordBreak: 'break-word' }}>{parsedCertInfo.subjectString}</Text>
                  </div>
                  
                  {/* Subject Public Key Info */}
                  <div style={{ marginLeft: 16, marginBottom: 4 }}>
                    <Text style={{ color: isDark ? '#8c8c8c' : '#666' }}>Subject Public Key Info:</Text>
                  </div>
                  <div style={{ marginLeft: 32, marginBottom: 4 }}>
                    <Text style={{ color: isDark ? '#8c8c8c' : '#666' }}>Public Key Algorithm: </Text>
                    <Text style={{ color: isDark ? '#95de64' : '#237804' }}>{parsedCertInfo.publicKeyAlgorithm}</Text>
                  </div>
                  <div style={{ marginLeft: 48, marginBottom: 4 }}>
                    <Text style={{ color: isDark ? '#8c8c8c' : '#666' }}>RSA Public-Key: </Text>
                    <Text style={{ color: isDark ? '#95de64' : '#237804' }}>({parsedCertInfo.keySize} bit)</Text>
                  </div>
                  <div style={{ marginLeft: 48, marginBottom: 4 }}>
                    <Text style={{ color: isDark ? '#8c8c8c' : '#666' }}>Modulus:</Text>
                    <pre style={{ 
                      margin: '4px 0 0 24px', 
                      fontSize: 11, 
                      color: isDark ? '#95de64' : '#237804',
                      whiteSpace: 'pre-wrap',
                      wordBreak: 'break-all',
                      lineHeight: 1.4,
                      fontFamily: 'JetBrains Mono, Consolas, Monaco, monospace'
                    }}>
                      {parsedCertInfo.modulus}
                    </pre>
                  </div>
                  <div style={{ marginLeft: 48, marginBottom: 8 }}>
                    <Text style={{ color: isDark ? '#8c8c8c' : '#666' }}>Exponent: </Text>
                    <Text style={{ color: isDark ? '#95de64' : '#237804' }}>{parsedCertInfo.exponent}</Text>
                  </div>
                  
                  {/* X509v3 extensions */}
                    {parsedCertInfo.extensions.length > 0 && (
                      <>
                      <div style={{ marginLeft: 16, marginBottom: 4 }}>
                        <Text style={{ color: isDark ? '#8c8c8c' : '#666' }}>X509v3 extensions:</Text>
                      </div>
                        {parsedCertInfo.extensions.map((ext, idx) => (
                        <div key={`ext-${idx}`} style={{ marginLeft: 32, marginBottom: 4 }}>
                          <div>
                            <Text style={{ color: isDark ? '#69b1ff' : '#1677ff' }}>
                              {ext.name}{ext.critical ? ' (critical)' : ''}:
                            </Text>
                          </div>
                          {ext.value && (
                            <div style={{ marginLeft: 16 }}>
                              <Text style={{ color: isDark ? '#95de64' : '#237804', wordBreak: 'break-word' }}>{ext.value}</Text>
                            </div>
                          )}
                        </div>
                        ))}
                      </>
                    )}
                  
                  {/* Signature Algorithm (final) */}
                  <div style={{ marginTop: 8 }}>
                    <Text style={{ color: isDark ? '#8c8c8c' : '#666' }}>Signature Algorithm: </Text>
                    <Text style={{ color: isDark ? '#95de64' : '#237804' }}>{parsedCertInfo.signatureAlgorithm}</Text>
              </div>
                  
                  {/* Signature */}
                  {parsedCertInfo.signature && (
                    <pre style={{ 
                      margin: '4px 0 0 24px', 
                      fontSize: 11, 
                      color: isDark ? '#95de64' : '#237804',
                      whiteSpace: 'pre-wrap',
                      wordBreak: 'break-all',
                      lineHeight: 1.4,
                      fontFamily: 'JetBrains Mono, Consolas, Monaco, monospace'
                    }}>
                      {parsedCertInfo.signature}
                    </pre>
                  )}
                </div>
              </div>

              {/* 公钥 PEM 单独显示 */}
              <KeyResultBlock
                label={t.sslCert?.publicKey || 'Public Key (PEM)'}
                value={parsedCertInfo.publicKey}
                isDark={isDark}
                t={t}
                onCopy={() => copyToClipboard(parsedCertInfo.publicKey)}
                color="blue"
                style={{ marginTop: 12 }}
              />
            </div>
          )}
        </div>
      ),
    },
    { key: 'chain', label: t.certificate.chainTab, children: <CertificateChainTool /> },
  ];

  return (
    <div style={{ animation: 'fadeIn 0.5s', width: '100%' }}>
      <Card  style={{ boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
          <Title level={4} style={{ marginTop: 0, marginBottom: 0, fontSize: '18px' }}>
            {t.sslCert?.title || 'SSL Certificates (X509)'}
          </Title>
          <CollapsibleInfo title={t.sslCert?.infoTitle || 'X.509 Certificate Information'}>
            <div>• {t.sslCert?.info1 || 'X.509 is the standard format for public key certificates'}</div>
            <div>• {t.sslCert?.info2 || 'Used in TLS/SSL, email signing, and code signing'}</div>
            <div>• {t.sslCert?.info3 || 'CSR (Certificate Signing Request) is used to request a certificate from a CA'}</div>
          </CollapsibleInfo>
        </div>
        <Text type="secondary" style={{ fontSize: '13px' }}>
          {t.sslCert?.description || 'Generate RSA keys, create CSRs, self-signed certificates, and parse X.509 certificates'}
        </Text>

        <Divider style={{ margin: '16px 0' }} />

        {/* 错误提示 */}
        {error && (
          <Alert message={error} type="error" showIcon style={{ marginBottom: 16 }} closable onClose={() => setError('')} />
        )}

        <Tabs items={tabItems} />
      </Card>
    </div>
  );
};

export default SSLCertificatesTool;

