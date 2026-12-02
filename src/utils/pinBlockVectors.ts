import { decodeClearPinBlock, decryptFormat4PinBlock, encodeClearPinBlock, encryptFormat4PinBlock } from './pinBlocks';
import { readVectorChoice, readVectorHex, type VectorCheck } from './toolVectors';

const clearFormats = ['ISO-0', 'ISO-1', 'ISO-2', 'ISO-3'] as const;
type VectorInput = Parameters<typeof readVectorHex>[0];

function readDigits(vector: VectorInput, field: string, minimum: number, maximum: number) {
  const value = vector[field];
  if (typeof value !== 'string' || !/^\d+$/.test(value) || value.length < minimum || value.length > maximum) {
    throw new Error(`${field}: expected ${minimum}–${maximum} decimal digits as a string`);
  }
  return value;
}

export const clearPinVectorExample = { id: 'ISO-2 decode', format: 'ISO-2', operation: 'decode', block: '240123FFFFFFFFFF', expected: '0123' } as const;

export function prepareClearPinVector(vector: VectorInput): VectorCheck {
  const format = readVectorChoice(vector, 'format', clearFormats);
  const operation = readVectorChoice(vector, 'operation', ['encode', 'decode', 'round-trip'] as const);
  const pan = format === 'ISO-0' || format === 'ISO-3' ? readDigits(vector, 'pan', 13, 19) : '';
  const { id } = vector;
  if (operation === 'encode') {
    if (format === 'ISO-1' || format === 'ISO-3') throw new Error(`${format}: use round-trip for randomized encoding`);
    const pin = readDigits(vector, 'pin', 4, 12);
    return { id, expected: readVectorHex(vector, 'expected', [8]), run: () => encodeClearPinBlock(format, pin, pan) };
  }
  const expected = readDigits(vector, 'expected', 4, 12);
  if (operation === 'decode') {
    const block = readVectorHex(vector, 'block', [8]);
    return { id, expected, run: () => decodeClearPinBlock(format, block, pan) };
  }
  const pin = readDigits(vector, 'pin', 4, 12);
  return { id, expected, run: () => decodeClearPinBlock(format, encodeClearPinBlock(format, pin, pan), pan) };
}

export const format4PinVectorExample = {
  id: 'ISO-4 round trip', operation: 'round-trip', pan: '1234567890123456', pin: '0123',
  key: '00112233445566778899AABBCCDDEEFF', expected: '0123',
} as const;

export function prepareFormat4PinVector(vector: VectorInput): VectorCheck {
  const operation = readVectorChoice(vector, 'operation', ['decrypt', 'round-trip'] as const);
  const pan = readDigits(vector, 'pan', 1, 19);
  const key = readVectorHex(vector, 'key', [16, 24, 32]);
  const expected = readDigits(vector, 'expected', 4, 12);
  if (operation === 'decrypt') {
    const block = readVectorHex(vector, 'block', [16]);
    return { id: vector.id, expected, run: () => decryptFormat4PinBlock(block, pan, key) };
  }
  const pin = readDigits(vector, 'pin', 4, 12);
  return { id: vector.id, expected, run: () => decryptFormat4PinBlock(encryptFormat4PinBlock(pin, pan, key), pan, key) };
}
