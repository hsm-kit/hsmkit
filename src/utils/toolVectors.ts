import { cleanHex, isValidHex } from './hex';
import { ToolDiagnostic } from './toolDiagnostic';

export interface VectorCheck {
  id: string;
  expected: string;
  run: () => string | Promise<string>;
  load?: () => void;
}

export interface CheckResult extends VectorCheck {
  actual?: string;
  error?: string;
}

interface ImportedVector {
  id: string;
  [field: string]: unknown;
}

export function readVectorHex(vector: ImportedVector, field: string, lengths?: number[]): string {
  const value = vector[field];
  const hex = typeof value === 'string' ? cleanHex(value) : undefined;
  if (hex === undefined || !isValidHex(hex) || (lengths && !lengths.includes(hex.length / 2))) {
    throw new ToolDiagnostic(`${field}: invalid hexadecimal value or length`, 'vectorHex', { field });
  }
  return hex;
}

export function readVectorChoice<T extends string>(vector: ImportedVector, field: string, choices: readonly T[]): T {
  const match = choices.find(value => value === vector[field]);
  if (match === undefined) {
    const options = choices.join(', ');
    throw new ToolDiagnostic(`${field}: expected ${options}`, 'vectorChoice', { field, options });
  }
  return match;
}

export function readToolVectors(text: string, prepare: (vector: ImportedVector) => VectorCheck) {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text.replace(/^\uFEFF/, ''));
  } catch {
    throw new ToolDiagnostic('The vector file must be valid JSON.', 'vectorJson');
  }
  const vectors: unknown = Array.isArray(parsed) ? parsed : (parsed as { vectors?: unknown } | null)?.vectors;
  if (!Array.isArray(vectors) || vectors.length < 1 || vectors.length > 200) {
    throw new ToolDiagnostic('Expected 1–200 vectors in an array or a vectors property', 'vectorCount');
  }
  const ids = new Set<string>();
  return vectors.map((vector: unknown, index) => {
    try {
      if (!vector || typeof vector !== 'object' || Array.isArray(vector)) {
        throw new ToolDiagnostic('Expected a vector object', 'vectorObject');
      }
      const { id } = vector as Partial<ImportedVector>;
      if (typeof id !== 'string' || !id.trim() || id.length > 120 || Array.from(id).some(char => char.charCodeAt(0) < 32)) {
        throw new ToolDiagnostic('Invalid vector ID', 'vectorId');
      }
      if (ids.has(id)) throw new ToolDiagnostic('Duplicate vector ID', 'vectorDuplicate');
      ids.add(id);
      return prepare({ ...vector, id });
    } catch (error) {
      const message = `Vector ${index + 1} · ${error instanceof Error ? error.message : 'Invalid input'}`;
      throw new ToolDiagnostic(message, 'vectorRow', { index: index + 1 }, { cause: error });
    }
  });
}

export function vectorReport(results: CheckResult[]) {
  const escapeId = (id: string) => `"${(/^[\s\uFEFF]*[=+@\-＝＋＠－]/u.test(id) ? `'${id}` : id).replace(/"/g, '""')}"`;
  const rows = ['id,status,reason'];
  for (const { id, actual, expected, error } of results) {
    if (error !== undefined) rows.push(`${escapeId(id)},fail,calculation_error`);
    else if (actual !== undefined) rows.push(`${escapeId(id)},${actual === expected ? 'pass,' : 'fail,result_mismatch'}`);
  }
  return rows.join('\r\n') + '\r\n';
}
