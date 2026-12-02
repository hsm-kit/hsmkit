import { useState } from 'react';
import { Alert, Button, Card, Descriptions, Input, Segmented, Space, Typography } from 'antd';
import { useLanguage } from '../../hooks/useLanguage';
import { cleanHex, isValidHex } from '../../utils/hex';

const { Title } = Typography;

// Version ID options
const VERSION_OPTIONS = [
  { value: '0', label: '0 - 3DES KBPK' },
  { value: '1', label: '1 - AES KBPK' },
];

// Key Usage options (73 types based on Thales specification)
const KEY_USAGE_OPTIONS = [
  // Letter-based codes
  { value: 'B0', label: 'B0 - Base Derivation Key (BDK-1)' },
  { value: 'B1', label: 'B1 - DUKPT Initial Key (IKEY/IPEK)' },
  { value: 'C0', label: 'C0 - Card Verification Key (Generic)' },
  { value: 'D0', label: 'D0 - Data Encryption Key (Generic)' },
  { value: 'E0', label: 'E0 - EMV/Chip card MK: App. Cryptogram (MKAC)' },
  { value: 'E1', label: 'E1 - EMV/Chip card MK: Sec. Mesg. for Conf. (MKSMC)' },
  { value: 'E2', label: 'E2 - EMV/Chip card MK: Sec. Mesg. for Int. (MKSMI)' },
  { value: 'E3', label: 'E3 - EMV/Chip card MK: Data Auth. Code (MKDAC)' },
  { value: 'E4', label: 'E4 - EMV/Chip card MK: Dynamic Numbers (MKDN)' },
  { value: 'E5', label: 'E5 - EMV/Chip card MK: Card Personalization' },
  { value: 'E6', label: 'E6 - EMV/Chip card MK: Other' },
  { value: 'E7', label: 'E7 - EMV/Master Personalization Key' },
  { value: 'I0', label: 'I0 - Initialization Value' },
  { value: 'K0', label: 'K0 - Key Encryption / Wrapping Key (Generic)' },
  { value: 'M0', label: 'M0 - ISO 16609 MAC algorithm 1 (using 3-DES)' },
  { value: 'M1', label: 'M1 - ISO 9797-1 MAC algorithm 1' },
  { value: 'M2', label: 'M2 - ISO 9797-1 MAC algorithm 2' },
  { value: 'M3', label: 'M3 - ISO 9797-1 MAC algorithm 3' },
  { value: 'M4', label: 'M4 - ISO 9797-1 MAC algorithm 4' },
  { value: 'M5', label: 'M5 - AES CBC MAC' },
  { value: 'M6', label: 'M6 - AES CMAC' },
  { value: 'P0', label: 'P0 - PIN Encryption Key (Generic)' },
  { value: 'V0', label: 'V0 - PIN Verification Key (Generic)' },
  { value: 'V1', label: 'V1 - PIN Verification Key (IBM 3624 algorithm)' },
  { value: 'V2', label: 'V2 - PIN Verification Key (Visa PVV algorithm)' },
  // Numeric codes 01-06
  { value: '01', label: '01 - WatchWord Key (WWK)' },
  { value: '02', label: '02 - RSA Public Key' },
  { value: '03', label: '03 - RSA Private Key (for signing/key mgt)' },
  { value: '04', label: '04 - RSA Private Key (for ICCs)' },
  { value: '05', label: '05 - RSA Private Key (for PIN translation)' },
  { value: '06', label: '06 - RSA Private Key (for TLS pre-master secret decr.)' },
  // Numeric codes 11-24
  { value: '11', label: '11 - Card Verification Key (American Express CSC)' },
  { value: '22', label: '22 - Zone Encryption Key (ZEK)' },
  { value: '23', label: '23 - Terminal Encryption Key (TEK)' },
  { value: '24', label: '24 - Key Encryption Key (Transport Key)' },
  // Numeric codes 31-43
  { value: '31', label: '31 - Visa Cash Master Load Key (KML)' },
  { value: '32', label: '32 - Dynamic CVV Master Key (MK-CVC3)' },
  { value: '33', label: '33 - Mob. Rmt. Mgmt. MK for msg. conf. (M_KEY_CONF)' },
  { value: '34', label: '34 - Mob. Rmt. Mgmt. MK for msg. int. (M_KEY_MAC)' },
  { value: '35', label: '35 - Mob. Rmt. Mgmt. SK for msg. conf. (MS_KEY_CONF)' },
  { value: '36', label: '36 - Mob. Rmt. Mgmt. SK for msg. int. (MS_KEY_MAC)' },
  { value: '37', label: '37 - EMV Card Key for cryptograms' },
  { value: '38', label: '38 - EMV Card Key for integrity' },
  { value: '39', label: '39 - EMV Card Key for encryption' },
  { value: '40', label: '40 - EMV Personalization System Key' },
  { value: '41', label: '41 - Base Derivation Key (BDK-2)' },
  { value: '42', label: '42 - Base Derivation Key (BDK-3)' },
  { value: '43', label: '43 - Base Derivation Key (BDK-4)' },
  // Numeric codes 47-49
  { value: '47', label: '47 - EMV Session Key for cryptograms' },
  { value: '48', label: '48 - EMV Session Key for integrity' },
  { value: '49', label: '49 - EMV Session Key for encryption' },
  // Numeric codes 51-55
  { value: '51', label: '51 - Terminal Key Encryption (TMK)' },
  { value: '52', label: '52 - Zone Key Encryption (ZMK)' },
  { value: '53', label: '53 - ZKA Master Key' },
  { value: '54', label: '54 - Key Encryption Key (KEK)' },
  { value: '55', label: '55 - Key Encryption Key (Transport Key)' },
  // Numeric codes 61-65 (HMAC)
  { value: '61', label: '61 - HMAC key (using SHA-1)' },
  { value: '62', label: '62 - HMAC key (using SHA-224)' },
  { value: '63', label: '63 - HMAC key (using SHA-256)' },
  { value: '64', label: '64 - HMAC key (using SHA-384)' },
  { value: '65', label: '65 - HMAC key (using SHA-512)' },
  // Numeric codes 71-73
  { value: '71', label: '71 - Terminal PIN Encryption Key (TPK)' },
  { value: '72', label: '72 - Zone PIN Encryption Key (ZPK)' },
  { value: '73', label: '73 - Trans. Key Scheme Terminal Key Register (TKR)' },
  // Extended numeric codes
  { value: '74', label: '74 - Trans. Key Scheme Zone Key Register (ZKR)' },
  { value: '75', label: '75 - Trans. Key Scheme Unique Key per Transaction (UKPT)' },
  { value: '76', label: '76 - Trans. Key Scheme Pin Encryption (PEUKPT)' },
  { value: '77', label: '77 - Trans. Key Scheme MAC (MEUKPT)' },
  { value: '78', label: '78 - Trans. Key Scheme Data Encryption (DEUKPT)' },
  { value: '79', label: '79 - Trans. Key Scheme Signature (SEUKPT)' },
  { value: '80', label: '80 - Trans. Key Scheme Card Authentication (CAUKPT)' },
  { value: '81', label: '81 - IBM CCA Operational Key' },
];

