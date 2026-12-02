import { cleanHex, isValidHex } from './hex';
import { hasBitmapExtension } from './iso8583Bitmap';
import { parseEmvTlv, type EmvTag } from './emvTlv';
import { ToolDiagnostic } from './toolDiagnostic';

export type Iso8583Profile = 'ascii' | 'bcd';

type TextEncoding = 'ascii' | 'bcd';
type FieldEncoding = 'ascii' | 'ascii-numeric' | 'ascii-track' | 'binary' | 'bcd' | 'bcd-track';

interface FieldDefinition {
  name: string;
  length: number;
  encoding: FieldEncoding;
  prefix?: { digits: 2 | 3; encoding: TextEncoding };
  oddPadding?: 'left-0' | 'right-0' | 'right-F' | 'right-0-or-F';
}

export interface CustomIso8583Profile {
  base: Iso8583Profile;
  mti: TextEncoding;
  bitmap: 'binary' | 'ascii-hex';
  tpduBytes: number;
  lengthHeader?: { bytes: number; encoding: 'binary-be' | TextEncoding };
  fields: Partial<Record<number, FieldDefinition>>;
}

export const iso8583ProfileExample = {
  base: 'ascii',
  mti: 'ascii',
  bitmap: 'ascii-hex',
  tpduBytes: 5,
  lengthHeader: { bytes: 2, encoding: 'binary-be' },
  fields: {
    62: { name: 'Private data', length: 99, encoding: 'binary', prefix: { digits: 2, encoding: 'bcd' } },
  },
} satisfies CustomIso8583Profile;

function object(value: unknown, label: string): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new ToolDiagnostic(`${label}: expected an object`, 'expectedObject', { label });
  return value as Record<string, unknown>;
}

function choice<T extends string | number>(value: unknown, choices: readonly T[], label: string): T {
  const match = choices.find(item => item === value);
  if (match === undefined) {
    const options = choices.join(', ');
    throw new ToolDiagnostic(`${label}: expected ${options}`, 'expectedChoice', { label, options });
  }
  return match;
}

function integer(value: unknown, minimum: number, maximum: number, label: string) {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < minimum || value > maximum) {
    throw new ToolDiagnostic(`${label}: expected an integer from ${minimum} to ${maximum}`, 'expectedInteger', { label, minimum, maximum });
  }
  return value;
}

export function readIso8583Profile(text: string): CustomIso8583Profile {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text.replace(/^\uFEFF/, ''));
  } catch {
    throw new ToolDiagnostic('The profile must be valid JSON.', 'invalidJson');
  }
  const config = object(parsed, 'Profile');
  const base = choice(config.base, ['ascii', 'bcd'], 'base');
  const mti = choice(config.mti ?? base, ['ascii', 'bcd'], 'mti');
  const bitmap = choice(config.bitmap ?? 'binary', ['binary', 'ascii-hex'], 'bitmap');
  const tpduBytes = integer(config.tpduBytes ?? 0, 0, 64, 'tpduBytes');
  const fields: CustomIso8583Profile['fields'] = {};
  for (const [id, value] of Object.entries(object(config.fields ?? {}, 'fields'))) {
    const field = Number(id);
    if (!/^[1-9]\d{0,2}$/.test(id) || field < 2 || field > 128 || field === 65) {
      throw new ToolDiagnostic(`Invalid field number ${id}`, 'invalidProfile', { label: id });
    }
    const label = `DE${field}`;
    const definition = object(value, label);
    const encoding = choice(definition.encoding, ['ascii', 'ascii-numeric', 'ascii-track', 'binary', 'bcd', 'bcd-track'], `${label} encoding`);
    const prefix = definition.prefix === undefined ? undefined : object(definition.prefix, `${label} prefix`);
    const digits = prefix && choice(prefix.digits, [2, 3], `${label} prefix digits`);
    const length = integer(definition.length, 1, digits ? 10 ** digits - 1 : 65535, `${label} length`);
    const oddPadding = definition.oddPadding === undefined ? undefined : choice(definition.oddPadding,
      ['left-0', 'right-0', 'right-F', 'right-0-or-F'], `${label} oddPadding`);
    fields[field] = {
      name: typeof definition.name === 'string' && definition.name.trim() ? definition.name : label,
      length, encoding, oddPadding,
      prefix: prefix && digits ? { digits, encoding: choice(prefix.encoding, ['ascii', 'bcd'], `${label} prefix encoding`) } : undefined,
    };
  }
  const header = config.lengthHeader === undefined ? undefined : object(config.lengthHeader, 'lengthHeader');
  return {
    base, mti, bitmap, tpduBytes, fields,
    lengthHeader: header ? {
      bytes: integer(header.bytes, 1, 4, 'lengthHeader bytes'),
      encoding: choice(header.encoding, ['binary-be', 'ascii', 'bcd'], 'lengthHeader encoding'),
    } : undefined,
  };
}

