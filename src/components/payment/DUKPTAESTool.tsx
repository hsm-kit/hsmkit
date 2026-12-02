import React, { useState } from 'react';
import { Alert, Card, Button, Tabs, Input, Segmented, message, Typography, Divider } from 'antd';
import { LockOutlined, UnlockOutlined, KeyOutlined, CalculatorOutlined } from '@ant-design/icons';
import { useLanguage } from '../../hooks/useLanguage';
import { useTheme } from '../../hooks/useTheme';
import { CollapsibleInfo, ResultCard, ExampleButton, FieldLabel } from '../common';
import CryptoJS from 'crypto-js';
import { calculateCmac } from '../../utils/cmac';
import { cleanHex, isValidHex } from '../../utils/hex';
import { examples } from '../../data/examples';
import { VectorChecks } from '../common/VectorChecks';
import { readVectorChoice, readVectorHex } from '../../utils/toolVectors';
import { deriveAesDukptKey, dukptAesUsages, dukptAesVectors, type DukptAesUsage, type DukptWorkingKeyType as WorkingKeyType } from '../../utils/dukpt';

const { Title, Text } = Typography;
const { TextArea } = Input;

// Encrypt/Decrypt PIN
const processPIN = (
  pek: string,
  pinBlock: string,
  keyType: WorkingKeyType,
  isEncrypt: boolean
): string => {
  const cleanPek = pek.replace(/\s/g, '').toUpperCase();
  const cleanPin = pinBlock.replace(/\s/g, '').toUpperCase();
  
  const key = CryptoJS.enc.Hex.parse(cleanPek);
  const data = CryptoJS.enc.Hex.parse(cleanPin);
  
  if (keyType === '2TDEA' || keyType === '3TDEA') {
    if (isEncrypt) {
      return CryptoJS.TripleDES.encrypt(data, key, {
        mode: CryptoJS.mode.ECB,
        padding: CryptoJS.pad.NoPadding,
      }).ciphertext.toString().toUpperCase();
    } else {
      const ciphertext = CryptoJS.enc.Hex.parse(cleanPin);
      return CryptoJS.TripleDES.decrypt(
        { ciphertext } as CryptoJS.lib.CipherParams,
        key,
        {
          mode: CryptoJS.mode.ECB,
          padding: CryptoJS.pad.NoPadding,
        }
      ).toString().toUpperCase();
    }
  } else {
    if (isEncrypt) {
      return CryptoJS.AES.encrypt(data, key, {
        mode: CryptoJS.mode.ECB,
        padding: CryptoJS.pad.NoPadding,
      }).ciphertext.toString().toUpperCase();
    } else {
      const ciphertext = CryptoJS.enc.Hex.parse(cleanPin);
      return CryptoJS.AES.decrypt(
        { ciphertext } as CryptoJS.lib.CipherParams,
        key,
        {
          mode: CryptoJS.mode.ECB,
          padding: CryptoJS.pad.NoPadding,
        }
      ).toString().toUpperCase();
    }
  }
};

const calculateMAC = (macKey: string, data: string, keyType: WorkingKeyType): string => {
  const key = CryptoJS.enc.Hex.parse(macKey);
  if (keyType !== '2TDEA' && keyType !== '3TDEA') {
    return calculateCmac('AES', key, CryptoJS.enc.Hex.parse(data));
  }
  const paddedData = data.padEnd(Math.ceil(data.length / 16) * 16, '0');
  const encrypted = CryptoJS.TripleDES.encrypt(CryptoJS.enc.Hex.parse(paddedData), key, {
    mode: CryptoJS.mode.CBC,
    padding: CryptoJS.pad.NoPadding,
    iv: CryptoJS.enc.Hex.parse('0000000000000000'),
  });
  return encrypted.ciphertext.toString().slice(-16).toUpperCase();
};