// Algorithm options
const ALGORITHM_OPTIONS = [
  { value: 'A', label: 'A - AES' },
  { value: 'D', label: 'D - DES' },
  { value: 'E', label: 'E - Elliptic Curve' },
  { value: 'H', label: 'H - HMAC' },
  { value: 'R', label: 'R - RSA' },
  { value: 'S', label: 'S - DSA' },
  { value: 'T', label: 'T - Triple DES' },
];

// Mode of Use options
const MODE_OF_USE_OPTIONS = [
  { value: 'B', label: 'B - Both Encrypt and Decrypt / Wrap and Unwrap' },
  { value: 'C', label: 'C - Both Generate and Verify' },
  { value: 'D', label: 'D - Decrypt / Unwrap Only' },
  { value: 'E', label: 'E - Encrypt / Wrap Only' },
  { value: 'G', label: 'G - Generate Only' },
  { value: 'N', label: 'N - No special restrictions or not applicable' },
  { value: 'S', label: 'S - Signature Only' },
  { value: 'T', label: 'T - Both Sign and Decrypt' },
  { value: 'V', label: 'V - Verify Only' },
  { value: 'X', label: 'X - Key used to derive other key(s)' },
  { value: 'Y', label: 'Y - Key used to create key variants' },
];

// Exportability options
const EXPORTABILITY_OPTIONS = [
  { value: 'E', label: 'E - May only be exported in a trusted key block' },
  { value: 'N', label: 'N - Not Exportable' },
  { value: 'S', label: 'S - Sensitive, Exportable with non-exportable under master key' },
];

