import CryptoJS from 'crypto-js';
import { cleanHex } from './hex';

/**
 * 十六进制转 WordArray
 */
export const hexToWordArray = (hex: string): CryptoJS.lib.WordArray => {
  return CryptoJS.enc.Hex.parse(cleanHex(hex));
};

/**
 * ASCII 转 WordArray
 */
export const asciiToWordArray = (ascii: string): CryptoJS.lib.WordArray => {
  return CryptoJS.enc.Utf8.parse(ascii);
};

/**
 * 获取 CryptoJS 加密模式
 */
export const getCryptoMode = (mode: string): typeof CryptoJS.mode.ECB => {
  switch (mode) {
    case 'ECB': return CryptoJS.mode.ECB;
    case 'CBC': return CryptoJS.mode.CBC;
    case 'CFB': return CryptoJS.mode.CFB;
    case 'OFB': return CryptoJS.mode.OFB;
    case 'CTR': return CryptoJS.mode.CTR;
    default: return CryptoJS.mode.ECB;
  }
};

/**
 * 获取 CryptoJS 填充方式
 */
export const getCryptoPadding = (padding: string): typeof CryptoJS.pad.NoPadding => {
  switch (padding) {
    case 'NoPadding': return CryptoJS.pad.NoPadding;
    case 'Pkcs7': return CryptoJS.pad.Pkcs7;
    case 'ZeroPadding': return CryptoJS.pad.ZeroPadding;
    case 'AnsiX923': return CryptoJS.pad.AnsiX923;
    case 'Iso10126': return CryptoJS.pad.Iso10126;
    case 'Iso97971': return CryptoJS.pad.Iso97971;
    default: return CryptoJS.pad.NoPadding;
  }
};
