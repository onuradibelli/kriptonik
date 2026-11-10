'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { getKacTlItems } from '../lib/data';
import { useLiveKurTr } from '../lib/useLiveKurTr';
import { useBinanceTickers } from '../lib/useBinanceTickers';
import { Calculator, ArrowRightLeft, DollarSign, Building, TrendingUp } from 'lucide-react';

/** Canlı USD/TRY kuru — open.er-api.com'dan çekilir (ücretsiz) */
function useLiveUsdTry(): number {
  const [rate, setRate] = useState<number>(0);
  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const res = await fetch('https://open.er-api.com/v6/latest/USD');
        const json = await res.json();
        const tryRate = json?.rates?.TRY;
        if (tryRate && active) setRate(tryRate);
      } catch { /* sessizce statik kal */ }
    };
    load();
    const timer = setInterval(load, 120000);
    return () => { active = false; clearInterval(timer); };
  }, []);
  return rate;
}

export default function KacTlConverter({ initialSlug = '1-dolar-kac-tl' }: { initialSlug?: string }) {
  const liveUsdTry = useLiveUsdTry();
  const kur = useLiveKurTr();
  const items = getKacTlItems();
  const currentItem = items.find((it) => it.slug === initialSlug) || items[0];

  const [selectedSlug, setSelectedSlug] = useState(currentItem.slug);
  const [amount, setAmount] = useState<number>(1);

  const { tickers } = useBinanceTickers();
  const active = items.find((it) => it.slug === selectedSlug) || items[0];

  // Canlı birim fiyat: USD→kur, USDT→btcturk, coin→ticker×USDT/TRY (P0-4: gerçek veri)
  const liveUsd: number | null = (() => {
    if (active.symbol === 'USD') return kur.usdTry;
    return tickers[`${active.symbol}USDT`]?.price ?? null;
  })();
  const liveTry: number | null = (() => {
    if (active.symbol === 'USD') return kur.usdTry;
    if (active.symbol === 'USDT') return kur.usdtTry;
    return liveUsd !== null && kur.usdtTry !== null ? liveUsd * kur.usdtTry : null;
  })();
  const totalTry = liveTry !== null ? amount * liveTry : null;

  return (
    <div className="panel-card p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border)] pb-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#00C087]/15 text-[#00C087] border border-[#00C087]/25">
              <Calculator className="h-4 w-4" />
            </div>
            <h2 className="text-base font-bold text-[var(--foreground)] flex items-center gap-2">
              <span>Canlı Türk Lirası (TL) Hesaplama & Çevirici</span>
              <span className="rounded bg-[#2962FF]/15 text-[#2962FF] px-2 py-0.5 text-[11px] font-mono font-bold">GERÇEK ZAMANLI KUR</span>
            </h2>
          </div>
          <p className="mt-1 text-xs text-[var(--card-muted)]">
            Dolar, Tether, Bitcoin ve altcoinlerin serbest piyasa, TCMB ve kripto borsaları anlık TL karşılıkları.
          </p>
        </div>

        <div className="text-right text-[12px] font-mono text-[var(--card-muted)]">
          <span>Canlı USD/TRY: <strong className="text-[var(--foreground)]">{(liveUsdTry || kur.usdTry) ? ((liveUsdTry || kur.usdTry)).toFixed(2) : '—'} ₺</strong></span>
          <span className="mx-2">•</span>
          <span>USDT/TRY: <strong className="text-[#00C087]">{kur.usdtTry !== null ? kur.usdtTry.toFixed(2) + ' ₺' : '—'}</strong></span>
        </div>
      </div>

      {/* Currency Switcher Quick Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
        {items.map((it) => (
          <button
            key={it.slug}
            onClick={() => setSelectedSlug(it.slug)}
            className={`rounded-lg px-3 py-1.5 text-xs font-mono font-semibold transition-all flex items-center gap-1.5 ${
              selectedSlug === it.slug
                ? 'bg-[#2962FF] text-white shadow-xs'
                : 'bg-[var(--card-subtle)] text-[var(--card-muted)] hover:text-[var(--foreground)] border border-[var(--border)]'
            }`}
          >
            <span>{it.unitAmount} {it.symbol}</span>
            <span className="text-[11px] opacity-75">→ TL</span>
          </button>
        ))}
      </div>

      {/* Interactive Conversion Box */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 rounded-xl border border-[var(--border)] bg-[var(--background)] p-5">
        {/* Input Side */}
        <div className="space-y-2">
          <label className="text-xs font-semibold text-[var(--card-muted)]">Miktar Giriniz ({active.symbol}):</label>
          <div className="flex items-center rounded-lg border border-[var(--border)] bg-[var(--card)] px-3.5 py-2">
            <input
              type="number"
              min="0"
              step="any"
              value={amount}
              onChange={(e) => setAmount(Math.max(0, parseFloat(e.target.value) || 0))}
              className="w-full bg-transparent font-mono text-xl font-bold text-[var(--foreground)] outline-none"
            />
            <span className="font-mono text-xs font-bold text-[var(--foreground)] ml-2">{active.symbol}</span>
          </div>
          <div className="text-[12px] text-[var(--card-muted)]">
            Birim Fiyat: 1 {active.symbol} = {liveTry !== null ? (liveTry > 10 ? liveTry.toLocaleString('tr-TR', { maximumFractionDigits: 2 }) : liveTry.toFixed(4)) : '—'} TL
          </div>
        </div>

        {/* Output Side */}
        <div className="space-y-2">
          <label className="text-xs font-semibold text-[var(--card-muted)]">Toplam Türk Lirası Karşılığı (TRY):</label>
          <div className="flex items-center justify-between rounded-lg border border-[#00C087]/30 bg-[#00C087]/10 px-4 py-2">
            <div className="font-mono text-2xl font-black text-[#00C087]">
              {totalTry !== null ? `${totalTry.toLocaleString('tr-TR', { maximumFractionDigits: 2 })} ₺` : '—'}
            </div>
            <span className="font-mono text-xs font-bold text-[#00C087]">TRY</span>
          </div>
          <div className="text-[12px] text-[var(--card-muted)] flex items-center justify-between">
            <span>Dolar Karşılığı: {liveUsd !== null ? `$${(amount * liveUsd).toLocaleString('tr-TR', { maximumFractionDigits: 2 })}` : '—'}</span>
            <span className="text-[#00C087] font-semibold">Komisyonsuz Canlı Değer</span>
          </div>
        </div>
      </div>

      {/* Kur Primi Bilgisi — gerçek veri */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs font-mono">
        <div className="rounded-lg border border-[var(--border)] bg-[var(--card-subtle)] p-3">
          <div className="text-[12px] text-[var(--card-muted)]">USD/TRY (open.er-api, canlı)</div>
          <div className="mt-1 text-base font-bold text-[var(--foreground)]">
            {kur.usdTry !== null ? `${kur.usdTry.toFixed(2)} ₺` : '—'}
          </div>
        </div>
        <div className="rounded-lg border border-[var(--border)] bg-[var(--card-subtle)] p-3">
          <div className="text-[12px] text-[var(--card-muted)]">USDT/TRY (BtcTürk, canlı)</div>
          <div className="mt-1 text-base font-bold text-[#00C087]">
            {kur.usdtTry !== null ? `${kur.usdtTry.toFixed(2)} ₺` : '—'}
          </div>
        </div>
        <div className="rounded-lg border border-[var(--border)] bg-[var(--card-subtle)] p-3">
          <div className="text-[12px] text-[var(--card-muted)]">Kripto Dolar Primi</div>
          <div className="mt-1 text-base font-bold text-[#2962FF]">
            {kur.usdtPremiumPct !== null ? `${kur.usdtPremiumPct >= 0 ? '+' : ''}${kur.usdtPremiumPct.toFixed(2)}%` : '—'}
          </div>
          <div className="text-[11px] text-[var(--card-muted)] mt-0.5">USDT/TRY − USD/TRY</div>
        </div>
      </div>
    </div>
  );
}
