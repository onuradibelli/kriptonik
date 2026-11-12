'use client';
import type {LiveTicker} from '../context/TickerContext';
import {fundingComparison} from '../lib/funding';
import {formatUsd,formatPercent,formatTry} from '../lib/format';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useLiveDerivatives, normalizePair } from '../lib/useLiveDerivatives';
import { CoinData } from '../lib/types';
import { COINS_CLIENT_DATA as COINS_DATA } from '../lib/coins-client';
import { useLiveKurTr } from '../lib/useLiveKurTr';
import KlinesSparkline from './KlinesSparkline';
import CoinIcon from './CoinIcon';
import { TrendingUp, TrendingDown, ArrowUpRight, Zap, Flame, BarChart3, ShieldCheck } from 'lucide-react';

interface MajorAssetsPulseBarProps {
  tickers: Record<string, LiveTicker>;
}

export default function MajorAssetsPulseBar({ tickers }: MajorAssetsPulseBarProps) {
  const { data: liveDerivs } = useLiveDerivatives(60000);
  const kur = useLiveKurTr();
  const usdtRate: number | null = kur.usdtTry;
  const majorSymbols = ['BTC', 'ETH', 'SOL', 'BNB'];

  // P2-1: Skeleton loading state
  const [isLoading, setIsLoading] = useState(true);

  // Skeleton loading: clear after initial render/tickers available
  useEffect(() => {
    if (Object.keys(tickers).length > 0) {
      setIsLoading(false);
    } else {
      const timer = setTimeout(() => setIsLoading(false), 2000);
      return () => clearTimeout(timer);
    }
  }, [tickers]);

  // Skeleton state
  if (isLoading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="panel-card p-4 sm:p-6 animate-pulse">
            <div className="h-64 bg-[var(--background)] rounded-lg mb-4 animate-pulse" />
            <div className="h-24 bg-[var(--background)] rounded-lg mb-2 animate-pulse" />
            <div className="h-16 bg-[var(--background)] rounded-lg mb-2 animate-pulse" />
            <div className="h-12 bg-[var(--background)] rounded-lg mb-2 animate-pulse" />
            <div className="h-8 bg-[var(--background)] rounded-lg mb-2 animate-pulse" />
          </div>
        ))}
      </div>
    );
  }

  const majorCoins = majorSymbols
    .map((sym) => COINS_DATA.find((c) => c.symbol === sym))
    .filter((c): c is CoinData => c !== undefined);

  return (
    <div className="space-y-3">
      {/* Section Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#2962FF]/15 text-[#2962FF] font-bold">
            ◈
          </span>
          <h2 className="text-base sm:text-lg font-black text-[var(--foreground)] tracking-tight">
            Piyasa Nabzı — Lider Kripto Varlıklar
          </h2>
          <span className="rounded bg-[#00E699]/15 text-[#00E699] px-2 py-0.5 text-xs font-mono font-bold flex items-center gap-1">
            <span className="h-1.5 w-1.5 rounded-full bg-[#00E699] pulse-bull" />
            CANLI AKIŞ
          </span>
        </div>
        <span className="hidden sm:inline-block text-xs font-mono text-[var(--card-muted)]">
          {usdtRate !== null ? `1 USDT = ₺${usdtRate.toFixed(2)}` : '1 USDT = ₺—'}
        </span>
      </div>

      {/* 4 Primary Major Asset Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {majorCoins.map((coin) => {
          const liveTick = tickers[coin.binanceSymbol];
          const price = liveTick?.price ?? 0;
          const change = liveTick?.change24h !== undefined ? liveTick.change24h : 0;
          const flash = liveTick?.flashDirection;
          const isPos = change >= 0;
          const tryPrice = usdtRate !== null ? price * usdtRate : null;

          // High / Low 24h
          const high24 = (liveTick as any)?.high24h ?? 0;
          const low24 = (liveTick as any)?.low24h ?? 0;
          const rangePct = high24>low24?Math.min(100, Math.max(0, ((price - low24) / (high24 - low24)) * 100)):0;

          return (
            <Link
              key={coin.symbol}
              href={`/kripto/${coin.slug}/`}
              className={`panel-card p-3 transition-all duration-200 hover:-translate-y-1 block relative overflow-hidden group border ${
                flash === 'UP'
                  ? 'border-[#00E699]/70 shadow-[0_0_20px_rgba(0,230,153,0.2)]'
                  : flash === 'DOWN'
                  ? 'border-[#FF3B56]/70 shadow-[0_0_20px_rgba(255,59,86,0.2)]'
                  : 'border-[var(--border)] hover:border-[#2962FF]/50'
              }`}
            >
              {/* Header: Name, Symbol, Rank & Direct Arrow */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <CoinIcon
                    symbol={coin.symbol}
                    name={coin.name}
                    imageUrl={coin.imageUrl}
                    size={36}
                    className="border border-[var(--border)] group-hover:scale-105 transition-transform shadow-2xs"
                  />
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-sm sm:text-base text-[var(--foreground)] group-hover:text-[#2962FF] transition-colors">
                        {coin.name}
                      </span>
                      <span className="text-xs font-mono font-bold text-[var(--card-muted)]">
                        {coin.symbol}
                      </span>
                    </div>
                    <span className="text-[12px] font-mono text-[var(--card-muted)]">
                      Sıralama: #{coin.marketCapRank}
                    </span>
                  </div>
                </div>

                <div className={`flex items-center gap-1 rounded-xl px-2.5 py-1 font-mono text-xs font-bold ${
                  isPos ? 'bg-[#00E699]/15 text-[#00E699]' : 'bg-[#FF3B56]/15 text-[#FF3B56]'
                }`}>
                  {isPos ? <TrendingUp className="h-3.5 w-3.5" /> : <TrendingDown className="h-3.5 w-3.5" />}
                  <span>{liveTick?formatPercent(change):'—'}</span>
                </div>
              </div>

              {/* Price Row: USD & TRY */}
              <div className="mt-4 flex items-baseline justify-between">
                <div>
                  <div className={`font-mono text-2xl font-black transition-colors rounded px-1 -ml-1 ${
                    flash === 'UP' ? 'tick-flash-up text-[#00E699]' : flash === 'DOWN' ? 'tick-flash-down text-[#FF3B56]' : 'text-[var(--foreground)]'
                  }`}>
                    {formatUsd(price)}
                  </div>
                  <div className="font-mono text-xs font-semibold text-[var(--card-muted)] mt-0.5">
                    {tryPrice !== null ? `₺${tryPrice > 10 ? tryPrice.toLocaleString('tr-TR', { maximumFractionDigits: 0 }) : tryPrice.toFixed(2)}` : '₺—'}
                  </div>
                </div>

                {/* Mini Sparkline Chart */}
                <div className="w-20 h-9 shrink-0">
                  <KlinesSparkline
                    symbol={coin.binanceSymbol}
                    change24h={change}
                    width={80}
                    height={36}
                  />
                </div>
              </div>

              {/* 24h High / Low Range Slider */}
              <div className="mt-3.5 space-y-1">
                <div className="flex items-center justify-between text-[12px] font-mono text-[var(--card-muted)]">
                  <span>En Düşük: {formatUsd(low24)}</span>
                  <span>En Yüksek: {formatUsd(high24)}</span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-[var(--background)] overflow-hidden">
                  <div
                    style={{ width: `${rangePct}%` }}
                    className={`h-full transition-all duration-300 ${isPos ? 'bg-gradient-to-r from-[#2962FF] to-[#00E699]' : 'bg-gradient-to-r from-[#2962FF] to-[#FF3B56]'}`}
                  />
                </div>
              </div>

              {/* Bottom Quick KPI Pills */}
              <div className="mt-3.5 pt-3 border-t border-[var(--border)] flex items-center justify-between text-xs font-mono">
                <div className="text-[var(--card-muted)]">
                  {(() => {
                    const q=fundingComparison(liveDerivs[normalizePair(coin.binanceSymbol)]).quotes.find(q=>q.rate!==null);
                    const fr=q?.raw;
                    if (fr === null || fr === undefined) return <><span>Fonlama: </span><strong className="text-[var(--card-muted)]">—</strong></>;
                    return <><span>{q?.name} · {q?.hours}s: </span><strong className={fr >= 0 ? 'text-[#00E699]' : 'text-[#FF3B56]'}>{(fr * 100).toFixed(3)}%</strong></>;
                  })()}
                </div>
                <div className="flex items-center gap-1 text-[#2962FF] font-bold group-hover:underline">
                  <span>Terminal</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
