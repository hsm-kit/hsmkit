import { useState } from 'react';
import { Alert, Button, Card, Input, Select, Space, Table, Tag, Typography } from 'antd';
import { useLanguage } from '../../hooks/useLanguage';
import { cleanHex } from '../../utils/hex';
import { buildIso8583, diffIso8583Fields, iso8583FieldOptions, parseIso8583, summarizeIso8583Diff, type MessageProfile, type ParsedMessageField } from '../../utils/iso8583';
import { downloadText } from '../../utils/downloadText';
import { diffEmvTags } from '../../utils/emvTlv';
import { formatDiagnostic, formatMessage } from '../../utils/toolDiagnostic';
import examples from '../../../public/test-vectors/iso8583.json';

const columnLayout = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))', gap: 12 };
const inputStyle = { fontFamily: 'monospace' };

export function IsoMessageCompare({ profile, initialExpected }: { profile: MessageProfile; initialExpected: string }) {
  const { t } = useLanguage();
  const [expected, setExpected] = useState(initialExpected);
  const [actual, setActual] = useState('');
  const [comparison, setComparison] = useState<{ profile: MessageProfile; diff: ReturnType<typeof diffIso8583Fields> }>();
  const [failure, setFailure] = useState<{ profile: MessageProfile; side?: 'expected' | 'actual'; error: unknown }>();
  const result = comparison?.profile === profile ? comparison.diff : null;
  const error = failure?.profile === profile ? formatDiagnostic(failure.error, t.iso8583.errors, t.messageParser.errorParseFailed) : undefined;
  const expectedLabel = t.iso8583.expected;
  const actualLabel = t.iso8583.actual;
  const labels = t.iso8583;
  const errorTitle = error && failure?.side ? `${labels[failure.side]} · ${error}` : error;

  function compare() {
    setComparison(undefined);
    setFailure(undefined);
    let side: 'expected' | 'actual' | undefined = 'expected';
    try {
      const left = parseIso8583(expected, profile);
      side = 'actual';
      const right = parseIso8583(actual, profile);
      side = undefined;
      setComparison({ profile, diff: diffIso8583Fields(left, right) });
    } catch (error) {
      setFailure({ profile, side, error });
    }
  }

  function edit(update: (value: string) => void, value: string) {
    update(value);
    setComparison(undefined);
    setFailure(undefined);
  }

  return <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
    <div style={columnLayout}>
      <label>{expectedLabel}<Input.TextArea aria-label={expectedLabel} value={expected}
        onChange={event => edit(setExpected, event.target.value)} rows={5} style={inputStyle} /></label>
      <label>{actualLabel}<Input.TextArea aria-label={actualLabel} value={actual}
        onChange={event => edit(setActual, event.target.value)} rows={5} style={inputStyle} /></label>
    </div>
    <Space wrap>
      <Button type="primary" disabled={!expected.trim() || !actual.trim()} onClick={compare}>{t.iso8583.compareMessages}</Button>
      {typeof profile === 'string' && <Button onClick={() => {
        edit(setExpected, examples.profiles[profile].request.hex);
        setActual(examples.profiles[profile].changedRequest.hex);
      }}>{t.iso8583.compareExample}</Button>}
      {!!result?.length && <Button onClick={() => downloadText('iso8583-diff-redacted.json',
        JSON.stringify({ version: 1, fields: summarizeIso8583Diff(result) }, null, 2), 'application/json')}>
        {t.iso8583.exportDiff}
      </Button>}
    </Space>
    {errorTitle && <Alert type="error" showIcon title={errorTitle} />}
    {result && (result.length === 0
      ? <Alert type="success" showIcon title={t.iso8583.noDifferences} />
      : <Table dataSource={result} pagination={false} size="small" scroll={{ x: true }}
        columns={[
          { title: t.iso8583.field, dataIndex: 'field' },
          { title: t.iso8583.status, render: (_, row) => <Tag color={{ added: 'green', removed: 'red', changed: 'gold' }[row.status]}>{labels[row.status]}</Tag> },
          { title: expectedLabel, render: (_, row) => <code style={{ overflowWrap: 'anywhere' }}>{row.left?.value ?? '—'}</code> },
          { title: actualLabel, render: (_, row) => <code style={{ overflowWrap: 'anywhere' }}>{row.right?.value ?? '—'}</code> },
        ]}
        expandable={{
          expandRowByClick: true,
          expandedRowRender: row => <Space orientation="vertical" style={{ width: '100%' }}>
            <div style={columnLayout}>
              <WireBytes label={expectedLabel} row={row.left} input={expected} />
              <WireBytes label={actualLabel} row={row.right} input={actual} />
            </div>
            {row.key === 'field_55' && <EmvTagChanges expected={row.left} actual={row.right} />}
          </Space>,
        }} />)}
  </Space>;
}

function EmvTagChanges({ expected, actual }: { expected?: ParsedMessageField; actual?: ParsedMessageField }) {
  const { t } = useLanguage();
  if (expected?.tlvError || actual?.tlvError) return <Space orientation="vertical">
    {expected?.tlvError && <Alert type="warning" title={`${t.iso8583.expectedDe55} · ${formatDiagnostic(expected.tlvError, t.emv.errors, t.emv.parseFailed)}`} />}
    {actual?.tlvError && <Alert type="warning" title={`${t.iso8583.actualDe55} · ${formatDiagnostic(actual.tlvError, t.emv.errors, t.emv.parseFailed)}`} />}
  </Space>;
  const changes = diffEmvTags(expected?.tags ?? [], actual?.tags ?? []);
  return <div>
    <strong>{t.iso8583.tagChanges}</strong>
    {changes.length ? <ul>{changes.map(({ path, before, after }) => <li key={path} style={{ overflowWrap: 'anywhere' }}>
      <code>{path}</code>{' · '}
      {before ? <code>{before.value} (@{before.offset})</code> : '—'}{' → '}
      {after ? <code>{after.value} (@{after.offset})</code> : '—'}
    </li>)}</ul> : <div>{t.iso8583.tagsMatch}</div>}
  </div>;
}

