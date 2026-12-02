import { getToolByPath } from '../data/toolRelations';
import type { Language } from '../locales';
import { getLocalizedPagePath } from './pagePath';

const site = 'https://hsmkit.com';

export function getGuideToolHref(href: string, language: Language): string {
  if (!href.startsWith('/') && !href.startsWith(`${site}/`)) return href;

  try {
    const url = new URL(href, site);
    if (url.origin !== site || !getToolByPath(url.pathname)) return href;
    return getLocalizedPagePath(`${url.pathname}${url.search}${url.hash}`, language);
  } catch {
    return href;
  }
}