// Process Data
const processData = (
  dek: string,
  data: string,
  keyType: WorkingKeyType,
  isEncrypt: boolean
): string => {
  const cleanDek = dek.replace(/\s/g, '').toUpperCase();
  const cleanData = data.replace(/\s/g, '').toUpperCase();
  
  const key = CryptoJS.enc.Hex.parse(cleanDek);
  
  if (keyType === '2TDEA' || keyType === '3TDEA') {
    if (isEncrypt) {
      const dataWords = CryptoJS.enc.Hex.parse(cleanData);
      return CryptoJS.TripleDES.encrypt(dataWords, key, {
        mode: CryptoJS.mode.ECB,
        padding: CryptoJS.pad.NoPadding,
      }).ciphertext.toString().toUpperCase();
    } else {
      const ciphertext = CryptoJS.enc.Hex.parse(cleanData);
      return CryptoJS.TripleDES.decrypt(
        { ciphertext } as CryptoJS.lib.CipherParams,
        key,
        {
          mode: CryptoJS.mode.ECB,
          padding: CryptoJS.pad.NoPadding,
        }
      ).toString().toUpperCase();
    }
  } else {
    if (isEncrypt) {
      const dataWords = CryptoJS.enc.Hex.parse(cleanData);
      return CryptoJS.AES.encrypt(dataWords, key, {
        mode: CryptoJS.mode.ECB,
        padding: CryptoJS.pad.NoPadding,
      }).ciphertext.toString().toUpperCase();
    } else {
      const ciphertext = CryptoJS.enc.Hex.parse(cleanData);
      return CryptoJS.AES.decrypt(
        { ciphertext } as CryptoJS.lib.CipherParams,
        key,
        {
          mode: CryptoJS.mode.ECB,
          padding: CryptoJS.pad.NoPadding,
        }
      ).toString().toUpperCase();
    }
  }
};