const ThalesKeyBlockTool = () => {
  const { t, language } = useLanguage();
  const [encoding, setEncoding] = useState<'ascii' | 'hex'>('ascii');
  const [input, setInput] = useState('');
  const [header, setHeader] = useState('');
  const [error, setError] = useState('');
  const zh = language === 'zh';

  const edit = (value: string) => {
    setInput(value);
    setHeader('');
    setError('');
  };
  const inspect = () => {
    try {
      let block = input.trim();
      if (encoding === 'hex') {
        block = cleanHex(block);
        if (!isValidHex(block)) throw new Error(zh ? '请输入完整的十六进制字节。' : 'Enter complete hexadecimal bytes.');
        block = block.replace(/../g, byte => String.fromCharCode(parseInt(byte, 16)));
      }
      const parsed = block.slice(0, 17);
      if (!/^[01][0-9]{4}[A-Z0-9]{7}[0-9]{2}[A-Z0-9]{3}$/.test(parsed) || !/^[\x20-\x7e]+$/.test(block)) {
        throw new Error(zh ? '无法识别版本 0 或 1 的 ASCII 头部。' : 'Unable to read a version 0 or 1 ASCII header.');
      }
      setHeader(parsed);
      setError(Number(parsed.slice(1, 5)) === block.length ? '' : (
        zh ? '头部声明的长度与输入实际长度不同。' : 'The declared length differs from the input length.'
      ));
    } catch (error) {
      setHeader('');
      setError(error instanceof Error ? error.message : String(error));
    }
  };
  const explain = (options: { value: string; label: string }[], value: string) => options.find(option => option.value === value)?.label ?? value;
  const rows = [
    [t.thalesKeyBlock.versionId, explain(VERSION_OPTIONS, header[0])],
    [zh ? '声明长度' : 'Declared length', header.slice(1, 5)],
    [t.thalesKeyBlock.keyUsage, explain(KEY_USAGE_OPTIONS, header.slice(5, 7))],
    [t.thalesKeyBlock.algorithm, explain(ALGORITHM_OPTIONS, header[7])],
    [t.thalesKeyBlock.modeOfUse, explain(MODE_OF_USE_OPTIONS, header[8])],
    [t.thalesKeyBlock.keyVersionNum, header.slice(9, 11)],
    [t.thalesKeyBlock.exportability, explain(EXPORTABILITY_OPTIONS, header[11])],
    [t.thalesKeyBlock.optKeyBlocks, header.slice(12, 14)],
    ['LMK ID', header.slice(14, 16)],
  ];

  return <Card>
    <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
      <Title level={4} style={{ margin: 0 }}>{t.thalesKeyBlock.title}</Title>
      <Alert type="info" showIcon title={t.thalesKeyBlock.compatibilityNotice} />
      <Segmented<'ascii' | 'hex'> value={encoding} options={[{ label: 'ASCII', value: 'ascii' }, { label: 'Hex', value: 'hex' }]}
        onChange={value => { setEncoding(value); setHeader(''); setError(''); }} />
      <div>
        <label htmlFor="thales-key-block">{t.thalesKeyBlock.keyBlock || 'Key block'}</label>
        <Input.TextArea id="thales-key-block" value={input} onChange={event => edit(event.target.value)} rows={5} />
      </div>
      <Button type="primary" disabled={!input.trim()} onClick={inspect}>{zh ? '解析头部' : 'Inspect header'}</Button>
      {error && <Alert showIcon type={header ? 'warning' : 'error'} title={error} />}
      {header && <Descriptions bordered size="small" column={1} items={rows.map(([label, value], key) => ({ key, label, children: value }))} />}
    </Space>
  </Card>;
};

export default ThalesKeyBlockTool;
