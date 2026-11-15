'use client';

import { useState, useEffect } from 'react';
import { useSharedResource } from './useSharedResource';

export interface RealLiq24h {
  updatedAt: string | null;
  symbols: Record<string, { longUsd: number; shortUsd: number; count: number; source?: string }>;
  total: { longUsd: number; shortUsd: number; count: number };
  hasData: boolean;
  venues: any[];
  sources: any[];
  coverage: string | null;
  isLive: boolean;
  loading: boolean;
  error: string | null;
}

const STORAGE_CACHE_KEY = 'kriptonik-liq-24h-cache';

export function useRealLiquidation24h(refreshMs = 120000, hours = 24): RealLiq24h {
  const { data: raw, isFresh, error, loading } = useSharedResource<any>(
    `/api/likidasyon-durumu?hours=${hours}`,
    refreshMs
  );

  const [cachedData, setCachedData] = useState<any>(null);

  // Sayfa ilk yüklendiğinde sessionStorage'daki son geçerli 24s verisini anında devreye al
  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = window.sessionStorage.getItem(STORAGE_CACHE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (parsed?.total?.count) {
            setCachedData(parsed);
          }
        }
      } catch {
        // depolama erişim hatası
      }
    }
  }, []);

  // Sunucudan taze ve geçerli 24s verisi geldikçe hem state'e hem sessionStorage'a yaz
  useEffect(() => {
    if (raw?.total?.count && Number.isFinite(raw.total.count)) {
      setCachedData(raw);
      if (typeof window !== 'undefined') {
        try {
          window.sessionStorage.setItem(STORAGE_CACHE_KEY, JSON.stringify(raw));
        } catch {
          // depolama hatası
        }
      }
    }
  }, [raw]);

  // Öncelik taze raw verisinde; arka planda gecikme/hata anında son geçerli önbellek korunur
  const data = raw?.total?.count ? raw : cachedData?.total?.count ? cachedData : null;
  const isLive =
    !!data?.dataUpdatedAt && Date.now() - Date.parse(data.dataUpdatedAt) < 15 * 60000;

  return {
    venues: data?.venues ?? [],
    sources: data?.sources ?? [],
    coverage: data?.coverage ?? null,
    isLive,
    loading: loading && !data,
    error: data ? null : error,
    updatedAt: data?.dataUpdatedAt ?? null,
    symbols: data?.symbols ?? {},
    total: data?.total ?? { longUsd: 0, shortUsd: 0, count: 0 },
    hasData: !!data?.total?.count && data.total.count > 0,
  };
}
