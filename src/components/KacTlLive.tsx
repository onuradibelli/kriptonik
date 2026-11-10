'use client';

import React from 'react';
import { useBinanceTickers } from '../lib/useBinanceTickers';
import { useLiveKurTr } from '../lib/useLiveKurTr';

/** Gerçek TL/USD fiyatlar — Binance WS + BtcTürk (P0-4: statik fiyat yok) */
export function KacTlLivePrices({ symbol }: { symbol: string }) {
  const { tickers } = useBinanceTickers();
  const kur = useLiveKurTr();

  let usd: number | null = null;
  let try_ : number | null = null;

  if (symbol === 'USD') {
    try_ = kur.usdTry;
  } else if (symbol === 'USDT') {
    try_ = kur.usdtTry;
  } else {
    usd = tickers[`${symbol}USDT`]?.price ?? null;
    try_ = usd !== null && kur.usdtTry !== null ? usd * kur.usdtTry : null;
  }

  return (
    <>
      <div className="mt-3 font-mono text-lg font-black text-[var(--foreground)]">
        {try_ !== null
          ? `${try_ >= 10 ? try_.toLocaleString('tr-TR', { maximumFractionDigits: 2 }) : try_.toFixed(4)} ₺`
          : <span className="text-[var(--card-muted)] animate-pulse">yükleniyor…</span>}
      </div>
      <div className="mt-1 text-[12px] font-mono text-[var(--card-muted)]">
        {usd !== null ? `$${usd.toLocaleString('tr-TR')} USD` : symbol === 'USD' || symbol === 'USDT' ? 'canlı API' : '—'}
      </div>
    </>
  );
}

export function KacTlLiveChange({ symbol }: { symbol: string }) {
  const { tickers } = useBinanceTickers();
  const kur = useLiveKurTr();

  let ch: number | null = null;
  if (symbol === 'USD') ch = null;
  else if (symbol === 'USDT') ch = kur.usdtTry !== null ? null : null;
  else {
    const t = tickers[`${symbol}USDT`];
    ch = t?.change24h != null ? t.change24h : null;
  }

  if (ch === null) return <span className="font-mono text-xs text-[var(--card-muted)]">canlı</span>;
  return (
    <span className={`font-mono text-xs font-bold ${ch >= 0 ? 'text-[#00C087]' : 'text-[#F6465D]'}`}>
      {ch >= 0 ? '+' : ''}{ch.toFixed(2)}%
    </span>
  );
}
