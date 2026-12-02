import { useState } from 'react';
import { Alert, Input, Modal, Space } from 'antd';
import { useLanguage } from '../../hooks/useLanguage';
import { readIso8583Profile, type CustomIso8583Profile } from '../../utils/iso8583';
import { formatDiagnostic, ToolDiagnostic } from '../../utils/toolDiagnostic';
import { maxProfileBytes } from '../../utils/iso8583Profiles';

export function IsoProfileEditor({ initialName, initialJson, onClose, onSave }: {
  initialName: string;
  initialJson: string;
  onClose: () => void;
  onSave: (name: string, profile: CustomIso8583Profile) => void;
}) {
  const { t } = useLanguage();
  const messages = t.iso8583;
  const [name, setName] = useState(initialName);
  const [json, setJson] = useState(initialJson);
  const [error, setError] = useState('');

  function save() {
    setError('');
    try {
      if (!name.trim()) throw new ToolDiagnostic('Enter a profile name.', 'profileRequired');
      if (new TextEncoder().encode(json).length > maxProfileBytes) {
        throw new ToolDiagnostic('Profile files are limited to 64 KiB.', 'profileSize');
      }
      onSave(name.trim(), readIso8583Profile(json));
    } catch (error) {
      setError(formatDiagnostic(error, messages.errors, messages.errors.profileStorage));
    }
  }

  return <Modal open title={messages.editMessageProfile} onCancel={onClose} onOk={save}
    okText={messages.saveInBrowser} cancelText={t.common.cancel}>
    <Space orientation="vertical" style={{ width: '100%' }}>
      <label>{messages.profileName}<Input value={name} onChange={event => setName(event.target.value)} maxLength={120} /></label>
      <label>{messages.profileJson}<Input.TextArea value={json} onChange={event => setJson(event.target.value)} rows={12}
        spellCheck={false} style={{ fontFamily: 'monospace' }} /></label>
      {error && <Alert type="error" title={error} showIcon />}
    </Space>
  </Modal>;
}
