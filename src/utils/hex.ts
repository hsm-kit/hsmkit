/**
 * 清理十六进制输入 - 移除空白字符并转大写
 */
export const cleanHex = (hex: string): string => {
  return hex.replace(/[\s\n\r]/g, '').toUpperCase();
};

/**
 * 验证十六进制字符串（不要求偶数长度）
 */
export const isValidHexChars = (hex: string): boolean => {
  return /^[0-9A-Fa-f]*$/.test(hex);
};

/**
 * 验证十六进制字符串（要求偶数长度）
 */
export const isValidHex = (hex: string): boolean => {
  return /^[0-9A-Fa-f]*$/.test(hex) && hex.length % 2 === 0;
};

/**
 * 验证清理后的十六进制
 */
export const isValidCleanHex = (input: string): boolean => {
  return isValidHex(cleanHex(input));
};

/**
 * 获取长度指示器颜色
 */
export const getLengthColor = (
  actual: number, 
  expected: number | number[], 
  disabled: boolean = false
): string => {
  if (disabled) return '#999';
  if (actual === 0) return '#999';
  if (Array.isArray(expected)) {
    return expected.includes(actual) ? '#52c41a' : '#ff4d4f';
  }
  return actual === expected ? '#52c41a' : '#ff4d4f';
};
