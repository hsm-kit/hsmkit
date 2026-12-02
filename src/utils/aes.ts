import CryptoJS from 'crypto-js';
import { getCryptoMode } from './cryptoHex';

export type AesMode = 'ECB' | 'CBC' | 'CFB' | 'OFB';

export function aesWithoutPadding(
  operation: 'encrypt' | 'decrypt',
  mode: AesMode,
  key: CryptoJS.lib.WordArray,
  data: CryptoJS.lib.WordArray,
  iv?: CryptoJS.lib.WordArray,
): CryptoJS.lib.WordArray {
  const options = { mode: getCryptoMode(mode), padding: CryptoJS.pad.NoPadding, iv };
  if (operation === 'encrypt') {
    return CryptoJS.AES.encrypt(data, key, options).ciphertext;
  }
  return CryptoJS.AES.decrypt(CryptoJS.lib.CipherParams.create({ ciphertext: data }), key, options);
}

export async function aesWebCrypto(
  operation: 'encrypt' | 'decrypt',
  mode: 'GCM' | 'CTR',
  key: ArrayBuffer,
  data: ArrayBuffer,
  iv: ArrayBuffer,
  additionalData?: ArrayBuffer,
  tagLength = 128,
): Promise<ArrayBuffer> {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) throw new Error('AES-GCM and AES-CTR require Web Crypto (HTTPS or localhost)');
  const params: AesGcmParams | AesCtrParams = mode === 'GCM'
    ? { name: 'AES-GCM', iv, additionalData, tagLength }
    : { name: 'AES-CTR', counter: iv, length: 128 };
  const importedKey = await subtle.importKey('raw', key, params.name, false, [operation]);
  return subtle[operation](params, importedKey, data);
}
