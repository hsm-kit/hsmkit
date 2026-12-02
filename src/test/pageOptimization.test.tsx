import { act, fireEvent, render, renderHook, screen, within } from '@testing-library/react';
import { Suspense } from 'react';
import { MemoryRouter, Route, Routes, useNavigate } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { RouteTranslations } from '../components/common/RouteTranslations';
import { GuidesLanguageProvider } from '../hooks/GuidesLanguageProvider';
import { LanguageProvider, useLanguage } from '../hooks/useLanguage';
import { useRecentTools } from '../hooks/useRecentTools';
import { ThemeProvider } from '../hooks/useTheme';
import { englishShell, getInitialLanguage, loadRouteTranslations, loadShellTranslations } from '../i18n';
import type { Language } from '../locales';
import GuideDetailPage from '../pages/guides/GuideDetailPage';
import { getTranslationSection } from '../routeConfig';
import { getGuideToolHref } from '../utils/guideToolHref';

beforeEach(() => {
  localStorage.clear();
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  vi.stubGlobal('matchMedia', (media: string) => ({
    media,
    matches: false,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
  }));
  vi.stubGlobal('ResizeObserver', class {
    observe() {}
    unobserve() {}
    disconnect() {}
  });
});

afterEach(() => {
  delete window.__PRERENDER_INJECTED;
  localStorage.clear();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('route translations', () => {
  it('loads the requested section in each site language', async () => {
    const languages: Language[] = ['en', 'zh', 'ja', 'ko', 'de', 'fr'];
    for (const language of languages) {
      const shell = await loadShellTranslations(language);
      const home = await loadRouteTranslations(language, 'home');
      const generic = await loadRouteTranslations(language, 'generic');
      const legal = await loadRouteTranslations(language, 'legal');

      expect(shell.menu.guides).toBeTruthy();
      expect(shell).not.toHaveProperty('seo');
      expect(home.seo?.home?.title).toBeTruthy();
      expect(home).not.toHaveProperty('base64');
      expect(generic.base64?.title).toBeTruthy();
      expect(generic.seo?.base64?.faqs.length).toBeGreaterThan(0);
      expect(generic.toolTitles?.aes).toBeTruthy();
      expect(legal.privacyPolicy?.title).toBeTruthy();
    }
  });

  it('prioritizes canonical localized tool paths on entry and honors saved preferences elsewhere', () => {
    localStorage.setItem('language', 'de');
    expect(getInitialLanguage('/')).toBe('en');
    expect(getInitialLanguage('/de/')).toBe('de');
    expect(getInitialLanguage('/about/')).toBe('en');
    expect(getInitialLanguage('/base64/')).toBe('en');
    expect(getInitialLanguage('/zh/base64/')).toBe('zh');
    expect(getTranslationSection('/zh/base64/')).toBe('generic');
    expect(getTranslationSection('/fr/privacy-policy/')).toBe('legal');
    expect(getTranslationSection('/TERMS-OF-SERVICE/')).toBe('legal');
    localStorage.setItem('language', 'invalid');
    expect(getInitialLanguage('/')).toBe('en');
  });

  it('changes languages and loads the next route section without remounting the shell', async () => {
    function Tool() {
      const { language, setLanguage, t } = useLanguage();
      const navigate = useNavigate();
      return (
        <>
          <h1>{t.seo.base64.title}</h1>
          <button onClick={() => setLanguage('zh')}>{language}</button>
          <button onClick={() => navigate('/zh/aes-encryption/')}>AES</button>
        </>
      );
    }
    function Aes() {
      const { t } = useLanguage();
      return <h1>{t.seo.aes.title}</h1>;
    }
    await act(async () => {
      render(
        <MemoryRouter initialEntries={['/base64/']}>
          <LanguageProvider initialLanguage="en" initialTranslations={englishShell}>
            <Suspense>
              <Routes>
                <Route path="/base64/" element={<RouteTranslations section="generic"><Tool /></RouteTranslations>} />
                <Route path="/zh/aes-encryption/" element={<RouteTranslations section="cipher"><Aes /></RouteTranslations>} />
              </Routes>
            </Suspense>
          </LanguageProvider>
        </MemoryRouter>,
      );
    });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'en' }));
    });
    await screen.findByRole('button', { name: 'zh' });
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/在线/);
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'AES' }));
    });
    expect(await screen.findByRole('heading', { name: /AES 在线加密/ })).toBeVisible();
    expect(document.documentElement.lang).toBe('zh-CN');
  });
});

describe('guide tool links', () => {
  it('resolves known tools to the final locale URL while preserving search and fragments', () => {
    expect(getGuideToolHref('/aes-encryption?sample=1#usage', 'zh')).toBe('/zh/aes-encryption/?sample=1#usage');
    expect(getGuideToolHref('https://hsmkit.com/zh/base64', 'en')).toBe('/base64/');
    expect(getGuideToolHref('/ssl-certificates', 'zh')).toBe('/zh/ssl-certificates/');
    expect(getGuideToolHref('/message-parser', 'zh')).toBe('/zh/message-parser/');
    expect(getGuideToolHref('/emv-tlv', 'zh')).toBe('/zh/emv-tlv/');
    expect(getGuideToolHref('/test-vectors/aes.json', 'zh')).toBe('/test-vectors/aes.json');
    expect(getGuideToolHref('https://example.com/aes-encryption', 'zh')).toBe('https://example.com/aes-encryption');
    expect(getGuideToolHref('#usage', 'zh')).toBe('#usage');
  });

  it('links the Chinese guide CTA and article body to the Chinese AES tool', async () => {
    render(
      <MemoryRouter initialEntries={['/zh/guides/aes-encryption-explained/']}>
        <GuidesLanguageProvider>
          <ThemeProvider>
            <Routes>
              <Route path="/:lang/guides/:slug/" element={<GuideDetailPage />} />
            </Routes>
          </ThemeProvider>
        </GuidesLanguageProvider>
      </MemoryRouter>,
    );
    const buttons = await screen.findAllByRole('link', { name: /打开工具/ });
    expect(buttons).toHaveLength(2);
    buttons.forEach(button => expect(button).toHaveAttribute('href', '/zh/aes-encryption/'));
    const article = document.querySelector<HTMLElement>('.article-content')!;
    expect(within(article).getByRole('link', { name: /AES 加密工具/ })).toHaveAttribute('href', '/zh/aes-encryption/');
  });
});

it('preserves browser history and skips reads and writes during prerender', () => {
  const normal = renderHook(useRecentTools);
  act(() => normal.result.current.addRecentTool('/base64'));
  normal.unmount();

  window.__PRERENDER_INJECTED = { isPrerendering: true };
  const prerendered = renderHook(useRecentTools);
  act(() => prerendered.result.current.addRecentTool('/ssl-certificates'));
  act(() => prerendered.result.current.clearRecentTools());
  expect(prerendered.result.current.recentTools).toEqual([]);
  prerendered.unmount();

  delete window.__PRERENDER_INJECTED;
  const visitor = renderHook(useRecentTools);
  expect(visitor.result.current.recentTools.map(tool => tool.path)).toEqual(['/base64/']);
});
