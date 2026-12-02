import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Suspense } from 'react';
import { Modal } from 'antd';
import { MemoryRouter, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { RouteTranslations } from '../components/common/RouteTranslations';
import LanguageSwitcher from '../components/common/LanguageSwitcher';
import { IsoMessageBuilder, IsoMessageCompare } from '../components/generic/IsoMessageWorkbench';
import { IsoProfileEditor } from '../components/generic/IsoProfileEditor';
import { CertificateChainTool } from '../components/pki/CertificateChainTool';
import { CertificateKeysTab } from '../components/pki/CertificateKeysTab';
import EmvTlvTool from '../components/payment/EmvTlvTool';
import EmvTlvPage from '../pages/payment/EmvTlvPage';
import Base64Page from '../pages/generic/Base64Page';
import HomePage from '../pages/home/HomePage';
import { LanguageProvider } from '../hooks/useLanguage';
import { ThemeProvider } from '../hooks/useTheme';
import { englishShell, getInitialLanguage, loadRouteTranslations, loadShellTranslations, type TranslationSection } from '../i18n';
import type { Language } from '../locales';
import { getRelatedGuides } from '../data/toolGuidesMap';
import articlesZh from '../data/guides/zh.json';
import { readCertificateBundle, checkCertificateChain } from '../utils/certificateChain';
import { formatDiagnostic } from '../utils/toolDiagnostic';
import chainPem from '../../public/test-vectors/x509-chain.pem?raw';
import rootPem from '../../public/test-vectors/x509-root.pem?raw';

async function renderLocale(language: Language, children: React.ReactNode, section?: TranslationSection, path = '/message-parser/') {
  const shell = language === 'en' ? englishShell : await loadShellTranslations(language);
  return render(
    <MemoryRouter initialEntries={[path]}>
      <LanguageProvider initialLanguage={language} initialTranslations={shell}>
        <ThemeProvider>
          <Suspense fallback={null}>
            <RouteTranslations section={section}>{children}</RouteTranslations>
          </Suspense>
        </ThemeProvider>
      </LanguageProvider>
    </MemoryRouter>,
  );
}

function LocationProbe() {
  const { pathname, search, hash } = useLocation();
  const navigate = useNavigate();
  return (
    <>
      <output>{pathname}{search}{hash}</output>
      <button onClick={() => navigate(-1)}>Back</button>
      <button onClick={() => navigate(1)}>Forward</button>
    </>
  );
}

describe('translation experience', () => {
  beforeAll(() => {
    vi.stubGlobal('matchMedia', (media: string) => ({ media, matches: false, addEventListener() {}, removeEventListener() {} }));
    vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
  });
  afterAll(() => vi.unstubAllGlobals());
  afterEach(() => localStorage.clear());
  it.each(['en', 'zh', 'ja', 'ko', 'de', 'fr'] as const)('localizes ISO 8583 controls and errors in %s', async language => {
    await loadRouteTranslations(language, 'generic');
    const messages = (await import(`../locales/${language}/generic.ts`)).default.iso8583;
    await renderLocale(language, <>
      <IsoMessageBuilder profile="bcd" seed={{ mti: '0200', tpdu: '', fields: [] }} onParse={() => {}} />
      <IsoMessageCompare profile="bcd" initialExpected="GG" />
      <IsoProfileEditor initialName="test" initialJson="{" onClose={() => {}} onSave={() => {}} />
    </>, 'generic');
    await screen.findByRole('button', { name: messages.buildMessage });
    fireEvent.change(screen.getByLabelText(messages.actual), { target: { value: '00' } });
    fireEvent.click(screen.getByRole('button', { name: messages.compareMessages }));
    await screen.findByText(`${messages.expected} · ${messages.errors.invalidHex}`);
    fireEvent.click(screen.getByRole('button', { name: messages.saveInBrowser }));
    await screen.findByText(messages.errors.invalidJson);
  });

  it.each(['en', 'zh', 'ja', 'ko', 'de', 'fr'] as const)('localizes certificate actions and validation in %s', async language => {
    await loadRouteTranslations(language, 'pki');
    const messages = (await import(`../locales/${language}/pki.ts`)).default.certificate;
    await renderLocale(language, <>
      <CertificateChainTool />
      <CertificateKeysTab setError={() => {}} copyToClipboard={() => {}} />
    </>, 'pki', '/ssl-certificates/');
    await screen.findByRole('button', { name: messages.check });
    const bundle = screen.getByLabelText(messages.bundle);
    expect(bundle).toBeInTheDocument();
    expect(screen.getByLabelText(messages.roots)).toBeInTheDocument();
    fireEvent.change(bundle, { target: { value: 'invalid PEM' } });
    fireEvent.change(screen.getByLabelText(messages.roots), { target: { value: rootPem } });
    fireEvent.click(screen.getByRole('button', { name: messages.check }));
    const errors = (await import(`../locales/${language}/pki.ts`)).default.certificateErrors;
    await screen.findByText(`${messages.checkFailed} ${errors.count}`);
  });

  it('localizes EMV failures with their tag and offset', async () => {
    const messages = await loadRouteTranslations('fr', 'payment');
    await renderLocale('fr', <EmvTlvTool />, 'payment', '/fr/emv-tlv/');
    fireEvent.change(await screen.findByLabelText(messages.emv!.input), { target: { value: '9F0206AA' } });
    fireEvent.click(screen.getByRole('button', { name: (await loadShellTranslations('fr')).common.parse }));
    await screen.findByText(messages.emv!.errors.truncatedTag.replace('{{tag}}', '9F02').replace('{{offset}}', '0'));
  });

  it('uses the selected Ant Design locale for default component labels', async () => {
    await act(async () => {
      await renderLocale('fr', <Modal open title="Locale" />);
    });
    expect(await screen.findByRole('button', { name: 'Annuler' })).toBeInTheDocument();
  });

  it('keeps canonical and alternate links tied to published routes', async () => {
    await renderLocale('fr', <EmvTlvPage />, 'payment', '/fr/emv-tlv/');
    await waitFor(() => expect(document.head.querySelector('link[rel="canonical"]')).toHaveAttribute('href', 'https://hsmkit.com/fr/emv-tlv/'));
    expect(document.head.querySelector('link[hreflang="en"]')).toHaveAttribute('href', 'https://hsmkit.com/emv-tlv/');
    expect(document.head.querySelector('link[hreflang="zh"]')).toHaveAttribute('href', 'https://hsmkit.com/zh/emv-tlv/');
    expect(document.head.querySelector('link[hreflang="fr"]')).toHaveAttribute('href', 'https://hsmkit.com/fr/emv-tlv/');
    expect(document.head.querySelector('meta[property="og:locale"]')).toHaveAttribute('content', 'fr_FR');
    expect(document.head.querySelectorAll('meta[property="og:locale:alternate"]')).toHaveLength(5);
  });

  it('keeps the chosen language in shared URLs, on reload and on history navigation', async () => {
    await renderLocale('ja', <><LanguageSwitcher /><LocationProbe /></>, 'generic', '/ja/message-parser/?sample=1#usage');
    await screen.findByRole('button', { name: 'Language' });
    fireEvent.click(screen.getByRole('button', { name: 'Language' }));
    const german = screen.getByRole('menuitemradio', { name: 'Deutsch' });
    expect(german).toHaveAttribute('href', '/de/message-parser/?sample=1#usage');
    fireEvent.click(german);
    await waitFor(() => expect(screen.getByRole('button', { name: 'Language' })).toHaveTextContent('Deutsch'));
    expect(screen.getByText('/de/message-parser/?sample=1#usage')).toBeInTheDocument();
    expect(getInitialLanguage('/de/message-parser/')).toBe('de');
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Language' })).toHaveTextContent('日本語'));
    expect(localStorage.getItem('language')).toBe('de');
  });

  it('opens published tool URLs from the French directory and keeps the UI language in history', async () => {
    localStorage.setItem('hsmkit-favorite-tools', JSON.stringify(['/base64/', '/zh/base64/']));
    await Promise.all([loadRouteTranslations('fr', 'home'), loadRouteTranslations('fr', 'generic')]);
    await renderLocale('fr', <>
      <LocationProbe />
      <Routes>
        <Route path="/fr/" element={<RouteTranslations section="home"><HomePage /></RouteTranslations>} />
        <Route path="/fr/base64/" element={<RouteTranslations section="generic"><Base64Page /></RouteTranslations>} />
      </Routes>
    </>, undefined, '/fr/');

    const homeLinks = await screen.findAllByRole('link', { name: /Base64/ });
    expect(homeLinks).toHaveLength(2);
    const [favorite, card] = homeLinks;
    expect(favorite).toHaveAttribute('href', '/fr/base64/');
    expect(card).toHaveAttribute('href', '/fr/base64/');
    await act(async () => { fireEvent.click(card); });

    const verifyTool = async () => {
      const copyLink = await screen.findByRole('button', { name: /Copier le lien/ });
      expect(screen.getByText('/fr/base64/')).toBeInTheDocument();
      expect(document.documentElement.lang).toBe('fr');
      expect(screen.getByRole('link', { name: /Base94/ })).toHaveAttribute('href', '/fr/base94/');
      return copyLink;
    };
    await verifyTool();

    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Back' })); });
    const base64Links = await screen.findAllByRole('link', { name: /Base64/ });
    expect(base64Links).toHaveLength(3);
    base64Links.forEach(link => expect(link).toHaveAttribute('href', '/fr/base64/'));
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Forward' })); });
    const copyLink = await verifyTool();
    const writeText = vi.fn().mockResolvedValue(undefined);
    const originalClipboard = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    try {
      fireEvent.click(copyLink);
      expect(writeText).toHaveBeenCalledWith(`${window.location.origin}/fr/base64/`);
    } finally {
      if (originalClipboard) Object.defineProperty(navigator, 'clipboard', originalClipboard);
      else Reflect.deleteProperty(navigator, 'clipboard');
    }
  });

  it('switches between the English root URL and the localized URL during history navigation', async () => {
    await renderLocale('fr', <>
      <LanguageSwitcher />
      <LocationProbe />
    </>, undefined, '/fr/base64/');
    expect(screen.getByRole('button', { name: 'Language' })).toHaveTextContent('Français');
    fireEvent.click(screen.getByRole('button', { name: 'Language' }));
    await act(async () => { fireEvent.click(screen.getByRole('menuitemradio', { name: 'English' })); });
    expect(screen.getByText('/base64/')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Language' })).toHaveTextContent('English');
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Back' })); });
    expect(screen.getByText('/fr/base64/')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Language' })).toHaveTextContent('Français');
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Forward' })); });
    expect(screen.getByRole('button', { name: 'Language' })).toHaveTextContent('English');
  });

  it('uses Chinese related-guide metadata and links', () => {
    const enGuides = getRelatedGuides('/message-parser');
    const zhGuides = getRelatedGuides('/message-parser', 'zh');
    expect(enGuides.length).toBeGreaterThan(0);
    expect(zhGuides.map(guide => guide.slug)).toEqual(enGuides.map(guide => guide.slug));
    expect(zhGuides[0].title).toBe(articlesZh.find(article => article.slug === zhGuides[0].slug)?.title);
    expect(zhGuides[0].language).toBe('zh');
    expect(getRelatedGuides('/message-parser', 'en')[0].title).toBe(enGuides[0].title);
  });

  it('preserves certificate failure parameters across the diagnostic boundary', async () => {
    const roots = readCertificateBundle(rootPem);
    const bundle = readCertificateBundle(chainPem);
    const messages = (await loadRouteTranslations('ja', 'pki')).certificateErrors!;
    try {
      await checkCertificateChain(bundle, roots, 'unknown.example.test', new Date('2027-01-01'));
      expect.unreachable('The hostname must fail verification');
    } catch (error) {
      expect(formatDiagnostic(error, messages, 'failed')).toBe(messages.hostnameMismatch);
    }
    try {
      await checkCertificateChain(bundle, roots, 'api.example.test', new Date('2100-01-01'));
      expect.unreachable('The expired certificate must fail verification');
    } catch (error) {
      expect(formatDiagnostic(error, messages, 'failed')).toContain('1');
      expect(formatDiagnostic(error, messages, 'failed')).not.toContain('Certificate 1');
    }
  });
});
