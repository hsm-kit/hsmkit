import enCommon from './locales/en/common';
import enHeader from './locales/en/header';
import enMenu from './locales/en/menu';
import enFooter from './locales/en/footer';
import type { Language, Translations } from './locales';
import { getPageRouteLanguage, isEnglishOnlyPage, isPageLanguage } from './utils/pagePath';
import { htmlLanguages } from './data/page-languages.json';
import logger from './utils/logger';

export type TranslationSection = 'home' | 'cipher' | 'generic' | 'keys' | 'payment' | 'pki' | 'legal';
export type ShellTranslations = Pick<Translations, 'common' | 'header' | 'menu' | 'footer'>;
type PageTranslations = Partial<Omit<Translations, 'seo'>> & { seo?: Partial<Translations['seo']> };

export const englishShell: ShellTranslations = { ...enCommon, ...enHeader, ...enMenu, ...enFooter };
const shellSections = ['common', 'header', 'menu', 'footer'] as const;
const modules = import.meta.glob<PageTranslations>(
  './locales/*/{common,header,menu,footer,home,cipher,generic,keys,payment,pki,legal}.ts',
  { import: 'default' },
);

export { htmlLanguages };

export function getInitialLanguage(
  pathname: string,
  preferredLanguage?: Language,
): Language {
  const routeLanguage = getPageRouteLanguage(pathname);
  if (routeLanguage) return routeLanguage;
  if (isEnglishOnlyPage(pathname)) return 'en';
  if (preferredLanguage) return preferredLanguage;
  try {
    const saved = localStorage.getItem('language');
    if (isPageLanguage(saved)) return saved;
  } catch { /* localStorage unavailable */ }
  return 'en';
}

const shellLoads = new Map<Language, Promise<ShellTranslations>>();
const sectionLoads = new Map<string, Promise<PageTranslations>>();

export function loadShellTranslations(language: Language): Promise<ShellTranslations> {
  const existing = shellLoads.get(language);
  if (existing) return existing;
  const loading = language === 'en'
    ? Promise.resolve(englishShell)
    : Promise.all(shellSections.map(section => modules[`./locales/${language}/${section}.ts`]()))
      .then(parts => Object.assign({}, ...parts) as ShellTranslations);
  shellLoads.set(language, loading);
  void loading.catch(() => shellLoads.delete(language));
  return loading;
}

export function loadRouteTranslations(language: Language, section: TranslationSection): Promise<PageTranslations> {
  const key = `./locales/${language}/${section}.ts`;
  const existing = sectionLoads.get(key);
  if (existing) return existing;
  const loading = language === 'en' ? modules[key]() : modules[key]().catch(error => {
    logger.error('Failed to load page translations', language, section, error);
    return loadRouteTranslations('en', section);
  });
  sectionLoads.set(key, loading);
  void loading.catch(() => sectionLoads.delete(key));
  return loading;
}
