import { cleanHex } from './hex';

export const hasBitmapExtension = (value: bigint): boolean => (value >> 63n) !== 0n;

function bitmapBits(value: bigint): boolean[] {
  return Array.from({ length: 64 }, (_, index) => (value & (1n << BigInt(63 - index))) !== 0n);
}

type BitmapResult =
  | { ok: true; primary: boolean[]; secondary: boolean[] | null }
  | { ok: false; error: 'hex' | 'primary' | 'secondary' | 'extra' | 'tertiary' };

export function parseIso8583Bitmap(input: string): BitmapResult {
  const hex = cleanHex(input);
  if (!/^[\dA-F]*$/.test(hex)) return { ok: false, error: 'hex' };
  if (hex.length < 16) return { ok: false, error: 'primary' };
  const primary = BigInt(`0x${hex.slice(0, 16)}`);
  const hasSecondary = hasBitmapExtension(primary);
  const expectedLength = hasSecondary ? 32 : 16;
  if (hex.length < expectedLength) return { ok: false, error: 'secondary' };
  if (hex.length > expectedLength) return { ok: false, error: 'extra' };
  const secondary = hasSecondary ? BigInt(`0x${hex.slice(16)}`) : null;
  if (secondary !== null && hasBitmapExtension(secondary)) return { ok: false, error: 'tertiary' };
  return { ok: true, primary: bitmapBits(primary), secondary: secondary === null ? null : bitmapBits(secondary) };
}
