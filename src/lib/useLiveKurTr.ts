'use client';

import { useEffect, useState } from 'react';

export interface KurTrState {
  usdtTry: number | null;
  usdTry: number | null;
  btcTry: number | null;
  ethTry: number | null;
  usdtPremiumPct: number | null;
  updatedAt: string | null;
  isLive: boolean;
}

const cache: { data: KurTrState | null; fetchedAt: number } = { data: null, fetchedAt: 0 };

/** Gerçek Türkiye kurları — BtcTürk API + open.er-api (sentetik yok) */
export function useLiveKurTr(refreshMs: number = 60000): KurTrState {
  const [state, setState] = useState<KurTrState>(
    cache.data || { usdtTry: null, usdTry: null, btcTry: null, ethTry: null, usdtPremiumPct: null, updatedAt: null, isLive: false }
  );

  useEffect(() => {
    let active = true;
    const load = async () => {
      if (Date.now() - cache.fetchedAt < 30000) return;
      cache.fetchedAt = Date.now();
      try {
        const res = await fetch('/api/kur-tr', { headers: { Accept: 'application/json' } });
        if (!res.ok) return;
        const j = await res.json();
        const data: KurTrState = {
          usdtTry: j.usdtTry ?? null,
          usdTry: j.usdTry ?? null,
          btcTry: j.btcTry ?? null,
          ethTry: j.ethTry ?? null,
          usdtPremiumPct: j.usdtPremiumPct ?? null,
          updatedAt: j.updatedAt ?? null,
          isLive: !!(j.usdtTry || j.usdTry),
        };
        cache.data = data;
        if (active) setState(data);
      } catch { /* sessiz — '—' gösterilir */ }
    };
    load();
    const t = setInterval(load, refreshMs);
    return () => { active = false; clearInterval(t); };
  }, [refreshMs]);

  return state;
}
