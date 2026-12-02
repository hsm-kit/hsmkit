import { describe, expect, it } from 'vitest';
import fixtures from '../../public/test-vectors/iso8583.json';
import { diffEmvTags } from './emvTlv';
import { buildIso8583, diffIso8583Fields, iso8583ProfileExample, parseIso8583, readIso8583Profile, summarizeIso8583Diff } from './iso8583';

const ascii = (text: string) => Buffer.from(text).toString('hex');

describe('ISO 8583 message parsing', () => {
  it('consumes both variable and fixed fields under explicit ASCII encoding', () => {
    const fields = parseIso8583(`${ascii('0200')}6000000000000000${ascii('040001000000')}`, 'ascii');
    expect(fields.slice(2).map(({ field, offset, value }) => [field, offset, value])).toEqual([
      ['DE2', 14, '0001'], ['DE3', 18, '000000'],
    ]);
  });

  it('handles odd-length packed digits and decodes nested DE55 TLV', () => {
    const fields = parseIso8583('0200400000000000020003012F000877069F0203000001', 'bcd');
    expect(fields[2]).toMatchObject({ value: '012', raw: '012F' });
    expect(fields[3]).toMatchObject({ value: '77069F0203000001', tags: [{ tag: '77', children: [{ tag: '9F02', value: '000001' }] }] });
  });

  it('reads a length header, TPDU, ASCII bitmap and a private field with a BCD prefix', () => {
    const profile = readIso8583Profile(JSON.stringify(iso8583ProfileExample));
    const bitmap = ascii('0000000000000004');
    const fields = parseIso8583(`001C6000010000${ascii('0200')}${bitmap}02AABB`, profile);
    expect(fields.map(({ field, offset, value }) => [field, offset, value])).toEqual([
      ['Length header', 0, '28'], ['TPDU', 2, '6000010000'], ['MTI', 7, '0200'],
      ['Bitmap (Primary)', 11, '0000000000000004'], ['DE62', 28, 'AABB'],
    ]);
    expect(() => parseIso8583(`001B6000010000${ascii('0200')}${bitmap}02AABB`, profile)).toThrow(/declared 27 bytes, found 28/);
  });

  it('validates imported schema before parsing any message', () => {
    expect(() => readIso8583Profile(JSON.stringify({ base: 'ascii', fields: {
      62: { length: 100, encoding: 'binary', prefix: { digits: 2, encoding: 'bcd' } },
    } }))).toThrow(/DE62 length.*99/);
    expect(() => readIso8583Profile('{"base":"bcd","bitmap":"octal"}')).toThrow(/bitmap/);
  });

  it.each([
    ['02006000', /Bitmap.*truncated at byte 2/],
    ['02008000000000000000', /Secondary.*truncated at byte 10/],
    ['02001000000000000000', /DE4.*truncated at byte 10/],
    ['02000000000000000000FF', /trailing data at byte 10/],
  ])('reports offsets for %s', (message, error) => {
    expect(() => parseIso8583(message, 'bcd')).toThrow(error);
  });
});

