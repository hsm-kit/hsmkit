import CryptoJS from 'crypto-js';
import { calculateCmac } from './cmac';
import { cleanHex, isValidHex } from './hex';

const HEADER_LENGTH = 16;
const MAC_LENGTHS: Record<string, number> = { A: 8, B: 16, C: 8, D: 32, E: 32 };
const hex = (value: number, width: number) => value.toString(16).toUpperCase().padStart(width, '0');

interface OptionalBlock {
  id: string;
  raw: string;
}

function readOptionalBlocks(input: string, count: number) {
  const blocks: OptionalBlock[] = [];
  let offset = 0;
  while (offset < input.length && blocks.length < count) {
    const start = offset;
    const id = input.slice(offset, offset + 2);
    const size = input.slice(offset + 2, offset + 4);
    if (!/^[A-Z0-9]{2}$/.test(id) || !/^[0-9A-F]{2}$/i.test(size)) {
      throw new Error('Invalid optional block ID or length');
    }
    let length = parseInt(size, 16);
    let lengthOfHeader = 4;
    if (length === 0) {
      const digits = input.slice(offset + 4, offset + 6);
      if (!/^(02|04|06|08)$/.test(digits)) throw new Error(`Invalid extended length for optional block ${id}`);
      lengthOfHeader = 6 + parseInt(digits, 16);
      const extended = input.slice(offset + 6, offset + lengthOfHeader);
      if (extended.length !== lengthOfHeader - 6 || !/^[0-9A-F]+$/i.test(extended)) {
        throw new Error(`Invalid extended length for optional block ${id}`);
      }
      length = parseInt(extended, 16);
    }
    if (length < lengthOfHeader || offset + length > input.length) throw new Error(`Truncated optional block ${id}`);
    offset += length;
    if (blocks.some(block => block.id === id)) throw new Error(`Duplicate optional block ${id}`);
    blocks.push({ id, raw: input.slice(start, offset) });
  }
  if (Number.isFinite(count) && count !== blocks.length) throw new Error('Optional block count does not match the header');
  return { blocks, offset };
}

function checkHeader(header: string) {
  if (!/^[A-E][0-9]{4}[A-Z0-9]{7}[0-9]{2}[A-Z0-9]{2}$/.test(header)) {
    throw new Error('Invalid TR-31 header');
  }
}

export function readTr31(input: string) {
  const data = input.trim();
  const header = data.slice(0, HEADER_LENGTH);
  checkHeader(header);
  if (!/^[\x20-\x7e]+$/.test(data) || Number(header.slice(1, 5)) !== data.length) {
    throw new Error('Key block length or character encoding does not match the header');
  }
  const version = header[0];
  const macLength = MAC_LENGTHS[version];
  const body = data.slice(HEADER_LENGTH, data.length - macLength);
  const { blocks, offset } = readOptionalBlocks(body, Number(header.slice(12, 14)));
  const encryptedKey = body.slice(offset);
  const mac = data.slice(-macLength);
  const blockWidth = version >= 'D' ? 32 : 16;
  if (!encryptedKey || (version !== 'E' && encryptedKey.length % blockWidth !== 0) || !isValidHex(encryptedKey + mac)) {
    throw new Error('Invalid encrypted data or MAC length');
  }
  return { version, header, blocks, encryptedKey, mac, authenticatedHeader: data.slice(0, HEADER_LENGTH + offset) };
}

function deriveAesKeys(kbpk: string) {
  const key = cleanHex(kbpk);
  const length = key.length / 2;
  if (![16, 24, 32].includes(length) || !isValidHex(key)) throw new Error('KBPK must be a 16-, 24-, or 32-byte AES key');
  const baseKey = CryptoJS.enc.Hex.parse(key);
  const algorithm = hex(length / 8, 4);
  const derive = (usage: string) => {
    let material = '';
    for (let counter = 1; material.length < key.length; counter++) {
      const input = `${hex(counter, 2)}${usage}00${algorithm}${hex(length * 8, 4)}`;
      material += calculateCmac('AES', baseKey, CryptoJS.enc.Hex.parse(input));
    }
    return CryptoJS.enc.Hex.parse(material.slice(0, key.length));
  };
  return { encryption: derive('0000'), authentication: derive('0001') };
}

