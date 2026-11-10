'use client';

import { useEffect, useRef, useState } from 'react';

export interface MultiExchangeLiquidationTotals {
  binance: { longUsd: number; shortUsd: number; connected: boolean };
  bybit: { longUsd: number; shortUsd: number; connected: boolean };
  /** Toplam (iki borsa birleşik) */
  totalLongUsd: number;
  totalShortUsd: number;
  totalCount: number;
  /** Veri penceresi (dk) */
  windowMinutes: number;
}

interface LiqEvent {
  ts: number;
  usd: number;
  side: 'long' | 'short';
  exchange: 'binance' | 'bybit';
}

/** Takip edilecek Bybit sembolleri (top 20 likit) */
const BYBIT_SYMBOLS = [
  'BTCUSDT', 'ETHUSDT', 'SOLUSDT', 'XRPUSDT', 'DOGEUSDT', 'BNBUSDT', 'ADAUSDT',
  'LINKUSDT', 'LTCUSDT', 'AVAXUSDT', 'TRXUSDT', 'DOTUSDT', 'SUIUSDT',
  'PEPEUSDT', 'SHIBUSDT', 'XLMUSDT', 'BCHUSDT', 'NEARUSDT', 'APTUSDT', 'TONUSDT',
];

/**
 * Çoklu borsa gerçek zamanlı likidasyon akışı.
 * Binance: !forceOrder@arr (tüm semboller, tek WS)
 * Bybit: allLiquidation.{symbol} (top 20 sembol, tek WS — çoklu subscribe)
 * Her ikisi de GERÇEK borsa verisidir. 30 dk kayan pencere içinde toplanır.
 */
export function useMultiExchangeLiquidationStream(windowMinutes = 30): MultiExchangeLiquidationTotals {
  const [totals, setTotals] = useState<MultiExchangeLiquidationTotals>({
    binance: { longUsd: 0, shortUsd: 0, connected: false },
    bybit: { longUsd: 0, shortUsd: 0, connected: false },
    totalLongUsd: 0,
    totalShortUsd: 0,
    totalCount: 0,
    windowMinutes,
  });

  const eventsRef = useRef<LiqEvent[]>([]);
  const binanceWsRef = useRef<WebSocket | null>(null);
  const bybitWsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    let disposed = false;
    let binanceReconnect: ReturnType<typeof setTimeout> | null = null;
    let bybitReconnect: ReturnType<typeof setTimeout> | null = null;

    const recalc = () => {
      const cutoff = Date.now() - windowMinutes * 60_000;
      eventsRef.current = eventsRef.current.filter((e) => e.ts >= cutoff);
      let bLong = 0, bShort = 0, byLong = 0, byShort = 0, totalCount = 0;
      let bConnected = false, byConnected = false;
      for (const e of eventsRef.current) {
        if (e.exchange === 'binance') {
          if (e.side === 'long') bLong += e.usd; else bShort += e.usd;
          bConnected = true;
        } else {
          if (e.side === 'long') byLong += e.usd; else byShort += e.usd;
          byConnected = true;
        }
        totalCount++;
      }
      if (!disposed) {
        setTotals({
          binance: { longUsd: bLong, shortUsd: bShort, connected: bConnected },
          bybit: { longUsd: byLong, shortUsd: byShort, connected: byConnected },
          totalLongUsd: bLong + byLong,
          totalShortUsd: bShort + byShort,
          totalCount,
          windowMinutes,
        });
      }
    };

    // ---- Binance !forceOrder@arr ----
    const connectBinance = () => {
      if (disposed) return;
      try {
        const ws = new WebSocket('wss://fstream.binance.com/ws/!forceOrder@arr');
        binanceWsRef.current = ws;
        ws.onmessage = (event) => {
          try {
            const msg = JSON.parse(event.data);
            const orders = Array.isArray(msg) ? msg : [msg];
            for (const item of orders) {
              const o = item?.o;
              if (!o?.s || !o?.q || !o?.p) continue;
              const qty = parseFloat(o.q);
              const price = parseFloat(o.p);
              if (!Number.isFinite(qty) || !Number.isFinite(price)) continue;
              const side: 'long' | 'short' = o.S === 'SELL' ? 'long' : 'short';
              eventsRef.current.push({ ts: o.T || Date.now(), usd: qty * price, side, exchange: 'binance' });
            }
            recalc();
          } catch { /* yoksay */ }
        };
        ws.onclose = () => {
          if (disposed) return;
          binanceReconnect = setTimeout(connectBinance, 5000);
        };
        ws.onerror = () => { try { ws.close(); } catch { /* yoksay */ } };
      } catch {
        binanceReconnect = setTimeout(connectBinance, 5000);
      }
    };

    // ---- Bybit allLiquidation.{symbol} (çoklu subscribe) ----
    const connectBybit = () => {
      if (disposed) return;
      try {
        const ws = new WebSocket('wss://stream.bybit.com/v5/public/linear');
        bybitWsRef.current = ws;
        ws.onopen = () => {
          // Top 20 sembolleri tek WS üzerinden subscribe et
          const args = BYBIT_SYMBOLS.map((s) => `allLiquidation.${s}`);
          ws.send(JSON.stringify({ op: 'subscribe', args }));
        };
        ws.onmessage = (event) => {
          try {
            const msg = JSON.parse(event.data);
            if (!msg.data || !Array.isArray(msg.data)) return;
            for (const item of msg.data) {
              const sz = parseFloat(item.v);
              const px = parseFloat(item.p);
              if (!Number.isFinite(sz) || !Number.isFinite(px)) continue;
              // S = likidasyon emir yönü; side = likide olan pozisyon yönü
              // side: "Buy" = short pozisyon likide oldu; "Sell" = long pozisyon likide oldu
              const side: 'long' | 'short' = item.side === 'Sell' ? 'long' : 'short';
              eventsRef.current.push({
                ts: item.T || Date.now(),
                usd: sz * px,
                side,
                exchange: 'bybit',
              });
            }
            recalc();
          } catch { /* yoksay */ }
        };
        ws.onclose = () => {
          if (disposed) return;
          bybitReconnect = setTimeout(connectBybit, 5000);
        };
        ws.onerror = () => { try { ws.close(); } catch { /* yoksay */ } };
      } catch {
        bybitReconnect = setTimeout(connectBybit, 5000);
      }
    };

    connectBinance();
    connectBybit();

    const pruneTimer = setInterval(recalc, 60_000);

    // Crowdsourced reporting: toplanan likidasyon eventlerini sunucuya gönder
    // (D1'e yazılır → /api/likidasyon-durumu 24s gerçek toplam için kullanılır)
    const reportTimer = setInterval(async () => {
      const events = eventsRef.current.filter((e) => e.ts > Date.now() - 5 * 60_000);
      if (events.length === 0) return;
      const batch = events.map((e) => ({
        ts: e.ts, symbol: e.exchange === 'binance' ? 'BINANCE' : 'BYBIT', side: e.side, usd: Math.round(e.usd),
      }));
      try {
        await fetch('/api/liquidation-report', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ events: batch }),
        });
      } catch { /* sessizce geç */ }
    }, 120_000);

    return () => {
      disposed = true;
      if (binanceReconnect) clearTimeout(binanceReconnect);
      if (bybitReconnect) clearTimeout(bybitReconnect);
      clearInterval(pruneTimer);
      clearInterval(reportTimer);
      try { binanceWsRef.current?.close(); } catch { /* yoksay */ }
      try { bybitWsRef.current?.close(); } catch { /* yoksay */ }
    };
  }, [windowMinutes]);

  return totals;
}