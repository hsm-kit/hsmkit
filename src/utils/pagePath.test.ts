import { describe, expect, it } from 'vitest';
import { getEnglishPagePath, getLocalizedPagePath, getPageAlternates, getPageRouteLanguage } from './pagePath';
import { getInitialLanguage } from '../i18n';

describe('localized page paths', () => {
  it('uses the same language prefixes for all tools and localized static pages', () => {
    expect(getLocalizedPagePath('/aes-encryption/', 'zh')).toBe('/zh/aes-encryption/');
    expect(getLocalizedPagePath('/des-encryption/', 'zh')).toBe('/zh/des-encryption/');
    expect(getLocalizedPagePath('/zh/aes-encryption/', 'en')).toBe('/aes-encryption/');
    expect(getLocalizedPagePath('/zh/base64?sample=1#usage', 'fr')).toBe('/fr/base64/?sample=1#usage');
    expect(getLocalizedPagePath('/privacy-policy/', 'ja')).toBe('/ja/privacy-policy/');
    expect(getLocalizedPagePath('/', 'ko')).toBe('/ko/');
    expect(getLocalizedPagePath('/about/', 'zh')).toBe('/zh/about/');
    expect(getLocalizedPagePath('/zh/editorial-policy/#review', 'fr')).toBe('/fr/editorial-policy/#review');
    expect(getEnglishPagePath('/de/payments-bitmap/')).toBe('/payments-bitmap');
  });

  it('builds reciprocal alternates and selects the locale from the published path', () => {
    const alternates = [
      { lang: 'en', href: 'https://hsmkit.com/base64/' },
      { lang: 'zh', href: 'https://hsmkit.com/zh/base64/' },
      { lang: 'ja', href: 'https://hsmkit.com/ja/base64/' },
      { lang: 'ko', href: 'https://hsmkit.com/ko/base64/' },
      { lang: 'de', href: 'https://hsmkit.com/de/base64/' },
      { lang: 'fr', href: 'https://hsmkit.com/fr/base64/' },
      { lang: 'x-default', href: 'https://hsmkit.com/base64/' },
    ];
    expect(getPageAlternates('/zh/base64/')).toEqual(alternates);
    expect(getPageAlternates('/fr/base64/')).toEqual(alternates);
    expect(getPageRouteLanguage('/de/des-encryption/')).toBe('de');
    expect(getPageRouteLanguage('/fr/missing/')).toBeUndefined();
    expect(getInitialLanguage('/ja/base64/', 'de')).toBe('ja');
    expect(getInitialLanguage('/base64/', 'de')).toBe('en');
    expect(getInitialLanguage('/about/', 'de')).toBe('en');
    expect(getLocalizedPagePath('/privacy-policy/', 'de')).toBe('/de/privacy-policy/');
  });
});
