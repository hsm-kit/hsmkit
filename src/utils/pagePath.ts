import type { Language } from '../locales';
import { tools } from '../data/tool-catalog.json';
import { englishOnlyPaths, htmlLanguages, localizedStaticPaths } from '../data/page-languages.json';
import { normalizePublicPath, normalizeRoutePath } from './publicUrl';

const origin = 'https://hsmkit.com';
const localizedPages = new Set([...localizedStaticPaths, ...tools.map(tool => tool.path)]);
const englishOnlyPages = new Set(englishOnlyPaths.map(normalizeRoutePath));
export const pageLanguages = Object.keys(htmlLanguages) as Language[];

export function isPageLanguage(value: unknown): value is Language {
  return typeof value === 'string' && Object.hasOwn(htmlLanguages, value);
}

export function prefixPagePath(path: string, language: Language): string {
  return `${language === 'en' ? '' : `/${language}`}${normalizePublicPath(path)}`;
}

const pageRoutes = new Map(
  [...localizedPages].flatMap(path => pageLanguages.map(language => [
    normalizeRoutePath(prefixPagePath(path, language)), { path, language },
  ] as const)),
);

export function getEnglishPagePath(path: string): string {
  const route = normalizeRoutePath(path.split(/[?#]/, 1)[0]);
  return normalizeRoutePath(pageRoutes.get(route.toLowerCase())?.path ?? route);
}

export function getPageRouteLanguage(path: string): Language | undefined {
  return pageRoutes.get(normalizeRoutePath(path).toLowerCase())?.language;
}

export function isEnglishOnlyPage(path: string): boolean {
  return englishOnlyPages.has(normalizeRoutePath(path).toLowerCase());
}

export function getLocalizedPagePath(path: string, language: Language): string {
  const url = new URL(path, origin);
  const page = pageRoutes.get(normalizeRoutePath(url.pathname).toLowerCase());
  const pathname = page ? prefixPagePath(page.path, language) : normalizePublicPath(url.pathname);
  return `${pathname}${url.search}${url.hash}`;
}

export function getPageAlternates(path: string) {
  const page = pageRoutes.get(normalizeRoutePath(path).toLowerCase());
  if (!page) return undefined;
  return [
    ...pageLanguages.map(lang => ({ lang, href: `${origin}${prefixPagePath(page.path, lang)}` })),
    { lang: 'x-default', href: `${origin}${page.path}` },
  ];
}
