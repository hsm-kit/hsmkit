import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { aesWithoutPadding } from '../utils/aes';
import { hexToWordArray } from '../utils/cryptoHex';

interface AesVector {
  id: string;
  algorithm: 'AES-128' | 'AES-192' | 'AES-256';
  mode: 'ECB' | 'CBC';
  padding: 'NONE';
  keyHex: string;
  ivHex?: string;
  plaintextHex: string;
  ciphertextHex: string;
}

const dataset = JSON.parse(
  fs.readFileSync(path.join(process.cwd(), 'public/test-vectors/aes.json'), 'utf8'),
) as { vectors: AesVector[] };

describe('published AES known-answer validation set', () => {
  it.each(dataset.vectors)('reproduces $id through the AES tool computation', vector => {
    const key = hexToWordArray(vector.keyHex);
    const iv = vector.ivHex ? hexToWordArray(vector.ivHex) : undefined;
    const encrypted = aesWithoutPadding('encrypt', vector.mode, key, hexToWordArray(vector.plaintextHex), iv);
    expect(encrypted.toString().toUpperCase()).toBe(vector.ciphertextHex);

    const decrypted = aesWithoutPadding('decrypt', vector.mode, key, hexToWordArray(vector.ciphertextHex), iv);
    expect(decrypted.toString().toUpperCase()).toBe(vector.plaintextHex);
  });

  it('reproduces the CBC vector with Web Crypto', async () => {
    const vector = dataset.vectors.find(item => item.mode === 'CBC');
    expect(vector).toBeDefined();
    const key = await crypto.subtle.importKey(
      'raw',
      Uint8Array.from(Buffer.from(vector!.keyHex, 'hex')),
      'AES-CBC',
      false,
      ['encrypt'],
    );
    const ciphertext = await crypto.subtle.encrypt(
      { name: 'AES-CBC', iv: Uint8Array.from(Buffer.from(vector!.ivHex!, 'hex')) },
      key,
      Uint8Array.from(Buffer.from(vector!.plaintextHex, 'hex')),
    );
    const webCryptoHex = Buffer.from(ciphertext).toString('hex').toUpperCase();
    expect(webCryptoHex.slice(0, vector!.ciphertextHex.length)).toBe(vector!.ciphertextHex);
    expect(webCryptoHex.length).toBe(vector!.ciphertextHex.length + 32);
  });
});
