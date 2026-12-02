import { describe, expect, it } from 'vitest';
import { parseIso8583Bitmap } from './iso8583Bitmap';

describe('ISO 8583 bitmap input', () => {
  it.each([
    ['8000000000000000', 'secondary'],
    ['80000000000000000000', 'secondary'],
    ['400', 'primary'],
    ['40000000000000000', 'extra'],
    ['40000000000000000000000000000000', 'extra'],
    ['80000000000000008000000000000000', 'tertiary'],
    ['800000000000000G', 'hex'],
  ])('rejects %s with a specific error', (input, error) => {
    expect(parseIso8583Bitmap(input)).toEqual({ ok: false, error });
  });

  it('preserves primary and secondary bit positions', () => {
    const result = parseIso8583Bitmap('C000000000000000 4000000000000001');
    if (!result.ok || !result.secondary) throw new Error('Expected two valid bitmaps');
    expect(result.primary.flatMap((bit, index) => bit ? [index + 1] : [])).toEqual([1, 2]);
    expect(result.secondary.flatMap((bit, index) => bit ? [index + 65] : [])).toEqual([66, 128]);
    expect(parseIso8583Bitmap('4000000000000000')).toMatchObject({ ok: true, secondary: null });
  });
});
