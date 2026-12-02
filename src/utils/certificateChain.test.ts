import testChain from '../../public/test-vectors/x509-chain.pem?raw';
import rsaRootPem from '../../public/test-vectors/x509-root.pem?raw';
import { describe, expect, it } from 'vitest';
import { checkCertificateChain, readCertificateBundle } from './certificateChain';

// Independently generated and verified with OpenSSL.
const rootPem = `-----BEGIN CERTIFICATE-----
MIIBVDCB+6ADAgECAgkAg3xK7dGqbzMwCgYIKoZIzj0EAwIwHDEaMBgGA1UEAwwR
SFNNIEtpdCBUZXN0IFJvb3QwHhcNMjYxMjAyMDI1MjU0WhcNMzYxMTI5MDI1MjU0
WjAcMRowGAYDVQQDDBFIU00gS2l0IFRlc3QgUm9vdDBZMBMGByqGSM49AgEGCCqG
SM49AwEHA0IABC5EDqquKRSEmsIllZACLytFfqP29L+po93iZs/5Y7dTocxWgEpQ
WUIRvLH1hES6H/g2WL4ENx2ml+KmDAob1LOjJjAkMBIGA1UdEwEB/wQIMAYBAf8C
AQAwDgYDVR0PAQH/BAQDAgEGMAoGCCqGSM49BAMCA0gAMEUCIQDcBizYd29kx5fZ
+jf+l/uRaHUSOHmDARxyjCR9RiesdAIgUZPvwm15FBOjKos9cnyLkNcqYlnVVdNm
WqIDiun0n+A=
-----END CERTIFICATE-----
`;

const leafPem = testChain.slice(0, testChain.indexOf('-----END CERTIFICATE-----') + '-----END CERTIFICATE-----'.length) + '\n';
const time = new Date('2027-01-01T00:00:00Z');

describe('local certificate chain checks', () => {
  it('reads a PEM bundle and verifies its ECDSA signature and DNS wildcard', async () => {
    const bundle = readCertificateBundle(leafPem + rootPem);
    expect(bundle[0].key.curve?.name).toBe('P-256');
    const trusted = readCertificateBundle(rootPem);
    await expect(checkCertificateChain(bundle, trusted, 'a.svc.example.test', time)).resolves.toHaveLength(2);
    await expect(checkCertificateChain(bundle.slice(0, 1), trusted, 'api.example.test', time)).resolves.toHaveLength(2);
  });

  it('verifies a mixed ECDSA/RSA chain with an intermediate certificate', async () => {
    const bundle = readCertificateBundle(testChain);
    const roots = readCertificateBundle(rsaRootPem);
    await expect(checkCertificateChain(bundle, roots, 'api.example.test', time)).resolves.toHaveLength(3);
    await expect(checkCertificateChain(bundle.slice(0, 1), roots, 'api.example.test', time)).rejects.toThrow('No matching trusted root');
  });

  it('rejects names outside DNS SAN, including CN fallback and multi-level wildcards', async () => {
    const bundle = readCertificateBundle(leafPem);
    const trusted = readCertificateBundle(rootPem);
    for (const hostname of ['ignored.test', 'a.b.svc.example.test']) {
      await expect(checkCertificateChain(bundle, trusted, hostname, time)).rejects.toThrow('DNS SAN');
    }
  });

  it('rejects expired and untrusted certificates', async () => {
    const bundle = readCertificateBundle(leafPem);
    await expect(checkCertificateChain(bundle, readCertificateBundle(rootPem), '', new Date('2100-01-01'))).rejects.toThrow('validity period');
    await expect(checkCertificateChain(bundle, [], '', time)).rejects.toThrow('trusted root');
  });

  it('rejects an altered signature', async () => {
    const bundle = readCertificateBundle(leafPem);
    const leaf = bundle[0];
    const signature = leaf.signature.bytes;
    leaf.signature.bytes = signature.slice(0, -1) + String.fromCharCode(signature.charCodeAt(signature.length - 1) ^ 1);
    await expect(checkCertificateChain(bundle, readCertificateBundle(rootPem), '', time)).rejects.toThrow('Invalid issuer or signature');
  });
});
