import React, { useState, useCallback } from 'react';
import { Card, Button, Segmented, message, Divider, Typography, Input, Table, Alert, Select, Space, Upload, Popconfirm } from 'antd';
import { SearchOutlined, CopyOutlined, ClearOutlined } from '@ant-design/icons';
import { CollapsibleInfo, ExampleButton, LengthIndicator } from '../common';
import { useLanguage } from '../../hooks/useLanguage';
import { useTheme } from '../../hooks/useTheme';
import { iso8583ProfileExample, parseIso8583, readIso8583Profile, type CustomIso8583Profile, type MessageProfile, type ParsedMessageField as ParsedField } from '../../utils/iso8583';
import { downloadText } from '../../utils/downloadText';
import examples from '../../../public/test-vectors/iso8583.json';
import { IsoProfileEditor } from './IsoProfileEditor';
import { maxProfileBytes, readSavedProfiles, storeProfiles } from '../../utils/iso8583Profiles';
import { EmvTags } from '../payment/EmvTags';
import { cleanHex, isValidHex } from '../../utils/hex';
import { IsoMessageBuilder, IsoMessageCompare, type IsoBuildSeed } from './IsoMessageWorkbench';
import { formatDiagnostic, ToolDiagnostic } from '../../utils/toolDiagnostic';

const { Title, Text } = Typography;
const { TextArea } = Input;

type ParseMode = 'ATM_NDC' | 'ATM_WINCOR' | 'ISO_8583_1987';
type IsoOperation = 'parse' | 'compare' | 'build';

// NDC Field names for reference
const NDC_FIELD_NAMES = [
  'LUNO', 'Time Variant', 'Top of Receipt', 'Message Class', 'Message Subclass',
  'Track 2 Data', 'Track 3 Data', 'Operation Code', 'Amount', 'PIN Block',
  'Buffer B', 'Buffer C'
];

// Parse NDC message
const parseNDC = (hexData: string): ParsedField[] => {
  const fields: ParsedField[] = [];
  const cleanHex = hexData.replace(/[\s\n\r]/g, '').toUpperCase();
  
  if (cleanHex.length < 2) {
    throw new ToolDiagnostic('Data too short for NDC message', 'tooShort', { protocol: 'NDC' });
  }

  let fieldIndex = 0;

  // Try to identify message type and parse accordingly
  // NDC messages use Field Separator (FS = 0x1C) to separate fields
  const FS = '1C';
  const parts = cleanHex.split(FS);
  
  for (const part of parts) {
    if (part.length === 0) continue;
    
    const hexValue = part;
    let asciiValue = '';
    try {
      for (let i = 0; i < hexValue.length; i += 2) {
        const byte = parseInt(hexValue.substr(i, 2), 16);
        if (byte >= 32 && byte <= 126) {
          asciiValue += String.fromCharCode(byte);
        } else {
          asciiValue += '.';
        }
      }
    } catch {
      asciiValue = hexValue;
    }

    const fieldName = fieldIndex < NDC_FIELD_NAMES.length ? NDC_FIELD_NAMES[fieldIndex] : `Field ${fieldIndex}`;
    fields.push({
      key: `field_${fieldIndex}`,
      field: fieldName,
      length: hexValue.length / 2,
      value: asciiValue.length <= 50 ? asciiValue : asciiValue.substring(0, 47) + '...',
      description: `Hex: ${hexValue.length <= 32 ? hexValue : hexValue.substring(0, 29) + '...'}`,
    });
    fieldIndex++;
  }

  if (fields.length === 0) {
    // If no FS separators found, try to parse as raw hex
    let asciiValue = '';
    for (let i = 0; i < cleanHex.length; i += 2) {
      const byte = parseInt(cleanHex.substr(i, 2), 16);
      if (byte >= 32 && byte <= 126) {
        asciiValue += String.fromCharCode(byte);
      } else {
        asciiValue += '.';
      }
    }
    
    fields.push({
      key: 'raw_data',
      field: 'Raw Data',
      length: cleanHex.length / 2,
      value: asciiValue.length <= 50 ? asciiValue : asciiValue.substring(0, 47) + '...',
      description: `Hex: ${cleanHex.length <= 32 ? cleanHex : cleanHex.substring(0, 29) + '...'}`,
    });
  }

  return fields;
};