export function wrapTr31D(kbpk: string, keyInput: string, attributes: string, optionalBlocks: string) {
  const keys = deriveAesKeys(kbpk);
  const key = cleanHex(keyInput);
  if (!key || !isValidHex(key)) throw new Error('Key must be valid hexadecimal');
  const bytes = key.length / 2;
  const algorithm = attributes[2];
  const lengths = algorithm === 'A' ? [16, 24, 32] : algorithm === 'T' ? [16, 24] : algorithm === 'D' ? [8] : [];
  if (!lengths.includes(bytes)) throw new Error('Key length does not match the selected algorithm');
  if (!/^[\x20-\x7e]*$/.test(optionalBlocks)) throw new Error('Optional blocks must use printable ASCII');
  const { blocks } = readOptionalBlocks(optionalBlocks, Infinity);
  if (blocks.some(block => block.id === 'PB')) throw new Error('The padding block (PB) is added automatically');
  const paddingBlockLength = (16 - optionalBlocks.length % 16) % 16;
  if (paddingBlockLength) {
    const length = paddingBlockLength < 4 ? paddingBlockLength + 16 : paddingBlockLength;
    const padding = CryptoJS.lib.WordArray.random(length).toString().slice(0, length - 4);
    const raw = `PB${hex(length, 2)}${padding}`;
    blocks.push({ id: 'PB', raw });
  }
  const options = blocks.map(block => block.raw).join('');
  const payloadLength = Math.ceil((2 + Math.max(...lengths)) / 16) * 16;
  const length = HEADER_LENGTH + options.length + payloadLength * 2 + MAC_LENGTHS.D;
  if (blocks.length > 99 || length > 9999) throw new Error('Key block exceeds the maximum length');
  const header = `D${String(length).padStart(4, '0')}${attributes}${String(blocks.length).padStart(2, '0')}00`;
  checkHeader(header);
  const payload = CryptoJS.enc.Hex.parse(`${hex(bytes * 8, 4)}${key}`);
  payload.concat(CryptoJS.lib.WordArray.random(payloadLength - payload.sigBytes));
  const authenticatedHeader = header + options;
  const mac = calculateCmac('AES', keys.authentication, CryptoJS.enc.Latin1.parse(authenticatedHeader).concat(payload));
  const ciphertext = CryptoJS.AES.encrypt(payload, keys.encryption, {
    mode: CryptoJS.mode.CBC,
    padding: CryptoJS.pad.NoPadding,
    iv: CryptoJS.enc.Hex.parse(mac),
  }).ciphertext;
  return authenticatedHeader + ciphertext.toString().toUpperCase() + mac;
}

export function unwrapTr31D(kbpk: string, block: ReturnType<typeof readTr31>) {
  if (block.version !== 'D') throw new Error('Authenticated unwrapping is available for version D');
  if (block.authenticatedHeader.length % 16) throw new Error('Unaligned version D optional blocks');
  const keys = deriveAesKeys(kbpk);
  const payload = CryptoJS.AES.decrypt(
    CryptoJS.lib.CipherParams.create({ ciphertext: CryptoJS.enc.Hex.parse(block.encryptedKey) }),
    keys.encryption,
    { mode: CryptoJS.mode.CBC, padding: CryptoJS.pad.NoPadding, iv: CryptoJS.enc.Hex.parse(block.mac) },
  );
  const expected = calculateCmac('AES', keys.authentication, CryptoJS.enc.Latin1.parse(block.authenticatedHeader).concat(payload));
  const actual = block.mac.toUpperCase();
  let difference = 0;
  for (let i = 0; i < expected.length; i++) difference |= expected.charCodeAt(i) ^ actual.charCodeAt(i);
  if (difference) throw new Error('Key block authentication failed');
  const value = payload.toString().toUpperCase();
  const bitLength = parseInt(value.slice(0, 4), 16);
  if (!bitLength || bitLength % 8 || bitLength / 4 > value.length - 4) throw new Error('Invalid wrapped key length');
  return value.slice(4, 4 + bitLength / 4);
}
