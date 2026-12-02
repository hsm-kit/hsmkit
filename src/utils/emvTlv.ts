import { cleanHex } from './hex';
import { ToolDiagnostic } from './toolDiagnostic';

function diagnostic(code: string, message: string, parameters: Record<string, string | number>) {
  return new ToolDiagnostic(message, code, parameters);
}

export interface EmvTag {
  tag: string;
  value: string;
  offset: number;
  valueOffset: number;
  children?: EmvTag[];
}

export function parseEmvTlv(input: string): EmvTag[] {
  const data = cleanHex(input);
  const invalid = data.search(/[^0-9A-F]/);
  if (invalid >= 0) throw diagnostic('invalidHex', `Invalid EMV TLV hexadecimal data at byte ${Math.floor(invalid / 2)}`, { offset: Math.floor(invalid / 2) });
  if (data.length % 2 !== 0) throw diagnostic('incompleteByte', `Incomplete hexadecimal byte at byte ${Math.floor(data.length / 2)}`, { offset: Math.floor(data.length / 2) });
  const readByte = (offset: number) => parseInt(data.slice(offset * 2, offset * 2 + 2), 16);
  const hexRange = (start: number, end: number) => data.slice(start * 2, end * 2);
  const read = (offset: number, end: number, depth: number): EmvTag[] => {
    if (depth > 16) throw diagnostic('nesting', `EMV TLV nesting exceeds 16 levels at byte ${offset}`, { offset });
    const result: EmvTag[] = [];
    while (offset < end) {
      const start = offset;
      const first = readByte(offset++);
      if (first === 0 || first === 0xff) continue;
      if ((first & 0x1f) === 0x1f) {
        let next: number;
        do {
          if (offset >= end || offset - start >= 3) throw diagnostic('invalidTag', `Invalid EMV tag at byte ${start}`, { offset: start });
          next = readByte(offset++);
        } while (next & 0x80);
      }
      const tag = hexRange(start, offset);
      if (offset >= end) throw diagnostic('missingLength', `Missing length for tag ${tag} at byte ${offset}`, { tag, offset });
      let length = readByte(offset++);
      if (length & 0x80) {
        const bytes = length & 0x7f;
        if (bytes < 1 || bytes > 3 || offset + bytes > end) throw diagnostic('invalidLength', `Invalid length for tag ${tag} at byte ${offset - 1}`, { tag, offset: offset - 1 });
        length = parseInt(hexRange(offset, offset + bytes), 16);
        offset += bytes;
      }
      if (offset + length > end) throw diagnostic('truncatedTag', `Truncated tag ${tag} at byte ${start}`, { tag, offset: start });
      const value = hexRange(offset, offset + length);
      const children = first & 0x20 ? read(offset, offset + length, depth + 1) : undefined;
      result.push({ tag, value, offset: start, valueOffset: offset, children });
      offset += length;
    }
    return result;
  };
  return read(0, data.length / 2, 0);
}

export function diffEmvTags(expected: EmvTag[], actual: EmvTag[]) {
  function leaves(tags: EmvTag[], parent = ''): Map<string, EmvTag> {
    const occurrences = new Map<string, number>();
    const result = new Map<string, EmvTag>();
    for (const tag of tags) {
      const index = (occurrences.get(tag.tag) ?? 0) + 1;
      occurrences.set(tag.tag, index);
      const path = `${parent}${tag.tag}${index === 1 ? '' : `[${index}]`}`;
      if (tag.children?.length) {
        for (const [key, leaf] of leaves(tag.children, `${path} / `)) result.set(key, leaf);
      } else {
        result.set(path, tag);
      }
    }
    return result;
  }
  const left = leaves(expected);
  const right = leaves(actual);
  return [...new Set([...left.keys(), ...right.keys()])].flatMap(path => {
    const before = left.get(path);
    const after = right.get(path);
    return before?.value === after?.value ? [] : [{ path, before, after }];
  });
}