export interface ParsedMessageField {
  key: string;
  field: string;
  length: number;
  value: string;
  description: string;
  offset?: number;
  raw?: string;
  wireOffset?: number;
  wireRaw?: string;
  tags?: EmvTag[];
  tlvError?: ToolDiagnostic;
}

// ISO 8583:1987 Field Definitions
const ISO8583_FIELDS: { [key: number]: { name: string; format: string } } = {
  0: { name: 'MTI', format: 'n4' },
  1: { name: 'Bitmap', format: 'b64' },
  2: { name: 'PAN', format: 'n..19' },
  3: { name: 'Processing Code', format: 'n6' },
  4: { name: 'Amount, Transaction', format: 'n12' },
  5: { name: 'Amount, Settlement', format: 'n12' },
  6: { name: 'Amount, Cardholder Billing', format: 'n12' },
  7: { name: 'Transmission Date & Time', format: 'n10' },
  11: { name: 'STAN', format: 'n6' },
  12: { name: 'Time, Local Transaction', format: 'n6' },
  13: { name: 'Date, Local Transaction', format: 'n4' },
  14: { name: 'Date, Expiration', format: 'n4' },
  18: { name: 'Merchant Type', format: 'n4' },
  22: { name: 'POS Entry Mode', format: 'n3' },
  23: { name: 'Card Sequence Number', format: 'n3' },
  25: { name: 'POS Condition Code', format: 'n2' },
  26: { name: 'POS PIN Capture Code', format: 'n2' },
  32: { name: 'Acquiring Institution ID', format: 'n..11' },
  35: { name: 'Track 2 Data', format: 'z..37' },
  37: { name: 'Retrieval Reference Number', format: 'an12' },
  38: { name: 'Authorization ID Response', format: 'an6' },
  39: { name: 'Response Code', format: 'an2' },
  41: { name: 'Card Acceptor Terminal ID', format: 'ans8' },
  42: { name: 'Card Acceptor ID Code', format: 'ans15' },
  43: { name: 'Card Acceptor Name/Location', format: 'ans40' },
  48: { name: 'Additional Data', format: 'ans...999' },
  49: { name: 'Currency Code, Transaction', format: 'n3' },
  52: { name: 'PIN Data', format: 'b64' },
  53: { name: 'Security Related Control Info', format: 'n16' },
  54: { name: 'Additional Amounts', format: 'an...120' },
  55: { name: 'ICC Data', format: 'b...999' },
  60: { name: 'Reserved (National)', format: 'ans...999' },
  61: { name: 'Reserved (National)', format: 'ans...999' },
  62: { name: 'Reserved (Private)', format: 'ans...999' },
  63: { name: 'Reserved (Private)', format: 'ans...999' },
  64: { name: 'MAC', format: 'b64' },
  128: { name: 'MAC', format: 'b64' },
};

function ascii(hex: string) {
  return hex.replace(/../g, byte => {
    const code = parseInt(byte, 16);
    return code >= 32 && code <= 126 ? String.fromCharCode(code) : '.';
  });
}

function asciiHex(text: string) {
  return Array.from(text, char => char.charCodeAt(0).toString(16).padStart(2, '0')).join('').toUpperCase();
}

function builtinField(field: number, profile: Iso8583Profile): FieldDefinition | undefined {
  const definition = ISO8583_FIELDS[field];
  if (!definition) return undefined;
  const { name, format } = definition;
  const variable = format.includes('..');
  const maximum = Number(format.match(/\d+$/)?.[0]);
  const binary = format.startsWith('b');
  let encoding: FieldEncoding = 'ascii';
  if (binary) encoding = 'binary';
  else if (format.startsWith('n')) encoding = profile === 'bcd' ? 'bcd' : 'ascii-numeric';
  else if (format.startsWith('z')) encoding = profile === 'bcd' ? 'bcd-track' : 'ascii-track';
  return {
    name, encoding,
    length: binary && !variable ? maximum / 8 : maximum,
    prefix: variable ? { digits: format.includes('...') ? 3 : 2, encoding: profile } : undefined,
  };
}

export type MessageProfile = Iso8583Profile | CustomIso8583Profile;

