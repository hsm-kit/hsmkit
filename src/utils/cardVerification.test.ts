import { describe, expect, it } from 'vitest';
import { calculateCardVerificationValue, type StaticCardVerificationType } from './cardVerification';

const keyA = '0123456789ABCDEF';
const keyB = 'FEDCBA9876543210';
const pan = '4999988887777000';

// Expected values computed with LibreSSL DES and two-key TDES using synthetic data.
const variants: [StaticCardVerificationType, string][] = [['CVV', '482'], ['CVV2', '736'], ['iCVV', '128']];

describe('card verification values', () => {
  it.each(variants)('matches independent %s calculation', (type, expected) => {
    expect(calculateCardVerificationValue(keyA, keyB, pan, '2512', '101', type)).toBe(expected);
  });

  it('uses the entire second key half and rejects oversized halves', () => {
    expect(calculateCardVerificationValue(keyA, 'FEDCBA98765432C2', pan, '2512', '101', 'CVV')).toBe('945');
    expect(() => calculateCardVerificationValue(keyA, keyB.repeat(2), pan, '2512', '101', 'CVV')).toThrow(/8 bytes/);
  });

  it('includes the full PAN for a 19-digit account', () => {
    expect(calculateCardVerificationValue(keyA, keyB, '1234567890123456789', '2701', '123', 'CVV')).toBe('597');
  });
});
