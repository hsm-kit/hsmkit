import { readIso8583Profile, type CustomIso8583Profile } from './iso8583';

const storageKey = 'hsmkit-iso8583-profiles';
export const maxProfileBytes = 64 * 1024;
export type SavedProfiles = Partial<Record<string, CustomIso8583Profile>>;

export function readSavedProfiles(): SavedProfiles {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '{}');
    if (!stored || typeof stored !== 'object' || Array.isArray(stored)) return {};
    return Object.fromEntries(Object.entries(stored).flatMap(([key, profile]) => {
      if (!key.startsWith('custom:')) return [];
      try {
        return [[key, readIso8583Profile(JSON.stringify(profile))]];
      } catch {
        return [];
      }
    }));
  } catch {
    return {};
  }
}

export function storeProfiles(profiles: SavedProfiles) {
  localStorage.setItem(storageKey, JSON.stringify(profiles));
}
