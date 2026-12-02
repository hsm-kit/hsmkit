import CryptoJS from 'crypto-js';
import { xorHex } from '@hsmkit/crypto-tools';
import { hexToWordArray } from './cryptoHex';
import { cleanHex, isValidHex } from './hex';

const KEY_MASK = 'C0C0C0C000000000C0C0C0C000000000';
const PIN_MASK = '00000000000000FF00000000000000FF';
const desOptions = { mode: CryptoJS.mode.ECB, padding: CryptoJS.pad.NoPadding };
const toHex = (value: bigint, width: number) => value.toString(16).padStart(width, '0').toUpperCase();
const tdes = (key: string, data: string) => CryptoJS.TripleDES.encrypt(hexToWordArray(data), hexToWordArray(key), desOptions).ciphertext.toString().toUpperCase();

export function deriveDukptPinKey(key: string, ksn: string, keyType: 'BDK' | 'IPEK' = 'BDK') {
  const inputKey = cleanHex(key);
  const serial = cleanHex(ksn);
  if (inputKey.length !== 32 || !isValidHex(inputKey)) throw new Error(`Invalid ${keyType}`);
  if (serial.length !== 20 || !isValidHex(serial)) throw new Error('Invalid KSN');
  const raw = BigInt(`0x${serial}`);
  const counter = raw & 0x1fffffn;
  if (counter === 0n) throw new Error('KSN transaction counter must be nonzero');
  let register = raw & ~0x1fffffn;
  const initialData = toHex(register, 20).slice(0, 16);
  let transactionKey = keyType === 'IPEK' ? inputKey : tdes(inputKey, initialData) + tdes(xorHex(inputKey, KEY_MASK), initialData);
  const encryptRegister = (key: string, serial: string) => {
    const left = key.slice(0, 16);
    const right = key.slice(16);
    const encrypted = CryptoJS.DES.encrypt(hexToWordArray(xorHex(right, serial)), hexToWordArray(left), desOptions).ciphertext;
    return xorHex(right, encrypted.toString());
  };
  for (let bit = 0x100000n; bit > 0n; bit >>= 1n) {
    if (!(counter & bit)) continue;
    register |= bit;
    const serial = toHex(register, 20).slice(-16);
    transactionKey = encryptRegister(xorHex(transactionKey, KEY_MASK), serial) + encryptRegister(transactionKey, serial);
  }
  return xorHex(transactionKey, PIN_MASK);
}

export const dukptPinVectors = [
  { id: 'TDES DUKPT PIN · BDK', type: 'BDK', key: '0123456789ABCDEFFEDCBA9876543210', ksn: 'FFFF9876543210E00008', expected: '27F66D5244FF621EAA6F6120EDEB427F' },
  { id: 'TDES DUKPT PIN · IPEK', type: 'IPEK', key: '6AC292FAA1315B4D858AB3A3D7D5933A', ksn: 'FFFF9876543210E00008', expected: '27F66D5244FF621EAA6F6120EDEB427F' },
] as const;

const workingKeyTypes = {
  '2TDEA': { id: '0000', bits: 128 },
  '3TDEA': { id: '0001', bits: 192 },
  'AES-128': { id: '0002', bits: 128 },
  'AES-192': { id: '0003', bits: 192 },
  'AES-256': { id: '0004', bits: 256 },
} as const;
export type DukptWorkingKeyType = keyof typeof workingKeyTypes;
export const dukptAesUsages = {
  pin: '1000', macGenerate: '2000', macVerify: '2001', mac: '2002', encrypt: '3000', decrypt: '3001', data: '3002',
} as const;
export type DukptAesUsage = keyof typeof dukptAesUsages;

export function deriveAesDukptKey(key: string, ksn: string, input: 'BDK' | 'IK', type: DukptWorkingKeyType, usage: DukptAesUsage) {
  const baseKey = cleanHex(key);
  const serial = cleanHex(ksn);
  if (![32, 48, 64].includes(baseKey.length) || !isValidHex(baseKey)) throw new Error('The BDK or IK must be a 16-, 24-, or 32-byte AES key');
  if (serial.length !== 24 || !isValidHex(serial)) throw new Error('KSN must be 12 bytes');
  const counter = BigInt(`0x${serial.slice(16)}`);
  if (counter === 0n) throw new Error('KSN transaction counter must be nonzero');
  const workingType = workingKeyTypes[type];
  const derivationType = workingKeyTypes[`AES-${baseKey.length * 4}` as 'AES-128' | 'AES-192' | 'AES-256'];
  if (workingType.bits > derivationType.bits) throw new Error('The working key cannot exceed the derivation key length');
  const derive = (source: string, target: typeof workingKeyTypes[DukptWorkingKeyType], purpose: string, context: string) => {
    const sourceKey = hexToWordArray(source);
    let result = '';
    for (let block = 1n; result.length * 4 < target.bits; block++) {
      const data = `01${toHex(block, 2)}${purpose}${target.id}${toHex(BigInt(target.bits), 4)}${context}`;
      result += CryptoJS.AES.encrypt(hexToWordArray(data), sourceKey, desOptions).ciphertext.toString().toUpperCase();
    }
    return result.slice(0, target.bits / 4);
  };
  let transactionKey = input === 'BDK' ? derive(baseKey, derivationType, '8001', serial.slice(0, 16)) : baseKey;
  let register = 0n;
  const context = (value: bigint) => serial.slice(8, 16) + toHex(value, 8);
  for (let bit = 0x80000000n; bit > 0n; bit >>= 1n) {
    if (!(counter & bit)) continue;
    register |= bit;
    transactionKey = derive(transactionKey, derivationType, '8000', context(register));
  }
  return derive(transactionKey, workingType, dukptAesUsages[usage], context(counter));
}

// Expected values produced by the independent X9.24-3 Java implementation.
export const dukptAesVectors = [
  { id: 'AES-128 DUKPT PIN · BDK', type: 'AES-128', input: 'BDK', usage: 'pin', key: '000102030405060708090A0B0C0D0E0F', ksn: '123456789012345680000003', expected: 'FF7A2F12A24455B03E4993071178BA3F' },
  { id: 'AES-192 DUKPT PIN · IK', type: 'AES-192', input: 'IK', usage: 'pin', key: '57A72C01FA8C1F8FE9A883F2813502ED7E7D7501B8895C11', ksn: '123456789012345680000003', expected: 'F7DCBEC9EB9BB2F85BB9086E206D5EC68F1A01DA3A3FAFE4' },
  { id: 'AES-256 DUKPT PIN · BDK', type: 'AES-256', input: 'BDK', usage: 'pin', key: '000102030405060708090A0B0C0D0E0F101112131415161718191A1B1C1D1E1F', ksn: '123456789012345680000003', expected: 'A0942D410949074CC37938A12251AAEB9542BBB885B84A3027EE23C7E89BE046' },
  { id: 'AES-256 DUKPT PIN · IK', type: 'AES-256', input: 'IK', usage: 'pin', key: 'E9DD38205742D4FD7ABEBD0FD88D046FEB488729872EECC1CCA3D942627626D0', ksn: '123456789012345680000003', expected: 'A0942D410949074CC37938A12251AAEB9542BBB885B84A3027EE23C7E89BE046' },
  { id: 'AES DUKPT → 2TDEA MAC · BDK', type: '2TDEA', input: 'BDK', usage: 'mac', key: '000102030405060708090A0B0C0D0E0F', ksn: '123456789012345600000001', expected: 'A8175EEC582E85342924593F38249B23' },
] as const;
