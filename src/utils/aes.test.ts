import { createCipheriv } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { aesWebCrypto } from './aes';
import { arrayBufferToHex, hexToArrayBuffer } from './webCrypto';

const hex = hexToArrayBuffer;
const key = '00'.repeat(16);
const nonce = '00'.repeat(12);
const plaintext = '00'.repeat(16);

describe('AES Web Crypto modes', () => {
  it('matches GCM known answers and allows an empty authenticated message', async () => {
    const ciphertextAndTag = await aesWebCrypto('encrypt', 'GCM', hex(key), hex(plaintext), hex(nonce));
    expect(arrayBufferToHex(ciphertextAndTag)).toBe('0388DACE60B6A392F328C2B971B2FE78AB6E47D42CEC13BDF53A67B21257BDDF');
    const empty = await aesWebCrypto('encrypt', 'GCM', hex(key), hex(''), hex(nonce));
    expect(arrayBufferToHex(empty)).toBe('58E2FCCEFA7E3061367F1D57A4E7455A');
  });

  it('checks AAD and the detached tag against OpenSSL', async () => {
    const aad = hex('BEEF');
    const cipher = createCipheriv('aes-128-gcm', Buffer.from(key, 'hex'), Buffer.from(nonce, 'hex'), { authTagLength: 12 });
    cipher.setAAD(Buffer.from(aad));
    const expected = Buffer.concat([cipher.update(Buffer.from('1234', 'hex')), cipher.final(), cipher.getAuthTag()]);
    const output = await aesWebCrypto('encrypt', 'GCM', hex(key), hex('1234'), hex(nonce), aad, 96);
    expect(Buffer.from(output)).toEqual(expected);
    expect(arrayBufferToHex(await aesWebCrypto('decrypt', 'GCM', hex(key), output, hex(nonce), aad, 96))).toBe('1234');
    await expect(aesWebCrypto('decrypt', 'GCM', hex(key), output, hex(nonce), hex('FF'), 96)).rejects.toHaveProperty('name', 'OperationError');
  });

  it('uses the entire 128-bit counter and preserves partial blocks', async () => {
    const iv = '00'.repeat(12) + 'FF'.repeat(4);
    const message = 'AB'.repeat(17);
    const cipher = createCipheriv('aes-128-ctr', Buffer.from(key, 'hex'), Buffer.from(iv, 'hex'));
    const expected = Buffer.concat([cipher.update(Buffer.from(message, 'hex')), cipher.final()]);
    const output = await aesWebCrypto('encrypt', 'CTR', hex(key), hex(message), hex(iv));
    expect(Buffer.from(output)).toEqual(expected);
    expect(arrayBufferToHex(await aesWebCrypto('decrypt', 'CTR', hex(key), output, hex(iv)))).toBe(message);
  });
});
