import React, { useCallback, useLayoutEffect, useMemo, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import type { Language, Translations } from '../locales';
import { LanguageContext } from './languageContext';
import { htmlLanguages } from '../i18n';
import { getGuidesContentLanguage, getGuidesPath, getGuidesSlug, parseGuidesLanguage } from '../utils/guidesPath';
import enCommon from '../locales/en/common';
import enGuides from '../locales/en/guides';
import enHeader from '../locales/en/header';
import enFooter from '../locales/en/footer';
import zhCommon from '../locales/zh/common';
import zhGuides from '../locales/zh/guides';
import zhHeader from '../locales/zh/header';
import zhFooter from '../locales/zh/footer';

const dictionaries = {
  en: { ...enCommon, ...enGuides, ...enHeader, ...enFooter },
  zh: { ...zhCommon, ...zhGuides, ...zhHeader, ...zhFooter },
};

export const GuidesLanguageProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { pathname, search, hash } = useLocation();
  const navigate = useNavigate();
  const language = getGuidesContentLanguage(parseGuidesLanguage(pathname) ?? 'en');

  const setLanguage = useCallback((nextLanguage: Language) => {
    const slug = getGuidesSlug(pathname) ?? undefined;
    navigate(`${getGuidesPath(getGuidesContentLanguage(nextLanguage), slug)}${search}${hash}`);
  }, [hash, navigate, pathname, search]);

  useLayoutEffect(() => {
    document.documentElement.lang = htmlLanguages[language];
  }, [language]);

  const translations = dictionaries[language];
  const value = useMemo(() => ({
    language,
    setLanguage,
    t: translations as unknown as Translations,
  }), [language, setLanguage, translations]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
};
