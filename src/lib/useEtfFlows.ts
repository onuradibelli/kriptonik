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
const cache: Map<string, { data: EtfFlowState; fetchedAt: number }> = new Map();
/** SoSoValue gerçek ETF günlük net akış verisi (BTC/ETH/SOL vb). */
export function useEtfFlows(symbol = 'BTC', refreshMs = 300000): EtfFlowState {
  const cached = cache.get(symbol);
  const [state, setState] = useState<EtfFlowState>(
    cached?.data || { items: [], total: { netInflow: 0, valueTraded: 0 }, isLive: false, updatedAt: null }
  );
  useEffect(() => {
    let active = true;
    const load = async () => {
      const c = cache.get(symbol);
      if (c && Date.now() - c.fetchedAt < 60000) return;
      if (c) c.fetchedAt = Date.now();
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
        cache.set(symbol, { data, fetchedAt: Date.now() });
        if (active) setState(data);
      } catch { /* sessiz — '—' gösterilir */ }
    };
    load();
    const timer = setInterval(load, refreshMs);
    return () => { active = false; clearInterval(timer); };
  }, [symbol, refreshMs]);
  return state;
}
