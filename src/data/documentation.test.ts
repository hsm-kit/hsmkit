import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import articlesEn from './guides/en.json';
import articlesZh from './guides/zh.json';
import categories from './guides/categories.json';
import { toolDirectory } from './toolRelations';
import { tools as toolCatalog } from './tool-catalog.json';
import { localizedStaticPaths } from './page-languages.json';
import { pageLanguages, prefixPagePath } from '../utils/pagePath';
import { normalizeRoutePath } from '../utils/publicUrl';
import { appRoutes } from '../../prerender.config';

const root = process.cwd();
const read = (file: string) => fs.readFileSync(path.join(root, file), 'utf8');

const localizedArticleCountText: Record<string, string> = {
  'README.md': `${articlesEn.length} English + ${articlesZh.length} Chinese`,
  'README.zh-CN.md': `英语与中文各提供 ${articlesEn.length}`,
  'README.ja.md': `英語${articlesEn.length}記事・中国語${articlesZh.length}記事`,
  'README.ko.md': `영어 ${articlesEn.length}편과 중국어 ${articlesZh.length}편`,
  'README.de.md': `${articlesEn.length} englische und ${articlesZh.length} chinesische`,
  'README.fr.md': `${articlesEn.length} articles anglais et ${articlesZh.length} articles chinois`,
};

const sitemap = new DOMParser().parseFromString(read('public/sitemap.xml'), 'application/xml');
const sitemapEntries = new Map(
  Array.from(sitemap.getElementsByTagName('url'), entry => [entry.getElementsByTagName('loc')[0].textContent, entry]),
);
const sitemapUrls = new Set(sitemapEntries.keys());

describe('open-source documentation', () => {
  it('keeps localized README counts aligned with source metadata', () => {
    expect(toolDirectory).toHaveLength(45);
    expect(articlesEn).toHaveLength(articlesZh.length);

    Object.entries(localizedArticleCountText).forEach(([file, articleText]) => {
      const content = read(file);
      expect(content, file).toContain('45');
      expect(content, file).toContain(articleText);
    });
  });

  it('publishes every tool, guide index, category, and article in the sitemap', () => {
    toolDirectory.forEach(tool => {
      expect(sitemapUrls).toContain(`https://hsmkit.com${tool.path}`);
    });
    ['/about/', '/editorial-policy/', '/authors/editorial-team/'].forEach(route => {
      expect(sitemapUrls).toContain(`https://hsmkit.com${route}`);
    });

    for (const language of ['en', 'zh'] as const) {
      const prefix = language === 'en' ? '/guides/' : '/zh/guides/';
      const articles = language === 'en' ? articlesEn : articlesZh;
      expect(sitemapUrls).toContain(`https://hsmkit.com${prefix}`);
      categories.forEach(category => {
        expect(sitemapUrls).toContain(`https://hsmkit.com${prefix}${category.slug}/`);
      });
      articles.forEach(article => {
        expect(sitemapUrls).toContain(`https://hsmkit.com${prefix}${article.slug}/`);
      });
    }

    const expectedUrlCount = (toolCatalog.length + localizedStaticPaths.length) * pageLanguages.length + 3
      + 2 + categories.length * 2 + articlesEn.length + articlesZh.length;
    expect(sitemapUrls).toHaveLength(expectedUrlCount);
  });

  it('publishes prerendered paths and reciprocal hreflang for every language variant', () => {
    expect(sitemap.querySelector('parsererror')).toBeNull();
    expect(sitemap.getElementsByTagName('url')).toHaveLength(sitemapUrls.size);
    expect([...sitemapUrls].every(url => url && !new URL(url).search)).toBe(true);
    const origin = 'https://hsmkit.com';
    const prerendered = new Set(appRoutes);
    for (const basePath of [...localizedStaticPaths, ...toolCatalog.map(tool => tool.path)]) {
      const alternates = Object.fromEntries(pageLanguages.map(language => [language, `${origin}${prefixPagePath(basePath, language)}`]));
      alternates['x-default'] = `${origin}${basePath}`;
      for (const language of pageLanguages) {
        const url = alternates[language];
        expect(prerendered).toContain(normalizeRoutePath(new URL(url).pathname));
        const entry = sitemapEntries.get(url);
        expect(entry, url).toBeDefined();
        const links = Array.from(entry!.getElementsByTagNameNS('http://www.w3.org/1999/xhtml', 'link'));
        expect(links).toHaveLength(pageLanguages.length + 1);
        expect(Object.fromEntries(links.map(link => [link.getAttribute('hreflang'), link.getAttribute('href')])), url)
          .toEqual(alternates);
      }
    }
  });
});
