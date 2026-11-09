'use client';

import { useEffect, useState } from 'react';

export interface EtfOverviewItem {
  symbol: string;
  etfCount: number;
  date: string | null;
  netInflow1d: number;
  netInflow30d: number;
  cumNetInflowUsd: number;
  netAssetsUsd: number;
  valueTradedUsd: number;
}

export interface EtfOverviewState {
  items: EtfOverviewItem[];
  isLive: boolean;
  updatedAt: string | null;
}

const cache: { data: EtfOverviewState | null; fetchedAt: number } = { data: null, fetchedAt: 0 };

const ASSET_NAMES: Record<string, string> = {
  BTC: 'Bitcoin', ETH: 'Ethereum', XRP: 'XRP', SOL: 'Solana',
  LTC: 'Litecoin', HBAR: 'Hedera', DOGE: 'Dogecoin', LINK: 'Chainlink',
  AVAX: 'Avalanche', DOT: 'Polkadot',
};

/** SoSoValue gerçek ETF genel görünüm verisi — tüm semboller, 1s/30s/cum/net assets. */
export function useEtfOverview(refreshMs = 300000): EtfOverviewState {
  const [state, setState] = useState<EtfOverviewState>(
    cache.data || { items: [], isLive: false, updatedAt: null }
  );

  useEffect(() => {
    let active = true;
    const load = async () => {
      if (Date.now() - cache.fetchedAt < 120000) return;
      cache.fetchedAt = Date.now();
      try {
        const res = await fetch('/api/etf-overview', { headers: { Accept: 'application/json' } });
        if (!res.ok) return;
        const json = await res.json();
        if (!json.items || !Array.isArray(json.items)) return;
        const data: EtfOverviewState = {
          items: json.items,
          isLive: json.source === 'sosovalue-live',
          updatedAt: json.updatedAt ?? null,
        };
        cache.data = data;
        if (active) setState(data);
      } catch { /* sessizce önceki duruma dön */ }
    };
    load();
    const timer = setInterval(load, refreshMs);
    return () => { active = false; clearInterval(timer); };
  }, [refreshMs]);

  return state;
}

export { ASSET_NAMES };