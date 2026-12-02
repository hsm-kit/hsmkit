import { createSHA256 } from 'hash-wasm';

const CHUNK_BYTES = 1024 * 1024;

export async function sha256File(file: Blob, onProgress?: (percent: number) => void): Promise<string> {
  const hash = await createSHA256();
  for (let offset = 0; offset < file.size; offset += CHUNK_BYTES) {
    const end = Math.min(file.size, offset + CHUNK_BYTES);
    hash.update(new Uint8Array(await file.slice(offset, end).arrayBuffer()));
    onProgress?.(Math.round(end / file.size * 100));
  }
  if (file.size === 0) onProgress?.(100);
  return hash.digest().toUpperCase();
}
