'use client';

import { useRealLiquidation24h, type RealLiq24h } from './useRealLiquidation24h';
import { useMultiExchangeLiquidationStream, type MultiExchangeLiquidationTotals } from './useMultiExchangeLiquidationStream';

export interface LiquidationUnified {
  /** D1 tabanlı gerçek 24 saatlik toplam (OKX cron + tarayıcı katkısı) — iki sayfada da aynı */
  real24: RealLiq24h;
  /** Oturum içi WS akışı (Binance + Bybit + OKX + dYdX) — kayan pencere */
  live: MultiExchangeLiquidationTotals;
  /** Gösterim: önce gerçek 24s; yoksa canlı oturum akışı; yoksa null */
  display: {
    totalUsd: number | null;
    longUsd: number | null;
    shortUsd: number | null;
    count: number | null;
    longPct: number | null;
    /** 'real24' | 'live' | 'none' */
    mode: 'real24' | 'live' | 'none';
    updatedAt: string | null;
  };
}

/**
 * TEK KAYNAK kuralı: Anasayfadaki likidasyon kartı ve /likidasyon/ sayfası
 * aynı veri zincirini kullanır — D1 24 saatlik gerçek toplam (OKX cron kayıtları +
 * tarayıcı katkısı) birincil; o yoksa canlı WS oturum akışı yedek gösterim.
 * Böylece iki sayfa her zaman eşzamanlı görünür.
 */
export function useLiquidationUnified(): LiquidationUnified {
  const real24 = useRealLiquidation24h(120000);
  const live = useMultiExchangeLiquidationStream();

  const realTotal = real24.hasData
    ? real24.total.longUsd + real24.total.shortUsd
    : null;
  const liveTotal = live.totalLongUsd + live.totalShortUsd;

  if (realTotal !== null && realTotal > 0) {
    const denom = realTotal;
    return {
      real24,
      live,
      display: {
        totalUsd: realTotal,
        longUsd: real24.total.longUsd,
        shortUsd: real24.total.shortUsd,
        count: real24.total.count,
        longPct: denom > 0 ? (real24.total.longUsd / denom) * 100 : null,
        mode: 'real24',
        updatedAt: real24.updatedAt,
      },
    };
  }

  if (liveTotal > 0) {
    return {
      real24,
      live,
      display: {
        totalUsd: liveTotal,
        longUsd: live.totalLongUsd,
        shortUsd: live.totalShortUsd,
        count: live.totalCount,
        longPct: liveTotal > 0 ? (live.totalLongUsd / liveTotal) * 100 : null,
        mode: 'live',
        updatedAt: null,
      },
    };
  }

  return {
    real24,
    live,
    display: { totalUsd: null, longUsd: null, shortUsd: null, count: null, longPct: null, mode: 'none', updatedAt: null },
  };
}
