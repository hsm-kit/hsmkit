import fs from 'node:fs/promises';
import path from 'node:path';
import { JSDOM } from 'jsdom';
import sharp from 'sharp';

const root = process.cwd();
const { tools: toolCatalog } = JSON.parse(await fs.readFile(path.join(root, 'src/data/tool-catalog.json'), 'utf8'));
const { htmlLanguages, localizedStaticPaths } = JSON.parse(await fs.readFile(path.join(root, 'src/data/page-languages.json'), 'utf8'));
const toolPaths = toolCatalog.map(tool => tool.path.slice(0, -1));
const toolPathSet = new Set(toolPaths);
const localeCodes = new Set(Object.keys(htmlLanguages));
const localePrefix = language => language === 'en' ? '' : `/${language}`;

const blockedPatterns = [
  /Temporarily unavailable/i,
  /暂时不可用/,
  /Something went wrong/i,
  /Content not available/i,
];

const failures = [];
const hasExtractedStyles = html => /<link\b[^>]*\bdata-prerender-styles\b[^>]*>/i.test(html);
const hasNonEmptyAntStyles = html => [...html.matchAll(/<style\b([^>]*)>([\s\S]*?)<\/style>/gi)]
  .some(([, attributes, css]) => /\b(?:data-rc-order|data-css-hash|data-icon)(?:=|\s|>)/i.test(attributes) && css.trim());
