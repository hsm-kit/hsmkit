import { createHash } from 'node:crypto';
import { expect, it } from 'vitest';
import { sha256File } from './fileHash';

it.each([0, 2 * 1024 * 1024 + 30])('calculates a %i byte file across chunk boundaries', async size => {
  const data = new Uint8Array(size).fill(123);
  const progress: number[] = [];
  expect(await sha256File(new Blob([data]), value => progress.push(value)))
    .toBe(createHash('sha256').update(data).digest('hex').toUpperCase());
  expect(progress).toHaveLength(Math.max(1, Math.ceil(size / 1024 / 1024)));
  expect(progress.at(-1)).toBe(100);
});
