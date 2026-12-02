import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

const dist = process.argv[2] ?? 'dist';
const manifest = JSON.parse(readFileSync(join(dist, '.vite/manifest.json'), 'utf8'));
const budgets = [
  { route: '/', page: 'home/HomePage', section: 'home', kib: 340 },
  { route: '/base64/', page: 'generic/Base64Page', section: 'generic', kib: 310 },
  { route: '/aes-encryption/', page: 'cipher/AESPage', section: 'cipher', kib: 335 },
  { route: '/payments-dukpt-aes/', page: 'payment/DUKPTAESPage', section: 'payment', kib: 355 },
  { route: '/message-parser/', page: 'generic/MessageParserPage', section: 'generic', kib: 445 },
  { route: '/ssl-certificates/', page: 'pki/SSLCertificatesPage', section: 'pki', kib: 450 },
  { route: '/guides/', staticScript: 'guides-static.js', kib: 1.5 },
];

const gzipBytes = new Map();
for (const { route, page, section, staticScript, kib } of budgets) {
  // Prerendered guides load a standalone script. App routes load the entry, page and translation chunks.
  const pending = staticScript ? [] : ['index.html', `src/pages/${page}.tsx`, `src/locales/en/${section}.ts`];
  const seen = new Set();
  const files = new Set(staticScript ? [staticScript] : []);
  while (pending.length > 0) {
    const key = pending.pop();
    if (seen.has(key)) continue;
    seen.add(key);
    const chunk = manifest[key];
    if (!chunk) throw new Error(`${route}: missing manifest entry ${key}`);
    if (chunk.file.endsWith('.js')) files.add(chunk.file);
    pending.push(...(chunk.imports ?? []));
  }

  let total = 0;
  for (const file of files) {
    if (!gzipBytes.has(file)) gzipBytes.set(file, gzipSync(readFileSync(join(dist, file))).length);
    total += gzipBytes.get(file);
  }

  const summary = `${route} ${(total / 1024).toFixed(2)} KiB gzip (budget ${kib} KiB)`;
  if (total > kib * 1024) {
    console.error(`Over budget: ${summary}`);
    process.exitCode = 1;
  } else {
    console.log(summary);
  }
}
