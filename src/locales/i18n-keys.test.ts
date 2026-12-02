/**
 * i18n 键完整性校验
 * 以 en 为基准，检查其他语言是否存在缺失或多余的翻译键。
 * 运行 `npm test` 即可发现漏译。
 */
import { describe, it, expect } from 'vitest';
import en from './en';
import zh from './zh';
import ja from './ja';
import ko from './ko';
import de from './de';
import fr from './fr';
import fs from 'node:fs';
import path from 'node:path';
import { formatMessage } from '../utils/toolDiagnostic';

const locales = { zh, ja, ko, de, fr };

/** 递归收集对象的所有叶子键路径（如 'common.copy'） */
function collectKeys(obj: unknown, prefix = ''): string[] {
  if (obj === null || typeof obj !== 'object' || Array.isArray(obj)) {
    return [prefix];
  }
  return Object.entries(obj as Record<string, unknown>).flatMap(([key, value]) =>
    collectKeys(value, prefix ? `${prefix}.${key}` : key)
  );
}

function collectMessages(obj: unknown, prefix = ''): Record<string, string> {
  if (typeof obj === 'string') return { [prefix]: obj };
  if (obj === null || typeof obj !== 'object') return {};
  return Object.assign({}, ...Object.entries(obj).map(([key, value]) =>
    collectMessages(value, prefix ? `${prefix}.${key}` : key),
  ));
}

const placeholders = (message: string) => [...new Set([...message.matchAll(/\{\{(\w+)\}\}/g)].map(match => match[1]))].sort();
const enMessages = collectMessages(en);
const enParameters = Object.fromEntries(Object.entries(enMessages).map(([key, message]) => [key, placeholders(message)]));
const messageParameters: Record<string, string> = {
  label: 'DE3', offset: '5', length: '8', max: '12', declared: '20', actual: '19',
  tag: '9F02', protocol: 'NDC', field: 'DE3', limit: '6', oid: '1.2.3', extensions: '2.5.29.15',
};

const enKeys = new Set(collectKeys(en));

describe('i18n key completeness', () => {
  it('en baseline has keys', () => {
    expect(enKeys.size).toBeGreaterThan(0);
    expect(Object.keys(enMessages).filter(key => !enMessages[key].trim())).toEqual([]);
  });

  for (const [lang, translations] of Object.entries(locales)) {
    describe(lang, () => {
      const langKeys = new Set(collectKeys(translations));

      it(`has no missing keys (present in en, absent in ${lang})`, () => {
        const missing = [...enKeys].filter(k => !langKeys.has(k));
        expect(missing, `${lang} 缺失 ${missing.length} 个键`).toEqual([]);
      });

      it(`has no extra keys (present in ${lang}, absent in en)`, () => {
        const extra = [...langKeys].filter(k => !enKeys.has(k));
        expect(extra, `${lang} 多出 ${extra.length} 个键`).toEqual([]);
      });

      it('preserves placeholders and non-empty messages', () => {
        const errors: string[] = [];
        const translated = collectMessages(translations);
        for (const [key, message] of Object.entries(translated)) {
          if (!message.trim()) errors.push(`${key}: empty message`);
          if (JSON.stringify(placeholders(message)) !== JSON.stringify(enParameters[key] ?? [])) errors.push(`${key}: placeholder mismatch`);
        }
        expect(errors).toEqual([]);
      });

      it('formats parameterized messages without missing substitutions', () => {
        const translated = collectMessages(translations);
        for (const [key, parameters] of Object.entries(enParameters)) {
          if (!parameters.length) continue;
          const values = Object.fromEntries(parameters.map(name => [name, messageParameters[name] ?? '3']));
          const formatted = formatMessage(translated[key], values);
          expect(formatted, key).not.toMatch(/\{\{\w+\}\}/);
          for (const value of Object.values(values)) expect(formatted, key).toContain(value);
        }
      });
    });
  }

  it('keeps the new tool controls out of bilingual component branches', () => {
    const root = path.resolve(process.cwd(), 'src');
    const files = [
      'components/generic/IsoMessageWorkbench.tsx', 'components/generic/IsoProfileEditor.tsx',
      'components/generic/MessageParserTool.tsx', 'components/payment/EmvTlvTool.tsx',
      'components/payment/EmvTags.tsx', 'components/pki/CertificateChainTool.tsx',
      'components/pki/CertificateKeysTab.tsx',
    ];
    const hardCoded = files.filter(file => /language\s*===\s*['"]zh['"]|\bzh\s*\?/.test(fs.readFileSync(path.join(root, file), 'utf8')));
    expect(hardCoded).toEqual([]);
  });
});
