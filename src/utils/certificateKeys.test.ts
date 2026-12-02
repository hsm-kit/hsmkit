import { describe, expect, it } from 'vitest';
import { pki } from 'node-forge';
import { generateCertificateKeys } from './certificateKeys';

const passPhrase = 'test-passphrase';

describe('certificate key generation', () => {
  it('round-trips the encrypted private key and matching public PEM', async () => {
    const { privatePem, publicPem } = await generateCertificateKeys({ bits: 1024, exponent: 65537, passPhrase });
    const decrypted = pki.decryptRsaPrivateKey(privatePem, passPhrase);
    const publicKey = pki.publicKeyFromPem(publicPem);
    expect(privatePem).toContain('BEGIN ENCRYPTED PRIVATE KEY');
    expect(decrypted?.n.toString(16)).toBe(publicKey.n.toString(16));
    expect(decrypted?.e.toString()).toBe('65537');
    expect(decrypted?.n.bitLength()).toBe(1024);
  });

  it('rejects invalid exponents before generating key material', async () => {
    await expect(generateCertificateKeys({ bits: 1024, exponent: 2, passPhrase })).rejects.toThrow(/odd integer/);
  });
});
