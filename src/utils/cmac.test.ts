import { describe, expect, it } from 'vitest';
import { calculateCmac } from './cmac';
import { cmacAES } from './crypto';
import { hexToWordArray } from './cryptoHex';

const aesKey = '2B7E151628AED2A6ABF7158809CF4F3C';
const message = '6BC1BEE22E409F96E93D7E117393172AAE2D8A571E03AC9C9EB76FAC45AF8E5130C81C46A35CE411E5FBC1191A0A52EFF69F2445DF4F9B17AD2B417BE66C3710';

describe('CMAC known answers', () => {
  it.each([
    [0, 'BB1D6929E95937287FA37D129B756746'],
    [16, '070A16B46B4D4144F79BDD9DD04A287C'],
    [40, 'DFA66747DE9AE63030CA32611497C827'],
    [64, '51F0BEBF7E3B9D92FC49741779363CFE'],
  ])('matches RFC 4493 for a %i-byte message', (length, expected) => {
    expect(cmacAES(aesKey, message.slice(0, length * 2))).toBe(expected);
  });

  it.each([
    [1, '8E48C3C1D9F1C17C295C7AEFD232BB14'],
    [15, 'F212D4C2154C8766DE60C18C98FA0C93'],
    [17, 'BC72CC168EC5A1434DCDB20BC1A2C2A4'],
  ])('matches OpenSSL for a %i-byte message', (length, expected) => {
    expect(cmacAES(aesKey, message.slice(0, length * 2))).toBe(expected);
  });

  it.each([
    ['0123456789ABCDEFFEDCBA9876543210', '062C2147E2707C82'],
    ['0123456789ABCDEFFEDCBA98765432100011223344556677', '50ED4203B24AFEA6'],
  ])('matches an OpenSSL TDES vector with key %s', (key, expected) => {
    expect(calculateCmac('TDES', hexToWordArray(key), hexToWordArray('001122334455667788'))).toBe(expected);
  });
});