// Parse Wincor message (similar to NDC but with different separators)
const parseWincor = (hexData: string): ParsedField[] => {
  const fields: ParsedField[] = [];
  const cleanHex = hexData.replace(/[\s\n\r]/g, '').toUpperCase();
  
  if (cleanHex.length < 2) {
    throw new ToolDiagnostic('Data too short for Wincor message', 'tooShort', { protocol: 'Wincor' });
  }

  // Wincor often uses different field separators
  const separators = ['1C', '1D', '1E'];
  let parts = [cleanHex];
  
  for (const sep of separators) {
    const newParts: string[] = [];
    for (const part of parts) {
      newParts.push(...part.split(sep));
    }
    parts = newParts;
  }

  let fieldIndex = 0;
  for (const part of parts) {
    if (part.length === 0) continue;
    
    const hexValue = part;
    let asciiValue = '';
    try {
      for (let i = 0; i < hexValue.length; i += 2) {
        const byte = parseInt(hexValue.substr(i, 2), 16);
        if (byte >= 32 && byte <= 126) {
          asciiValue += String.fromCharCode(byte);
        } else {
          asciiValue += '.';
        }
      }
    } catch {
      asciiValue = hexValue;
    }

    fields.push({
      key: `field_${fieldIndex}`,
      field: `Field ${fieldIndex}`,
      length: hexValue.length / 2,
      value: asciiValue.length <= 50 ? asciiValue : asciiValue.substring(0, 47) + '...',
      description: `Hex: ${hexValue.length <= 32 ? hexValue : hexValue.substring(0, 29) + '...'}`,
    });
    fieldIndex++;
  }

  return fields;
};

