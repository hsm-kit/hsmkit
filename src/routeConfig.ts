import { lazy, type ComponentType } from 'react';
import type { TranslationSection } from './i18n';
import { normalizePublicPath, normalizeRoutePath } from './utils/publicUrl';
import { getEnglishPagePath, pageLanguages, prefixPagePath } from './utils/pagePath';
import { localizedStaticPaths } from './data/page-languages.json';
import { tools as toolCatalog } from './data/tool-catalog.json';
import { prefetchHome, staticPages, toolPageLoaders } from './routes';

const tools = toolCatalog.map(tool => ({
  ...tool,
  path: normalizeRoutePath(tool.path),
  loadPage: toolPageLoaders[tool.id as keyof typeof toolPageLoaders],
}));

export const routes = [
  { key: 'home', path: '/' },
  ...tools.map(tool => ({ key: tool.routeKey, path: tool.path })),
  { key: 'guides', path: '/guides' },
];

export const routeComponentMap: Record<string, ComponentType> = {
  ...staticPages,
  ...Object.fromEntries(localizedStaticPaths.flatMap(path => {
    const Page = staticPages[normalizeRoutePath(path) as keyof typeof staticPages];
    return pageLanguages.map(language => [normalizeRoutePath(prefixPagePath(path, language)), Page]);
  })),
  ...Object.fromEntries(tools.flatMap(tool => {
    const Page = lazy(tool.loadPage);
    return pageLanguages.map(language => [normalizeRoutePath(prefixPagePath(tool.path, language)), Page]);
  })),
};

// 生成双向映射
export const routeToKey: Record<string, string> = Object.fromEntries(
  routes.flatMap(route => {
    const paths = route.key === 'guides' ? [normalizePublicPath(route.path)]
      : pageLanguages.map(language => prefixPagePath(route.path, language));
    return paths.flatMap(path => [[path, route.key], [normalizeRoutePath(path), route.key]]);
  }),
);
export const keyToRoute: Record<string, string> = Object.fromEntries(
  routes.map(r => [r.key, normalizePublicPath(r.path)])
);

const translationSections: Partial<Record<string, TranslationSection>> = {
  home: 'home',
  pki: 'pki',
  cipher: 'cipher',
  generic: 'generic',
  keys: 'keys',
  payments: 'payment',
};
const legalRoutes = new Set(['/privacy-policy', '/terms-of-service', '/disclaimer']);

export const getTranslationSection = (pathname: string): TranslationSection | undefined => {
  const routePath = normalizeRoutePath(pathname).toLowerCase();
  if (legalRoutes.has(getEnglishPagePath(routePath))) return 'legal';
  const category = routeToKey[routePath]?.split('-')[0];
  return category ? translationSections[category] : undefined;
};

export const routePrefetchMap: Record<string, () => Promise<unknown>> = {
  home: prefetchHome,
  ...Object.fromEntries(tools.map(tool => [tool.routeKey, tool.loadPage])),
};

// 子菜单 key 到其下属路由 key 的映射
export const submenuRouteKeys: Record<string, string[]> = {
  'pki': ['pki-asn1', 'pki-ssl'],
  'generic': ['generic-hashes', 'generic-encoding', 'generic-bcd', 'generic-checkdigits', 'generic-base64', 'generic-base94', 'generic-message', 'generic-rsader', 'generic-uuid'],
  'cipher': ['cipher-aes', 'cipher-des', 'cipher-rsa', 'cipher-ecc', 'cipher-fpe'],
  'keys': ['keys-dea', 'keys-keyshare', 'keys-hsm-futurex', 'keys-hsm-atalla', 'keys-hsm-safenet', 'keys-hsm-thales', 'keys-blocks-thales', 'keys-blocks-tr31'],
  'keys-hsm': ['keys-hsm-futurex', 'keys-hsm-atalla', 'keys-hsm-safenet', 'keys-hsm-thales'],
  'keys-blocks': ['keys-blocks-thales', 'keys-blocks-tr31'],
  'payments': ['payments-as2805', 'payments-bitmap', 'payments-emv-tlv', 'payments-card-validation-cvvs', 'payments-card-validation-amex-cscs', 'payments-card-validation-mastercard-cvc3', 'payments-dukpt-iso9797', 'payments-dukpt-aes', 'payments-mac-iso9797-1', 'payments-mac-ansix9', 'payments-mac-as2805', 'payments-mac-tdes-cbc-mac', 'payments-mac-hmac', 'payments-mac-cmac', 'payments-mac-retail', 'payments-pin-blocks-general', 'payments-pin-blocks-aes', 'payments-pin-offset', 'payments-pin-pvv', 'payments-visa-certificates', 'payments-zka'],
  'payments-card-validation': ['payments-card-validation-cvvs', 'payments-card-validation-amex-cscs', 'payments-card-validation-mastercard-cvc3'],
  'payments-dukpt': ['payments-dukpt-iso9797', 'payments-dukpt-aes'],
  'payments-mac-algorithms': ['payments-mac-iso9797-1', 'payments-mac-ansix9', 'payments-mac-as2805', 'payments-mac-tdes-cbc-mac', 'payments-mac-hmac', 'payments-mac-cmac', 'payments-mac-retail'],
  'payments-pin-blocks': ['payments-pin-blocks-general', 'payments-pin-blocks-aes'],
};

// 预加载路由
export const prefetchRoute = (key: string): void => {
  const fn = routePrefetchMap[key];
  if (fn) void fn().catch(() => undefined);
};

export const prefetchRoutePath = (path: string): void => {
  const key = routeToKey[path.split(/[?#]/, 1)[0]];
  if (key) prefetchRoute(key);
};

// 预加载子菜单路由
export const prefetchSubmenuRoutes = (submenuKey: string): void => {
  const keys = submenuRouteKeys[submenuKey];
  if (keys) {
    keys.forEach(prefetchRoute);
  }
};
