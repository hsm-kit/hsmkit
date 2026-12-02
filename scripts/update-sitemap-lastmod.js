/**
 * 同步 sitemap.xml 的 <lastmod>。
 * 默认从知识库 metadata 写入真实更新时间；传入 --date 时全量覆盖。
 *
 * 用法：
 * - node scripts/update-sitemap-lastmod.js
 * - node scripts/update-sitemap-lastmod.js --date 2026-01-15
 * - node scripts/update-sitemap-lastmod.js --tools-date 2026-09-23
 * - node scripts/update-sitemap-lastmod.js --file public/sitemap.xml
 */

import fs from 'node:fs/promises';
import path from 'node:path';

function getArgValue(flag) {
  const index = process.argv.indexOf(flag);
  if (index === -1) return undefined;
  return process.argv[index + 1];
}

async function main() {
  const fileArg = getArgValue('--file');
  const dateArg = getArgValue('--date');
  const toolsDateArg = getArgValue('--tools-date');

  const sitemapPath = path.resolve(process.cwd(), fileArg ?? 'public/sitemap.xml');
  const xml = await fs.readFile(sitemapPath, 'utf8');
  const normalizedXml = xml.replace(/https:\/\/hsmkit\.com\/[^<"\s]*/g, (value) => {
    const url = new URL(value);
    const isFile = /\/[^/]+\.[a-z0-9]+$/i.test(url.pathname);
    if (url.pathname !== '/' && !url.pathname.endsWith('/') && !isFile) {
      url.pathname = `${url.pathname}/`;
    }
    return url.toString();
  });
  const guideMetadata = await Promise.all(
    ['en', 'zh'].map(async (language) => ({
      language,
      articles: JSON.parse(await fs.readFile(path.resolve(process.cwd(), `src/data/guides/${language}.json`), 'utf8')),
    }))
  );
  const categories = JSON.parse(
    await fs.readFile(path.resolve(process.cwd(), 'src/data/guides/categories.json'), 'utf8')
  );
  const { tools: toolCatalog } = JSON.parse(
    await fs.readFile(path.resolve(process.cwd(), 'src/data/tool-catalog.json'), 'utf8')
  );
  const { englishOnlyPaths, htmlLanguages, localizedStaticPaths } = JSON.parse(
    await fs.readFile(path.resolve(process.cwd(), 'src/data/page-languages.json'), 'utf8')
  );
  const localizedPaths = [...localizedStaticPaths, ...toolCatalog.map(tool => tool.path)];
  const toolUrls = new Set();
  const pageAlternates = new Map();
  for (const basePath of localizedPaths) {
    const variants = Object.keys(htmlLanguages).map(language => ({
      language,
      url: `https://hsmkit.com${language === 'en' ? '' : `/${language}`}${basePath}`,
    }));
    const alternates = [...variants, { language: 'x-default', url: `https://hsmkit.com${basePath}` }]
      .map(({ language, url }) => `    <xhtml:link rel="alternate" hreflang="${language}" href="${url}" />`)
      .join('\n');
    for (const { url } of variants) {
      pageAlternates.set(url, alternates);
      if (!localizedStaticPaths.includes(basePath)) toolUrls.add(url);
    }
  }

  const guideLastModified = new Map();
  const guideEntries = [];
  for (const { language, articles } of guideMetadata) {
    const baseUrl = language === 'en' ? 'https://hsmkit.com/guides/' : `https://hsmkit.com/${language}/guides/`;
    const latest = articles.reduce((max, article) => article.lastModified > max ? article.lastModified : max, '');
    guideLastModified.set(baseUrl, latest);
    articles.forEach((article) => {
      const articleUrl = `${baseUrl}${article.slug}/`;
      guideLastModified.set(articleUrl, article.lastModified);
      guideEntries.push({ language, url: articleUrl, slug: article.slug, lastModified: article.lastModified, priority: '0.8' });
    });
    categories.forEach((category) => {
      const categoryUrl = `${baseUrl}${category.slug}/`;
      const categoryLastModified = articles
        .filter((article) => article.category === category.category)
        .reduce((max, article) => article.lastModified > max ? article.lastModified : max, '');
      guideLastModified.set(categoryUrl, categoryLastModified);
      guideEntries.push({ language, url: categoryUrl, slug: category.slug, lastModified: categoryLastModified, priority: '0.7' });
    });
  }

  const existingUrls = new Set([...normalizedXml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1]));
  const missingGuideBlocks = guideEntries
    .filter(entry => !existingUrls.has(entry.url))
    .map(entry => {
      const enUrl = `https://hsmkit.com/guides/${entry.slug}/`;
      const zhUrl = `https://hsmkit.com/zh/guides/${entry.slug}/`;
      return `  <url>
    <loc>${entry.url}</loc>
    <lastmod>${entry.lastModified}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>${entry.priority}</priority>
    <xhtml:link rel="alternate" hreflang="en" href="${enUrl}" />
    <xhtml:link rel="alternate" hreflang="zh" href="${zhUrl}" />
    <xhtml:link rel="alternate" hreflang="x-default" href="${enUrl}" />
  </url>`;
    })
    .join('\n');
  let sitemapWithGuides = missingGuideBlocks
    ? normalizedXml.replace('</urlset>', `\n${missingGuideBlocks}\n</urlset>`)
    : normalizedXml;

  const authorityEntries = englishOnlyPaths.map(url => ({
    url: `https://hsmkit.com${url}`,
    priority: '0.6',
  }));
  const currentUrls = new Set([...sitemapWithGuides.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1]));
  const additionalBlocks = [
    ...[...pageAlternates.keys()].filter(url => !currentUrls.has(url)).map(url => `  <url>
    <loc>${url}</loc>
    <changefreq>monthly</changefreq>
    <priority>0.8</priority>
  </url>`),
    ...authorityEntries
      .filter(entry => !currentUrls.has(entry.url))
      .map(entry => `  <url>
    <loc>${entry.url}</loc>
    <lastmod>2026-09-23</lastmod>
    <changefreq>monthly</changefreq>
    <priority>${entry.priority}</priority>
  </url>`),
  ];
  if (additionalBlocks.length > 0) {
    sitemapWithGuides = sitemapWithGuides.replace('</urlset>', `\n${additionalBlocks.join('\n')}\n</urlset>`);
  }

  const matches = [...sitemapWithGuides.matchAll(/<lastmod>[^<]*<\/lastmod>/g)];
  if (matches.length === 0) {
    throw new Error(`No <lastmod>...</lastmod> found in ${sitemapPath}`);
  }

  let updatedCount = 0;
  const updated = sitemapWithGuides.replace(/<url>[\s\S]*?<\/url>/g, (urlBlock) => {
    const url = urlBlock.match(/<loc>([^<]+)<\/loc>/)?.[1];
    const alternates = pageAlternates.get(url);
    if (alternates) {
      urlBlock = urlBlock.replace(/^[ \t]*<xhtml:link\b[^>]*\bhreflang="[^"]+"[^>]*\/>\n/gm, '')
        .replace(/  <\/url>$/, `${alternates}\n  </url>`);
    }
    const lastmodDate = dateArg ?? guideLastModified.get(url) ?? (toolUrls.has(url) ? toolsDateArg : undefined);
    if (!lastmodDate) return urlBlock;
    updatedCount += 1;
    return urlBlock.includes('<lastmod>')
      ? urlBlock.replace(/<lastmod>[^<]*<\/lastmod>/, `<lastmod>${lastmodDate}</lastmod>`)
      : urlBlock.replace('</loc>', `</loc>\n    <lastmod>${lastmodDate}</lastmod>`);
  });
  await fs.writeFile(sitemapPath, updated, 'utf8');

  const relative = path.relative(process.cwd(), sitemapPath) || sitemapPath;
  const mode = dateArg
    ? `to ${dateArg}`
    : toolsDateArg ? `from guide metadata and tool date ${toolsDateArg}` : 'from guide metadata';
  console.log(`✓ Updated ${updatedCount} <lastmod> entries in ${relative} ${mode}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
