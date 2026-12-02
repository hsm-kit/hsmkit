import { describe, expect, it } from 'vitest';
import { readToolVectors, readVectorHex, vectorReport } from './toolVectors';

const read = (vectors: unknown) => readToolVectors(JSON.stringify({ vectors }), vector => ({
  id: vector.id, expected: readVectorHex(vector, 'expected', [1]), run: () => 'AA',
}));

describe('local vector files and reports', () => {
  it('normalizes hexadecimal values and identifies invalid or duplicate rows', () => {
    expect(read([{ id: 'one', expected: ' aA ' }])[0].expected).toBe('AA');
    expect(() => read([{ id: 'one', expected: 'G0' }])).toThrow('Vector 1 · expected: invalid hexadecimal');
    expect(() => read([{ id: 'one', expected: '00' }, { id: 'one', expected: '00' }])).toThrow('Vector 2 · Duplicate vector ID');
  });

  it('exports status codes without actual outputs, expected outputs or raw error text', () => {
    const [vector] = read([{ id: ' =FORMULA()', expected: 'AA' }]);
    const report = vectorReport([
      { ...vector, actual: 'FF' },
      { ...vector, id: 'second', error: 'private input' },
      { ...vector, id: 'third', actual: 'AA' },
      { ...vector, id: 'not-run' },
    ]);
    expect(report).toBe('id,status,reason\r\n"\' =FORMULA()",fail,result_mismatch\r\n"second",fail,calculation_error\r\n"third",pass,\r\n');
  });
});