const DUKPTAESTool: React.FC = () => {
  const { t } = useLanguage();
  const { isDark } = useTheme();
  
  // Working Key Derivation
  const [keyDesignation, setKeyDesignation] = useState<'BDK' | 'IK'>('BDK');
  const [workingKeyType, setWorkingKeyType] = useState<WorkingKeyType>('AES-128');
  const isTdea = workingKeyType === '2TDEA' || workingKeyType === '3TDEA';
  const macAlgorithm = isTdea ? 'TDES CBC-MAC' : 'AES-CMAC';
  const [bdk, setBdk] = useState('');
  const [usage, setUsage] = useState<DukptAesUsage>('pin');
  const usageOptions: { value: DukptAesUsage; label: string }[] = [
    { value: 'pin', label: t.dukptControls.pin },
    { value: 'macGenerate', label: t.dukptControls.macGenerate },
    { value: 'macVerify', label: t.dukptControls.macVerify },
    { value: 'mac', label: t.dukptControls.mac },
    { value: 'encrypt', label: t.dukptControls.encrypt },
    { value: 'decrypt', label: t.dukptControls.decrypt },
    { value: 'data', label: t.dukptControls.data },
  ];
  const [ksn, setKsn] = useState('');
  const [derivedKey, setDerivedKey] = useState('');
  const [derivError, setDerivError] = useState('');
  
  // DUKPT PIN
  const [pinPek, setPinPek] = useState('');
  const [pinBlock, setPinBlock] = useState('');
  const [pinResult, setPinResult] = useState('');
  const [pinError, setPinError] = useState('');
  
  // DUKPT MAC
  const [macGen, setMacGen] = useState('');
  const [macData, setMacData] = useState('');
  const [macResult, setMacResult] = useState('');
  const [macError, setMacError] = useState('');
  
  // DUKPT DATA
  const [dek, setDek] = useState('');
  const [dataInputType, setDataInputType] = useState<'ASCII' | 'Hexadecimal'>('Hexadecimal');
  const [dataInput, setDataInput] = useState('');
  const [dataResult, setDataResult] = useState('');
  const [dataError, setDataError] = useState('');

  function updateWorkingKeyType(type: WorkingKeyType) {
    setWorkingKeyType(type);
    setMacResult('');
    setMacError('');
  }

  const sanitizeHex = (value: string) => {
    return value.replace(/[^0-9A-Fa-f]/g, '').toUpperCase();
  };

  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      message.success(t.common?.copied || 'Copied to clipboard!');
    } catch {
      message.error(t.common?.copyFailed || 'Failed to copy');
    }
  };

  // Get expected key length based on key type
  const getExpectedKeyLength = (keyType: WorkingKeyType): number => {
    switch (keyType) {
      case '2TDEA':
      case 'AES-128':
        return 32;
      case '3TDEA':
      case 'AES-192':
        return 48;
      case 'AES-256':
        return 64;
      default:
        return 32;
    }
  };

  // Working Key Derivation Handler
  const handleDeriveKey = () => {
    setDerivError('');
    setDerivedKey('');
    
    try {
      setDerivedKey(deriveAesDukptKey(bdk, ksn, keyDesignation, workingKeyType, usage));
    } catch (error) {
      setDerivError(error instanceof Error ? error.message : String(error));
    }
  };

  // PIN Encryption Handler
  const handleEncryptPIN = () => {
    setPinError('');
    setPinResult('');
    
    const cleanPek = sanitizeHex(pinPek);
    const cleanPin = sanitizeHex(pinBlock);
    const expectedLength = getExpectedKeyLength(workingKeyType);
    
    if (cleanPek.length !== expectedLength) {
      setPinError(t.dukptAes?.errorInvalidPekLength?.replace('{expectedLength}', expectedLength.toString()) || `PEK must be ${expectedLength} hex characters`);
      return;
    }
    if (cleanPin.length !== 32) {
      setPinError(t.dukptAes?.errorInvalidPinBlock || 'PIN block must be 32 hex characters');
      return;
    }
    
    try {
      const encrypted = processPIN(cleanPek, cleanPin, workingKeyType, true);
      setPinResult(encrypted);
    } catch {
      setPinError(t.dukptAes?.errorEncryption || 'Failed to encrypt PIN block');
    }
  };

  // PIN Decryption Handler
  const handleDecryptPIN = () => {
    setPinError('');
    setPinResult('');
    
    const cleanPek = sanitizeHex(pinPek);
    const cleanPin = sanitizeHex(pinBlock);
    const expectedLength = getExpectedKeyLength(workingKeyType);
    
    if (cleanPek.length !== expectedLength) {
      setPinError(t.dukptAes?.errorInvalidPekLength?.replace('{expectedLength}', expectedLength.toString()) || `PEK must be ${expectedLength} hex characters`);
      return;
    }
    if (cleanPin.length !== 32) {
      setPinError(t.dukptAes?.errorInvalidPinBlock || 'PIN block must be 32 hex characters');
      return;
    }
    
    try {
      const decrypted = processPIN(cleanPek, cleanPin, workingKeyType, false);
      setPinResult(decrypted);
    } catch {
      setPinError(t.dukptAes?.errorDecryption || 'Failed to decrypt PIN block');
    }
  };

  // MAC Calculation Handler
  const handleCalculateMAC = () => {
    setMacError('');
    setMacResult('');
    
    const cleanMac = cleanHex(macGen);
    const cleanData = cleanHex(macData);
    const expectedLength = getExpectedKeyLength(workingKeyType);
    
    if (cleanMac.length !== expectedLength || !isValidHex(cleanMac)) {
      setMacError(t.dukptAes?.errorInvalidMacLength?.replace('{expectedLength}', expectedLength.toString()) || `MAC Gen. must be ${expectedLength} hex characters`);
      return;
    }
    if (!isValidHex(cleanData) || (isTdea && !cleanData)) {
      setMacError(t.dukptControls.wholeBytes);
      return;
    }
    
    try {
      const mac = calculateMAC(cleanMac, cleanData, workingKeyType);
      setMacResult(mac);
    } catch {
      setMacError(t.dukptAes?.errorMacCalculation || 'Failed to calculate MAC');
    }
  };

  // Data Encryption Handler
  const handleEncryptData = () => {
    setDataError('');
    setDataResult('');
    
    const cleanDek = sanitizeHex(dek);
    let cleanData = dataInput;
    const expectedLength = getExpectedKeyLength(workingKeyType);
    
    if (dataInputType === 'Hexadecimal') {
      cleanData = sanitizeHex(dataInput);
    } else {
      // Convert ASCII to hex
      cleanData = dataInput.split('').map(c => c.charCodeAt(0).toString(16).padStart(2, '0')).join('').toUpperCase();
    }
    
    if (cleanDek.length !== expectedLength) {
      setDataError(t.dukptAes?.errorInvalidDekLength?.replace('{expectedLength}', expectedLength.toString()) || `DEK must be ${expectedLength} hex characters`);
      return;
    }
    if (cleanData.length === 0) {
      setDataError(t.dukptAes?.errorInvalidData || 'Data is required');
      return;
    }
    
    // Pad to block size
    const blockSize = (workingKeyType === '2TDEA' || workingKeyType === '3TDEA') ? 16 : 32;
    if (cleanData.length % blockSize !== 0) {
      cleanData = cleanData.padEnd(Math.ceil(cleanData.length / blockSize) * blockSize, '0');
    }
    
    try {
      const encrypted = processData(cleanDek, cleanData, workingKeyType, true);
      setDataResult(encrypted);
    } catch {
      setDataError(t.dukptAes?.errorDataEncryption || 'Failed to encrypt data');
    }
  };

  // Data Decryption Handler
  const handleDecryptData = () => {
    setDataError('');
    setDataResult('');
    
    const cleanDek = sanitizeHex(dek);
    const cleanData = sanitizeHex(dataInput);
    const expectedLength = getExpectedKeyLength(workingKeyType);
    const blockSize = (workingKeyType === '2TDEA' || workingKeyType === '3TDEA') ? 16 : 32;
    
    if (cleanDek.length !== expectedLength) {
      setDataError(t.dukptAes?.errorInvalidDekLength?.replace('{expectedLength}', expectedLength.toString()) || `DEK must be ${expectedLength} hex characters`);
      return;
    }
    if (cleanData.length === 0) {
      setDataError(t.dukptAes?.errorInvalidData || 'Data is required');
      return;
    }
    if (cleanData.length % blockSize !== 0) {
      setDataError(t.dukptAes?.errorInvalidEncryptedData?.replace('{blockSize}', blockSize.toString()) || `Encrypted data must be multiple of ${blockSize} hex characters`);
      return;
    }
    
    try {
      const decrypted = processData(cleanDek, cleanData, workingKeyType, false);
      setDataResult(decrypted);
    } catch {
      setDataError(t.dukptAes?.errorDataDecryption || 'Failed to decrypt data');
    }
  };

  const derivationTab = (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div>
        <Text strong style={{ display: 'block', marginBottom: 8 }}>
          {t.dukptAes?.inputKeyDesignation || 'Input key designation'}:
        </Text>
        <Segmented
          value={keyDesignation}
          onChange={(value) => setKeyDesignation(value as 'BDK' | 'IK')}
          options={[
            { label: t.dukptAes?.bdk || 'BDK', value: 'BDK' },
            { label: t.dukptAes?.ik || 'IK', value: 'IK' },
          ]}
          block
        />
      </div>

      <div>
        <FieldLabel label={`${keyDesignation}:`} current={sanitizeHex(bdk).length} expected={[32, 48, 64]} extra={
          <ExampleButton onClick={() => {
            const length = getExpectedKeyLength(workingKeyType);
            const example = dukptAesVectors.find(item => item.input === keyDesignation && item.key.length >= length)!;
            setBdk(example.key);
            setKsn(example.ksn);
            setDerivedKey('');
            setDerivError('');
            setMacData(examples.dukptAes.macData);
            setMacResult('');
            setMacError('');
            setDataInput(examples.dukptAes.data);
          }} />
        } />
        <Input
          value={bdk}
          onChange={e => setBdk(sanitizeHex(e.target.value))}
          placeholder="FEDCBA9876543210F1F1F1F1F1F1F1F1"
          maxLength={64}
          style={{ 
            fontFamily: 'JetBrains Mono, Consolas, Monaco, monospace',
            fontSize: '14px'
          }}
          size="large"
        />
      </div>

      <div>
        <Text strong style={{ display: 'block', marginBottom: 8 }}>
          {t.dukptAes?.workingKeyType || 'Working key type'}:
        </Text>
        <Segmented
          value={workingKeyType}
          onChange={(value) => updateWorkingKeyType(value as WorkingKeyType)}
          options={[
            { label: '2TDEA', value: '2TDEA' },
            { label: '3TDEA', value: '3TDEA' },
            { label: 'AES-128', value: 'AES-128' },
            { label: 'AES-192', value: 'AES-192' },
            { label: 'AES-256', value: 'AES-256' },
          ]}
          block
        />
      </div>

      <div>
        <label htmlFor="dukpt-aes-key-usage">{t.dukptControls.workingKeyUsage}</label>
        <select id="dukpt-aes-key-usage" value={usage}
          style={{ display: 'block', marginTop: 6, padding: '7px 10px', maxWidth: '100%', colorScheme: isDark ? 'dark' : 'light' }}
          onChange={event => {
            setUsage(event.target.value as DukptAesUsage);
            setDerivedKey('');
            setDerivError('');
          }}>
          {usageOptions.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select>
      </div>

      <div>
        <FieldLabel label={`${t.dukptAes?.ksn || 'KSN'}:`} current={sanitizeHex(ksn).length} expected={24} />
        <Input
          value={ksn}
          onChange={e => setKsn(sanitizeHex(e.target.value))}
          placeholder="11111111C14017E00000"
          maxLength={24}
          style={{ 
            fontFamily: 'JetBrains Mono, Consolas, Monaco, monospace',
            fontSize: '14px'
          }}
          size="large"
        />
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'flex-start', gap: 12, paddingLeft: 4 }}>
        <Button
          type="primary"
          size="large"
          icon={<KeyOutlined />}
          onClick={handleDeriveKey}
        >
          {t.dukptAes?.deriveKey || 'Derive Key'}
        </Button>
      </div>

      {derivError && (
        <div style={{ 
          padding: '12px 16px', 
          background: isDark ? '#2a1215' : '#fff2f0',
          border: `1px solid ${isDark ? '#58181c' : '#ffccc7'}`,
          borderRadius: '6px'
        }}>
          <Text type="danger" style={{ fontSize: '13px' }}>{derivError}</Text>
        </div>
      )}

      {derivedKey && (
        <ResultCard
          title={`${t.dukptAes?.workingKey || 'Working Key'}: [${derivedKey.length}]`}
          result={derivedKey}
          onCopy={() => handleCopy(derivedKey)}
          icon={<KeyOutlined />}
        />
      )}
    </div>
  );

  const pinTab = (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div>
        <FieldLabel label={`${t.dukptAes?.pek || 'PEK'}:`} current={sanitizeHex(pinPek).length} expected={getExpectedKeyLength(workingKeyType)} />
        <Input
          value={pinPek}
          onChange={e => setPinPek(sanitizeHex(e.target.value))}
          placeholder="4EC2A2974ECA53F5691E5273963EBE5C"
          maxLength={64}
          style={{ 
            fontFamily: 'JetBrains Mono, Consolas, Monaco, monospace',
            fontSize: '14px'
          }}
          size="large"
        />
      </div>

      <div>
        <FieldLabel label={`${t.dukptAes?.pinBlock || 'PIN block'}:`} current={sanitizeHex(pinBlock).length} expected={32} />
        <Input
          value={pinBlock}
          onChange={e => setPinBlock(sanitizeHex(e.target.value))}
          placeholder="11111111C14017E00000"
          maxLength={32}
          style={{ 
            fontFamily: 'JetBrains Mono, Consolas, Monaco, monospace',
            fontSize: '14px'
          }}
          size="large"
        />
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'flex-start', gap: 12, paddingLeft: 4 }}>
        <Button
          type="primary"
          size="large"
          icon={<LockOutlined />}
          onClick={handleEncryptPIN}
        >
          {t.dukptAes?.encrypt || 'Encrypt'}
        </Button>
        <Button
          type="default"
          size="large"
          icon={<UnlockOutlined />}
          onClick={handleDecryptPIN}
        >
          {t.dukptAes?.decrypt || 'Decrypt'}
        </Button>
      </div>

      {pinError && (
        <div style={{ 
          padding: '12px 16px', 
          background: isDark ? '#2a1215' : '#fff2f0',
          border: `1px solid ${isDark ? '#58181c' : '#ffccc7'}`,
          borderRadius: '6px'
        }}>
          <Text type="danger" style={{ fontSize: '13px' }}>{pinError}</Text>
        </div>
      )}

      {pinResult && (
        <ResultCard
          title={t.common?.result || 'Result'}
          result={pinResult}
          onCopy={() => handleCopy(pinResult)}
          icon={<LockOutlined />}
        />
      )}
    </div>
  );

  const macTab = (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <Text type="secondary">{macAlgorithm}{isTdea ? (` · ${t.dukptControls.zeroPadding}`) : ' · 128 bit'}</Text>
      <div>
        <FieldLabel label={`${t.dukptAes?.macGen || 'MAC Gen.'}:`} current={cleanHex(macGen).length} valid={isValidHex(cleanHex(macGen))} expected={getExpectedKeyLength(workingKeyType)} />
        <Input
          value={macGen}
          onChange={e => { setMacGen(e.target.value.toUpperCase()); setMacResult(''); setMacError(''); }}
          placeholder="4EC2A2974ECA53F5691E5273963EBE5C"
          style={{ 
            fontFamily: 'JetBrains Mono, Consolas, Monaco, monospace',
            fontSize: '14px'
          }}
          size="large"
        />
      </div>

      <div>
        <FieldLabel label={`${t.dukptAes?.data || 'Data'}:`} current={cleanHex(macData).length} valid={isValidHex(cleanHex(macData))} />
        <TextArea
          value={macData}
          onChange={e => { setMacData(e.target.value.toUpperCase()); setMacResult(''); setMacError(''); }}
          placeholder="Enter hex data"
          autoSize={{ minRows: 8, maxRows: 16 }}
          style={{ 
            fontFamily: 'JetBrains Mono, Consolas, Monaco, monospace',
            fontSize: '14px'
          }}
        />
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'flex-start', gap: 12, paddingLeft: 4 }}>
        <Button
          type="primary"
          size="large"
          icon={<CalculatorOutlined />}
          onClick={handleCalculateMAC}
        >
          {t.dukptAes?.calculateMac || 'Calculate MAC'}
        </Button>
      </div>

      {macError && (
        <div style={{ 
          padding: '12px 16px', 
          background: isDark ? '#2a1215' : '#fff2f0',
          border: `1px solid ${isDark ? '#58181c' : '#ffccc7'}`,
          borderRadius: '6px'
        }}>
          <Text type="danger" style={{ fontSize: '13px' }}>{macError}</Text>
        </div>
      )}

      {macResult && (
        <ResultCard
          title={macAlgorithm}
          result={macResult}
          onCopy={() => handleCopy(macResult)}
          icon={<CalculatorOutlined />}
        />
      )}
    </div>
  );

  const dataTab = (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div>
        <FieldLabel label={`${t.dukptAes?.dek || 'DEK'}:`} current={sanitizeHex(dek).length} expected={getExpectedKeyLength(workingKeyType)} />
        <Input
          value={dek}
          onChange={e => setDek(sanitizeHex(e.target.value))}
          placeholder="4EC2A2974ECA53F5691E5273963EBE5C"
          maxLength={64}
          style={{ 
            fontFamily: 'JetBrains Mono, Consolas, Monaco, monospace',
            fontSize: '14px'
          }}
          size="large"
        />
      </div>

      <div>
        <Text strong style={{ display: 'block', marginBottom: 8 }}>
          {t.dukptAes?.dataInput || 'Data input'}:
        </Text>
        <Segmented
          value={dataInputType}
          onChange={(value) => setDataInputType(value as 'ASCII' | 'Hexadecimal')}
          options={[
            { label: t.dukptAes?.ascii || 'ASCII', value: 'ASCII' },
            { label: t.dukptAes?.hexadecimal || 'Hexadecimal', value: 'Hexadecimal' },
          ]}
          block
        />
      </div>

      <div>
        <FieldLabel
          label={`${t.dukptAes?.data || 'Data'}:`}
          current={dataInputType === 'Hexadecimal' ? sanitizeHex(dataInput).length : dataInput.length}
        />
        <TextArea
          value={dataInput}
          onChange={e => setDataInput(dataInputType === 'Hexadecimal' ? sanitizeHex(e.target.value) : e.target.value)}
          placeholder={dataInputType === 'Hexadecimal' ? 'Enter hex data' : 'Enter ASCII text'}
          autoSize={{ minRows: 8, maxRows: 16 }}
          style={{ 
            fontFamily: 'JetBrains Mono, Consolas, Monaco, monospace',
            fontSize: '14px'
          }}
        />
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'flex-start', gap: 12, paddingLeft: 4 }}>
        <Button
          type="primary"
          size="large"
          icon={<LockOutlined />}
          onClick={handleEncryptData}
        >
          {t.dukptAes?.encrypt || 'Encrypt'}
        </Button>
        <Button
          type="default"
          size="large"
          icon={<UnlockOutlined />}
          onClick={handleDecryptData}
        >
          {t.dukptAes?.decrypt || 'Decrypt'}
        </Button>
      </div>

      {dataError && (
        <div style={{ 
          padding: '12px 16px', 
          background: isDark ? '#2a1215' : '#fff2f0',
          border: `1px solid ${isDark ? '#58181c' : '#ffccc7'}`,
          borderRadius: '6px'
        }}>
          <Text type="danger" style={{ fontSize: '13px' }}>{dataError}</Text>
        </div>
      )}

      {dataResult && (
        <ResultCard
          title={t.common?.result || 'Result'}
          result={dataResult}
          onCopy={() => handleCopy(dataResult)}
          icon={<UnlockOutlined />}
        />
      )}
    </div>
  );

  function prepareDerivationVector(vector: { id: string; input: 'BDK' | 'IK'; type: WorkingKeyType; usage: DukptAesUsage; key: string; ksn: string; expected: string }) {
    return {
      id: vector.id, expected: vector.expected,
      run: () => deriveAesDukptKey(vector.key, vector.ksn, vector.input, vector.type, vector.usage),
      load: () => {
        setBdk(vector.key); setKsn(vector.ksn); updateWorkingKeyType(vector.type); setKeyDesignation(vector.input);
        setUsage(vector.usage); setDerivedKey(''); setDerivError('');
      },
    };
  }

  return (
    <div style={{ animation: 'fadeIn 0.5s', width: '100%' }}>
      <Card style={{ boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
          <Title level={4} style={{ marginTop: 0, marginBottom: 0, fontSize: '18px' }}>
            {t.dukptAes?.title || 'DUKPT (AES)'}
          </Title>
          <CollapsibleInfo title={t.dukptAes?.infoTitle || 'About DUKPT (AES)'}>
            <div>
              {t.dukptAes?.info1 || 'DUKPT (Derived Unique Key Per Transaction) with AES support extends the original DUKPT standard to use AES encryption algorithms.'}
            </div>
            <div style={{ marginTop: 8 }}>
              {t.dukptAes?.info2 || 'It supports 2TDEA, 3TDEA, AES-128, AES-192, and AES-256 encryption, providing enhanced security for modern payment systems while maintaining backward compatibility.'}
            </div>
          </CollapsibleInfo>
        </div>
        <Text type="secondary" style={{ fontSize: '13px' }}>
          {t.dukptAes?.subtitle || 'Derive keys and encrypt/decrypt data using DUKPT with AES support.'}
        </Text>

        <Divider style={{ margin: '16px 0' }} />

        <Alert type="warning" showIcon title={t.dukptAes.compatibilityNotice} style={{ marginBottom: 16 }} />

        <Tabs
          defaultActiveKey="derivation"
          items={[
            {
              key: 'derivation',
              label: t.dukptAes?.tabWorkingKeyDerivation || 'Working key derivation',
              children: derivationTab,
            },
            {
              key: 'pin',
              label: t.dukptAes?.tabDukptPin || 'DUKPT PIN',
              children: pinTab,
            },
            {
              key: 'mac',
              label: t.dukptAes?.tabDukptMac || 'DUKPT MAC',
              children: macTab,
            },
            {
              key: 'data',
              label: t.dukptAes?.tabDukptData || 'DUKPT DATA',
              children: dataTab,
            },
          ]}
        />
        <VectorChecks load={async () => dukptAesVectors.map(prepareDerivationVector)} vectorImport={{
          example: dukptAesVectors[0],
          prepare: vector => {
            const type = readVectorChoice(vector, 'type', ['2TDEA', '3TDEA', 'AES-128', 'AES-192', 'AES-256']);
            return prepareDerivationVector({
              id: vector.id, type,
              input: readVectorChoice(vector, 'input', ['BDK', 'IK']),
              usage: readVectorChoice(vector, 'usage', Object.keys(dukptAesUsages) as DukptAesUsage[]),
              key: readVectorHex(vector, 'key', [16, 24, 32]),
              ksn: readVectorHex(vector, 'ksn', [12]),
              expected: readVectorHex(vector, 'expected', [getExpectedKeyLength(type) / 2]),
            });
          },
        }} />
      </Card>
    </div>
  );
};

export default DUKPTAESTool;
