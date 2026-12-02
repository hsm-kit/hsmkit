import { normalizePublicPath } from '../utils/publicUrl';
import { getEnglishPagePath } from '../utils/pagePath';
import { tools as toolCatalog } from './tool-catalog.json';

export interface ToolDirectoryEntry {
  seoKey: string;
  path: string;
}

export const toolDirectory: ToolDirectoryEntry[] = toolCatalog.map(({ id, path }) => ({ seoKey: id, path }));

const workflowGroups = [
  ['aes', 'des', 'rsa', 'ecc', 'fpe'],
  ['base64', 'base94', 'encoding', 'bcd', 'hash', 'uuid', 'checkDigits'],
  ['asn1', 'rsaDer', 'sslCert', 'rsa', 'hash'],
  ['keyGenerator', 'keyshare', 'tr31', 'thalesKeyBlock', 'futurexKeys', 'atallaKeys', 'safenetKeys', 'thalesKeys'],
  ['pinBlockGeneral', 'pinBlockAes', 'dukpt', 'dukptAes', 'pinOffset', 'pinPvv', 'tr31'],
  ['iso9797Mac', 'ansiMac', 'as2805Mac', 'tdesCbcMac', 'hmac', 'cmac', 'retailMac'],
  ['cvv', 'amexCsc', 'mastercardCvc3', 'visaCertificates', 'checkDigits'],
  ['as2805', 'bitmap', 'messageParser', 'zka', 'iso9797Mac', 'pinBlockGeneral'],
] as const;

const recommendations: Record<string, string[]> = {
  aes: ['base64', 'hash', 'keyGenerator'],
  asn1: ['rsaDer', 'sslCert', 'rsa'],
  base64: ['base94', 'encoding', 'hash'],
  bitmap: ['messageParser', 'iso9797Mac', 'pinBlockGeneral'],
  dukpt: ['pinBlockGeneral', 'tr31', 'keyGenerator'],
  dukptAes: ['pinBlockAes', 'tr31', 'keyGenerator'],
  keyGenerator: ['keyshare', 'tr31', 'thalesKeyBlock'],
  emvTlv: ['messageParser', 'bitmap', 'asn1'],
  messageParser: ['bitmap', 'emvTlv', 'pinBlockGeneral'],
  pinBlockAes: ['dukptAes', 'tr31', 'keyGenerator'],
  pinBlockGeneral: ['dukpt', 'pinBlockAes', 'tr31'],
  rsaDer: ['asn1', 'sslCert', 'rsa'],
  sslCert: ['asn1', 'rsaDer', 'rsa'],
  tr31: ['keyGenerator', 'keyshare', 'thalesKeyBlock'],
};

const bySeoKey = new Map(toolDirectory.map(tool => [tool.seoKey, tool]));
const byPath = new Map(toolDirectory.map(tool => [tool.path, tool]));

export const getToolByPath = (path: string): ToolDirectoryEntry | undefined =>
  byPath.get(normalizePublicPath(getEnglishPagePath(path)));

export const getRelatedTools = (seoKey: string, limit = 3): ToolDirectoryEntry[] => {
  const relatedKeys = recommendations[seoKey] || workflowGroups
    .filter(group => group.includes(seoKey as never))
    .flatMap(group => [...group]);

  return [...new Set(relatedKeys)]
    .filter(key => key !== seoKey)
    .map(key => bySeoKey.get(key))
    .filter((tool): tool is ToolDirectoryEntry => Boolean(tool))
    .slice(0, limit);
};