function fieldDefinition(field: number, profile: MessageProfile) {
  return typeof profile === 'string'
    ? builtinField(field, profile)
    : profile.fields[field] ?? builtinField(field, profile.base);
}

export function iso8583FieldOptions(profile: MessageProfile) {
  const options = [];
  for (let field = 2; field <= 128; field++) {
    const definition = fieldDefinition(field, profile);
    if (field !== 65 && definition) options.push({ value: field, label: `DE${field} · ${definition.name}`, ...definition });
  }
  return options;
}

export function parseIso8583(input: string, profile: MessageProfile): ParsedMessageField[] {
  const data = cleanHex(input);
  if (!isValidHex(data)) throw new ToolDiagnostic('Invalid ISO 8583 hexadecimal data', 'invalidHex');
  const config = typeof profile === 'string' ? undefined : profile;
  const base = typeof profile === 'string' ? profile : profile.base;
  let offset = 0;
  const output: ParsedMessageField[] = [];
  const read = (length: number, label: string) => {
    const end = offset + length;
    if (end * 2 > data.length) throw new ToolDiagnostic(`${label}: truncated at byte ${offset} (expected ${length} bytes)`, 'truncated', { label, offset, length });
    const raw = data.slice(offset * 2, end * 2);
    offset = end;
    return raw;
  };
  if (config?.lengthHeader) {
    const { bytes, encoding } = config.lengthHeader;
    const raw = read(bytes, 'Length header');
    const digits = encoding === 'ascii' ? ascii(raw) : raw;
    if (encoding !== 'binary-be' && !/^\d+$/.test(digits)) throw new ToolDiagnostic('Length header: invalid decimal value at byte 0', 'invalidAt', { label: 'Length header', offset: 0 });
    const length = parseInt(digits, encoding === 'binary-be' ? 16 : 10);
    if (length !== data.length / 2 - bytes) throw new ToolDiagnostic(`Length header at byte 0: declared ${length} bytes, found ${data.length / 2 - bytes}`, 'headerLength', { declared: length, actual: data.length / 2 - bytes });
    output.push({ key: 'length_header', field: 'Length header', length: bytes, value: String(length), description: 'Bytes after the length header', offset: 0, raw });
  }
  if (config?.tpduBytes) {
    const start = offset;
    const raw = read(config.tpduBytes, 'TPDU');
    output.push({ key: 'tpdu', field: 'TPDU', length: config.tpduBytes, value: raw, description: 'Transport header', offset: start, raw });
  }
  const mtiStart = offset;
  const packedMti = (config?.mti ?? base) === 'bcd';
  const mtiHex = read(packedMti ? 2 : 4, 'MTI');
  const mti = packedMti ? mtiHex : ascii(mtiHex);
  if (!/^\d{4}$/.test(mti)) throw new ToolDiagnostic(`MTI: expected four decimal digits at byte ${mtiStart}`, 'invalidAt', { label: 'MTI', offset: mtiStart });
  output.push({ key: 'mti', field: 'MTI', length: offset - mtiStart, value: mti, description: 'Message Type Indicator', offset: mtiStart, raw: mtiHex });

  const addBitmap = (key: string, name: string) => {
    const start = offset;
    const text = config?.bitmap === 'ascii-hex';
    const raw = read(text ? 16 : 8, name);
    const value = text ? ascii(raw).toUpperCase() : raw;
    if (!/^[0-9A-F]{16}$/.test(value)) throw new ToolDiagnostic(`${name}: invalid hexadecimal bitmap at byte ${start}`, 'invalidAt', { label: name, offset: start });
    output.push({ key, field: name, length: offset - start, value, description: text ? 'ASCII hexadecimal bitmap' : 'Binary bitmap', offset: start, raw });
    return BigInt(`0x${value}`);
  };
  const primary = addBitmap('bitmap_primary', 'Bitmap (Primary)');
  const hasSecondary = hasBitmapExtension(primary);
  const secondaryStart = offset;
  const secondary = hasSecondary ? addBitmap('bitmap_secondary', 'Bitmap (Secondary)') : 0n;
  if (hasBitmapExtension(secondary)) throw new ToolDiagnostic(`Tertiary bitmap is unsupported at byte ${secondaryStart}`, 'invalidAt', { label: 'Tertiary bitmap', offset: secondaryStart });

  for (let field = 2; field <= (hasSecondary ? 128 : 64); field++) {
    const bitmap = field <= 64 ? primary : secondary;
    if (!(bitmap & (1n << BigInt((field <= 64 ? 64 : 128) - field)))) continue;
    const definition = fieldDefinition(field, profile);
    const label = `DE${field}`;
    if (!definition) throw new ToolDiagnostic(`${label}: undefined field at byte ${offset}`, 'invalidAt', { label, offset });
    const { name, encoding, prefix, length: maximum } = definition;
    const wireOffset = offset;
    let length = maximum;
    if (prefix) {
      const prefixOffset = offset;
      const packed = prefix.encoding === 'bcd';
      const raw = read(packed ? Math.ceil(prefix.digits / 2) : prefix.digits, `${label} length`);
      const digits = packed ? raw.slice(-prefix.digits) : ascii(raw);
      length = Number(digits);
      if (!/^\d+$/.test(digits) || (packed && prefix.digits === 3 && raw[0] !== '0') || length > maximum) {
        throw new ToolDiagnostic(`${label}: invalid length at byte ${prefixOffset} (maximum ${maximum})`, 'fieldLength', { label, offset: prefixOffset, max: maximum });
      }
    }
    const start = offset;
    const numeric = encoding === 'bcd' || encoding === 'ascii-numeric';
    const track = encoding === 'bcd-track' || encoding === 'ascii-track';
    const packed = encoding === 'bcd' || encoding === 'bcd-track';
    const raw = read(packed ? Math.ceil(length / 2) : length, label);
    let value = encoding === 'binary' || packed ? raw : ascii(raw);
    if (packed && length % 2 !== 0) {
      const padding = definition.oddPadding ?? (prefix ? 'right-0-or-F' : 'left-0');
      const left = padding === 'left-0';
      const digit = left ? raw[0] : raw.at(-1);
      const valid = padding === 'right-0-or-F' ? digit === '0' || digit === 'F' : digit === (padding === 'right-F' ? 'F' : '0');
      if (!valid) throw new ToolDiagnostic(`${label}: invalid BCD padding at byte ${start}`, 'invalidAt', { label, offset: start });
      value = left ? raw.slice(1) : raw.slice(0, -1);
    }
    if ((numeric && !/^\d*$/.test(value)) || (track && !/^[0-9D=]*$/.test(value))) {
      throw new ToolDiagnostic(`${label}: invalid numeric data at byte ${start}`, 'invalidAt', { label, offset: start });
    }
    const row: ParsedMessageField = {
      key: `field_${field}`, field: label, length: offset - start, value, description: name, offset: start, raw,
      wireOffset, wireRaw: data.slice(wireOffset * 2, offset * 2),
    };
    if (field === 55) {
      try {
        row.tags = parseEmvTlv(encoding === 'ascii' ? value : raw);
      } catch (error) {
        row.tlvError = error instanceof ToolDiagnostic ? error : new ToolDiagnostic(String(error), 'parseFailed');
      }
    }
    output.push(row);
  }
  if (offset * 2 !== data.length) throw new ToolDiagnostic(`Unexpected trailing data at byte ${offset}`, 'trailingData', { offset });
  return output;
}

