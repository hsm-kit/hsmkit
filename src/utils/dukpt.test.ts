import { describe, expect, it } from 'vitest';
import { deriveAesDukptKey, deriveDukptPinKey, dukptAesVectors, dukptPinVectors } from './dukpt';

describe('TDES DUKPT PIN key', () => {
  it.each(dukptPinVectors)('matches $id', ({ type, key, ksn, expected }) => {
    expect(deriveDukptPinKey(key, ksn, type)).toBe(expected);
  });
});

describe('AES DUKPT working key', () => {
  it.each(dukptAesVectors)('matches $id', ({ type, input, usage, key, ksn, expected }) => {
    expect(deriveAesDukptKey(key, ksn, input, type, usage)).toBe(expected);
  });
});
