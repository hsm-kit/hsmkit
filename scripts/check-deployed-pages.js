import { readFile } from 'node:fs/promises';
import { JSDOM } from 'jsdom';

const publicOrigin = 'https://hsmkit.com';
const origin = new URL(process.argv[2] || publicOrigin).origin;
const { tools: catalog } = JSON.parse(await readFile(new URL('../src/data/tool-catalog.json', import.meta.url), 'utf8'));
const { htmlLanguages, localizedStaticPaths } = JSON.parse(await readFile(new URL('../src/data/page-languages.json', import.meta.url), 'utf8'));
const routes = [...localizedStaticPaths, ...catalog.map(tool => tool.path)].flatMap(basePath => {
  const alternates = Object.fromEntries(Object.keys(htmlLanguages).map(language => [
    language, `${language === 'en' ? '' : `/${language}`}${basePath}`,
  ]));
  alternates['x-default'] = basePath;
  return Object.entries(htmlLanguages).map(([language, lang]) => ({
    path: alternates[language], lang, alternates, isTool: !localizedStaticPaths.includes(basePath),
  }));
});

const failures = [];
async function read(path, status, contentType) {
  const response = await fetch(new URL(path, origin), {
    redirect: 'manual', signal: AbortSignal.timeout(15000),
  });
  if (response.status !== status || !response.headers.get('content-type')?.includes(contentType)) {
    await response.body?.cancel();
    throw new Error(`expected ${status} ${contentType}, got ${response.status} ${response.headers.get('content-type') ?? ''}`);
  }
  return response.text();
}

async function check(path, action) {
  try {
    return await action();
  } catch (error) {
    failures.push(`${path} ${error.message}`);
  }
}

const locations = await check('/sitemap.xml', async () => {
  const xml = await read('/sitemap.xml', 200, 'xml');
  const { window } = new JSDOM(xml, { contentType: 'text/xml' });
  try {
    return new Map([...window.document.getElementsByTagName('url')].map(entry => [
      entry.getElementsByTagName('loc')[0]?.textContent,
      Object.fromEntries([...entry.getElementsByTagNameNS('http://www.w3.org/1999/xhtml', 'link')]
        .filter(link => link.getAttribute('rel') === 'alternate')
        .map(link => [link.getAttribute('hreflang'), link.getAttribute('href')])),
    ]));
  } finally {
    window.close();
  }
});
await Promise.all([
  check('/__hsmkit-deploy-check-missing__/', () => read('/__hsmkit-deploy-check-missing__/', 404, 'text/html')),
  ...Array.from({ length: 5 }, (_, worker) => (async () => {
    for (let index = worker; index < routes.length; index += 5) {
      const { path, lang, alternates, isTool } = routes[index];
      await check(path, async () => {
        const html = await read(path, 200, 'text/html');
        const { window } = new JSDOM(html);
        try {
          const { document } = window;
          const canonical = `${publicOrigin}${path}`;
          if (locations && !locations.has(canonical)) throw new Error('missing canonical URL in sitemap');
          if (document.querySelector('link[rel="canonical"]')?.getAttribute('href') !== canonical) {
            throw new Error('incorrect canonical');
          }
          if (!document.querySelector('main h1, [role="main"] h1')?.textContent?.trim()
            || (isTool && !document.querySelector('.tool-page-usage'))) {
            throw new Error('missing prerendered page content');
          }
          if (document.querySelector('meta[name="robots"]')?.getAttribute('content')?.includes('noindex')) {
            throw new Error('page is marked noindex');
          }
          if (document.documentElement.lang !== lang) throw new Error('incorrect language');
          for (const [language, href] of Object.entries(alternates)) {
            if (document.querySelector(`link[rel="alternate"][hreflang="${language}"]`)?.getAttribute('href') !== `${publicOrigin}${href}`) {
              throw new Error(`incorrect ${language} alternate`);
            }
            if (locations && locations.get(canonical)?.[language] !== `${publicOrigin}${href}`) {
              throw new Error(`incorrect ${language} alternate in sitemap`);
            }
          }
        } finally {
          window.close();
        }
      });
    }
  })()),
]);

if (failures.length) {
  console.error(`${origin}\n${failures.join('\n')}`);
  process.exitCode = 1;
} else {
  console.log(`Verified ${routes.length} localized pages, sitemap and HTTP 404 on ${origin}`);
}