const layeredThemeStyles = new Map();
const hasLayeredThemeStyles = async html => {
  const href = html.match(/<link\b(?=[^>]*\bdata-prerender-styles\b)[^>]*\bhref="([^"]+)"[^>]*>/i)?.[1];
  if (!href) return false;
  if (!layeredThemeStyles.has(href)) {
    const css = await fs.readFile(path.join(root, 'dist', href.replace(/^\//, '')), 'utf8');
    layeredThemeStyles.set(href, css.includes('@layer prerender-theme'));
  }
  return layeredThemeStyles.get(href);
};

const checkFaqHtml = (html, routePath) => {
  const page = JSDOM.fragment(html);
  const schema = page.querySelector('script[type="application/ld+json"][id^="schema-faq-"]');
  const faqs = [...page.querySelectorAll('.tool-page-faq details')];
  let entities;
  try {
    entities = schema && JSON.parse(schema.textContent).mainEntity;
  } catch {
    failures.push(`${routePath}: invalid FAQ JSON-LD`);
    return;
  }
  if (!Array.isArray(entities) || faqs.length === 0 || faqs.length !== entities.length
    || faqs.some((faq, index) => {
      const question = faq.querySelector(':scope > summary')?.textContent;
      const answer = faq.querySelector(':scope > p')?.textContent;
      return faq.open || !question || !answer
        || question !== entities[index]?.name || answer !== entities[index]?.acceptedAnswer?.text;
    })) {
    failures.push(`${routePath}: FAQ questions and answers must appear in closed disclosures and match JSON-LD`);
  }
};

for (const routePath of toolPaths) {
  const htmlPath = path.join(root, 'dist', routePath.slice(1), 'index.html');
  let html;
  try {
    html = await fs.readFile(htmlPath, 'utf8');
  } catch {
    failures.push(`${routePath}: missing prerendered HTML`);
    continue;
  }

  if (blockedPatterns.some((pattern) => pattern.test(html))) {
    failures.push(`${routePath}: blocked or error state rendered`);
  }
  if (!/<(?:input|textarea|button)\b|role="(?:textbox|button|combobox|radio|checkbox)"/i.test(html)) {
    failures.push(`${routePath}: no interactive tool controls rendered`);
  }
  const h1Tags = html.match(/<h1\b[^>]*>[\s\S]*?<\/h1>/gi) || [];
  if (h1Tags.length !== 1 || /visually-hidden/.test(h1Tags[0])) {
    failures.push(`${routePath}: expected one visible H1`);
  }
  const robotsTags = html.match(/<meta\b(?=[^>]*\bname=["']robots["'])[^>]*>/gi) || [];
  if (robotsTags.some((tag) => /\bnoindex\b/i.test(tag))) {
    failures.push(`${routePath}: unexpectedly marked noindex`);
  }
  const canonical = `https://hsmkit.com${routePath}/`;
  if (!html.includes(`<link rel="canonical" href="${canonical}">`)) {
    failures.push(`${routePath}: canonical URL is not the final trailing-slash URL`);
  }
  if (!hasExtractedStyles(html) || hasNonEmptyAntStyles(html) || !await hasLayeredThemeStyles(html)) {
    failures.push(`${routePath}: Ant Design prerender styles were not extracted`);
  }
  checkFaqHtml(html, routePath);

  const sectionOrder = [
    ['usage', html.indexOf('tool-page-usage')],
    ['related guides', html.indexOf('tool-page-related')],
    ['FAQ', html.indexOf('tool-page-faq')],
    ['share', html.indexOf('tool-page-share')],
  ].filter(([, index]) => index !== -1);
  if (sectionOrder.some(([, index], position) => position > 0 && sectionOrder[position - 1][1] > index)) {
    failures.push(`${routePath}: supporting sections are out of order (${sectionOrder.map(([name]) => name).join(' -> ')})`);
  }
}

let checkedLocalizedPages = 0;
for (const basePath of [...localizedStaticPaths, ...toolCatalog.map(tool => tool.path)]) {
  const alternates = [
    ...[...localeCodes].map(language => [language, `https://hsmkit.com${localePrefix(language)}${basePath}`]),
    ['x-default', `https://hsmkit.com${basePath}`],
  ];
  for (const [language, htmlLang] of Object.entries(htmlLanguages)) {
    checkedLocalizedPages += 1;
    const routePath = `${localePrefix(language)}${basePath}`;
    const htmlPath = path.join(root, 'dist', routePath.slice(1), 'index.html');
    let html;
    try {
      html = await fs.readFile(htmlPath, 'utf8');
    } catch {
      failures.push(`${routePath}: missing localized HTML`);
      continue;
    }
    const canonical = `https://hsmkit.com${routePath}`;
    if (!html.includes(`<html lang="${htmlLang}"`)) {
      failures.push(`${routePath}: incorrect localized html lang`);
    }
    if (!html.includes(`<link rel="canonical" href="${canonical}">`)) {
      failures.push(`${routePath}: incorrect localized canonical`);
    }
    if (alternates.some(([lang, href]) => !html.includes(`hreflang="${lang}" href="${href}"`))) {
      failures.push(`${routePath}: missing reciprocal localized hreflang`);
    }
    if (language !== 'en' && toolPathSet.has(basePath.slice(0, -1))) checkFaqHtml(html, routePath);
  }
}

const mainHtml = await fs.readFile(path.join(root, 'dist/index.html'), 'utf8');
checkFaqHtml(mainHtml, '/');

for (const routePath of ['/about', '/editorial-policy', '/authors/editorial-team']) {
  const html = await fs.readFile(path.join(root, 'dist', routePath.slice(1), 'index.html'), 'utf8');
  if (!html.includes(`<link rel="canonical" href="https://hsmkit.com${routePath}/">`)
      || (html.match(/<h1\b/g) || []).length !== 1
      || !html.includes('application/ld+json')) {
    failures.push(`${routePath}: invalid authority page metadata`);
  }
}

const aesVectors = JSON.parse(await fs.readFile(path.join(root, 'dist/test-vectors/aes.json'), 'utf8'));
if (aesVectors.vectors?.length !== 4) {
  failures.push('/test-vectors/aes.json: expected four published AES vectors');
}

if (failures.length > 0) {
  console.error(`Tool page smoke check failed (${failures.length}/${toolPaths.length}):`);
  failures.forEach((failure) => console.error(`- ${failure}`));
  process.exitCode = 1;
} else {
  console.log(`Tool page smoke check passed: ${toolPaths.length} tools and ${checkedLocalizedPages} localized pages rendered.`);
}

const guideFailures = [];
const guideLanguages = [
  { language: 'en', metadata: 'en.json', routePrefix: '/guides' },
  { language: 'zh', metadata: 'zh.json', routePrefix: '/zh/guides' },
];
const categories = JSON.parse(await fs.readFile(path.join(root, 'src/data/guides/categories.json'), 'utf8'));
const mainEntry = mainHtml.match(/<script\b[^>]*\bsrc="([^"]*\/assets\/main-[^"]+\.js)"/)?.[1];
if (/\bdata-recent-tools(?:=|\s|>)/i.test(mainHtml)) {
  guideFailures.push('home HTML includes a recently used tool history');
}
const usesStaticGuideDelivery = html => /<script\b[^>]*\bsrc="\/guides-static\.js\?v=[a-f0-9]{12}"[^>]*>/i.test(html)
  && !/<script\b[^>]*\btype="module"/i.test(html);
const hasFinalGuideUrls = html => /<link\b[^>]*\brel="canonical"[^>]*\bhref="https:\/\/hsmkit\.com\/(?:zh\/)?guides(?:\/[a-z0-9-]+)?\/"/i.test(html)
  && !/<link\b[^>]*\b(?:rel="canonical"|hreflang="[^"]+")[^>]*\bhref="https:\/\/hsmkit\.com\/(?:zh\/)?guides(?:\/[a-z0-9-]+)?"(?=[ >])/i.test(html);
let checkedOgImages = 0;
let checkedArticles = 0;
let checkedCategories = 0;
let checkedIndexes = 0;

const findRedirectingGuideLinks = (html, language) => {
  const hrefs = [...html.matchAll(/href="(\/(?:zh\/)?guides(?:\/[a-z0-9-]+)?)"/gi)].map(match => match[1]);
  return hrefs.filter(href => !href.endsWith('/') || (language === 'zh' && href.startsWith('/guides/')));
};

const finalToolPath = (pathname, language) => {
  const cleanPath = pathname.replace(/\/+$/, '');
  const segments = cleanPath.split('/');
  const englishPath = segments.length === 3 && localeCodes.has(segments[1]) ? `/${segments[2]}` : cleanPath;
  if (!toolPathSet.has(englishPath)) return undefined;
  return `${localePrefix(language)}${englishPath}/`;
};

const findInvalidToolLinks = (html, language) => {
  const hrefs = [...html.matchAll(/<a\b[^>]*\bhref="([^"]+)"/gi)].map(([, href]) => href);
  return [...new Set(hrefs.filter(href => {
    const url = new URL(href, 'https://hsmkit.com');
    const expected = url.origin === 'https://hsmkit.com' && finalToolPath(url.pathname, language);
    return expected && (url.pathname !== expected || url.searchParams.has('lang'));
  }))];
};

for (const { language, metadata, routePrefix } of guideLanguages) {
  const articles = JSON.parse(await fs.readFile(path.join(root, 'src/data/guides', metadata), 'utf8'));
  const listHtml = await fs.readFile(path.join(root, 'dist', routePrefix.slice(1), 'index.html'), 'utf8');
  checkedIndexes += 1;
  if (!listHtml.includes('"@type":"CollectionPage"') || !listHtml.includes('"@type":"ItemList"')) {
    guideFailures.push(`${routePrefix}: missing CollectionPage or ItemList schema`);
  }
  if (!usesStaticGuideDelivery(listHtml)) {
    guideFailures.push(`${routePrefix}: static guide delivery is not configured`);
  }
  if (!hasFinalGuideUrls(listHtml)) guideFailures.push(`${routePrefix}: canonical or hreflang URL redirects`);
  if (findRedirectingGuideLinks(listHtml, language).length > 0) guideFailures.push(`${routePrefix}: internal guide link redirects or changes language`);
  const listOgPath = path.join(root, 'dist/og/guides', language, 'index.png');
  const listOgMetadata = await sharp(listOgPath).metadata();
  checkedOgImages += 1;
  if (listOgMetadata.width !== 1200 || listOgMetadata.height !== 630) {
    guideFailures.push(`${routePrefix}: invalid OG image dimensions`);
  }

  for (const category of categories) {
    checkedCategories += 1;
    const routePath = `${routePrefix}/${category.slug}`;
    let html;
    try {
      html = await fs.readFile(path.join(root, 'dist', routePath.slice(1), 'index.html'), 'utf8');
    } catch {
      guideFailures.push(`${routePath}: missing category HTML`);
      continue;
    }
    if (!html.includes('"@type":"CollectionPage"') || !html.includes('"@type":"ItemList"')) {
      guideFailures.push(`${routePath}: missing category CollectionPage schema`);
    }
    if (!usesStaticGuideDelivery(html)) {
      guideFailures.push(`${routePath}: category does not use static delivery`);
    }
    if (!hasFinalGuideUrls(html)) guideFailures.push(`${routePath}: canonical or hreflang URL redirects`);
    if (findRedirectingGuideLinks(html, language).length > 0) guideFailures.push(`${routePath}: internal guide link redirects or changes language`);
    const ogFile = `category-${category.slug}.png`;
    if (!html.includes(`/og/guides/${language}/${ogFile}`)) {
      guideFailures.push(`${routePath}: incorrect category OG image`);
    }
    const metadata = await sharp(path.join(root, 'dist/og/guides', language, ogFile)).metadata();
    checkedOgImages += 1;
    if (metadata.width !== 1200 || metadata.height !== 630) {
      guideFailures.push(`${routePath}: invalid category OG image dimensions`);
    }
  }

  for (const article of articles) {
    checkedArticles += 1;
    const routePath = `${routePrefix}/${article.slug}`;
    const htmlPath = path.join(root, 'dist', routePath.slice(1), 'index.html');
    let html;
    try {
      html = await fs.readFile(htmlPath, 'utf8');
    } catch {
      guideFailures.push(`${routePath}: missing prerendered HTML`);
      continue;
    }
    if (!html.includes('guides-read-next-title') || html.includes('📖')) {
      guideFailures.push(`${routePath}: invalid Read Next heading structure`);
    }
    if (!html.includes('property="og:type" content="article"') || !html.includes('"@type":"Article"')) {
      guideFailures.push(`${routePath}: missing article social or structured metadata`);
    }
    if (!html.includes('HSM Kit Editorial Team') || !html.includes('HSM Kit Security Review Team') || !html.includes('"reviewedBy"') || !html.includes('"citation"')) {
      guideFailures.push(`${routePath}: missing authorship, review, or citation metadata`);
    }
    const ogFile = `${article.slug}.png`;
    if (!html.includes(`/og/guides/${language}/${ogFile}`)) {
      guideFailures.push(`${routePath}: incorrect article OG image`);
    }
    const metadata = await sharp(path.join(root, 'dist/og/guides', language, ogFile)).metadata();
    checkedOgImages += 1;
    if (metadata.width !== 1200 || metadata.height !== 630) {
      guideFailures.push(`${routePath}: invalid article OG image dimensions`);
    }
    const expectedLang = language === 'zh' ? 'zh-CN' : 'en';
    if (!html.includes(`<html lang="${expectedLang}"`)) {
      guideFailures.push(`${routePath}: incorrect html lang`);
    }
    if (!usesStaticGuideDelivery(html)) {
      guideFailures.push(`${routePath}: article does not use static delivery`);
    }
    const markdownPath = path.join(path.dirname(htmlPath), 'index.md');
    try {
      const markdown = await fs.readFile(markdownPath, 'utf8');
      if (!markdown.startsWith(`# ${article.title}\n`) || !html.includes(`type="text/markdown" href="${routePath}/index.md"`)) {
        guideFailures.push(`${routePath}: invalid Markdown representation or alternate link`);
      }
    } catch {
      guideFailures.push(`${routePath}: missing Markdown representation`);
    }
    if (!hasExtractedStyles(html) || hasNonEmptyAntStyles(html) || !await hasLayeredThemeStyles(html)) {
      guideFailures.push(`${routePath}: Ant Design prerender styles were not extracted`);
    }
    if (!hasFinalGuideUrls(html)) guideFailures.push(`${routePath}: canonical or hreflang URL redirects`);
    if (findRedirectingGuideLinks(html, language).length > 0) guideFailures.push(`${routePath}: internal guide link redirects or changes language`);
    const invalidToolLinks = findInvalidToolLinks(html, language);
    if (invalidToolLinks.length > 0) {
      guideFailures.push(`${routePath}: tool links redirect or change language (${invalidToolLinks.join(', ')})`);
    }
    if (article.relatedTool) {
      const expectedCta = finalToolPath(article.relatedTool, language);
      const ctas = [...html.matchAll(/<a\b[^>]*\bdata-guide-tool-link(?=[=\s>])[^>]*>/gi)];
      if (!expectedCta || ctas.length !== 2 || ctas.some(([tag]) => !tag.includes(`href="${expectedCta}"`))) {
        guideFailures.push(`${routePath}: related tool buttons do not link to the final URL`);
      }
    }
  }
}

if (!mainEntry) {
  guideFailures.push('main application entry is missing');
}

const discoveryFiles = [
  ['llms.txt', /^# HSM Kit/m],
  ['ai/tools.json', /"tools"\s*:/],
  ['404.html', /noindex, nofollow/],
  ['55bc76b3ce475067e11cca8d69e2edd4.txt', /55bc76b3ce475067e11cca8d69e2edd4/],
];
for (const [file, pattern] of discoveryFiles) {
  try {
    const content = await fs.readFile(path.join(root, 'dist', file), 'utf8');
    if (!pattern.test(content)) guideFailures.push(`${file}: invalid discovery artifact`);
  } catch {
    guideFailures.push(`${file}: missing discovery artifact`);
  }
}

if (guideFailures.length > 0) {
  console.error(`Guide page smoke check failed (${guideFailures.length} issues):`);
  guideFailures.forEach((failure) => console.error(`- ${failure}`));
  process.exitCode = 1;
} else {
  console.log(`Guide page smoke check passed: ${checkedArticles}/${checkedArticles} articles, ${checkedCategories}/${checkedCategories} categories, ${checkedIndexes}/${checkedIndexes} indexes, and ${checkedOgImages}/${checkedOgImages} OG images.`);
}
