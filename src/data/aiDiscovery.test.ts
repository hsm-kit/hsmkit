import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { tools as toolCatalog } from './tool-catalog.json';
import { englishOnlyPaths, htmlLanguages, localizedStaticPaths } from './page-languages.json';
import { getTranslationSection, routeComponentMap, routeToKey } from '../routeConfig';
import { getPageAlternates, pageLanguages, prefixPagePath } from '../utils/pagePath';
import { normalizeRoutePath } from '../utils/publicUrl';
import { toolDirectory } from './toolRelations';

const root = process.cwd();
const read = (file: string) => fs.readFileSync(path.join(root, file), 'utf8');

describe('AI and search discovery artifacts', () => {
  it('keeps the public tool catalog aligned with application routes', () => {
    const publicCatalog = JSON.parse(read('public/ai/tools.json'));
    expect(publicCatalog.tools).toHaveLength(45);
    expect(publicCatalog.tools.map((tool: { id: string; path: string }) => [tool.id, tool.path])).toEqual(
      toolCatalog.map(tool => [tool.id, tool.path]),
    );
    expect(publicCatalog.tools.map((tool: { chineseUrl: string }) => tool.chineseUrl)).toEqual(
      toolCatalog.map(tool => `https://hsmkit.com/zh${tool.path}`),
    );
    expect(toolCatalog.map(tool => [tool.id, tool.path])).toEqual(
      toolDirectory.map(tool => [tool.seoKey, tool.path]),
    );
    for (const tool of toolCatalog) {
      const Page = routeComponentMap[normalizeRoutePath(tool.path)];
      expect(Page).toBeDefined();
      for (const language of pageLanguages) {
        const path = prefixPagePath(tool.path, language);
        expect(routeToKey[path]).toBe(tool.routeKey);
        expect(routeComponentMap[normalizeRoutePath(path)]).toBe(Page);
        expect(getTranslationSection(path)).toBe(getTranslationSection(tool.path));
      }
    }
  });

  it('keeps the sitemap aligned with the prerendered pages and language alternates', () => {
    const document = new DOMParser().parseFromString(read('public/sitemap.xml'), 'application/xml');
    const entries = [...document.getElementsByTagName('url')].map(entry => ({
      url: entry.getElementsByTagName('loc')[0].textContent!,
      alternates: Object.fromEntries([...entry.getElementsByTagNameNS('http://www.w3.org/1999/xhtml', 'link')]
        .map(link => [link.getAttribute('hreflang'), link.getAttribute('href')])),
    }));
    expect(new Set(entries.map(entry => entry.url)).size).toBe(entries.length);
    const localized = entries.filter(entry => Object.keys(entry.alternates).length === pageLanguages.length + 1);
    expect(localized).toHaveLength((localizedStaticPaths.length + toolCatalog.length) * pageLanguages.length);
    for (const basePath of [...localizedStaticPaths, ...toolCatalog.map(tool => tool.path)]) {
      const expected = Object.fromEntries(getPageAlternates(basePath)!.map(({ lang, href }) => [lang, href]));
      for (const language of pageLanguages) {
        const url = `https://hsmkit.com${prefixPagePath(basePath, language)}`;
        expect(entries.find(entry => entry.url === url)?.alternates).toEqual(expected);
      }
    }
    for (const language of ['en', 'zh'] as const) {
      const articles: Array<{ slug: string }> = JSON.parse(read(`src/data/guides/${language}.json`));
      const url = `https://hsmkit.com${prefixPagePath('/guides/', language)}`;
      for (const article of articles) {
        expect(entries.some(entry => entry.url === `${url}${article.slug}/`)).toBe(true);
      }
    }
    for (const path of englishOnlyPaths) {
      expect(entries.some(entry => entry.url === `https://hsmkit.com${path}`)).toBe(true);
    }
    expect(pageLanguages).toEqual(Object.keys(htmlLanguages));
  });

  it('publishes real discovery and error documents', () => {
    expect(read('public/llms.txt')).toMatch(/^# HSM Kit/m);
    expect(read('public/llms.txt')).toContain('https://hsmkit.com/ai/tools.json');
    expect(read('public/404.html')).toContain('noindex, nofollow');
    expect(read('public/55bc76b3ce475067e11cca8d69e2edd4.txt').trim()).toBe('55bc76b3ce475067e11cca8d69e2edd4');
  });
});
