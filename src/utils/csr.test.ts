import * as forge from 'node-forge';
import { describe, expect, it } from 'vitest';
import { checkCsrSignature, getRequestedNames, readRequestedNames, setRequestedNames } from './csr';

describe('CSR subject alternative names and signature', () => {
  it('signs and reparses several DNS and IP names and detects a tampered request', () => {
    const { privateKey, publicKey } = forge.pki.rsa.generateKeyPair({ bits: 1024 });
    const csr = forge.pki.createCertificationRequest();
    csr.publicKey = publicKey;
    csr.setSubject([{ shortName: 'CN', value: 'test.example' }]);
    setRequestedNames(csr, readRequestedNames('API.example,api.example.,*.example.test\n192.0.2.1,2001:db8::1,2001:0db8:0:0:0:0:0:1'));
    csr.sign(privateKey, forge.md.sha256.create());
    const pem = forge.pki.certificationRequestToPem(csr);
    const parsed = forge.pki.certificationRequestFromPem(pem);
    expect(getRequestedNames(parsed)).toEqual(['DNS · api.example', 'DNS · *.example.test', 'IP · 192.0.2.1', 'IP · 2001:db8::1']);
    expect(checkCsrSignature(parsed)).toBe('valid');

    const [modified] = forge.pem.decode(pem);
    modified.body = modified.body.replace('api.example', 'app.example');
    expect(checkCsrSignature(forge.pki.certificationRequestFromPem(forge.pem.encode(modified)))).toBe('invalid');
  });

  it.each(['999.0.2.1', '192.000.2.1', '2001::db8::1', 'invalid_.example', 'https://test.example', '*.*.example'])(
    'rejects malformed SAN %s', invalid => expect(() => readRequestedNames(invalid)).toThrow(/Invalid/),
  );
});
