'use client';

import { useEffect, useState } from 'react';

export interface LiveDerivativeItem {
  funding: {
    binance: number | null;
    bybit: number | null;
    okx: number | null;
  };
  openInterestUsd: number | null;
  binanceMarkPrice: number | null;
  nextFundingTime: number | null;
}

export interface LiquidationBucket {
  longUsd: number;
  shortUsd: number;
  count: number;
  lastTs: number | null;
}

export interface LiveDerivativesState {
  data: Record<string, LiveDerivativeItem>;
  isLive: boolean;
  updatedAt: string | null;
  liquidations: Record<string, LiquidationBucket> | null;
  liquidationSource: string | null;
}

const cache: {
  data: Record<string, LiveDerivativeItem>;
  isLive: boolean;
  updatedAt: string | null;
  fetchedAt: number;
  liquidations: Record<string, LiquidationBucket> | null;
  liquidationSource: string | null;
} = {
  data: {},
  isLive: false,
  updatedAt: null,
  fetchedAt: 0,
  liquidations: null,
  liquidationSource: null,
};

let inflight: Promise<void> | null = null;

async function fetchAll(): Promise<void> {
  const res = await fetch('/api/derivatives', { headers: { Accept: 'application/json' } });
  if (!res.ok) throw new Error(`derivatives HTTP ${res.status}`);
  const json = await res.json();
  if (!json?.ok || typeof json.items !== 'object') throw new Error('invalid derivatives payload');
  cache.data = json.items;
  cache.isLive = true;
  cache.updatedAt = json.updatedAt ?? null;
  cache.fetchedAt = Date.now();
  cache.liquidations = json.liquidations ?? null;
  cache.liquidationSource = json.liquidationSource ?? null;
}

/**
 * Canlı türev verileri (gerçek fonlama + OI). Worker /api/derivatives üzerinden,
 * 120 sn edge cache ile gelir. Başarısız olursa isLive=false kalır — arayüz
 * model tahminine (MODEL rozetli) döner.
 */
export function useLiveDerivatives(refreshMs: number = 120000): LiveDerivativesState {
  const [state, setState] = useState<LiveDerivativesState>({
    data: cache.data,
    isLive: cache.isLive,
    updatedAt: cache.updatedAt,
    liquidations: cache.liquidations,
    liquidationSource: cache.liquidationSource,
  });

  useEffect(() => {
    let active = true;

    const load = async () => {
      if (Date.now() - cache.fetchedAt < 30000 && inflight) {
        // taze cache var, bekleyen isteği bekleme
        return;
      }
      if (!inflight) {
        inflight = fetchAll().finally(() => {
          inflight = null;
        });
      }
      try {
        await inflight;
        if (active)
          setState({
            data: cache.data,
            isLive: cache.isLive,
            updatedAt: cache.updatedAt,
            liquidations: cache.liquidations,
            liquidationSource: cache.liquidationSource,
          });
      } catch {
        // sessizce model veride kal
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

/** coin.binanceSymbol bazen çift sonekli/eksik olabilir; gerçek borsa çiftine normalize et. */
export function normalizePair(binanceSymbol: string): string {
  const s = (binanceSymbol || '').toUpperCase();
  if (!s) return '';
  return s.endsWith('USDT') ? s : `${s}USDT`;
}