export function buildIso8583(
  mti: string, tpdu: string, fields: ReadonlyArray<{ field: number; value: string }>, profile: MessageProfile, source?: string,
): string {
  const config = typeof profile === 'string' ? undefined : profile;
  if (!/^\d{4}$/.test(mti)) throw new ToolDiagnostic('MTI: expected four decimal digits', 'buildMti');
  const transport = cleanHex(tpdu);
  const tpduBytes = config?.tpduBytes ?? 0;
  if (!isValidHex(transport) || transport.length !== tpduBytes * 2) throw new ToolDiagnostic(`TPDU: expected ${tpduBytes} hexadecimal bytes`, 'tpdu', { length: tpduBytes });

  const original = new Map(source === undefined ? [] : parseIso8583(source, profile).map(row => [row.key, row]));
  const packedMti = (config?.mti ?? (typeof profile === 'string' ? profile : profile.base)) === 'bcd';
  const encoded = new Map<number, string>();
  let primary = 0n;
  let secondary = 0n;
  for (const { field, value } of fields) {
    const label = `DE${field}`;
    const definition = fieldDefinition(field, profile);
    if (!Number.isInteger(field) || field < 2 || field > 128 || field === 65 || !definition) throw new ToolDiagnostic(`${label}: undefined field`, 'invalidField', { label });
    if (encoded.has(field)) throw new ToolDiagnostic(`${label}: duplicate field`, 'duplicateField', { label });
    const previous = original.get(`field_${field}`);
    const wire = previous?.value === value ? previous.wireRaw : undefined;
    encoded.set(field, wire ?? encodeField(value, definition, label));
    if (field <= 64) primary |= 1n << BigInt(64 - field);
    else secondary |= 1n << BigInt(128 - field);
  }
  if (secondary) primary |= 1n << 63n;
  const bitmap = [primary, ...(secondary ? [secondary] : [])].map(bits => {
    const hex = bits.toString(16).toUpperCase().padStart(16, '0');
    return config?.bitmap === 'ascii-hex' ? asciiHex(hex) : hex;
  }).join('');
  const payload = [...encoded].sort(([a], [b]) => a - b).map(([, wire]) => wire).join('');
  const body = transport + (packedMti ? mti : asciiHex(mti)) + bitmap + payload;
  if (!config?.lengthHeader) return body;
  const { bytes, encoding } = config.lengthHeader;
  const binary = encoding === 'binary-be';
  const width = encoding === 'ascii' ? bytes : bytes * 2;
  const length = (body.length / 2).toString(binary ? 16 : 10).toUpperCase();
  if (length.length > width) throw new ToolDiagnostic(`Length header: message size does not fit in ${bytes} bytes`, 'headerCapacity', { length: bytes });
  const digits = length.padStart(width, '0');
  return (encoding === 'ascii' ? asciiHex(digits) : digits) + body;
}

