import { StrictMode } from 'react'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { englishShell, getInitialLanguage, htmlLanguages, loadRouteTranslations, loadShellTranslations } from './i18n'
import './index.css'
import App from './App.tsx'
import { LanguageProvider } from './hooks/useLanguage'
import { ThemeProvider } from './hooks/useTheme'
import { ErrorBoundary } from './components/common'
import { getTranslationSection, prefetchRoutePath } from './routeConfig'
import logger from './utils/logger'

const initialPathname = window.location.pathname;
prefetchRoutePath(initialPathname);
const preferredLanguage = getInitialLanguage(initialPathname);
const section = getTranslationSection(initialPathname);
if (section) void loadRouteTranslations(preferredLanguage, section).catch(() => undefined);
const initialTranslations = preferredLanguage === 'en'
  ? englishShell
  : await loadShellTranslations(preferredLanguage).catch(error => {
    logger.error('Failed to load initial language', preferredLanguage, error);
    return englishShell;
  });
const initialLanguage = initialTranslations === englishShell ? 'en' : preferredLanguage;

const rootEl = document.getElementById('root')!;
const { dataset, lang } = document.documentElement;
const initialContentHtml = dataset.theme !== 'dark' && lang === htmlLanguages[initialLanguage]
  ? rootEl.querySelector<HTMLElement>('#main-content > div')?.innerHTML
  : undefined;

const app = (
  <StrictMode>
    <ErrorBoundary>
      <BrowserRouter>
        <LanguageProvider initialLanguage={initialLanguage} initialTranslations={initialTranslations}>
          <ThemeProvider>
            <App initialContentHtml={initialContentHtml} initialPathname={initialPathname} />
          </ThemeProvider>
        </LanguageProvider>
      </BrowserRouter>
    </ErrorBoundary>
  </StrictMode>
);

rootEl.replaceChildren();
const root = createRoot(rootEl);
flushSync(() => root.render(app));
