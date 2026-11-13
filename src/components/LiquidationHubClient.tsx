'use client';
import {useTickers} from '../context/TickerContext';
import {formatLargeUsd,formatUsd} from '../lib/format';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { CoinData } from '../lib/types';
import { COINS_CLIENT_DATA as COINS_DATA } from '../lib/coins-client';
import LiquidationHeatmap from './LiquidationHeatmap';
import LiquidationTreemap from './LiquidationTreemap';
import LiveLiquidationFeed from './LiveLiquidationFeed';
import { Flame, ArrowRight, Search, Layers, HelpCircle, ArrowUpRight } from 'lucide-react';
import { normalizePair } from '../lib/useLiveDerivatives';
import { useLiquidationUnified } from '../lib/useLiquidationUnified';
import DataFreshness from './DataFreshness';
import {useRealLiquidation24h} from '../lib/useRealLiquidation24h';

interface LiquidationHubClientProps {
}

function PeriodSummary(){
  const hour=useRealLiquidation24h(60000,1),four=useRealLiquidation24h(60000,4),twelve=useRealLiquidation24h(60000,12),day=useRealLiquidation24h(60000,24);
  return <section className="panel-card p-4 sm:p-6 space-y-4" aria-labelledby="period-summary"><div><h2 id="period-summary" className="font-black text-lg">Dönemlere Göre Tasfiyeler</h2><p className="text-xs text-[var(--card-muted)] mt-1">Kayan zaman aralıklarında izlenen kayıtlar · Tüm piyasanın eksiksiz toplamı değildir</p></div><div className="grid grid-cols-2 lg:grid-cols-4 gap-3">{([[1,hour],[4,four],[12,twelve],[24,day]] as const).map(([hours,data])=><div key={hours} className="rounded-xl border border-[var(--border)] bg-[var(--card-subtle)] p-4"><span className="text-xs font-semibold text-[var(--card-muted)]">Son {hours} saat</span><strong className="block font-mono text-lg sm:text-xl mt-1">{data.hasData?formatLargeUsd(data.total.longUsd+data.total.shortUsd):'—'}</strong><div className="flex justify-between gap-2 text-[11px] mt-3"><span className="text-[#00A86B] dark:text-[#00E699]">Uzun {data.hasData?formatLargeUsd(data.total.longUsd):'—'}</span><span className="text-[#FF3B56]">Kısa {data.hasData?formatLargeUsd(data.total.shortUsd):'—'}</span></div></div>)}</div></section>;
}

