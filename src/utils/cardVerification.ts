import CryptoJS from 'crypto-js';
import { xorHex } from '@hsmkit/crypto-tools';
import { cleanHex } from './hex';

export type StaticCardVerificationType = 'CVV' | 'CVV2' | 'iCVV';

const desBlock = { mode: CryptoJS.mode.ECB, padding: CryptoJS.pad.NoPadding };

export function calculateCardVerificationValue(
  cvkA: string,
  cvkB: string,
  pan: string,
  expiry: string,
  serviceCode: string,
  type: StaticCardVerificationType,
): string {
  const keyA = cleanHex(cvkA);
  const keyB = cleanHex(cvkB);
  if (!/^[\dA-F]{16}$/.test(keyA) || !/^[\dA-F]{16}$/.test(keyB)) throw new Error('Each CVK half must be 8 bytes');
  const code = type === 'CVV2' ? '000' : type === 'iCVV' ? '999' : serviceCode;
  if (!/^\d{13,19}$/.test(pan) || !/^\d{4}$/.test(expiry) || !/^\d{3}$/.test(code)) throw new Error('Invalid card verification inputs');

  const data = (pan + expiry + code).padEnd(32, '0');
  const first = CryptoJS.DES.encrypt(CryptoJS.enc.Hex.parse(data.slice(0, 16)), CryptoJS.enc.Hex.parse(keyA), desBlock);
  const mixed = CryptoJS.enc.Hex.parse(xorHex(first.ciphertext.toString(), data.slice(16)));
  const encrypted = CryptoJS.TripleDES.encrypt(mixed, CryptoJS.enc.Hex.parse(keyA + keyB), desBlock).ciphertext.toString();
  const digits = encrypted.replace(/[a-f]/g, '');
  const moreDigits = encrypted.replace(/\d/g, '').replace(/[a-f]/g, char => String(parseInt(char, 16) - 10));
  return (digits + moreDigits).slice(0, 3);
}
