'use client';

import { useEffect, useState } from 'react';

export interface RealLiq24h {
  updatedAt: string | null;
  symbols: Record<string, { longUsd: number; shortUsd: number; count: number }>;
  total: { longUsd: number; shortUsd: number; count: number };
  hasData: boolean;
}

let cache: { data: RealLiq24h | null; fetchedAt: number } = { data: null, fetchedAt: 0 };

/**
 * Gerçek 24 saatlik likidasyon toplamı — Cloudflare cron + D1 altyapısından
 * (OKX gerçek tasfiye kayıtları). Coinglass'ın 24s toplamına karşılık gelir.
 */
export function useRealLiquidation24h(refreshMs: number = 120000): RealLiq24h {
  const [state, setState] = useState<RealLiq24h>(
    cache.data || { updatedAt: null, symbols: {}, total: { longUsd: 0, shortUsd: 0, count: 0 }, hasData: false }
  );

  useEffect(() => {
    let active = true;
    const load = async () => {
      if (Date.now() - cache.fetchedAt < 60000) return;
      cache.fetchedAt = Date.now();
      try {
        const res = await fetch('/api/likidasyon-durumu', { headers: { Accept: 'application/json' } });
        if (!res.ok) return;
        const json = await res.json();
        const total = json.total || { longUsd: 0, shortUsd: 0, count: 0 };
        const data: RealLiq24h = {
          updatedAt: json.updatedAt ?? null,
          symbols: json.symbols ?? {},
          total,
          hasData: total.count > 0,
        };
        cache.data = data;
        if (active) setState(data);
      } catch {
        // sessizce model/önceki duruma dön
      }
    };
    load();
    const timer = setInterval(load, refreshMs);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [refreshMs]);

  return state;
}
