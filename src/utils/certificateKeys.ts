import * as forge from 'node-forge';
import { ToolDiagnostic } from './toolDiagnostic';

export interface CertificateKeyRequest {
  bits: number;
  exponent: number;
  passPhrase: string;
}

export interface CertificateKeyResult {
  bits: number;
  exponent: number;
  privatePem: string;
  publicPem: string;
}

export type CertificateKeyResponse = { result: CertificateKeyResult } | { error: string };

export async function generateCertificateKeys({ bits, exponent, passPhrase }: CertificateKeyRequest): Promise<CertificateKeyResult> {
  if (![1024, 2048, 3072, 4096].includes(bits)) throw new ToolDiagnostic('Unsupported RSA key length', 'unsupportedLength');
  if (!Number.isInteger(exponent) || exponent < 3 || exponent > 0xffffffff || exponent % 2 === 0) {
    throw new ToolDiagnostic('The public exponent must be an odd integer between 3 and FFFFFFFF (hex)', 'exponent');
  }
  if (!passPhrase) throw new ToolDiagnostic('A pass phrase is required', 'passphrase');
  const options = { bits, e: exponent };
  const { privateKey, publicKey } = globalThis.crypto?.subtle && (exponent === 65537 || exponent === 3)
    ? await new Promise<forge.pki.rsa.KeyPair>((resolve, reject) => {
      forge.pki.rsa.generateKeyPair(options, (error, keys) => {
        if (error) reject(error);
        else resolve(keys);
      });
    })
    : forge.pki.rsa.generateKeyPair(options);
  const privateKeyInfo = forge.pki.wrapRsaPrivateKey(forge.pki.privateKeyToAsn1(privateKey));
  const encrypted = forge.pki.encryptPrivateKeyInfo(privateKeyInfo, passPhrase, { algorithm: '3des' });
  return {
    bits,
    exponent,
    privatePem: forge.pki.encryptedPrivateKeyToPem(encrypted),
    publicPem: forge.pki.publicKeyToPem(publicKey),
  };
}
