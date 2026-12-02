import CryptoJS from 'crypto-js';

type WordArray = CryptoJS.lib.WordArray;
type CmacAlgorithm = 'AES' | 'TDES';

function doubleBlock(block: WordArray, reduction: number): WordArray {
  const words = block.words.map((word, index) => (word << 1) | ((block.words[index + 1] ?? 0) >>> 31));
  if (block.words[0] >>> 31) {
    words[words.length - 1] ^= reduction;
  }
  return CryptoJS.lib.WordArray.create(words, block.sigBytes);
}

export function calculateCmac(algorithm: CmacAlgorithm, key: WordArray, data: WordArray): string {
  const cipher = algorithm === 'AES' ? CryptoJS.AES : CryptoJS.TripleDES;
  const blockSize = algorithm === 'AES' ? 16 : 8;
  const reduction = algorithm === 'AES' ? 0x87 : 0x1b;
  const zeroBlock = CryptoJS.lib.WordArray.create(new Array<number>(blockSize / 4).fill(0), blockSize);
  const encryptedZero = cipher.encrypt(zeroBlock, key, {
    mode: CryptoJS.mode.ECB,
    padding: CryptoJS.pad.NoPadding,
  }).ciphertext;
  const firstSubkey = doubleBlock(encryptedZero, reduction);

  const completeLastBlock = data.sigBytes > 0 && data.sigBytes % blockSize === 0;
  const lastBlockStart = Math.max(0, Math.ceil(data.sigBytes / blockSize) - 1) * blockSize;
  const lastBlock = CryptoJS.lib.WordArray.create(data.words.slice(lastBlockStart / 4), data.sigBytes - lastBlockStart);
  const subkey = completeLastBlock ? firstSubkey : doubleBlock(firstSubkey, reduction);
  if (!completeLastBlock) {
    lastBlock.concat(CryptoJS.lib.WordArray.create([0x80000000], 1));
    lastBlock.concat(CryptoJS.lib.WordArray.create(zeroBlock.words, blockSize - lastBlock.sigBytes));
  }

  const lastWords = subkey.words.map((word, index) => word ^ lastBlock.words[index]);
  const message = CryptoJS.lib.WordArray.create(data.words.slice(0, lastBlockStart / 4), lastBlockStart);
  message.concat(CryptoJS.lib.WordArray.create(lastWords, blockSize));
  return cipher.encrypt(message, key, {
    mode: CryptoJS.mode.CBC,
    padding: CryptoJS.pad.NoPadding,
    iv: zeroBlock,
  }).ciphertext.toString().slice(-blockSize * 2).toUpperCase();
}
