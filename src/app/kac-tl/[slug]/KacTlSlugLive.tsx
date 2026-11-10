'use client';

import React from 'react';
import { useBinanceTickers } from '../../../lib/useBinanceTickers';
import { useLiveKurTr } from '../../../lib/useLiveKurTr';

/** [slug] sayfası canlı fiyat bloğu — statik fiyat yok (P0-4) */
export default function KacTlSlugLive({ symbol, tiers }: { symbol: string; tiers: number[] }) {
  const { tickers } = useBinanceTickers();
  const kur = useLiveKurTr();

  const liveUsd: number | null = symbol === 'USD' ? kur.usdTry : tickers[`${symbol}USDT`]?.price ?? null;
  const liveTry: number | null = symbol === 'USD' ? kur.usdTry : symbol === 'USDT' ? kur.usdtTry : liveUsd !== null && kur.usdtTry !== null ? liveUsd * kur.usdtTry : null;
  const ch: number | null = tickers[`${symbol}USDT`]?.change24h ?? null;

  const fmt = (v: number) => (v >= 10 ? v.toLocaleString('tr-TR', { maximumFractionDigits: 2 }) : v.toFixed(4));

  return (
    <div className="space-y-4">
      <div className="text-right font-mono">
        <div className="text-2xl font-black text-[#00C087]">
          {liveTry !== null ? `${fmt(liveTry)} ₺` : <span className="text-[var(--card-muted)] animate-pulse">yükleniyor…</span>}
        </div>
        <div className={`text-xs font-semibold ${ch === null ? 'text-[var(--card-muted)]' : ch >= 0 ? 'text-[#00C087]' : 'text-[#F6465D]'}`}>
          {ch !== null ? `${ch >= 0 ? '+' : ''}${ch.toFixed(2)}% (Son 24s)` : 'canlı veri'}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm font-mono">
          <thead>
            <tr className="border-b border-[var(--border)] text-[var(--card-muted)] text-xs">
              <th scope="col" className="py-2.5 px-3.5 text-left">Miktar ({symbol})</th>
              <th scope="col" className="py-2.5 px-3.5 text-left">Türk Lirası (TRY)</th>
              <th scope="col" className="py-2.5 px-3.5 text-right">Dolar Değeri (USD)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)] bg-[var(--card)]">
            {tiers.map((amt) => (
              <tr key={amt} className="hover:bg-[var(--hover-bg)] transition-colors">
                <td className="py-2.5 px-3.5 font-bold text-[var(--foreground)]">{amt} {symbol}</td>
                <td className="py-2.5 px-3.5 font-bold text-[#00C087]">
                  {liveTry !== null ? `${fmt(amt * liveTry)} ₺` : '—'}
                </td>
                <td className="py-2.5 px-3.5 text-right text-[var(--card-muted)]">
                  {liveUsd !== null ? `$${(amt * liveUsd) > 10 ? (amt * liveUsd).toLocaleString('tr-TR', { maximumFractionDigits: 2 }) : (amt * liveUsd).toFixed(4)}` : '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/** Hero fiyat + 24s değişim (tablosuz) */
export function KacTlSlugLiveHero({ symbol }: { symbol: string }) {
  const { tickers } = useBinanceTickers();
  const kur = useLiveKurTr();

  const liveUsd: number | null = symbol === 'USD' ? kur.usdTry : tickers[`${symbol}USDT`]?.price ?? null;
  const liveTry: number | null = symbol === 'USD' ? kur.usdTry : symbol === 'USDT' ? kur.usdtTry : liveUsd !== null && kur.usdtTry !== null ? liveUsd * kur.usdtTry : null;
  const ch: number | null = tickers[`${symbol}USDT`]?.change24h ?? null;
  const fmt = (v: number) => (v >= 10 ? v.toLocaleString('tr-TR', { maximumFractionDigits: 2 }) : v.toFixed(4));

  return (
    <div className="text-right font-mono">
      <div className="text-2xl font-black text-[#00C087]">
        {liveTry !== null ? `${fmt(liveTry)} ₺` : <span className="text-[var(--card-muted)] animate-pulse">yükleniyor…</span>}
      </div>
      <div className={`text-xs font-semibold ${ch === null ? 'text-[var(--card-muted)]' : ch >= 0 ? 'text-[#00C087]' : 'text-[#F6465D]'}`}>
        {ch !== null ? `${ch >= 0 ? '+' : ''}${ch.toFixed(2)}% (Son 24s)` : 'canlı veri'}
      </div>
    </div>
  );
}
