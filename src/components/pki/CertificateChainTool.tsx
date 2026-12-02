import testChain from '../../../public/test-vectors/x509-chain.pem?raw';
import testRoot from '../../../public/test-vectors/x509-root.pem?raw';
import { useState } from 'react';
import { Alert, Button, Card, Input, Space, Typography } from 'antd';
import { useLanguage } from '../../hooks/useLanguage';
import { checkCertificateChain, readCertificateBundle } from '../../utils/certificateChain';
import { formatDiagnostic, ToolDiagnostic } from '../../utils/toolDiagnostic';

const { Text } = Typography;

export function CertificateChainTool() {
  const { t } = useLanguage();
  const messages = t.certificate;
  const [pem, setPem] = useState('');
  const [roots, setRoots] = useState('');
  const [host, setHost] = useState('');
  const [certificates, setCertificates] = useState<ReturnType<typeof readCertificateBundle>>([]);
  const [verified, setVerified] = useState(false);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const process = async (verify: boolean) => {
    setVerified(false);
    setError('');
    setCertificates([]);
    setPending(true);
    try {
      const bundle = readCertificateBundle(pem);
      setCertificates(bundle);
      if (verify) {
        setCertificates(await checkCertificateChain(bundle, readCertificateBundle(roots), host));
        setVerified(true);
      }
    } catch (error) {
      const detail = formatDiagnostic(error, t.certificateErrors, '');
      setError(detail ? `${messages.checkFailed} ${detail}` : messages.checkFailed);
    } finally {
      setPending(false);
    }
  };
  const edit = (setter: (value: string) => void, value: string) => {
    setter(value);
    setVerified(false);
    setError('');
    setCertificates([]);
  };
  const importFiles = async (files: FileList | null, setter: (value: string) => void) => {
    if (!files?.length) return;
    setPending(true);
    try {
      const selected = Array.from(files);
      if (selected.length > 16 || selected.reduce((size, file) => size + file.size, 0) > 512 * 1024) {
        throw new ToolDiagnostic('Import up to 16 files, with a combined limit of 512 KiB.', 'invalidFiles');
      }
      edit(setter, (await Promise.all(selected.map(file => file.text()))).join('\n'));
    } catch (error) {
      setError(formatDiagnostic(error, messages.errors, messages.importFailed));
    } finally {
      setPending(false);
    }
  };
  return <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
    <Text type="secondary">{messages.chainHelp}</Text>
    <div><label htmlFor="x509-chain">{messages.bundle}</label>
      <Input.TextArea id="x509-chain" value={pem} rows={5} disabled={pending} onChange={event => edit(setPem, event.target.value)} />
      <label>{messages.importBundle} · <input type="file" accept=".pem,.crt,.cer,.txt" multiple disabled={pending}
        onChange={event => { void importFiles(event.target.files, setPem); event.target.value = ''; }} /></label>
    </div>
    <div><label htmlFor="x509-trust">{messages.roots}</label>
      <Input.TextArea id="x509-trust" value={roots} rows={4} disabled={pending} onChange={event => edit(setRoots, event.target.value)} />
      <label>{messages.importRoots} · <input type="file" accept=".pem,.crt,.cer,.txt" multiple disabled={pending}
        onChange={event => { void importFiles(event.target.files, setRoots); event.target.value = ''; }} /></label>
    </div>
    <div><label htmlFor="x509-host">{messages.hostname}</label>
      <Input id="x509-host" value={host} disabled={pending} onChange={event => edit(setHost, event.target.value)} />
    </div>
    <Space wrap>
      <Button disabled={pending} onClick={() => {
        edit(setPem, testChain);
        setRoots(testRoot);
        setHost('api.example.test');
      }}>{messages.example}</Button>
      <Button disabled={pending || !pem.trim()} onClick={() => void process(false)}>{messages.inspect}</Button>
      <Button type="primary" loading={pending} disabled={!pem.trim() || !roots.trim()} onClick={() => void process(true)}>
        {messages.check}
      </Button>
    </Space>
    {verified && <Alert showIcon type="success" title={messages.passed} />}
    {error && <Alert showIcon type="error" title={error} />}
    <CertificateSummaries certificates={certificates} />
  </Space>;
}

export function CertificateSummaries({ certificates }: { certificates: ReturnType<typeof readCertificateBundle> }) {
  const { t } = useLanguage();
  const messages = t.certificate;
  return certificates.map((cert, index) => <Card key={`${index}:${cert.serial}`} size="small" title={cert.subject || cert.serial}>
      <div>{messages.issuer} · {cert.issuer}</div>
      <div>{messages.validity} · {cert.notBefore.toISOString()} – {cert.notAfter.toISOString()}</div>
      <div>{messages.publicKey} · {cert.key.curve ? `EC ${cert.key.curve.name}` : cert.key.oid === '1.2.840.113549.1.1.1' ? 'RSA' : cert.key.oid}</div>
      <div>{messages.serial} · <code>{cert.serial}</code></div>
      {cert.dnsNames.length > 0 && <div>DNS SAN · {cert.dnsNames.join(', ')}</div>}
    </Card>);
}
