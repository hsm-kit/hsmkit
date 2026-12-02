import { use, type ReactNode } from 'react';
import { loadRouteTranslations, type TranslationSection } from '../../i18n';
import { LanguageContext, useLanguageContext } from '../../hooks/languageContext';
import type { Translations } from '../../locales';

interface RouteTranslationsProps {
  children: ReactNode;
  section?: TranslationSection;
}

export function RouteTranslations({ children, section }: RouteTranslationsProps) {
  const context = useLanguageContext();
  if (!section) return children;

  const page = use(loadRouteTranslations(context.language, section));
  const translations = {
    ...context.t, ...page,
    common: { ...context.t.common, ...page.common },
  } as Translations;
  return (
    <LanguageContext.Provider value={{ ...context, t: translations }}>
      {children}
    </LanguageContext.Provider>
  );
}
