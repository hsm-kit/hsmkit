import { useState } from 'react';
import { Alert, Button, Card, Checkbox, Divider, Input, Tabs, Typography, Upload, message } from 'antd';
import { FileTextOutlined } from '@ant-design/icons';
import { FieldLabel } from '../common';
import { useLanguage } from '../../hooks/useLanguage';
import { cleanHex, isValidHex } from '../../utils/hex';

const mono = { fontFamily: 'Consolas, Monaco, monospace' };

function CertificateDataCheck({ signed }: { signed?: boolean }) {
  const { t } = useLanguage();
  const labels = t.visaCertificates;
  const [data, setData] = useState('');
  const [debug, setDebug] = useState(false);
  const [result, setResult] = useState<'pass' | 'invalid' | 'short' | null>(null);
  const [loading, setLoading] = useState(false);
  const hex = cleanHex(data);
  const valid = hex.length > 0 && isValidHex(hex);

  function updateData(value: string) {
    setData(value.toUpperCase());
    setResult(null);
  }

  async function loadFile(file: File) {
    setLoading(true);
    try {
      if (/\.bin$/i.test(file.name)) {
        const bytes = new Uint8Array(await file.arrayBuffer());
        updateData(Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join(''));
      } else {
        updateData(await file.text());
      }
      message.success(labels.fileLoadSuccess);
    } catch {
      message.error(labels.fileLoadError);
    } finally {
      setLoading(false);
    }
  }

  return <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
      <Upload accept=".txt,.bin,.dat" showUploadList={false} disabled={loading} beforeUpload={file => {
        void loadFile(file);
        return Upload.LIST_IGNORE;
      }}>
        <Button loading={loading} icon={<FileTextOutlined />}>
          {signed ? labels.loadSignedFile : labels.loadRequestFile}
        </Button>
      </Upload>
      <Checkbox checked={debug} onChange={event => setDebug(event.target.checked)}>{labels.debug}</Checkbox>
    </div>
    <div>
      <FieldLabel label={signed ? labels.signedDataLabel : labels.requestDataLabel} current={hex.length / 2} valid={valid} />
      <Input.TextArea aria-label={signed ? labels.signedDataLabel : labels.requestDataLabel}
        value={data} disabled={loading} onChange={event => updateData(event.target.value)}
        placeholder={signed ? labels.signedDataPlaceholder : labels.requestDataPlaceholder} rows={8} style={mono} />
    </div>
    <div>
      <Button type="primary" disabled={!data || loading} onClick={() => setResult(!valid ? 'invalid' : hex.length < 64 ? 'short' : 'pass')}>
        {labels.validate}
      </Button>
    </div>
    {result && <Alert showIcon type={result === 'pass' ? 'info' : 'error'} title={
      result === 'pass' ? labels.validationSuccess : result === 'invalid' ? labels.errorInvalidHex : labels.errorTooShort
    } />}
    {debug && result === 'pass' && <Input.TextArea aria-label={labels.debugInfo} readOnly rows={5} style={mono}
      value={(hex.match(/.{1,48}/g) ?? []).map(line => line.match(/../g)?.join(' ')).join('\n')} />}
  </div>;
}

export default function VISACertificatesTool() {
  const { t } = useLanguage();
  const labels = t.visaCertificates;
  return <Card>
    <Typography.Title level={4} style={{ marginTop: 0 }}>{labels.title}</Typography.Title>
    <Typography.Text type="secondary">{labels.description}</Typography.Text>
    <Divider style={{ margin: '16px 0' }} />
    <Tabs items={[
      { key: 'request', label: labels.tabRequest, children: <CertificateDataCheck /> },
      { key: 'signed', label: labels.tabSigned, children: <CertificateDataCheck signed /> },
    ]} />
  </Card>;
}