describe('ISO 8583 building and comparison', () => {
  it('builds the ASCII fixture with a binary bitmap and ASCII variable lengths', () => {
    expect(buildIso8583('0200', '', [{ field: 3, value: '000000' }, { field: 2, value: '0001' }], 'ascii'))
      .toBe(`${ascii('0200')}6000000000000000${ascii('040001000000')}`.toUpperCase());
  });

  it.each(['binary-be', 'ascii', 'bcd'] as const)('builds a %s header and secondary ASCII bitmap', encoding => {
    const profile = readIso8583Profile(JSON.stringify({ ...iso8583ProfileExample,
      lengthHeader: { bytes: 2, encoding },
      fields: { ...iso8583ProfileExample.fields, 70: { encoding: 'bcd', length: 3 } },
    }));
    const wire = buildIso8583('0800', '6000010000', [{ field: 70, value: '301' }, { field: 62, value: 'aa bb' }], profile);
    expect(wire.slice(0, 4)).toBe({ 'binary-be': '002E', ascii: '3436', bcd: '0046' }[encoding]);
    expect(parseIso8583(wire, profile).map(({ field, value }) => [field, value])).toEqual([
      ['Length header', '46'], ['TPDU', '6000010000'], ['MTI', '0800'], ['Bitmap (Primary)', '8000000000000004'],
      ['Bitmap (Secondary)', '0400000000000000'], ['DE62', 'AABB'], ['DE70', '301'],
    ]);
  });

  it('preserves odd packed padding on untouched fields and aligns changes by field number', () => {
    const source = '02006000000000000000031230000000';
    const next = buildIso8583('0200', '', [{ field: 2, value: '123' }, { field: 4, value: '000000001000' }], 'bcd', source);
    const parsedSource = parseIso8583(source, 'bcd');
    const parsedNext = parseIso8583(next, 'bcd');
    expect(parsedNext.find(row => row.field === 'DE2')).toMatchObject({ wireOffset: 10, wireRaw: '031230', value: '123' });
    expect(diffIso8583Fields(parsedSource, parsedNext).map(row => [row.field, row.status])).toEqual([
      ['Bitmap (Primary)', 'changed'], ['DE3', 'removed'], ['DE4', 'added'],
    ]);
    const canonical = buildIso8583('0200', '', [{ field: 2, value: '123' }, { field: 3, value: '000000' }], 'bcd');
    expect(diffIso8583Fields(parsedSource, parseIso8583(canonical, 'bcd'))).toMatchObject([
      { field: 'DE2', status: 'changed', left: { wireRaw: '031230' }, right: { wireRaw: '03123F' } },
    ]);
  });

  it('rejects duplicate fields, invalid payloads, and length header overflow', () => {
    const field = { field: 3, value: '000000' };
    expect(() => buildIso8583('0200', '', [field, field], 'bcd')).toThrow(/DE3.*duplicate/);
    expect(() => buildIso8583('0200', '', [{ field: 3, value: '100' }], 'bcd')).toThrow(/DE3.*expected 6/);
    expect(() => buildIso8583('0200', '', [{ field: 55, value: 'FFF' }], 'ascii')).toThrow(/DE55.*invalid binary/);
    expect(() => buildIso8583('0200', '', [], { base: 'ascii', mti: 'ascii', bitmap: 'binary', tpduBytes: 0,
      fields: {}, lengthHeader: { bytes: 1, encoding: 'ascii' } })).toThrow(/Length header.*does not fit/);
  });
});

describe('published ISO 8583 interoperability fixtures', () => {
  it.each(['bcd', 'ascii'] as const)('matches declared fields and rebuilds all %s examples', profile => {
    for (const sample of Object.values(fixtures.profiles[profile])) {
      const decoded = parseIso8583(sample.hex, profile);
      expect(decoded.find(row => row.key === 'mti')?.value).toBe(sample.mti);
      expect(decoded.find(row => row.key === 'bitmap_primary')?.value).toBe(sample.bitmap);
      expect(decoded.filter(row => row.key.startsWith('field_')).map(row => ({
        field: Number(row.key.slice(6)), value: row.value,
      }))).toEqual(sample.fields);
      expect(buildIso8583(sample.mti, '', sample.fields, profile)).toBe(sample.hex);
    }
  });

  it('finds the tag-level changes and exports zero wire values', () => {
    const { request, changedRequest } = fixtures.profiles.bcd;
    const diff = diffIso8583Fields(parseIso8583(request.hex, 'bcd'), parseIso8583(changedRequest.hex, 'bcd'));
    expect(diff.map(row => row.field)).toEqual(['DE4', 'DE55']);
    const tags = diffEmvTags(diff[1].left?.tags ?? [], diff[1].right?.tags ?? []);
    expect(tags.map(tag => [tag.path, tag.before?.value, tag.after?.value])).toEqual([
      ['77 / 9F02', '000000010000', '000000012500'], ['77 / 9F27', undefined, '80'],
    ]);
    expect(summarizeIso8583Diff(diff)[0]).toEqual({
      field: 'DE4', status: 'changed', expected: { byteLength: 6, byteOffset: 22 }, actual: { byteLength: 6, byteOffset: 22 },
    });
    expect(JSON.stringify(summarizeIso8583Diff(diff))).not.toContain('000000012500');
  });
});
