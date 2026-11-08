'use client';

import { useEffect, useRef, useState } from 'react';

export interface LiveLiquidationTotals {
  longUsd: number;
  shortUsd: number;
  count: number;
  lastTs: number | null;
  connected: boolean;
  /** Verinin canlı akış penceresi (dk) */
  windowMinutes: number;
}

interface LiquidationEvent {
  ts: number;
  usd: number;
  side: 'long' | 'short';
}

/**
 * Binance gerçek zamanlı zorunlu tasfiye akışı (!forceOrder@arr).
 * GERÇEK veri: her event, borsada zorla kapatılan gerçek bir pozisyondur.
 * 30 dakikalık kayan pencerede long/short toplamlarını USD cinsinden sayar.
 */
export function useBinanceLiquidationStream(windowMinutes = 30): LiveLiquidationTotals {
  const [totals, setTotals] = useState<LiveLiquidationTotals>({
    longUsd: 0,
    shortUsd: 0,
    count: 0,
    lastTs: null,
    connected: false,
    windowMinutes,
  });

  const eventsRef = useRef<LiquidationEvent[]>([]);
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    let disposed = false;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

    const recalc = () => {
      const cutoff = Date.now() - windowMinutes * 60_000;
      eventsRef.current = eventsRef.current.filter((e) => e.ts >= cutoff);
      let longUsd = 0;
      let shortUsd = 0;
      for (const e of eventsRef.current) {
        if (e.side === 'long') longUsd += e.usd;
        else shortUsd += e.usd;
      }
      const last = eventsRef.current[eventsRef.current.length - 1];
      if (!disposed) {
        setTotals({
          longUsd,
          shortUsd,
          count: eventsRef.current.length,
          lastTs: last ? last.ts : null,
          connected: true,
          windowMinutes,
        });
      }
    };

    const connect = () => {
      if (disposed) return;
      try {
        const ws = new WebSocket('wss://fstream.binance.com/ws/!forceOrder@arr');
        wsRef.current = ws;

        ws.onopen = () => {
          if (!disposed) setTotals((prev) => ({ ...prev, connected: true }));
        };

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
              // Force order SELL = long pozisyon likide oldu; BUY = short pozisyon likide oldu
              const side: 'long' | 'short' = o.S === 'SELL' ? 'long' : 'short';
              eventsRef.current.push({
                ts: o.T || Date.now(),
                usd: qty * price,
                side,
              });
            }
            recalc();
          } catch {
            // JSON hatası — yoksay
          }
        };

        ws.onclose = () => {
          if (disposed) return;
          setTotals((prev) => ({ ...prev, connected: false }));
          reconnectTimer = setTimeout(connect, 5000);
        };

        ws.onerror = () => {
          try { ws.close(); } catch { /* yoksay */ }
        };
      } catch {
        reconnectTimer = setTimeout(connect, 5000);
      }
    };

    connect();

    // pencere kayması: her 60 sn'de bir yeniden hesapla (eski eventler düşer)
    const pruneTimer = setInterval(recalc, 60_000);

    return () => {
      disposed = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      clearInterval(pruneTimer);
      try { wsRef.current?.close(); } catch { /* yoksay */ }
    };
  }, [windowMinutes]);

  return totals;
}