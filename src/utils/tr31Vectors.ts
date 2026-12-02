import { readTr31, unwrapTr31D, wrapTr31D } from './tr31';
import { readVectorChoice, readVectorHex, type VectorCheck } from './toolVectors';

type VectorInput = Parameters<typeof readVectorHex>[0];

export const tr31VectorExample = {
  id: 'TR-31 D unwrap', operation: 'unwrap', kbpk: '000102030405060708090A0B0C0D0E0F',
  block: 'D0160D0AB00N0200LB0BExamplePB05i7114B2D313B01EA5664396959874096D5A02F2615C5E51D42D99159393C8B4B716B69BB0D01713945504CCBDAAE825FFE2563DE953BE4435B1002A0D51806A44',
  expected: '00112233445566778899AABBCCDDEEFF',
} as const;

export function prepareTr31Vector(vector: VectorInput): VectorCheck {
  const operation = readVectorChoice(vector, 'operation', ['unwrap', 'round-trip'] as const);
  const kbpk = readVectorHex(vector, 'kbpk', [16, 24, 32]);
  const expected = readVectorHex(vector, 'expected', [8, 16, 24, 32]);
  if (operation === 'unwrap') {
    const raw = vector.block;
    if (typeof raw !== 'string' || raw.length > 9999) throw new Error('block: expected a TR-31 key block');
    const block = readTr31(raw.trim());
    if (block.version !== 'D') throw new Error('block: expected TR-31 version D');
    return { id: vector.id, expected, run: () => unwrapTr31D(kbpk, block) };
  }
  const key = readVectorHex(vector, 'key', [8, 16, 24, 32]);
  const { attributes, optionalBlocks = '' } = vector;
  if (typeof attributes !== 'string' || !/^[A-Z0-9]{7}$/.test(attributes)) throw new Error('attributes: expected seven header characters');
  if (typeof optionalBlocks !== 'string' || optionalBlocks.length > 9999) throw new Error('optionalBlocks: expected optional block text');
  return { id: vector.id, expected, run: () => unwrapTr31D(kbpk, readTr31(wrapTr31D(kbpk, key, attributes, optionalBlocks))) };
}
