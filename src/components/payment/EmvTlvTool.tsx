import { useState } from 'react';
import { Alert, Button, Card, Input, Space } from 'antd';
import { useLanguage } from '../../hooks/useLanguage';
import { parseEmvTlv, type EmvTag } from '../../utils/emvTlv';
import { formatDiagnostic } from '../../utils/toolDiagnostic';
import { cleanHex } from '../../utils/hex';
import { ExampleButton, LengthIndicator } from '../common';
import { EmvTags } from './EmvTags';

export default function EmvTlvTool() {
  const { t } = useLanguage();
  const [hex, setHex] = useState('');
  const [tags, setTags] = useState<EmvTag[] | null>(null);
  const [error, setError] = useState('');
  const inputLabel = t.emv.input;

  function edit(value: string) {
    setHex(value);
    setTags(null);
    setError('');
  }

  function decode() {
    setTags(null);
    setError('');
    try {
      setTags(parseEmvTlv(hex));
    } catch (error) {
      setError(formatDiagnostic(error, t.emv.errors, t.emv.parseFailed));
    }
  }

  return <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
    <Card>
      <Space orientation="vertical" style={{ width: '100%' }}>
        <Space wrap>
          <label htmlFor="emv-tlv-data">{inputLabel}</label>
          <LengthIndicator current={cleanHex(hex).length / 2} />
          <ExampleButton onClick={() => edit('77069F02030000019F3704A1B2C3D4')} />
        </Space>
        <Input.TextArea id="emv-tlv-data" value={hex} onChange={event => edit(event.target.value)}
          placeholder={t.emv.placeholder}
          autoSize={{ minRows: 5, maxRows: 12 }} style={{ fontFamily: 'monospace' }} />
        <Space wrap>
          <Button type="primary" disabled={!hex.trim()} onClick={decode}>{t.common.parse}</Button>
          <Button onClick={() => edit('')}>{t.common.clear}</Button>
        </Space>
      </Space>
    </Card>
    {error && <Alert type="error" showIcon title={error} />}
    {tags && (tags.length > 0
      ? <Card title={t.emv.tagTree}><EmvTags tags={tags} offsets={{ tag: t.emv.tagOffset, value: t.emv.valueOffset }} /></Card>
      : <Alert type="info" showIcon title={t.emv.paddingOnly} />)}
  </Space>;
}
