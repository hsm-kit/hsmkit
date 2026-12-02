import CryptoJS from 'crypto-js';
import { generateIso0PinBlock, xorHex } from '@hsmkit/crypto-tools';
import { calculateCmac } from './cmac';
import { isValidHex as isValidByteHex } from './hex';
import { hexToWordArray } from './cryptoHex';

export const cmacAES = (keyHex: string, dataHex: string): string =>
  calculateCmac('AES', hexToWordArray(keyHex), hexToWordArray(dataHex));

/**
 * 十六进制字符串验证
 */
export const isValidHex = (str: string): boolean => {
  return /^[0-9A-F]+$/i.test(str.replace(/\s/g, ''));
};

/**
 * 清理输入字符串（移除空格并转大写）
 */
export const cleanHexInput = (input: string): string => {
  return input.replace(/\s/g, '').toUpperCase();
};

/**
 * DES 奇偶校验位调整
 * 将每个字节的最低位设置为奇校验位
 */
export const adjustDesKeyParity = (hexKey: string): string => {
  const bytes = hexKey.match(/.{2}/g) || [];
  return bytes.map(byte => {
    let b = parseInt(byte, 16);
    let bits = 0;
    for (let i = 1; i < 8; i++) {
      if (b & (1 << i)) bits++;
    }
    // 设置最低位以保证奇数个1
    if (bits % 2 === 0) {
      b |= 1;
    } else {
      b &= 0xFE;
    }
    return b.toString(16).toUpperCase().padStart(2, '0');
  }).join('');
};

/**
 * KCV 计算器
 */
export interface KCVOptions {
  algorithm: 'DES' | 'AES';
  adjustParity?: boolean;
}

export const calculateKCV = (keyHex: string, options: KCVOptions): string => {
  let processedKey = cleanHexInput(keyHex);
  
  // 如果是 DES 且需要调整奇偶校验
  if (options.algorithm === 'DES' && options.adjustParity) {
    processedKey = adjustDesKeyParity(processedKey);
  }

  const keyBytes = processedKey.length / 2;
  
  // 验证密钥长度
  if (options.algorithm === 'DES' && ![8, 16, 24].includes(keyBytes)) {
    throw new Error('DES key must be 8, 16, or 24 bytes');
  }
  if (options.algorithm === 'AES' && ![16, 24, 32].includes(keyBytes)) {
    throw new Error('AES key must be 16, 24, or 32 bytes');
  }

  let result: string;
  
  if (options.algorithm === 'AES') {
    // AES使用CMAC-AES算法，对16字节的0（32个十六进制字符）计算CMAC
    const data = '00000000000000000000000000000000';
    const cmacResult = cmacAES(processedKey, data);
    result = cmacResult.substring(0, 6);
  } else {
    // 3DES使用8字节的0（16个十六进制字符）
    const key = CryptoJS.enc.Hex.parse(processedKey);
    const zero = CryptoJS.enc.Hex.parse('0000000000000000');
    const encrypted = CryptoJS.TripleDES.encrypt(zero, key, {
      mode: CryptoJS.mode.ECB,
      padding: CryptoJS.pad.NoPadding
    });
    result = encrypted.ciphertext.toString().toUpperCase().substring(0, 6);
  }

  return result;
};

/**
 * PIN Block 生成器
 */
export interface PinBlockOptions {
  format: 'ISO0' | 'ISO1';
  pin: string;
  pan: string;
}

export const generatePinBlock = ({ format, pin, pan }: PinBlockOptions): string => {
  if (format !== 'ISO0') {
    throw new Error('Only ISO Format 0 is currently supported');
  }
  return generateIso0PinBlock(pin, pan.replace(/\s/g, ''));
};

/**
 * 密钥分量合成（XOR）
 */
export const combineKeyComponents = (components: string[]): string => {
  if (components.length < 2) {
    throw new Error('At least 2 components required');
  }

  // 清理并验证所有分量
  const cleanedComponents = components.map(comp => cleanHexInput(comp));
  
  // 验证所有分量是否为有效十六进制
  for (let i = 0; i < cleanedComponents.length; i++) {
    if (!cleanedComponents[i] || !isValidByteHex(cleanedComponents[i])) {
      throw new Error(`Component ${i + 1} is not valid hexadecimal`);
    }
  }

  // 验证所有分量长度是否相同
  const firstLength = cleanedComponents[0].length;
  for (let i = 1; i < cleanedComponents.length; i++) {
    if (cleanedComponents[i].length !== firstLength) {
      throw new Error('All components must have the same length');
    }
  }

  return xorHex(...cleanedComponents);
};


/**
 * 检查密钥奇偶校验是否正确（奇校验）
 */
export const checkDesKeyParityOdd = (hexKey: string): boolean => {
  const bytes = hexKey.match(/.{2}/g) || [];
  return bytes.every(byte => {
    const b = parseInt(byte, 16);
    let bits = 0;
    for (let i = 0; i < 8; i++) {
      if (b & (1 << i)) bits++;
    }
    return bits % 2 === 1; // 奇数个1
  });
};

/**
 * 检查密钥奇偶校验是否正确（偶校验）
 */
export const checkDesKeyParityEven = (hexKey: string): boolean => {
  const bytes = hexKey.match(/.{2}/g) || [];
  return bytes.every(byte => {
    const b = parseInt(byte, 16);
    let bits = 0;
    for (let i = 0; i < 8; i++) {
      if (b & (1 << i)) bits++;
    }
    return bits % 2 === 0; // 偶数个1
  });
};

/**
 * 密钥验证结果
 */
export interface KeyValidationResult {
  valid: boolean;
  key: string;
  keyLength: number;
  parityDetected: string;
  kcvVisa: string;
  kcvIbm: string;
  kcvAtalla: string;
  kcvFuturex: string;
  kcvAtallaR: string;
  kcvSha256: string;
  kcvCmac: string;
  kcvAes: string;
  errors: string[];
}

