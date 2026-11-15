'use client';

import { useState, useEffect, useCallback } from 'react';

export const WATCHLIST_STORAGE_KEY = 'kriptonik_watchlist';
export const DEFAULT_WATCHLIST: string[] = ['BTC', 'ETH', 'SOL'];
export const WATCHLIST_EVENT = 'kriptonik:watchlist';

export function getStoredWatchlist(): string[] {
  if (typeof window === 'undefined') return [...DEFAULT_WATCHLIST];
  try {
    const raw = window.localStorage.getItem(WATCHLIST_STORAGE_KEY);
    if (!raw) return [...DEFAULT_WATCHLIST];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.every((x) => typeof x === 'string')) {
      return parsed.map((s) => s.toUpperCase());
    }
  } catch {
    // Bozuk JSON durumunda varsayılana dön
  }
  return [...DEFAULT_WATCHLIST];
}

export function saveStoredWatchlist(next: string[]): void {
  if (typeof window === 'undefined') return;
  try {
    const sanitized = Array.from(new Set(next.map((s) => s.toUpperCase().trim()))).filter(Boolean);
    window.localStorage.setItem(WATCHLIST_STORAGE_KEY, JSON.stringify(sanitized));
    window.dispatchEvent(new CustomEvent(WATCHLIST_EVENT, { detail: sanitized }));
  } catch {
    // localStorage kapalı veya dolu
  }
}

export function toggleStoredWatchlist(symbol: string): string[] {
  const sym = symbol.toUpperCase().trim();
  if (!sym) return getStoredWatchlist();
  const current = getStoredWatchlist();
  const next = current.includes(sym) ? current.filter((s) => s !== sym) : [...current, sym];
  saveStoredWatchlist(next);
  return next;
}

export function isStoredWatchlisted(symbol: string): boolean {
  return getStoredWatchlist().includes(symbol.toUpperCase().trim());
}

/**
 * Tüm site boyunca (Ana tablo, coin detay sayfası, arama, üst bar)
 * tek bir merkezi localStorage kaynağından beslenen reaktif İzleme Listesi hook'u.
 */
export function useWatchlist() {
  const [watchlist, setWatchlist] = useState<string[]>(DEFAULT_WATCHLIST);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setWatchlist(getStoredWatchlist());
    setMounted(true);

    const handleUpdate = () => {
      setWatchlist(getStoredWatchlist());
    };

    window.addEventListener(WATCHLIST_EVENT, handleUpdate);
    const handleStorage = (e: StorageEvent) => {
      if (e.key === WATCHLIST_STORAGE_KEY) {
        handleUpdate();
      }
    };
    window.addEventListener('storage', handleStorage);

    return () => {
      window.removeEventListener(WATCHLIST_EVENT, handleUpdate);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  const toggleWatchlist = useCallback((symbol: string) => {
    const next = toggleStoredWatchlist(symbol);
    setWatchlist(next);
  }, []);

  const isWatchlisted = useCallback(
    (symbol: string) => {
      return watchlist.includes(symbol.toUpperCase().trim());
    },
    [watchlist]
  );

  return {
    watchlist,
    toggleWatchlist,
    isWatchlisted,
    mounted,
    count: watchlist.length,
  };
}
