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

export interface LiveDerivativesState {
  data: Record<string, LiveDerivativeItem>;
  isLive: boolean;
  updatedAt: string | null;
}

const cache: { data: Record<string, LiveDerivativeItem>; isLive: boolean; updatedAt: string | null; fetchedAt: number } = {
  data: {},
  isLive: false,
  updatedAt: null,
  fetchedAt: 0,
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
}

/**
 * Canlı türev verileri (gerçek fonlama + OI). Worker /api/derivatives üzerinden,
 * 120 sn edge cache ile gelir. Başarısız olursa isLive=false kalır — arayüz
 * model tahminine (MODEL rozetli) döner.
 */
export function useLiveDerivatives(refreshMs: number = 120000): LiveDerivativesState {
  const [state, setState] = useState<LiveDerivativesState>({ data: cache.data, isLive: cache.isLive, updatedAt: cache.updatedAt });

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
        if (active) setState({ data: cache.data, isLive: cache.isLive, updatedAt: cache.updatedAt });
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