const MessageParserTool: React.FC = () => {
  const { t } = useLanguage();
  const { isDark } = useTheme();
  const [parseMode, setParseMode] = useState<ParseMode>('ATM_NDC');
  const [profile, setProfile] = useState('bcd');
  const [operation, setOperation] = useState<IsoOperation>('parse');
  const [openedCompare, setOpenedCompare] = useState(false);
  const [buildSeed, setBuildSeed] = useState<{ data: IsoBuildSeed; revision: number }>();
  const [customProfiles, setCustomProfiles] = useState(readSavedProfiles);
  const [editingProfile, setEditingProfile] = useState(false);
  const [importing, setImporting] = useState(false);
  const [hexData, setHexData] = useState<string>('');
  const [parsedFields, setParsedFields] = useState<ParsedField[]>([]);
  const [error, setError] = useState('');
  const messages = t.iso8583;
  const builtinProfile = profile === 'ascii' ? 'ascii' : 'bcd';
  const activeProfile: MessageProfile = customProfiles[profile] ?? builtinProfile;

  async function importProfile(file: File) {
    setImporting(true);
    setError('');
    try {
      if (file.size > maxProfileBytes) throw new ToolDiagnostic('Profile files are limited to 64 KiB.', 'profileSize');
      const imported = readIso8583Profile(await file.text());
      const name = file.name.slice(0, 120);
      let id = `custom:${name}`;
      for (let index = 2; customProfiles[id]; index++) {
        const suffix = ` (${index})`;
        id = `custom:${name.slice(0, 120 - suffix.length)}${suffix}`;
      }
      setCustomProfiles(current => ({ ...current, [id]: imported }));
      setProfile(id);
      setParsedFields([]);
    } catch (error) {
      const detail = formatDiagnostic(error, messages.errors, '');
      setError(detail ? `${messages.errors.profileImport} · ${detail}` : messages.errors.profileImport);
    } finally {
      setImporting(false);
    }
  }

  function saveProfile(name: string, definition: CustomIso8583Profile) {
    const id = `custom:${name}`;
    if (id !== profile && customProfiles[id]) throw new ToolDiagnostic('A profile with this name already exists.', 'profileExists');
    const saved = readSavedProfiles();
    const next = { ...customProfiles };
    delete saved[profile];
    delete next[profile];
    storeProfiles({ ...saved, [id]: definition });
    setCustomProfiles({ ...next, [id]: definition });
    setProfile(id);
    setParsedFields([]);
    setError('');
    setEditingProfile(false);
  }

  function removeProfile() {
    const saved = readSavedProfiles();
    const next = { ...customProfiles };
    delete saved[profile];
    delete next[profile];
    try {
      storeProfiles(saved);
      setCustomProfiles(next);
      setProfile(activeProfile === 'ascii' || (typeof activeProfile !== 'string' && activeProfile.base === 'ascii') ? 'ascii' : 'bcd');
      setParsedFields([]);
      setError('');
    } catch {
      setError(messages.errors.profileStorage);
    }
  }

  const handleParse = useCallback(() => {
    setError('');
    setParsedFields([]);

    if (!hexData.trim()) {
      setError(t.messageParser?.errorNoInput || 'Please enter hex data');
      return;
    }

    if (!isValidHex(cleanHex(hexData))) {
      setError(t.messageParser?.errorInvalidHex || 'Invalid hexadecimal input');
      return;
    }

    try {
      let fields: ParsedField[] = [];
      
      switch (parseMode) {
        case 'ATM_NDC':
          fields = parseNDC(hexData);
          break;
        case 'ATM_WINCOR':
          fields = parseWincor(hexData);
          break;
        case 'ISO_8583_1987':
          fields = parseIso8583(hexData, activeProfile);
          break;
      }

      if (fields.length === 0) {
        setError(t.messageParser?.errorParseFailed || 'Failed to parse message');
        return;
      }

      setParsedFields(fields);
    } catch (err) {
      setError(formatDiagnostic(err, messages.errors, t.messageParser.errorParseFailed));
    }
  }, [hexData, parseMode, activeProfile, t, messages]);

  const handleClear = useCallback(() => {
    setHexData('');
    setParsedFields([]);
    setError('');
  }, []);

  const copyResult = useCallback(() => {
    if (parsedFields.length > 0) {
      const text = parsedFields.map(f => `${f.field}: ${f.value} (${f.description})${f.raw && f.raw !== f.value ? ` · Hex ${f.raw}` : ''}`).join('\n');
      navigator.clipboard.writeText(text);
      message.success(t.common.copied);
    }
  }, [parsedFields, t]);

  const getInputLength = (): number => {
    return hexData.replace(/[\s\n\r]/g, '').length / 2;
  };

  const getModeDescription = (mode: ParseMode): string => {
    switch (mode) {
      case 'ATM_NDC':
        return t.messageParser?.ndcDesc || 'NCR NDC/DDC protocol for ATM communication';
      case 'ATM_WINCOR':
        return t.messageParser?.wincorDesc || 'Wincor Nixdorf protocol for ATM communication';
      case 'ISO_8583_1987':
        return t.messageParser?.iso8583Desc || 'ISO 8583:1987 financial transaction message format';
      default:
        return '';
    }
  };

  const columns = [
    {
      title: t.messageParser?.fieldName || 'Field',
      dataIndex: 'field',
      key: 'field',
      width: 140,
      render: (text: string) => (
        <span style={{ fontWeight: 600, color: '#1677ff' }}>{text}</span>
      ),
    },
    {
      title: t.messageParser?.length || 'Length',
      dataIndex: 'length',
      key: 'length',
      width: 80,
      render: (text: number) => (
        <span style={{ 
          background: isDark ? '#1a1a2e' : '#f0f5ff', 
          padding: '2px 8px', 
          borderRadius: '4px',
          color: isDark ? '#85a5ff' : '#597ef7',
          fontWeight: 500
        }}>{text}</span>
      ),
    },
    {
      title: t.messageParser?.value || 'Value',
      dataIndex: 'value',
      key: 'value',
      ellipsis: true,
      render: (text: string) => (
        <span style={{ 
          color: '#52c41a', 
          fontWeight: 600,
          background: '#f6ffed',
          padding: '2px 8px',
          borderRadius: '4px'
        }}>{text}</span>
      ),
    },
    {
      title: t.messageParser?.description || 'Description',
      dataIndex: 'description',
      key: 'description',
      ellipsis: true,
      render: (text: string) => (
        <span style={{ color: '#666', fontSize: '12px' }}>{text}</span>
      ),
    },
  ];

  return (
    <div style={{ animation: 'fadeIn 0.5s', width: '100%' }}>
      <Card  style={{ boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
          <Title level={4} style={{ marginTop: 0, marginBottom: 0, fontSize: '18px' }}>
            {t.messageParser?.title || 'Message Parser'}
          </Title>
          <CollapsibleInfo title={t.messageParser?.info || 'Parse Mode Information'}>
            <div>• {getModeDescription(parseMode)}</div>
            <div>• {t.messageParser?.hexInputInfo || 'Input must be valid hexadecimal data'}</div>
          </CollapsibleInfo>
        </div>
        <Text type="secondary" style={{ fontSize: '13px' }}>
          {t.messageParser?.description || 'Parse ATM and financial transaction messages'}
        </Text>

        <Divider style={{ margin: '16px 0' }} />

        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', width: '100%' }}>
          {/* Parse Mode Selection */}
          <div>
            <Text strong style={{ display: 'block', marginBottom: 8 }}>
              {t.messageParser?.parseMode || 'Parse Mode'}:
            </Text>
            <Segmented
              value={parseMode}
              onChange={(val) => {
                setParseMode(val as ParseMode);
                setParsedFields([]);
                setError('');
              }}
              options={[
                { label: 'ATM_NDC', value: 'ATM_NDC' },
                { label: 'ATM_WINCOR', value: 'ATM_WINCOR' },
                { label: 'ISO_8583_1987', value: 'ISO_8583_1987' },
              ]}
              block
              size="large"
            />
          </div>

          {parseMode === 'ISO_8583_1987' && (
            <div>
              <Text strong style={{ display: 'block', marginBottom: 8 }}>
                {messages.profile}
              </Text>
              <Space wrap>
                <Select aria-label={messages.profile} value={profile} style={{ minWidth: 160, maxWidth: 280 }} disabled={importing} options={[
                  { label: 'Packed BCD', value: 'bcd' }, { label: 'ASCII', value: 'ascii' },
                  ...Object.keys(customProfiles).map(value => ({ value, label: value.slice('custom:'.length) })),
                ]} onChange={(value) => { setProfile(value); setParsedFields([]); setError(''); }} />
                <Upload accept=".json,application/json" showUploadList={false} disabled={importing} beforeUpload={file => {
                  void importProfile(file);
                  return Upload.LIST_IGNORE;
                }}>
                  <Button loading={importing}>{messages.importProfile}</Button>
                </Upload>
                <Button onClick={() => downloadText('iso8583-profile.json', JSON.stringify(iso8583ProfileExample, null, 2), 'application/json')}>
                  {messages.profileTemplate}
                </Button>
                <Button onClick={() => setEditingProfile(true)} disabled={importing}>
                  {typeof activeProfile === 'string' ? messages.newProfile : messages.editProfile}
                </Button>
                {typeof activeProfile !== 'string' && <>
                  <Button onClick={() => downloadText('iso8583-custom-profile.json', JSON.stringify(activeProfile, null, 2), 'application/json')}>
                    {messages.exportProfile}
                  </Button>
                  <Popconfirm title={messages.deleteProfilePrompt} onConfirm={removeProfile}>
                    <Button danger>{messages.deleteProfile}</Button>
                  </Popconfirm>
                </>}
                {editingProfile && <IsoProfileEditor initialName={profile.startsWith('custom:') ? profile.slice(7, 127) : ''}
                  initialJson={JSON.stringify(typeof activeProfile === 'string' ? { base: activeProfile, fields: {} } : activeProfile, null, 2)}
                  onClose={() => setEditingProfile(false)} onSave={saveProfile} />}
                <CollapsibleInfo title={messages.profileReference}>
                  <div>{messages.profileBaseHelp}</div>
                  <div>{messages.profileLengthHelp}</div>
                  <div>{messages.profileHeaderHelp}</div>
                </CollapsibleInfo>
              </Space>
              <Text type="secondary" style={{ display: 'block', marginTop: 6 }}>
                {typeof activeProfile === 'string'
                  ? messages.builtinHelp : messages.customHelp}
              </Text>
              <Segmented<IsoOperation> aria-label={messages.operation} value={operation}
                style={{ marginTop: 12 }} onChange={value => {
                  setOperation(value);
                  if (value === 'compare') setOpenedCompare(true);
                  setError('');
                }} options={[
                  { label: t.common.parse, value: 'parse' },
                  { label: messages.compare, value: 'compare' },
                  { label: messages.build, value: 'build' },
                ]} />
            </div>
          )}

          {error && <Alert title={error} type="error" showIcon closable onClose={() => setError('')} />}

          {parseMode === 'ISO_8583_1987' && <>
            <div hidden={operation !== 'compare'}>
              {openedCompare && <IsoMessageCompare profile={activeProfile} initialExpected={hexData} />}
            </div>
            <div hidden={operation !== 'build'}>
              <IsoMessageBuilder key={buildSeed?.revision ?? 0} profile={activeProfile} seed={buildSeed?.data} onParse={hex => {
                setHexData(hex);
                setParsedFields(parseIso8583(hex, activeProfile));
                setError('');
                setOperation('parse');
              }} />
            </div>
          </>}

          {(parseMode !== 'ISO_8583_1987' || operation === 'parse') && <>

          {/* Hex Data Input */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <Text strong>
                {t.messageParser?.hexData || 'Hex Data'}:
              </Text>
              {parseMode === 'ISO_8583_1987' && typeof activeProfile === 'string' && <ExampleButton onClick={() => {
                setHexData(examples.profiles[activeProfile].request.hex); setError(''); setParsedFields([]);
              }} />}
              <LengthIndicator current={getInputLength()} valid={/^[0-9A-Fa-f\s]*$/.test(hexData) && hexData.replace(/\s/g, '').length % 2 === 0} />
            </div>
            <TextArea
              value={hexData}
              onChange={e => { setHexData(e.target.value); setParsedFields([]); setError(''); }}
              placeholder={t.messageParser?.placeholder || 'Enter hexadecimal message data to parse...'}
              autoSize={{ minRows: 6, maxRows: 12 }}
              style={{ fontFamily: 'JetBrains Mono, Consolas, Monaco, monospace', fontSize: '14px' }}
            />
          </div>

          {/* Action Buttons */}
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'flex-start', gap: 12, paddingLeft: 4 }}>
            <Button 
              type="primary" 
              icon={<SearchOutlined aria-hidden />}
              onClick={handleParse}
              disabled={parseMode === 'ISO_8583_1987' && importing}
              size="large"
            >
              {t.common.parse || 'Parse'}
            </Button>
            <Button 
              icon={<ClearOutlined />}
              onClick={handleClear}
              danger
              size="large"
            >
              {t.common.clear || 'Clear'}
            </Button>
          </div>

          {/* Parsed Result */}
          {parsedFields.length > 0 && (
            <Card 
              title={
                <span style={{ color: isDark ? '#52c41a' : '#389e0d', fontWeight: 600 }}>
                  <SearchOutlined style={{ marginRight: 8 }} />
                  {t.messageParser?.parsedResult || 'Parsed Result'}
                  <span style={{ 
                    marginLeft: 8, 
                    fontSize: '12px', 
                    fontWeight: 400, 
                    color: isDark ? '#95de64' : '#52c41a',
                    background: isDark ? 'rgba(82, 196, 26, 0.2)' : '#f6ffed',
                    padding: '2px 8px',
                    borderRadius: '10px'
                  }}>
                    {parsedFields.length} {t.messageParser?.fields || 'fields'}
                  </span>
                </span>
              }
              
              style={{ 
                background: isDark 
                  ? 'linear-gradient(135deg, #162312 0%, #1a2e1a 100%)'
                  : 'linear-gradient(135deg, #f6ffed 0%, #d9f7be 100%)',
                border: isDark ? '1px solid #274916' : '2px solid #95de64',
                boxShadow: isDark 
                  ? '0 4px 16px rgba(82, 196, 26, 0.15)' 
                  : '0 4px 16px rgba(82, 196, 26, 0.2)',
                borderRadius: '8px'
              }}
              headStyle={{
                borderBottom: isDark ? '1px solid #3c5a24' : '1px solid #b7eb8f',
                background: 'transparent'
              }}
              extra={
                <Space wrap>
                {parseMode === 'ISO_8583_1987' && <Button size="small" onClick={() => {
                  const data = {
                    mti: parsedFields.find(field => field.key === 'mti')?.value ?? '',
                    tpdu: parsedFields.find(field => field.key === 'tpdu')?.value ?? '',
                    fields: parsedFields.filter(field => field.key.startsWith('field_'))
                      .map(field => ({ field: Number(field.key.slice(6)), value: field.value })),
                    source: hexData,
                    profile: activeProfile,
                  };
                  setBuildSeed(previous => ({ data, revision: (previous?.revision ?? 0) + 1 }));
                  setOperation('build');
                }}>{messages.editInBuilder}</Button>}
                <Button 
                  type={isDark ? 'primary' : 'default'}
                  icon={<CopyOutlined />}
                  onClick={copyResult}
                  size="small"
                  style={{
                    background: isDark ? '#52c41a' : undefined,
                    borderColor: '#52c41a',
                    color: isDark ? '#fff' : '#52c41a',
                  }}
                >
                  {t.common.copy}
                </Button>
                </Space>
              }
            >
              <Table
                dataSource={parsedFields}
                expandable={{
                  rowExpandable: field => field.raw !== undefined,
                  expandedRowRender: field => (
                    <div style={{ overflowWrap: 'anywhere' }}>
                      <div>{messages.byteOffset} · {field.offset}</div>
                      <div>Hex · <code>{field.raw}</code></div>
                      {field.tlvError && <Text type="warning">{formatDiagnostic(field.tlvError, t.emv.errors, t.emv.parseFailed)}</Text>}
                      {field.tags && <><div>{messages.tagOffsets}</div>
                        <EmvTags tags={field.tags} offsets={{ tag: t.emv.tagOffset, value: t.emv.valueOffset }} /></>}
                    </div>
                  ),
                }}
                columns={columns}
                pagination={false}
                size="small"
                scroll={{ x: true }}
                rowClassName={(_, index) => index % 2 === 0 ? 'table-row-light' : 'table-row-dark'}
                style={{ 
                  fontFamily: 'JetBrains Mono, Consolas, Monaco, monospace',
                  fontSize: '13px'
                }}
              />
              <style>{`
                .table-row-light { background: ${isDark ? 'rgba(0, 0, 0, 0.3)' : 'rgba(255, 255, 255, 0.8)'}; }
                .table-row-dark { background: ${isDark ? 'rgba(0, 0, 0, 0.15)' : 'rgba(255, 255, 255, 0.5)'}; }
                .ant-table-thead > tr > th {
                  background: ${isDark 
                    ? 'linear-gradient(135deg, #1a2e1a 0%, #162312 100%)' 
                    : 'linear-gradient(135deg, #d9f7be 0%, #f6ffed 100%)'} !important;
                  color: ${isDark ? '#95de64' : '#237804'} !important;
                  font-weight: 600 !important;
                }
                .ant-table-cell { color: ${isDark ? '#b0b0b0' : '#333'} !important; }
              `}</style>
            </Card>
          )}
          </>}
        </div>
      </Card>
    </div>
  );
};

export default MessageParserTool;