export default function LiquidationHubClient({ }: LiquidationHubClientProps) {
  // Anasayfa ile aynı kaynak (tutarlılık): /api/likidasyon-durumu — OKX gerçek
  // tasfiye kayıtları + tarayıcı WS katkısı, kayan 24 saat penceresi (D1).
  // TEK KAYNAK: anasayfa ile aynı hook — D1 gerçek 24s + canlı WS oturumu
  const liq = useLiquidationUnified();
  const {getTicker}=useTickers();
  const real24 = liq.real24;
  const getLiq24 = (c: CoinData) => real24.symbols[normalizePair(c.binanceSymbol)] || null;
  const getLiqTotal = (c: CoinData) => {
    const s = getLiq24(c);
    return s ? s.longUsd + s.shortUsd : null;
  };
  const [selectedSlug, setSelectedSlug] = useState('bitcoin');
  const [searchQuery, setSearchQuery] = useState('');
  const [visibleCount, setVisibleCount] = useState<number>(24);

  const selectedCoin = COINS_DATA.find((c) => c.slug === selectedSlug) || COINS_DATA[0];

  const filteredCoins = useMemo(() => {
    if (!searchQuery.trim()) return COINS_DATA;
    const q = searchQuery.toLowerCase().trim();
    return COINS_DATA.filter((c) => c.name.toLowerCase().includes(q) || c.symbol.toLowerCase().includes(q));
  }, [searchQuery]);

  // Featured top COINS_DATA for quick tabs
  const prioritySlugs = ['bitcoin', 'ethereum', 'solana', 'binancecoin', 'ripple', 'dogecoin', 'sui', 'near', 'pepe', 'bittensor', 'avalanche-2', 'chainlink'];
  const priorityCoins = prioritySlugs.map((s) => COINS_DATA.find((c) => c.slug === s)).filter(Boolean) as CoinData[];

  return (
    <div className="space-y-8">
      <LiquidationTreemap />
      <PeriodSummary />
      <div className="flex justify-end">
        <DataFreshness updatedAt={real24.updatedAt} isLive={real24.hasData} label="Çoklu borsa tasfiye kayıtları" />
      </div>
      {/* Search & Quick Chips Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        {/* Quick Priority Chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
          {priorityCoins.map((c) => (
            <button
              key={c.id}
              onClick={() => setSelectedSlug(c.slug)}
              className={`rounded-xl px-3.5 py-1.5 font-mono text-xs font-bold transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                selectedSlug === c.slug
                  ? 'bg-[#FF3B56] text-white shadow-md shadow-[#FF3B56]/20'
                  : 'bg-[var(--card)] text-[var(--card-muted)] hover:text-[var(--foreground)] border border-[var(--border)]'
              }`}
            >
              <span>{c.symbol}</span>
              {(() => { const t = getLiqTotal(c); return <span className="text-[11px] opacity-80">{t !== null ? `$${(t / 1_000_000).toFixed(0)}M` : "—"}</span>; })()}
            </button>
          ))}
        </div>

        {/* Search for any coin */}
        <div className="relative w-full sm:w-60 shrink-0">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--card-muted)]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Coin ara..."
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)] pl-8 pr-3 py-1.5 text-xs text-[var(--foreground)] placeholder:text-[var(--card-muted)] focus:border-[#FF3B56] focus:outline-none"
          />
        </div>
      </div>

      {/* Featured Heatmap */}
      <LiquidationHeatmap coin={selectedCoin} singleCoin />

      {/* Canlı Likidasyon Akışı — gerçek WS olayları, büyüklük sıralı */}
      <LiveLiquidationFeed />

      {/* Grid of All Coins for Direct Navigation */}
      <div className="panel-card p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-[var(--border)] pb-4">
          <div>
            <h2 className="text-base font-bold text-[var(--foreground)]">
              Tüm Kripto Varlıklar İçin Tasfiye Kümeleri ({filteredCoins.length})
            </h2>
            <p className="text-xs text-[var(--card-muted)] mt-0.5">
              İzlenen varlıkların gerçekleşmiş tasfiye kayıtları. Olası tasfiye fiyatı tahmini sunulmaz.
            </p>
          </div>

          <div className="flex items-center gap-1 font-mono text-xs">
            <button
              onClick={() => setVisibleCount(24)}
              className={`rounded-lg px-2.5 py-1 transition-all cursor-pointer ${
                visibleCount === 24 ? 'bg-[#FF3B56] text-white' : 'text-[var(--card-muted)] border border-[var(--border)]'
              }`}
            >
              24 Kart
            </button>
            <button
              onClick={() => setVisibleCount(COINS_DATA.length)}
              className={`rounded-lg px-2.5 py-1 transition-all cursor-pointer ${
                visibleCount === COINS_DATA.length ? 'bg-[#FF3B56] text-white' : 'text-[var(--card-muted)] border border-[var(--border)]'
              }`}
            >
              Tüm {COINS_DATA.length} Varlık
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {filteredCoins.slice(0, visibleCount).map((coin) => (
            <Link
              key={coin.id}
              href={`/likidasyon/${coin.slug}/`}
              className="rounded-2xl border border-[var(--border)] bg-[var(--card-subtle)] p-4 hover:border-[#FF3B56] transition-all flex flex-col justify-between group"
            >
              <div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-black px-1.5 py-0.5 rounded bg-[var(--border)] text-[var(--foreground)]">
                      {coin.symbol}
                    </span>
                    <span className="font-bold text-[var(--foreground)] group-hover:text-[#FF3B56] transition-colors truncate max-w-[110px]">
                      {coin.name}
                    </span>
                  </div>
                  <span className="font-mono text-xs font-bold text-[var(--foreground)]">
                    {formatUsd(getTicker(coin.binanceSymbol)?.price)}
                  </span>
                </div>

                <div className="mt-3 space-y-1.5 text-xs font-mono">
                  {(() => {
                    const b = getLiq24(coin);
                    if (!b || (!b.longUsd && !b.shortUsd)) {
                      return (
                        <div className="flex justify-between text-[var(--card-muted)]">
                          <span>24s Toplam Tasfiye:</span>
                          <strong>—</strong>
                        </div>
                      );
                    }
                    const total = b.longUsd + b.shortUsd;
                    const shortPct = total > 0 ? (b.shortUsd / total) * 100 : 0;
                    return (
                      <>
                        <div className="flex justify-between text-[var(--card-muted)]">
                          <span>24s Toplam Tasfiye:</span>
                          <strong className="text-[var(--foreground)]">${(total / 1_000_000).toFixed(1)}M</strong>
                        </div>
                        <div className="flex justify-between text-[var(--card-muted)]">
                          <span>Tasfiye Yönü:</span>
                          <strong className={shortPct >= 50 ? 'text-[#FF3B56]' : 'text-[#00E699]'}>
                            %{shortPct.toFixed(0)} Short · %{(100 - shortPct).toFixed(0)} Long
                          </strong>
                        </div>
                        <div className="text-[11px] text-[var(--card-muted)]">Son 24 saatte izlenen çoklu borsa kayıtları · kapsam sınırlıdır</div>
                      </>
                    );
                  })()}
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-[var(--border)] text-xs font-semibold text-[#FF3B56] flex items-center justify-between">
                <span>Tasfiye Kayıtlarını Aç</span>
                <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
              </div>
            </Link>
          ))}
        </div>

        {visibleCount < filteredCoins.length && (
          <div className="text-center pt-2">
            <button
              onClick={() => setVisibleCount(COINS_DATA.length)}
              className="rounded-xl border border-[var(--border)] bg-[var(--background)] px-6 py-2.5 text-xs font-bold text-[var(--foreground)] hover:border-[#FF3B56] hover:text-[#FF3B56] transition-all cursor-pointer"
            >
              Kalan {filteredCoins.length - visibleCount} Varlığın Likidasyon Haritasını Göster ↓
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
