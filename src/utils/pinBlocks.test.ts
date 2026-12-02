import CryptoJS from 'crypto-js';
import { xorHex } from '@hsmkit/crypto-tools';
import { describe, expect, it, vi } from 'vitest';
import { decodeClearPinBlock, decryptFormat4PinBlock, encodeClearPinBlock, encryptFormat4PinBlock } from './pinBlocks';

const pan = '1234567890123456';
const key = '000102030405060708090A0B0C0D0E0F';

// Expected ciphertexts computed independently with LibreSSL AES-ECB and the ISO Format 4 layout.
const format4Vectors = [
  [pan, key, 'A18ACBEEBAE00BBD212D793B0CEF7231'],
  ['123456789', key + '1011121314151617', 'CA507C83A5F1F8BFDA3F75061138E4B0'],
  ['1234567890123456789', key + '101112131415161718191A1B1C1D1E1F', '2E43C7A0C3C5C59CD3E0C7DE1FAA5BC8'],
];

describe('PIN blocks', () => {
  it('encodes ISO-2 without a PAN and validates decimal PINs and fixed padding', () => {
    const block = '240123FFFFFFFFFF';
    expect(encodeClearPinBlock('ISO-2', '0123', '')).toBe(block);
    expect(encodeClearPinBlock('ISO-2', '0123', pan)).toBe(block);
    expect(decodeClearPinBlock('ISO-2', block, '')).toBe('0123');
    expect(() => decodeClearPinBlock('ISO-2', '24012AFFFFFFFFFF', '')).toThrow(/Invalid ISO-2/);
    expect(() => decodeClearPinBlock('ISO-2', '240123AFFFFFFFFF', '')).toThrow(/Invalid ISO-2/);
    expect(() => decodeClearPinBlock('ISO-2', '240!123FFFFFFFFFF', '')).toThrow(/hex characters/);
  });

  it('uses only A–F for ISO-3 fill and rejects malformed recovered fields', () => {
    const panField = `0000${pan.slice(-13, -1)}`;
    const block = encodeClearPinBlock('ISO-3', '0123', pan);
    expect(xorHex(block, panField)).toMatch(/^340123[A-F]{10}$/);
    expect(decodeClearPinBlock('ISO-3', block, pan)).toBe('0123');
    expect(() => decodeClearPinBlock('ISO-3', xorHex('3401230AAAAAAAAA', panField), pan)).toThrow(/Invalid ISO-3/);
  });

  it.each(format4Vectors)('matches a Format 4 encryption vector for PAN %s', (cardNumber, aesKey, expected) => {
    const random = vi.spyOn(CryptoJS.lib.WordArray, 'random').mockReturnValue(CryptoJS.enc.Hex.parse('0011223344556677'));
    try {
      expect(encryptFormat4PinBlock('0123', cardNumber, aesKey)).toBe(expected);
      expect(decryptFormat4PinBlock(expected, cardNumber, aesKey)).toBe('0123');
      expect(random).toHaveBeenCalledWith(8);
    } finally {
      random.mockRestore();
    }
  });

  it('rejects Format 4 data that does not recover a valid PIN field under the supplied PAN', () => {
    expect(() => decryptFormat4PinBlock(format4Vectors[0][2], '1234567890123457', key)).toThrow(/Invalid ISO-4/);
  });
});
