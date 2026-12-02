import { describe, expect, it } from 'vitest';
import { clearPinVectorExample, format4PinVectorExample, prepareClearPinVector, prepareFormat4PinVector } from './pinBlockVectors';
import { prepareTr31Vector, tr31VectorExample } from './tr31Vectors';
import { readToolVectors, vectorReport } from './toolVectors';

describe('payment vector imports', () => {
  it('runs the TR-31 fixture case-sensitively and reports tampering without exporting the keys', () => {
    const vectors = readToolVectors(JSON.stringify({ vectors: [
      tr31VectorExample,
      { ...tr31VectorExample, id: 'Altered', block: tr31VectorExample.block.replace('Example', 'example') },
    ] }), prepareTr31Vector);
    expect(vectors[0].run()).toBe(vectors[0].expected);
    expect(() => vectors[1].run()).toThrow('authentication failed');
    expect(vectorReport([{ ...vectors[0], actual: vectors[0].expected }])).toBe('id,status,reason\r\n"TR-31 D unwrap",pass,\r\n');
  });

  it('preserves leading zeroes for clear PIN blocks and AES format 4', () => {
    expect(prepareClearPinVector(clearPinVectorExample).run()).toBe('0123');
    expect(prepareClearPinVector({ ...clearPinVectorExample, operation: 'encode', pin: '0123', expected: '240123FFFFFFFFFF' }).run())
      .toBe('240123FFFFFFFFFF');
    expect(prepareFormat4PinVector(format4PinVectorExample).run()).toBe('0123');
    expect(() => prepareClearPinVector({ ...clearPinVectorExample, expected: 123 })).toThrow(/decimal digits as a string/);
  });
});