/**
 * 验证密钥并计算各种KCV
 */
export const validateKey = (hexKey: string): KeyValidationResult => {
  const clean = cleanHexInput(hexKey);
  const errors: string[] = [];
  
  if (!isValidHex(clean)) {
    return {
      valid: false,
      key: '',
      keyLength: 0,
      parityDetected: 'None',
      kcvVisa: '',
      kcvIbm: '',
      kcvAtalla: '',
      kcvFuturex: '',
      kcvAtallaR: '',
      kcvSha256: '',
      kcvCmac: '',
      kcvAes: '',
      errors: ['Invalid hexadecimal characters']
    };
  }

  const keyBytes = clean.length / 2;
  
  // 检测奇偶校验
  let parityDetected = 'None';
  if ([8, 16, 24].includes(keyBytes)) {
    if (checkDesKeyParityOdd(clean)) {
      parityDetected = 'Odd';
    } else if (checkDesKeyParityEven(clean)) {
      parityDetected = 'Even';
    }
  }

  // 计算各种KCV
  let kcvVisa = '';
  let kcvIbm = '';
  let kcvAtalla = '';
  let kcvFuturex = '';
  let kcvAtallaR = '';
  let kcvSha256 = '';
  let kcvCmac = '';
  let kcvAes = '';

  try {
    const key = CryptoJS.enc.Hex.parse(clean);
    const zero8 = CryptoJS.enc.Hex.parse('0000000000000000');
    const zero16 = CryptoJS.enc.Hex.parse('00000000000000000000000000000000');
    
    // KCV (VISA) - 标准KCV
    if ([8, 16, 24].includes(keyBytes)) {
      const encrypted = CryptoJS.TripleDES.encrypt(zero8, key, {
        mode: CryptoJS.mode.ECB,
        padding: CryptoJS.pad.NoPadding
      });
      kcvVisa = encrypted.ciphertext.toString().toUpperCase().substring(0, 6);
    } else if ([16, 24, 32].includes(keyBytes)) {
      const encrypted = CryptoJS.AES.encrypt(zero16, key, {
        mode: CryptoJS.mode.ECB,
        padding: CryptoJS.pad.NoPadding
      });
      kcvVisa = encrypted.ciphertext.toString().toUpperCase().substring(0, 6);
    }
    kcvAtalla = kcvVisa;

    // KCV (IBM) - 使用密钥前8字节，Single DES加密8字节0
    const keyLeft8 = CryptoJS.enc.Hex.parse(clean.substring(0, 16));
    const encryptedIbm = CryptoJS.DES.encrypt(zero8, keyLeft8, {
      mode: CryptoJS.mode.ECB,
      padding: CryptoJS.pad.NoPadding
    });
    kcvIbm = encryptedIbm.ciphertext.toString().toUpperCase().substring(0, 4);

    // KCV (SHA256) - SHA256哈希前3字节
    const sha256Hash = CryptoJS.SHA256(key);
    kcvSha256 = sha256Hash.toString().toUpperCase().substring(0, 6);

    // KCV (FUTUREX) - 使用密钥后8字节，Single DES加密8字节0
    if (keyBytes >= 16) {
      const keyRight8 = CryptoJS.enc.Hex.parse(clean.substring(16, 32));
      const encryptedFuturex = CryptoJS.DES.encrypt(zero8, keyRight8, {
        mode: CryptoJS.mode.ECB,
        padding: CryptoJS.pad.NoPadding
      });
      kcvFuturex = encryptedFuturex.ciphertext.toString().toUpperCase().substring(0, 4);
    } else {
      kcvFuturex = kcvSha256.substring(0, 4);
    }

    // KCV (ATALLA R) - 使用密钥的某种变换
    if (keyBytes >= 16) {
      const keyBytes1 = clean.substring(0, 16);
      const keyBytes2 = clean.substring(16, 32);
      let xorKey = '';
      for (let i = 0; i < 16; i += 2) {
        const b1 = parseInt(keyBytes1.substring(i, i + 2), 16);
        const b2 = parseInt(keyBytes2.substring(i, i + 2) || '00', 16);
        xorKey += (b1 ^ b2).toString(16).toUpperCase().padStart(2, '0');
      }
      const keyXor = CryptoJS.enc.Hex.parse(xorKey);
      const encryptedAtallaR = CryptoJS.DES.encrypt(zero8, keyXor, {
        mode: CryptoJS.mode.ECB,
        padding: CryptoJS.pad.NoPadding
      });
      kcvAtallaR = encryptedAtallaR.ciphertext.toString().toUpperCase().substring(0, 4);
    } else {
      kcvAtallaR = kcvVisa.substring(0, 4);
    }

    const cmac = [8, 16, 24].includes(keyBytes)
      ? calculateCmac('TDES', key, zero8)
      : calculateCmac('AES', key, zero16);
    kcvCmac = cmac.substring(0, 6);

    // KCV (AES) - AES加密16字节0
    const encryptedAes = CryptoJS.AES.encrypt(zero16, key, {
      mode: CryptoJS.mode.ECB,
      padding: CryptoJS.pad.NoPadding
    });
    kcvAes = encryptedAes.ciphertext.toString().toUpperCase().substring(0, 6);

  } catch {
    errors.push('KCV calculation failed');
  }

  return {
    valid: errors.length === 0,
    key: clean,
    keyLength: clean.length,
    parityDetected,
    kcvVisa,
    kcvIbm,
    kcvAtalla,
    kcvFuturex,
    kcvAtallaR,
    kcvSha256,
    kcvCmac,
    kcvAes,
    errors
  };
};

