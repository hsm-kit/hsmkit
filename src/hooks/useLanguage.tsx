/* eslint-disable react-refresh/only-export-components */
import { startTransition, useCallback, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { englishShell, getInitialLanguage, htmlLanguages, loadShellTranslations, type ShellTranslations } from '../i18n';
import type { Language, Translations } from '../locales';
import logger from '../utils/logger';
import { LanguageContext, useLanguageContext } from './languageContext';

interface LanguageProviderProps {
  children: ReactNode;
  initialLanguage: Language;
  initialTranslations: ShellTranslations;
}

export function LanguageProvider({ children, initialLanguage, initialTranslations }: LanguageProviderProps) {
  const [{ language, translations }, setCurrent] = useState({ language: initialLanguage, translations: initialTranslations });
  const { pathname } = useLocation();
  const previousPathname = useRef(pathname);
  const preferredLanguage = useRef<Language>(undefined);
  const requestedLanguage = useRef<Language | undefined>(initialLanguage);
  const request = useRef(0);

  const applyLanguage = useCallback((nextLanguage: Language) => {
    if (nextLanguage === requestedLanguage.current) return;
    requestedLanguage.current = nextLanguage;
    const id = ++request.current;

    if (nextLanguage === 'en') {
      startTransition(() => setCurrent({ language: 'en', translations: englishShell }));
      return;
    }

    void loadShellTranslations(nextLanguage).then(nextTranslations => {
      if (id === request.current) {
        startTransition(() => setCurrent({ language: nextLanguage, translations: nextTranslations }));
      }
    }).catch(error => {
      if (id === request.current) requestedLanguage.current = undefined;
      logger.error('Failed to load language', nextLanguage, error);
    });
  }, []);

  const setLanguage = useCallback((nextLanguage: Language) => {
    preferredLanguage.current = nextLanguage;
    try {
      localStorage.setItem('language', nextLanguage);
    } catch { /* localStorage unavailable */ }
    applyLanguage(nextLanguage);
  }, [applyLanguage]);

  useLayoutEffect(() => {
    if (previousPathname.current === pathname) return;
    previousPathname.current = pathname;
    applyLanguage(getInitialLanguage(pathname, preferredLanguage.current));
  }, [applyLanguage, pathname]);

  useLayoutEffect(() => {
    document.documentElement.lang = htmlLanguages[language];
  }, [language]);

  const value = useMemo(() => ({
    language,
    setLanguage,
    t: translations as Translations,
  }), [language, setLanguage, translations]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export const useLanguage = useLanguageContext;
