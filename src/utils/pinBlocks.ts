import CryptoJS from 'crypto-js';
import { generateIso0PinBlock, xorHex } from '@hsmkit/crypto-tools';
import { cleanHex } from './hex';

export type ClearPinBlockFormat = 'ISO-0' | 'ISO-1' | 'ISO-2' | 'ISO-3';

export class PinBlockError extends Error {
  readonly field: 'pin' | 'pan' | 'key' | 'block' | 'format';

  constructor(field: PinBlockError['field'], message: string) {
    super(message);
    this.field = field;
  }
}

const requirePin = (pin: string) => {
  if (!/^\d{4,12}$/.test(pin)) throw new PinBlockError('pin', 'PIN must be 4–12 digits');
};

function legacyPanField(pan: string): string {
  if (!/^\d{13,19}$/.test(pan)) throw new PinBlockError('pan', 'PAN must be 13–19 digits');
  return `0000${pan.slice(-13, -1)}`;
}

function randomHex(length: number): string {
  return CryptoJS.lib.WordArray.random(Math.ceil(length / 2)).toString().slice(0, length).toUpperCase();
}

function randomIso3Padding(length: number): string {
  let padding = '';
  while (padding.length < length) {
    // Reject 252–255 so each of A–F has the same probability.
    for (const byte of globalThis.crypto.getRandomValues(new Uint8Array(length - padding.length))) {
      if (byte < 252) padding += 'ABCDEF'[byte % 6];
    }
  }
  return padding;
}

function readPinField(pinField: string, format: string, paddingPattern: RegExp): string {
  const length = parseInt(pinField[1], 16);
  const pin = pinField.slice(2, 2 + length);
  if (pinField[0] !== format || pin.length !== length || !/^\d{4,12}$/.test(pin)
    || !paddingPattern.test(pinField.slice(2 + length))) {
    throw new PinBlockError('format', `Invalid ISO-${format} PIN field`);
  }
  return pin;
}

export function encodeClearPinBlock(format: ClearPinBlockFormat, pin: string, pan: string): string {
  requirePin(pin);
  const length = pin.length.toString(16).toUpperCase();
  const prefix = `${format[4]}${length}${pin}`;
  switch (format) {
    case 'ISO-0':
      legacyPanField(pan);
      return generateIso0PinBlock(pin, pan);
    case 'ISO-1':
      return prefix + randomHex(16 - prefix.length);
    case 'ISO-2':
      return prefix.padEnd(16, 'F');
    case 'ISO-3':
      return xorHex(prefix + randomIso3Padding(16 - prefix.length), legacyPanField(pan));
  }
}

export function decodeClearPinBlock(format: ClearPinBlockFormat, block: string, pan: string): string {
  const hex = cleanHex(block);
  if (!/^[\dA-F]{16}$/.test(hex)) throw new PinBlockError('block', 'PIN Block must be 16 hex characters');
  const pinField = format === 'ISO-0' || format === 'ISO-3' ? xorHex(hex, legacyPanField(pan)) : hex;
  const padding = format === 'ISO-1' ? /^[\dA-F]+$/ : format === 'ISO-3' ? /^[A-F]+$/ : /^F+$/;
  return readPinField(pinField, format[4], padding);
}

function format4PanField(pan: string): string {
  if (!/^\d{1,19}$/.test(pan)) throw new PinBlockError('pan', 'PAN must be 1–19 digits');
  return `${Math.max(0, pan.length - 12)}${pan.padStart(12, '0')}`.padEnd(32, '0');
}

function format4Key(key: string): CryptoJS.lib.WordArray {
  const hex = cleanHex(key);
  if (!/^[\dA-F]{32}(?:[\dA-F]{16}){0,2}$/.test(hex)) {
    throw new PinBlockError('key', 'AES key must be 32, 48, or 64 hex characters');
  }
  return CryptoJS.enc.Hex.parse(hex);
}

const aesBlock = { mode: CryptoJS.mode.ECB, padding: CryptoJS.pad.NoPadding };

export function encryptFormat4PinBlock(pin: string, pan: string, key: string): string {
  requirePin(pin);
  const panField = format4PanField(pan);
  const aesKey = format4Key(key);
  const pinField = `4${pin.length.toString(16)}${pin}`.padEnd(16, 'A') + randomHex(16);
  const first = CryptoJS.AES.encrypt(CryptoJS.enc.Hex.parse(pinField), aesKey, aesBlock).ciphertext.toString();
  const mixed = CryptoJS.enc.Hex.parse(xorHex(first, panField));
  return CryptoJS.AES.encrypt(mixed, aesKey, aesBlock).ciphertext.toString().toUpperCase();
}

export function decryptFormat4PinBlock(block: string, pan: string, key: string): string {
  const hex = cleanHex(block);
  if (!/^[\dA-F]{32}$/.test(hex)) throw new PinBlockError('block', 'Encrypted block must be 32 hex characters');
  const panField = format4PanField(pan);
  const aesKey = format4Key(key);
  const first = CryptoJS.AES.decrypt(CryptoJS.lib.CipherParams.create({ ciphertext: CryptoJS.enc.Hex.parse(hex) }), aesKey, aesBlock);
  const mixed = CryptoJS.enc.Hex.parse(xorHex(first.toString(), panField));
  const pinField = CryptoJS.AES.decrypt(CryptoJS.lib.CipherParams.create({ ciphertext: mixed }), aesKey, aesBlock);
  return readPinField(pinField.toString().toUpperCase().slice(0, 16), '4', /^A+$/);
}
