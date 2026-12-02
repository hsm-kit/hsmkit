import * as forge from 'node-forge';
import { dnsPattern } from './certificateChain';

type RequestedName = { type: 2; value: string } | { type: 7; ip: string };

export function readRequestedNames(input: string): RequestedName[] {
  const names = new Map<string, RequestedName>();
  for (const entry of input.split(/[,\n]+/).map(value => value.trim()).filter(Boolean)) {
    if (/^[\d.]+$/.test(entry)) {
      const octets = entry.split('.');
      if (octets.length !== 4 || octets.some(value => !/^(?:0|[1-9]\d{0,2})$/.test(value) || Number(value) > 255)) {
        throw new Error(`Invalid IPv4 address: ${entry}`);
      }
      names.set(entry, { type: 7, ip: entry });
    } else if (entry.includes(':')) {
      try {
        if (!/^[\da-f:.]+$/i.test(entry)) throw new Error();
        const ip = new URL(`http://[${entry}]/`).hostname.slice(1, -1);
        names.set(ip, { type: 7, ip });
      } catch {
        throw new Error(`Invalid IPv6 address: ${entry}`);
      }
    } else {
      const value = entry.toLowerCase().replace(/\.$/, '');
      const domain = value.startsWith('*.') ? value.slice(2) : value;
      if (!dnsPattern.test(domain) || (value.startsWith('*.') && !domain.includes('.'))) {
        throw new Error(`Invalid DNS name: ${entry}`);
      }
      names.set(value, { type: 2, value });
    }
  }
  return [...names.values()];
}

export function setRequestedNames(csr: forge.pki.CertificateSigningRequest, names: RequestedName[]) {
  if (names.length) csr.addAttribute({ name: 'extensionRequest', extensions: [{ name: 'subjectAltName', altNames: names }] });
}

export function getRequestedNames(csr: forge.pki.CertificateSigningRequest) {
  const names: string[] = [];
  for (const attribute of csr.attributes) {
    if (attribute.name !== 'extensionRequest') continue;
    for (const extension of attribute.extensions ?? []) {
      if (extension.name !== 'subjectAltName') continue;
      const altNames = extension.altNames as Array<{ type: number; value?: string; ip?: string; oid?: string }>;
      for (const { type, value, ip, oid } of altNames) {
        if (type === 7) names.push(ip ? `IP · ${ip}` : 'IP · Invalid address');
        else if (type === 8 && oid) names.push(`OID · ${oid}`);
        else if (type === 1 && typeof value === 'string') names.push(`Email · ${value}`);
        else if (type === 2 && typeof value === 'string') names.push(`DNS · ${value}`);
        else if (type === 6 && typeof value === 'string') names.push(`URI · ${value}`);
        else names.push(`GeneralName · ${type}`);
      }
    }
  }
  return names;
}

export function checkCsrSignature(csr: forge.pki.CertificateSigningRequest): 'valid' | 'invalid' | 'unsupported' {
  const algorithm = csr.signatureOid ? forge.pki.oids[csr.signatureOid] : undefined;
  if (algorithm === 'RSASSA-PSS') {
    const parameters = csr.signatureParameters as { hash?: { algorithmOid: string }; mgf?: { algorithmOid: string; hash?: { algorithmOid: string } } };
    const digests = { sha1: forge.md.sha1, sha256: forge.md.sha256, sha384: forge.md.sha384, sha512: forge.md.sha512 };
    const digest = parameters.hash && digests[forge.pki.oids[parameters.hash.algorithmOid] as keyof typeof digests];
    const mgfDigest = parameters.mgf?.hash && digests[forge.pki.oids[parameters.mgf.hash.algorithmOid] as keyof typeof digests];
    if (!digest || !mgfDigest || !parameters.mgf || forge.pki.oids[parameters.mgf.algorithmOid] !== 'mgf1'
      || !csr.certificationRequestInfo) return 'unsupported';
    csr.md = digest.create();
    csr.md.update(forge.asn1.toDer(csr.certificationRequestInfo).getBytes());
  } else if (!algorithm || !/^(?:sha(?:1|256|384|512)|md5)WithRSA(?:Encryption|Signature)$/.test(algorithm)) {
    return 'unsupported';
  }
  try {
    return csr.verify() ? 'valid' : 'invalid';
  } catch {
    return 'invalid';
  }
}
