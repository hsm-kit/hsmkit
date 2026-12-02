import { useState, useCallback } from 'react';
import { normalizePublicPath } from '../utils/publicUrl';
import { getIsPrerendering } from '../utils/prerender';
import { getEnglishPagePath } from '../utils/pagePath';

const STORAGE_KEY = 'hsmkit-recent-tools';
const MAX_RECENT = 6;
const EXPIRE_DAYS = 90;

interface RecentTool {
  path: string;
  timestamp: number;
}

type LegacyRecentTool = RecentTool & { title?: string; color?: string };
const getStoredToolPath = (path: string) => normalizePublicPath(getEnglishPagePath(path));

export function useRecentTools() {
  const [recentTools, setRecentTools] = useState<RecentTool[]>(() => {
    if (getIsPrerendering()) return [];
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (!saved) return [];
      const parsed: LegacyRecentTool[] = JSON.parse(saved);
      const cutoff = Date.now() - EXPIRE_DAYS * 24 * 60 * 60 * 1000;
      const seen = new Set<string>();
      return parsed
        .filter(tool => tool.path && tool.timestamp > cutoff)
        .map(({ path, timestamp }) => ({ path: getStoredToolPath(path), timestamp }))
        .filter(({ path }) => {
          if (seen.has(path)) return false;
          seen.add(path);
          return true;
        });
    } catch {
      return [];
    }
  });

  const addRecentTool = useCallback((path: string) => {
    if (getIsPrerendering()) return;
    const publicPath = getStoredToolPath(path);
    setRecentTools(prev => {
      const filtered = prev.filter(tool => tool.path !== publicPath);
      const updated = [{ path: publicPath, timestamp: Date.now() }, ...filtered].slice(0, MAX_RECENT);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      } catch { /* localStorage unavailable */ }
      return updated;
    });
  }, []);

  const clearRecentTools = useCallback(() => {
    if (getIsPrerendering()) return;
    setRecentTools([]);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch { /* localStorage unavailable */ }
  }, []);

  return { recentTools, addRecentTool, clearRecentTools };
}

const FAVORITES_KEY = 'hsmkit-favorite-tools';

export function useFavoriteTools() {
  const [favoriteTools, setFavoriteTools] = useState<string[]>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(FAVORITES_KEY) || '[]');
      return Array.isArray(saved)
        ? [...new Set(saved.filter(value => typeof value === 'string').map(getStoredToolPath))]
        : [];
    } catch {
      return [];
    }
  });

  const toggleFavorite = useCallback((path: string) => {
    const publicPath = getStoredToolPath(path);
    setFavoriteTools(previous => {
      const updated = previous.includes(publicPath)
        ? previous.filter(item => item !== publicPath)
        : [...previous, publicPath];
      try {
        localStorage.setItem(FAVORITES_KEY, JSON.stringify(updated));
      } catch { /* localStorage unavailable */ }
      return updated;
    });
  }, []);

  return { favoriteTools, toggleFavorite };
}