function WireBytes({ label, row, input }: { label: string; row?: ParsedMessageField; input: string }) {
  const { t } = useLanguage();
  const offset = row?.wireOffset ?? row?.offset;
  const bytes = row?.wireRaw ?? row?.raw;
  if (offset === undefined || bytes === undefined) return <div>{label} · —</div>;
  const hex = cleanHex(input);
  const start = offset * 2;
  const end = start + bytes.length;
  const context = 24;
  const spaced = (value: string) => value.match(/../g)?.join(' ') ?? '';
  return <div>
    <div>{label} · {t.iso8583.byteOffset} {offset} · {bytes.length / 2} B</div>
    <code style={{ overflowWrap: 'anywhere' }}>
      {start > context && '… '}{spaced(hex.slice(Math.max(0, start - context), start))}{' '}
      <Typography.Text code mark>{spaced(bytes)}</Typography.Text>{' '}
      {spaced(hex.slice(end, end + context))}{hex.length > end + context && ' …'}
    </code>
  </div>;
}

export interface IsoBuildSeed {
  mti: string;
  tpdu: string;
  fields: Array<{ field: number; value: string }>;
  source?: string;
  profile?: MessageProfile;
}

export function IsoMessageBuilder({ profile, seed, onParse }: { profile: MessageProfile; seed?: IsoBuildSeed; onParse: (hex: string) => void }) {
  const { t } = useLanguage();
  const [mti, setMti] = useState(seed?.mti ?? '0200');
  const [tpdu, setTpdu] = useState(seed?.tpdu ?? '');
  const [fields, setFields] = useState(seed?.fields ?? []);
  const [result, setResult] = useState<{ profile: MessageProfile; hex: string }>();
  const [failure, setFailure] = useState<{ profile: MessageProfile; error: unknown }>();
  const error = failure?.profile === profile ? formatDiagnostic(failure.error, t.iso8583.errors, t.messageParser.errorParseFailed) : undefined;
  const tpduBytes = typeof profile === 'string' ? 0 : profile.tpduBytes;
  const options = iso8583FieldOptions(profile);
  const remaining = options.filter(option => !fields.some(row => row.field === option.value));
  const updateFields = (next: IsoBuildSeed['fields']) => { setFields(next); setResult(undefined); setFailure(undefined); };
  const hex = result?.profile === profile ? result.hex : undefined;
  const outputLabel = t.iso8583.generatedMessage;

  function build() {
    setFailure(undefined);
    setResult(undefined);
    try {
      setResult({ profile, hex: buildIso8583(mti, tpduBytes ? tpdu : '', fields, profile, seed?.profile === profile ? seed.source : undefined) });
    } catch (error) {
      setFailure({ profile, error });
    }
  }

  return <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
    <div style={columnLayout}>
      <label>MTI<Input aria-label="MTI" value={mti} maxLength={4} inputMode="numeric" onChange={event => {
        setMti(event.target.value); setResult(undefined); setFailure(undefined);
      }} /></label>
      {tpduBytes > 0 && <label>TPDU · {tpduBytes} B<Input aria-label="TPDU" value={tpdu} onChange={event => {
        setTpdu(event.target.value); setResult(undefined); setFailure(undefined);
      }} style={inputStyle} /></label>}
    </div>
    {fields.map(row => {
      const option = options.find(item => item.value === row.field);
      const tag = `DE${row.field}`;
      return <div key={row.field} style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'start', gap: 8 }}>
        <label style={{ flex: '1 1 270px', minWidth: 0 }}>
          {option?.label ?? tag} {option && <Typography.Text type="secondary">· {option.encoding} · {option.prefix ? '≤' : ''}{option.length}</Typography.Text>}
          <Input aria-label={tag} value={row.value} onChange={event => updateFields(fields.map(item =>
            item.field === row.field ? { ...item, value: event.target.value } : item))} style={inputStyle} />
        </label>
        <Button type="text" danger style={{ marginTop: 22 }} onClick={() => updateFields(fields.filter(item => item.field !== row.field))}
          aria-label={formatMessage(t.iso8583.removeField, { field: tag })}>{t.iso8583.remove}</Button>
      </div>;
    })}
    <Space wrap>
      <Select<number | null> aria-label={t.iso8583.addField} placeholder={t.iso8583.addField} style={{ width: 240, maxWidth: '100%' }}
        value={null} options={remaining} showSearch={{ optionFilterProp: 'label' }}
        onChange={field => {
          if (field !== null) updateFields([...fields, { field, value: '' }].sort((a, b) => a.field - b.field));
        }} />
      <Button type="primary" onClick={build}>{t.iso8583.buildMessage}</Button>
    </Space>
    {error && <Alert type="error" title={error} showIcon />}
    {hex && <Card size="small" title={outputLabel}>
      <Space orientation="vertical" style={{ width: '100%' }}>
        <Input.TextArea aria-label={outputLabel} value={hex} readOnly autoSize={{ minRows: 2, maxRows: 6 }} style={inputStyle} />
        <Space wrap>
          <Typography.Text copyable={{ text: hex }}>{t.common.copy || 'Copy'}</Typography.Text>
          <Button onClick={() => onParse(hex)}>{t.iso8583.openInParser}</Button>
        </Space>
      </Space>
    </Card>}
  </Space>;
}
