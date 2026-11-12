'use client';

import { useEffect, useState } from 'react';

/**
 * Shared Binance klines fetcher with module-level cache + in-flight dedupe.
 * Used by real RSI computation and real sparklines (replaces synthetic data).
 */
const cache = new Map<string, {closes:number[]; at:number}>();
const inflight = new Map<string, Promise<number[]>>();

async function fetchCloses(symbol: string, limit: number): Promise<number[]> {
  const key = `${symbol}:${limit}`;
  const cached = cache.get(key);
  if (cached && Date.now()-cached.at < 60000) return cached.closes;

  const pending = inflight.get(key);
  if (pending) return pending;

  const promise = fetch(`/api/klines?symbol=${encodeURIComponent(symbol)}&limit=${limit}`, { cache:'no-store',headers:{Accept:'application/json'},signal:AbortSignal.timeout(15000) })
    .then(async(res)=>{if(!res.ok)throw new Error('Mum kaynağı erişilemiyor');const j=await res.json();if(!Array.isArray(j.closes)||j.closes.length<2||j.closes.some((v:unknown)=>typeof v!=='number'||!Number.isFinite(v)||v<=0))throw new Error('Geçersiz mum verisi');cache.set(key,{closes:j.closes,at:Date.now()});return j.closes as number[];})
    .finally(() => {
      inflight.delete(key);
    });

  inflight.set(key, promise);
  return promise;
}

export function useKlines(symbol?: string, limit = 100) {
  const [closes, setCloses] = useState<number[] | undefined>(() =>
    symbol ? cache.get(`${symbol}:${limit}`)?.closes : undefined
  );
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!symbol) {setCloses(undefined);return;}
    let active = true;
    setCloses(undefined);
    const load=()=>{setFailed(false);
    fetchCloses(symbol, limit)
      .then((c) => {
        if (active) setCloses(c);
      })
      .catch(() => {
        if (active) {setFailed(true);setCloses(undefined);}
      });};
    load();const timer=setInterval(load,60000);
    return () => {
      active = false;clearInterval(timer);
    };
  }, [symbol, limit]);

  return { closes, failed };
}

/**
 * Wilder RSI (smoothed average method) over hourly closes.
 * Returns undefined when there is not enough data.
 */
export function computeRsi(closes: number[] | undefined, period = 14): number | undefined {
  if (!closes || closes.length < period + 1) return undefined;

  let gainSum = 0;
  let lossSum = 0;
  for (let i = 1; i <= period; i++) {
    const diff = closes[i] - closes[i - 1];
    if (diff >= 0) gainSum += diff;
    else lossSum -= diff;
  }
  let avgGain = gainSum / period;
  let avgLoss = lossSum / period;

  for (let i = period + 1; i < closes.length; i++) {
    const diff = closes[i] - closes[i - 1];
    avgGain = (avgGain * (period - 1) + Math.max(diff, 0)) / period;
    avgLoss = (avgLoss * (period - 1) + Math.max(-diff, 0)) / period;
  }

  if (avgLoss === 0) return avgGain === 0 ? 50 : 100;
  const rs = avgGain / avgLoss;
  return 100 - 100 / (1 + rs);
}

export interface RsiZone {
  label: string;
  colorClass: string;
}

/**
 * Informational RSI zone labels — deliberately NOT buy/sell signals.
 */
export function getRsiZone(rsi: number): RsiZone {
  if (rsi >= 70) return { label: 'Aşırı Alış Bölgesi', colorClass: 'text-[#FF8A00] bg-[#FF8A00]/10 border-[#FF8A00]/30' };
  if (rsi >= 55) return { label: 'Güçlü Momentum Bölgesi', colorClass: 'text-[#00E699] bg-[#00E699]/10 border-[#00E699]/30' };
  if (rsi >= 45) return { label: 'Nötr Bölge', colorClass: 'text-amber-400 bg-amber-400/10 border-amber-400/30' };
  if (rsi >= 30) return { label: 'Zayıf Momentum Bölgesi', colorClass: 'text-[#FF8A00] bg-[#FF8A00]/10 border-[#FF8A00]/30' };
  return { label: 'Aşırı Satış Bölgesi', colorClass: 'text-[#FF3B56] bg-[#FF3B56]/10 border-[#FF3B56]/30' };
}