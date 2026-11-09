'use client';

import { useEffect, useState } from 'react';

export interface EtfFlowItem {
  date: string;
  netInflowUsd: number;
  valueTradedUsd: number;
  netAssetsUsd: number;
  cumNetInflowUsd: number;
}

export interface EtfFlowState {
  items: EtfFlowItem[];
  total: { netInflow: number; valueTraded: number };
  isLive: boolean;
  updatedAt: string | null;
}

const cache: { data: EtfFlowState | null; fetchedAt: number } = { data: null, fetchedAt: 0 };

/** SoSoValue gerçek ETF günlük net akış verisi (BTC/ETH/SOL vb). */
export function useEtfFlows(symbol = 'BTC', refreshMs = 300000): EtfFlowState {
  const [state, setState] = useState<EtfFlowState>(
    cache.data || { items: [], total: { netInflow: 0, valueTraded: 0 }, isLive: false, updatedAt: null }
  );

  useEffect(() => {
    let active = true;
    const load = async () => {
      if (Date.now() - cache.fetchedAt < 60000) return;
      cache.fetchedAt = Date.now();
      try {
        const res = await fetch(`/api/etf-flows?symbol=${symbol}&country=US`, { headers: { Accept: 'application/json' } });
        if (!res.ok) return;
        const json = await res.json();
        if (!json.items || !Array.isArray(json.items)) return;
        const data: EtfFlowState = {
          items: json.items,
          total: json.total || { netInflow: 0, valueTraded: 0 },
          isLive: json.source === 'sosovalue-live',
          updatedAt: json.updatedAt ?? null,
        };
        cache.data = data;
        if (active) setState(data);
      } catch { /* sessizce model/önceki duruma dön */ }
    };
    load();
    const timer = setInterval(load, refreshMs);
    return () => { active = false; clearInterval(timer); };
  }, [symbol, refreshMs]);

  return state;
}
HOOKENOF

echo "hook dosya ok"