function encodeField(input: string, definition: FieldDefinition, label: string) {
  const { encoding, length: maximum, prefix } = definition;
  const packed = encoding === 'bcd' || encoding === 'bcd-track';
  const track = encoding === 'ascii-track' || encoding === 'bcd-track';
  const numeric = encoding === 'ascii-numeric' || encoding === 'bcd';
  const value = encoding === 'binary' ? cleanHex(input) : track ? input.toUpperCase() : input;
  const valid = encoding === 'binary' ? isValidHex(value)
    : numeric ? /^\d*$/.test(value) : track ? /^[0-9D=]*$/.test(value) : /^[\x20-\x7E]*$/.test(value);
  if (!valid) throw new ToolDiagnostic(`${label}: invalid ${encoding} value`, 'invalidField', { label });
  const length = encoding === 'binary' ? value.length / 2 : value.length;
  if (prefix ? length > maximum : length !== maximum) {
    throw new ToolDiagnostic(`${label}: expected ${prefix ? 'at most ' : ''}${maximum} ${packed ? 'digits' : 'bytes'}, found ${length}`, 'buildLength', { label, limit: `${prefix ? '≤' : '='}${maximum}`, actual: length });
  }
  let raw = packed ? value.replace(/=/g, 'D') : encoding === 'binary' ? value : asciiHex(value);
  if (packed && length % 2 !== 0) {
    const padding = definition.oddPadding ?? (prefix ? 'right-0-or-F' : 'left-0');
    raw = padding === 'left-0' ? `0${raw}` : `${raw}${padding === 'right-0' ? '0' : 'F'}`;
  }
  if (!prefix) return raw;
  const digits = String(length).padStart(prefix.digits, '0');
  return (prefix.encoding === 'ascii' ? asciiHex(digits) : digits.padStart(Math.ceil(prefix.digits / 2) * 2, '0')) + raw;
}

export function diffIso8583Fields(expected: ParsedMessageField[], actual: ParsedMessageField[]) {
  const before = new Map(expected.map(row => [row.key, row]));
  const after = new Map(actual.map(row => [row.key, row]));
  const headers = ['length_header', 'tpdu', 'mti', 'bitmap_primary', 'bitmap_secondary'];
  const rank = (key: string) => key.startsWith('field_') ? Number(key.slice(6)) + headers.length : headers.indexOf(key);
  const keys = [...new Set([...before.keys(), ...after.keys()])].sort((a, b) => rank(a) - rank(b));
  return keys.flatMap(key => {
    const left = before.get(key);
    const right = after.get(key);
    if (left && right && left.value === right.value && (left.wireRaw ?? left.raw) === (right.wireRaw ?? right.raw)) return [];
    const status: 'added' | 'removed' | 'changed' = !left ? 'added' : !right ? 'removed' : 'changed';
    return [{ key, field: (left ?? right)?.field ?? key, status, left, right }];
  });
}

export function summarizeIso8583Diff(diff: ReturnType<typeof diffIso8583Fields>) {
  const position = (row?: ParsedMessageField) => row ? {
    byteOffset: row.wireOffset ?? row.offset,
    byteLength: (row.wireRaw ?? row.raw ?? '').length / 2,
  } : null;
  return diff.map(({ field, status, left, right }) => ({ field, status, expected: position(left), actual: position(right) }));
}
