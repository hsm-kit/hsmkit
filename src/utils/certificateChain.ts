import { asn1, util } from 'node-forge';
import { hexToArrayBuffer } from './webCrypto';
import { parseEcdsaDerSignature } from './ecdsaDer';
import { ToolDiagnostic, type MessageParameters } from './toolDiagnostic';

function diagnostic(code: string, message: string, parameters: MessageParameters = {}) {
  return new ToolDiagnostic(message, code, parameters);
}

const signatureAlgorithms: Record<string, { name: 'ECDSA' | 'RSASSA-PKCS1-v1_5'; hash: string }> = {
  '1.2.840.10045.4.3.2': { name: 'ECDSA', hash: 'SHA-256' },
  '1.2.840.10045.4.3.3': { name: 'ECDSA', hash: 'SHA-384' },
  '1.2.840.10045.4.3.4': { name: 'ECDSA', hash: 'SHA-512' },
  '1.2.840.113549.1.1.11': { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
  '1.2.840.113549.1.1.12': { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-384' },
  '1.2.840.113549.1.1.13': { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-512' },
};
const curves: Record<string, { name: string; width: number }> = {
  '1.2.840.10045.3.1.7': { name: 'P-256', width: 64 },
  '1.3.132.0.34': { name: 'P-384', width: 96 },
  '1.3.132.0.35': { name: 'P-521', width: 132 },
};
const extensions = {
  basicConstraints: '2.5.29.19', usage: '2.5.29.15', extendedUsage: '2.5.29.37', san: '2.5.29.17',
};
const trustConstraints = new Set(['2.5.29.30', '2.5.29.33', '2.5.29.36', '2.5.29.54']);
const implementedExtensions = new Set<string>(Object.values(extensions));

function children(node: asn1.Asn1): asn1.Asn1[] {
  if (!Array.isArray(node?.value)) throw diagnostic('malformed', 'Malformed X.509 sequence');
  return node.value;
}
function bytes(node: asn1.Asn1): string {
  if (typeof node?.value !== 'string') throw diagnostic('malformed', 'Malformed X.509 value');
  return node.value;
}
function oid(node: asn1.Asn1) {
  if (node?.tagClass !== asn1.Class.UNIVERSAL || node.type !== asn1.Type.OID) throw diagnostic('malformed', 'Malformed X.509 OID');
  return asn1.derToOid(bytes(node));
}
function der(node: asn1.Asn1) {
  return asn1.toDer(node).getBytes();
}
function fromDer(value: string) {
  // Preserve the signature BIT STRING; forge can otherwise decode its DER payload as nested ASN.1.
  const parse = asn1.fromDer as unknown as (value: string, options: { strict: boolean; parseAllBytes: boolean; decodeBitStrings: boolean }) => asn1.Asn1;
  return parse(value, { strict: true, parseAllBytes: true, decodeBitStrings: false });
}
function buffer(value: string) {
  return hexToArrayBuffer(util.bytesToHex(value));
}
function date(node: asn1.Asn1) {
  const raw = bytes(node);
  if (node.type === asn1.Type.UTCTIME && /^\d{12}Z$/.test(raw)) return asn1.utcTimeToDate(raw);
  if (node.type === asn1.Type.GENERALIZEDTIME && /^\d{14}Z$/.test(raw)) return asn1.generalizedTimeToDate(raw);
  throw diagnostic('malformed', 'Invalid X.509 validity timestamp');
}
function name(node: asn1.Asn1) {
  const names: Record<string, string> = { '2.5.4.3': 'CN', '2.5.4.6': 'C', '2.5.4.7': 'L', '2.5.4.8': 'ST', '2.5.4.10': 'O', '2.5.4.11': 'OU' };
  return children(node).flatMap(children).map(attribute => {
    const [type, value] = children(attribute);
    const id = oid(type);
    const raw = bytes(value);
    return `${names[id] ?? id}=${value.type === asn1.Type.UTF8 ? util.decodeUtf8(raw) : raw}`;
  }).join(', ');
}

function parseCertificate(encoded: string) {
  const certificate = fromDer(encoded);
  const elements = children(certificate);
  if (elements.length !== 3 || der(certificate) !== encoded) throw diagnostic('malformed', 'Invalid X.509 DER encoding');
  const [tbs, signatureAlgorithm, signatureValue] = elements;
  const fields = children(tbs);
  const start = fields[0]?.tagClass === asn1.Class.CONTEXT_SPECIFIC ? 1 : 0;
  const [serial, innerSignature, issuer, validity, subject, spki] = fields.slice(start, start + 6);
  if (der(innerSignature) !== der(signatureAlgorithm)) throw diagnostic('malformed', 'X.509 signature algorithm fields disagree');
  const [notBefore, notAfter] = children(validity);
  const keyAlgorithm = children(children(spki)[0]);
  const keyOid = oid(keyAlgorithm[0]);
  const curve = keyOid === '1.2.840.10045.2.1' ? curves[oid(keyAlgorithm[1])] : undefined;
  const signature = bytes(signatureValue);
  if (signatureValue.type !== asn1.Type.BITSTRING || signature[0] !== '\0') throw diagnostic('malformed', 'Invalid certificate signature');
  const certExtensions = new Map<string, { critical: boolean; value: string }>();
  const extensionField = fields.slice(start + 6).find(field => field.tagClass === asn1.Class.CONTEXT_SPECIFIC && field.type === 3);
  if (extensionField) {
    for (const extension of children(children(extensionField)[0])) {
      const [id, flag, value] = children(extension);
      const type = oid(id);
      if (certExtensions.has(type)) throw diagnostic('malformed', `Duplicate certificate extension ${type}`);
      certExtensions.set(type, { critical: !!value && bytes(flag) !== '\0', value: bytes(value ?? flag) });
    }
  }
  const extension = (type: string) => {
    const entry = certExtensions.get(type);
    return entry ? fromDer(entry.value) : undefined;
  };
  const basic = extension(extensions.basicConstraints);
  const [ca, limit] = basic ? children(basic) : [];
  const isCa = ca?.type === asn1.Type.BOOLEAN && bytes(ca) === '\xff';
  const pathLength = limit ? asn1.derToInteger(bytes(limit)) : undefined;
  if (limit && (!isCa || limit.type !== asn1.Type.INTEGER || pathLength === undefined || pathLength < 0)) {
    throw diagnostic('malformed', 'Invalid X.509 CA path length');
  }
  const alternativeNames = extension(extensions.san);
  const dnsNames = alternativeNames ? children(alternativeNames).filter(item => item.tagClass === asn1.Class.CONTEXT_SPECIFIC && item.type === 2).map(bytes) : [];
  const keyUsage = extension(extensions.usage);
  const keyUsageBits = keyUsage ? bytes(keyUsage).charCodeAt(1) : undefined;
  if (keyUsage && !Number.isInteger(keyUsageBits)) throw diagnostic('malformed', 'Invalid X.509 key usage');
  const extendedUsage = extension(extensions.extendedUsage);
  return {
    subject: name(subject), issuer: name(issuer), subjectDer: der(subject), issuerDer: der(issuer),
    serial: util.bytesToHex(bytes(serial)).toUpperCase(),
    notBefore: date(notBefore), notAfter: date(notAfter), dnsNames, isCa, pathLength, keyUsageBits,
    extendedUsage: extendedUsage ? children(extendedUsage).map(oid) : undefined,
    unsupportedConstraints: [...certExtensions].filter(([type, value]) => trustConstraints.has(type) || (value.critical && !implementedExtensions.has(type))).map(([type]) => type),
    key: { oid: keyOid, curve, spki: der(spki) },
    signature: { algorithm: oid(children(signatureAlgorithm)[0]), bytes: signature.slice(1), tbs: der(tbs) },
    encoded,
  };
}

type Certificate = ReturnType<typeof parseCertificate>;

export function readCertificateBundle(pem: string): Certificate[] {
  if (pem.length > 512 * 1024) throw diagnostic('size', 'PEM input exceeds 512 KiB');
  const pattern = /-----BEGIN CERTIFICATE-----\s*([A-Za-z0-9+/=\s]+?)\s*-----END CERTIFICATE-----/g;
  const matches = [...pem.matchAll(pattern)];
  if (matches.length < 1 || matches.length > 16 || pem.replace(pattern, '').trim()) {
    throw diagnostic('count', 'Enter 1 to 16 PEM certificates');
  }
  return matches.map(([, base64]) => {
    const value = base64.replace(/\s/g, '');
    const encoded = util.decode64(value);
    if (!encoded || util.encode64(encoded) !== value) throw diagnostic('encoding', 'Invalid certificate PEM encoding');
    return parseCertificate(encoded);
  });
}

async function verifySignature(child: Certificate, issuer: Certificate) {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) throw diagnostic('webcrypto', 'Certificate signatures require Web Crypto (HTTPS or localhost)');
  const algorithm = signatureAlgorithms[child.signature.algorithm];
  if (!algorithm) throw diagnostic('unsupportedAlgorithm', `Unsupported signature algorithm ${child.signature.algorithm}`, { oid: child.signature.algorithm });
  let signature = buffer(child.signature.bytes);
  let keyAlgorithm: RsaHashedImportParams | EcKeyImportParams;
  if (algorithm.name === 'ECDSA') {
    const curve = issuer.key.curve;
    if (!curve) throw diagnostic('curve', 'Unsupported or mismatched issuer elliptic curve');
    const parts = parseEcdsaDerSignature(util.bytesToHex(child.signature.bytes));
    if (!parts || parts.r.length > curve.width || parts.s.length > curve.width) throw diagnostic('ecdsa', 'Invalid ECDSA signature');
    signature = hexToArrayBuffer(parts.r.padStart(curve.width, '0') + parts.s.padStart(curve.width, '0'));
    keyAlgorithm = { name: algorithm.name, namedCurve: curve.name };
  } else {
    if (issuer.key.oid !== '1.2.840.113549.1.1.1') throw diagnostic('rsaKey', 'Unsupported or mismatched issuer RSA key');
    keyAlgorithm = algorithm;
  }
  const key = await subtle.importKey('spki', buffer(issuer.key.spki), keyAlgorithm, false, ['verify']);
  return subtle.verify(algorithm, key, signature, buffer(child.signature.tbs));
}

export const dnsPattern = /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)*[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i;
function matchDns(host: string, identity: string) {
  const name = identity.toLowerCase();
  if (!name.startsWith('*.')) return dnsPattern.test(name) && host === name;
  const suffix = name.slice(2);
  return dnsPattern.test(suffix) && suffix.includes('.') && host.slice(host.indexOf('.') + 1) === suffix && host !== suffix;
}

export async function checkCertificateChain(bundle: Certificate[], trustedRoots: Certificate[], hostname: string, time = new Date()) {
  const host = hostname.trim().toLowerCase().replace(/\.$/, '');
  if (host && (!dnsPattern.test(host) || /^[\d.]+$/.test(host))) throw diagnostic('hostname', 'Enter an ASCII DNS hostname (use Punycode for international names)');
  const [leaf, ...intermediates] = bundle;
  if (!leaf || !trustedRoots.length) throw diagnostic('missingRoot', 'Provide a leaf certificate and a trusted root');
  const terminal = bundle.at(-1)!;
  const anchors = trustedRoots.filter(root => root.isCa && (terminal.encoded === root.encoded || terminal.issuerDer === root.subjectDer));
  if (!anchors.length) throw diagnostic('noAnchor', 'No matching trusted root for the final certificate');
  let failure: unknown;
  for (const anchor of anchors) {
    const chain = terminal.encoded === anchor.encoded ? bundle : [...bundle, anchor];
    try {
      if (new Set(chain.map(cert => cert.encoded)).size !== chain.length) throw diagnostic('duplicate', 'Duplicate certificate in the chain');
      if (leaf.isCa) throw diagnostic('leafCa', 'The first certificate must be a TLS leaf');
      if (host && !leaf.dnsNames.some(identity => matchDns(host, identity))) throw diagnostic('hostnameMismatch', 'Hostname does not match the leaf DNS SAN');
      if (leaf.keyUsageBits !== undefined && !(leaf.keyUsageBits & 0xa8)) throw diagnostic('leafUsage', 'Leaf key usage does not permit TLS');
      for (const [index, cert] of chain.entries()) {
        if (!(cert.notBefore <= time && time <= cert.notAfter)) throw diagnostic('expired', `Certificate ${index + 1} is outside its validity period`, { index: index + 1 });
        if (cert.unsupportedConstraints.length) throw diagnostic('constraints', `Certificate ${index + 1} has unsupported constraints or critical extensions: ${cert.unsupportedConstraints.join(', ')}`, { index: index + 1, extensions: cert.unsupportedConstraints.join(', ') });
        if (cert.extendedUsage && !cert.extendedUsage.some(oid => oid === '1.3.6.1.5.5.7.3.1' || oid === '2.5.29.37.0')) {
          throw diagnostic('eku', `Certificate ${index + 1} does not permit TLS server authentication`, { index: index + 1 });
        }
        if (index > 0) {
          const child = chain[index - 1];
          if (!cert.isCa || (cert.keyUsageBits !== undefined && !(cert.keyUsageBits & 4))) throw diagnostic('notCa', `Certificate ${index + 1} cannot sign certificates`, { index: index + 1 });
          const caCount = intermediates.slice(0, index - 1).filter(ca => ca.subjectDer !== ca.issuerDer).length;
          if (cert.pathLength !== undefined && caCount > cert.pathLength) throw diagnostic('pathLength', `Certificate ${index + 1} exceeds its CA path length`, { index: index + 1 });
          if (child.issuerDer !== cert.subjectDer || !await verifySignature(child, cert)) throw diagnostic('signature', `Invalid issuer or signature for certificate ${index}`, { index });
        }
      }
      return chain;
    } catch (error) {
      failure = error;
    }
  }
  throw failure;
}
