import { useRef, useState } from 'react';
import { Alert, Button, Card, Space, Tag, theme, Typography } from 'antd';
import { useLanguage } from '../../hooks/useLanguage';
import { downloadText } from '../../utils/downloadText';
import { readToolVectors, vectorReport, type CheckResult, type VectorCheck } from '../../utils/toolVectors';
import { ToolDiagnostic, formatDiagnostic } from '../../utils/toolDiagnostic';

export type { VectorCheck } from '../../utils/toolVectors';

interface VectorImport {
  example: object;
  prepare: Parameters<typeof readToolVectors>[1];
}

export function VectorChecks({ load, vectorImport, description }: {
  load: () => Promise<VectorCheck[]>;
  vectorImport: VectorImport;
  description?: string;
}) {
  const { t } = useLanguage();
  const messages = t.common.vectors;
  const { token } = theme.useToken();
  const cellStyle = { padding: '8px 10px', textAlign: 'start', verticalAlign: 'top', borderBottom: `1px solid ${token.colorBorderSecondary}` } as const;
  const [results, setResults] = useState<CheckResult[]>([]);
  const [imported, setImported] = useState<{ fileName: string; vectors: VectorCheck[] } | null>(null);
  const [pending, setPending] = useState<'load' | 'run' | 'import' | null>(null);
  const [error, setError] = useState('');
  const fileInput = useRef<HTMLInputElement>(null);

  const run = async (execute: boolean) => {
    setError('');
    setPending(execute ? 'run' : 'load');
    try {
      const vectors = execute && imported ? imported.vectors : await load();
      const checked: CheckResult[] = [];
      for (const vector of vectors) {
        if (!execute) checked.push(vector);
        else {
          try {
            checked.push({ ...vector, actual: await vector.run() });
          } catch {
            checked.push({ ...vector, error: messages.vectorRunFailed });
          }
        }
      }
      setResults(checked);
      if (!execute) setImported(null);
    } catch {
      setError(messages.vectorsLoadFailed);
    } finally {
      setPending(null);
    }
  };

  async function importFile(file: File) {
    setPending('import');
    setError('');
    try {
      if (file.size > 512 * 1024) throw new ToolDiagnostic('Files are limited to 512 KiB.', 'vectorFileLimit');
      const vectors = readToolVectors(await file.text(), vectorImport.prepare);
      setImported({ fileName: file.name, vectors });
      setResults(vectors);
    } catch (error) {
      const detail = formatDiagnostic(error, messages, messages.vectorInvalid);
      const row = error instanceof ToolDiagnostic && error.code === 'vectorRow'
        ? ` · ${formatDiagnostic(error.cause, messages, messages.vectorInvalid)}` : '';
      setError(`${messages.vectorsImportFailed} · ${detail}${row}`);
    } finally {
      setPending(null);
    }
  }

  const hasReport = results.some(({ actual, error }) => actual !== undefined || error !== undefined);
  return <Card title={messages.vectors}>
    {description && <Typography.Paragraph type="secondary">{description}</Typography.Paragraph>}
    <Space wrap>
      <Button loading={pending === 'load'} disabled={pending !== null} onClick={() => void run(false)}>
        {messages.loadVectors}
      </Button>
      <Button type="primary" loading={pending === 'run'} disabled={pending !== null} onClick={() => void run(true)}>
        {messages.runVectors}
      </Button>
      <input ref={fileInput} type="file" accept=".json,application/json" hidden disabled={pending !== null} onChange={event => {
        const file = event.currentTarget.files?.[0];
        event.currentTarget.value = '';
        if (file) void importFile(file);
      }} />
      <Button loading={pending === 'import'} disabled={pending !== null} onClick={() => fileInput.current?.click()}>
        {messages.importVectors}
      </Button>
      <Button onClick={() => downloadText('test-vectors.json', JSON.stringify({ vectors: [vectorImport.example] }, null, 2), 'application/json')}>
        {messages.vectorTemplate}
      </Button>
      {hasReport && <Button disabled={pending !== null} onClick={() => downloadText('vector-report.csv', vectorReport(results), 'text/csv;charset=utf-8')}>
        {messages.exportReport}
      </Button>}
    </Space>
    {imported && <Typography.Text type="secondary" style={{ display: 'block', marginTop: 8 }}>
      {messages.currentVectors} · {imported.fileName}
    </Typography.Text>}
    {error && <Alert type="error" showIcon title={error} style={{ marginTop: 16 }} />}
    {results.length > 0 && <div style={{ overflowX: 'auto', marginTop: 16 }}>
      <table style={{ width: '100%', minWidth: 560, borderCollapse: 'collapse', overflowWrap: 'anywhere' }}>
        <thead><tr>{([messages.vectorIdColumn, messages.expectedValue, messages.actualValue, messages.status]).map(label => (
          <th key={label} scope="col" style={{ ...cellStyle, background: token.colorFillAlter }}>{label}</th>
        ))}</tr></thead>
        <tbody>
          {results.map(({ id, load, expected, actual, error }) => {
            const passed = actual === expected;
            return <tr key={id}>
              <td style={cellStyle}>{load ? <Button type="link" disabled={pending !== null} style={{ display: 'block', padding: 0, whiteSpace: 'normal', textAlign: 'start', height: 'auto' }} onClick={load}>{id}</Button> : id}</td>
              <td style={cellStyle}><code>{expected}</code></td>
              <td style={cellStyle}><code>{error ?? actual ?? '—'}</code></td>
              <td style={cellStyle}>{actual === undefined && error === undefined ? '—' : (
                <Tag color={passed ? 'green' : 'red'}>{passed ? messages.pass : messages.fail}</Tag>
              )}</td>
            </tr>;
          })}
        </tbody>
      </table>
    </div>}
  </Card>;
}
