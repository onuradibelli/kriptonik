'use client';
import type {LiveTicker} from '../context/TickerContext';
import {annualizeFunding,fundingComparison} from '../lib/funding';
import {useRealLiquidation24h} from '../lib/useRealLiquidation24h';

import React, { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { CoinData } from '../lib/types';
import { COINS_CLIENT_DATA as COINS_DATA } from '../lib/coins-client';
import { useLiveKurTr } from '../lib/useLiveKurTr';
import { formatUsd, formatTry } from '../lib/format';
import { useLiveDerivatives, normalizePair } from '../lib/useLiveDerivatives';
import KlinesSparkline from './KlinesSparkline';
import CoinIcon from './CoinIcon';
import {
  Search,
  Star,
  ArrowUpRight,
  TrendingUp,
  TrendingDown,
  Flame,
  DollarSign,
  Compass,
  Layers,
  ArrowUpDown,
  SlidersHorizontal,
  ChevronDown
} from 'lucide-react';

interface LiveCryptoMarketTableProps {
  tickers: Record<string, LiveTicker>;
  watchlist: string[];
  onToggleWatchlist: (symbol: string) => void;
}

type SortField = 'rank' | 'price' | 'change' | 'liquidation' | 'funding' | 'oi';
type SortOrder = 'asc' | 'desc';
type CategoryType = 'ALL' | 'L1' | 'DEFI' | 'AI' | 'MEME' | 'GAINERS' | 'LOSERS' | 'LIQUIDATION' | 'OI' | 'FAVORITES';

export default function LiveCryptoMarketTable({
  tickers,
  watchlist,
  onToggleWatchlist,
}: LiveCryptoMarketTableProps) {
  const router = useRouter();
  const kur = useLiveKurTr();
  const realLiq=useRealLiquidation24h();
  const { data: liveDerivs, isLive: derivsLive, updatedAt: derivsUpdatedAt } = useLiveDerivatives();
  const [activeCategory, setActiveCategory] = useState<CategoryType>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortField, setSortField] = useState<SortField>('rank');
  const [sortOrder, setSortOrder] = useState<SortOrder>('asc');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(25);
  useEffect(()=>setCurrentPage(1),[searchQuery]);

  const usdtRate: number | null = kur.usdtTry;

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder(field === 'rank' ? 'asc' : 'desc');
    }
  };

  const filteredCoins = useMemo(() => {
    let result = COINS_DATA.map((c) => {
      const liveTick = tickers[c.binanceSymbol];
      const livePrice = liveTick?.price ?? 0;
      const liveChange = liveTick?.change24h !== undefined ? liveTick.change24h : 0;
      return {
        ...c,
        effectivePrice: livePrice,
        hasQuote:!!liveTick,
        currentHigh:liveTick?.high24h??0,
        currentLow:liveTick?.low24h??0,
        effectiveChange: liveChange,
        flash: liveTick?.flashDirection
      };
    });

    // 1. Search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase().trim();
      result = result.filter(
        (c) => c.name.toLowerCase().includes(query) || c.symbol.toLowerCase().includes(query)
      );
    }

    // 2. Category filter
    if (activeCategory === 'L1') {
      result = result.filter((c) => (c.category || '').toLowerCase().includes('katman 1') || ['BTC', 'ETH', 'SOL', 'BNB', 'AVAX', 'SUI', 'ADA', 'NEAR', 'APT', 'DOT', 'TRX', 'KAS', 'SEI', 'FTM'].includes(c.symbol));
    } else if (activeCategory === 'DEFI') {
      result = result.filter((c) => (c.category || '').toLowerCase().includes('defi') || (c.category || '').toLowerCase().includes('dex') || ['UNI', 'AAVE', 'CRV', 'RAY', 'CAKE', 'JUP', 'ENA', 'MORPHO'].includes(c.symbol));
    } else if (activeCategory === 'AI') {
      result = result.filter((c) => (c.category || '').toLowerCase().includes('yapay zeka') || (c.category || '').toLowerCase().includes('ai') || ['TAO', 'RENDER', 'NEAR', 'WLD', 'FET'].includes(c.symbol));
    } else if (activeCategory === 'MEME') {
      result = result.filter((c) => (c.category || '').toLowerCase().includes('meme') || ['DOGE', 'SHIB', 'PEPE', 'WIF', 'BONK', 'FLOKI', 'PUMP'].includes(c.symbol));
    } else if (activeCategory === 'GAINERS') {
      result = result.filter((c) => c.effectiveChange > 0).sort((a, b) => b.effectiveChange - a.effectiveChange);
    } else if (activeCategory === 'LOSERS') {
      result = result.filter((c) => c.effectiveChange < 0).sort((a, b) => a.effectiveChange - b.effectiveChange);
    } else if (activeCategory === 'LIQUIDATION') {
      result = result.sort((a, b) => ((realLiq.symbols[normalizePair(b.binanceSymbol)]?.longUsd || 0) + (realLiq.symbols[normalizePair(b.binanceSymbol)]?.shortUsd || 0)) - ((realLiq.symbols[normalizePair(a.binanceSymbol)]?.longUsd || 0) + (realLiq.symbols[normalizePair(a.binanceSymbol)]?.shortUsd || 0)));
    } else if (activeCategory === 'OI') {
      result = result.sort((a, b) => (liveDerivs[normalizePair(b.binanceSymbol)]?.openInterestUsd || 0) - (liveDerivs[normalizePair(a.binanceSymbol)]?.openInterestUsd || 0));
    } else if (activeCategory === 'FAVORITES') {
      result = result.filter((c) => watchlist.includes(c.symbol));
    }

    // 3. Sorting
    if (activeCategory === 'ALL' || activeCategory === 'L1' || activeCategory === 'DEFI' || activeCategory === 'AI' || activeCategory === 'MEME' || activeCategory === 'FAVORITES') {
      result.sort((a, b) => {
        let diff = 0;
        if (sortField === 'rank') diff = a.marketCapRank - b.marketCapRank;
        else if (sortField === 'price') diff = a.effectivePrice - b.effectivePrice;
        else if (sortField === 'change') diff = a.effectiveChange - b.effectiveChange;
        else if (sortField === 'liquidation') { const la = realLiq.symbols[normalizePair(a.binanceSymbol)]; const lb = realLiq.symbols[normalizePair(b.binanceSymbol)]; diff = ((la ? la.longUsd + la.shortUsd : 0) - (lb ? lb.longUsd + lb.shortUsd : 0)); }
        else if (sortField === 'funding') {
          const apr=(coin: typeof a)=>{const q=fundingComparison(liveDerivs[normalizePair(coin.binanceSymbol)]).quotes.find(q=>q.rate!==null);return annualizeFunding(q?.raw,q?.hours)};
          const left=apr(a),right=apr(b);
          if(left===null||right===null)return left===right?0:left===null?1:-1;
          diff=left-right;
        }
        else if (sortField === 'oi') diff = (liveDerivs[normalizePair(a.binanceSymbol)]?.openInterestUsd || 0) - (liveDerivs[normalizePair(b.binanceSymbol)]?.openInterestUsd || 0);
        return sortOrder === 'asc' ? diff : -diff;
      });
    }

    return result;
  }, [tickers, searchQuery, activeCategory, sortField, sortOrder, watchlist, liveDerivs, realLiq.symbols]);

  const totalPages = pageSize === -1 ? 1 : Math.ceil(filteredCoins.length / pageSize);
  const displayedCoins = useMemo(() => {
    if (pageSize === -1) return filteredCoins;
    const start = (currentPage - 1) * pageSize;
    return filteredCoins.slice(start, start + pageSize);
  }, [filteredCoins, currentPage, pageSize]);

  return (
    <div className="panel-card p-5 sm:p-6 space-y-5">
      {/* 1. Header with Title, Search Filter and Count Selector */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-[var(--border)] pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#2962FF]/15 text-[#2962FF] font-bold">
              ⚡
            </span>
            <h2 className="text-lg font-black text-[var(--foreground)]">
              Canlı Kripto Varlıklar Pazar Tablosu
            </h2>
            <span className="rounded bg-[#00E699]/15 text-[#00E699] px-2 py-0.5 text-[11px] font-mono font-bold">
              ANLIK WS SİNYALİ
            </span>
          </div>
          <p className="mt-1 text-xs text-[var(--card-muted)]">
            Spot fiyat, izlenen gerçekleşmiş tasfiyeler ve mevcut fonlama oranlarıyla pazar tablosu ({COINS_DATA.length} Varlık).
          </p>
        </div>

        {/* Search Bar Input */}
        <div className="relative w-full md:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--card-muted)]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Coin veya sembol ara..." aria-label="Pazar tablosunda coin veya sembol ara"
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)] pl-9 pr-4 py-2 text-xs text-[var(--foreground)] placeholder:text-[var(--card-muted)] focus:border-[#2962FF] focus:outline-hidden transition-colors"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-[var(--card-muted)] hover:text-[var(--foreground)]"
            >
              ×
            </button>
          )}
        </div>
      </div>

      {/* 2. Category Filter Pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
        {[
          { id: 'ALL', label: `Tüm Varlıklar (${COINS_DATA.length})` },
          { id: 'L1', label: '⛓️ Katman 1' },
          { id: 'DEFI', label: '🏦 DeFi & DEX' },
          { id: 'AI', label: '🤖 Yapay Zeka (AI)' },
          { id: 'MEME', label: '🐸 Meme Coinler' },
          { id: 'GAINERS', label: '🔥 En Çok Yükselenler' },
          { id: 'LOSERS', label: '🔻 En Çok Düşenler' },
          { id: 'LIQUIDATION', label: '⚡ Yüksek Likidasyon' },
          { id: 'OI', label: '📊 Açık Pozisyon Liderleri' },
          { id: 'FAVORITES', label: `⭐ Takip Listem (${watchlist.length})` },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => {
              setActiveCategory(tab.id as CategoryType);
              setCurrentPage(1);
            }}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
              activeCategory === tab.id
                ? 'bg-[#2962FF] text-white shadow-xs font-bold'
                : 'bg-[var(--card)] text-[var(--card-muted)] hover:text-[var(--foreground)] border border-[var(--border)]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* 3. The Live Table Screener */}
      <div className="overflow-x-auto rounded-2xl border border-[var(--border)] bg-[var(--card)] shadow-xs">
        <table className="w-full min-w-[680px] text-left text-xs font-mono">
          <thead>
            <tr className="border-b border-[var(--border)] bg-[var(--card-subtle)] text-xs text-[var(--card-muted)] select-none">
              <th
                aria-sort={sortField === 'rank' ? (sortOrder === 'asc' ? 'ascending' : 'descending') : 'none'}
                scope="col"
                className="py-3 px-3.5 cursor-pointer hover:text-[var(--foreground)] whitespace-nowrap"
                onClick={() => handleSort('rank')}
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleSort('rank');
                  }
                }}
              >
                <div className="flex items-center gap-1.5 font-bold">
                  <span># Varlık</span>
                  <ArrowUpDown className="h-3 w-3 opacity-60" />
                </div>
              </th>
              <th
                aria-sort={sortField === 'price' ? (sortOrder === 'asc' ? 'ascending' : 'descending') : 'none'}
                scope="col"
                className="py-3 px-3.5 cursor-pointer hover:text-[var(--foreground)] whitespace-nowrap"
                onClick={() => handleSort('price')}
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleSort('price');
                  }
                }}
              >
                <div className="flex items-center gap-1.5 font-bold">
                  <span>Canlı Fiyat ($ / ₺)</span>
                  <ArrowUpDown className="h-3 w-3 opacity-60" />
                </div>
              </th>
              <th
                aria-sort={sortField === 'change' ? (sortOrder === 'asc' ? 'ascending' : 'descending') : 'none'}
                scope="col"
                className="py-3 px-3.5 cursor-pointer hover:text-[var(--foreground)] whitespace-nowrap"
                onClick={() => handleSort('change')}
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleSort('change');
                  }
                }}
              >
                <div className="flex items-center gap-1.5 font-bold">
                  <span>24s Değişim</span>
                  <ArrowUpDown className="h-3 w-3 opacity-60" />
                </div>
              </th>
              <th scope="col" className="py-3 px-3.5 hidden lg:table-cell whitespace-nowrap font-bold">
                24s Fiyat Aralığı
              </th>
              <th
                aria-sort={sortField === 'liquidation' ? (sortOrder === 'asc' ? 'ascending' : 'descending') : 'none'}
                scope="col"
                className="py-3 px-3.5 cursor-pointer hover:text-[var(--foreground)] hidden md:table-cell whitespace-nowrap"
                onClick={() => handleSort('liquidation')}
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleSort('liquidation');
                  }
                }}
              >
                <div className="flex items-center gap-1.5 font-bold">
                  <span>24s Likidasyon</span>
                  <ArrowUpDown className="h-3 w-3 opacity-60" />
                </div>
              </th>
              <th
                aria-sort={sortField === 'funding' ? (sortOrder === 'asc' ? 'ascending' : 'descending') : 'none'}
                scope="col"
                className="py-3 px-3.5 cursor-pointer hover:text-[var(--foreground)] hidden sm:table-cell whitespace-nowrap"
                onClick={() => handleSort('funding')}
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleSort('funding');
                  }
                }}
                title={
                  derivsLive
                    ? 'Dönemi doğrulanmış borsa fonlama oranının yıllık karşılığı'
                    : 'Doğrulanmış fonlama verisi bekleniyor'
                }
              >
                <div className="flex items-center gap-1.5 font-bold">
                  <span>Fonlama (APR)</span>
                  {derivsLive ? (
                    <span
                      className="rounded bg-[#00E699]/15 px-1 text-[8px] font-black text-[#00E699] border border-[#00E699]/30"
                      title="Gerçek borsa verisi"
                    >
                      CANLI
                    </span>
                  ) : (
                    <span
                      className="rounded bg-amber-400/15 px-1 text-[8px] font-black text-amber-500 border border-amber-400/30"
                      title="Model tahmini"
                    >
                      M
                    </span>
                  )}
                  <ArrowUpDown className="h-3 w-3 opacity-60" />
                </div>
              </th>
              <th
                aria-sort={sortField === 'oi' ? (sortOrder === 'asc' ? 'ascending' : 'descending') : 'none'}
                scope="col"
                className="py-3 px-3.5 cursor-pointer hover:text-[var(--foreground)] hidden xl:table-cell whitespace-nowrap"
                onClick={() => handleSort('oi')}
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleSort('oi');
                  }
                }}
                title={
                  derivsLive
                    ? 'Bybit borsa API’sinin gerçek açık pozisyon verisi'
                    : 'Doğrulanmış fonlama verisi bekleniyor'
                }
              >
                <div className="flex items-center gap-1.5 font-bold">
                  <span>Açık Pozisyon (OI)</span>
                  {derivsLive ? (
                    <span
                      className="rounded bg-[#00E699]/15 px-1 text-[8px] font-black text-[#00E699] border border-[#00E699]/30"
                      title="Gerçek borsa verisi"
                    >
                      CANLI
                    </span>
                  ) : (
                    <span
                      className="rounded bg-amber-400/15 px-1 text-[8px] font-black text-amber-500 border border-amber-400/30"
                      title="Model tahmini"
                    >
                      M
                    </span>
                  )}
                  <ArrowUpDown className="h-3 w-3 opacity-60" />
                </div>
              </th>
              <th scope="col" className="py-3 px-3.5 hidden sm:table-cell text-center whitespace-nowrap font-bold">
                24s Trend
              </th>
              <th scope="col" className="py-3 px-3.5 text-right whitespace-nowrap font-bold">
                İşlem
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)]">
            {displayedCoins.map((coin) => {
              const isPos = coin.effectiveChange >= 0;
              const tryPrice = usdtRate !== null ? coin.effectivePrice * usdtRate : null;
              const isFav = watchlist.includes(coin.symbol);

              const high24 = coin.currentHigh;
              const low24 = coin.currentLow;
              const rangePercent =
                high24 > low24
                  ? Math.min(100, Math.max(0, ((coin.effectivePrice - low24) / (high24 - low24)) * 100))
                  : 0;

              // Canlı türev verisi (worker) — gerçek veri; yoksa '—' gösterilir
              const liveDeriv = liveDerivs[normalizePair(coin.binanceSymbol)];
              const fundingQuote = fundingComparison(liveDeriv).quotes.find((q) => q.rate !== null);
              const fundingRate = fundingQuote?.raw ?? null;
              const fundingApr = annualizeFunding(fundingRate, fundingQuote?.hours)?.toFixed(2) ?? null;
              const isFundingPos = (fundingRate ?? 0) >= 0;
              const oiUsd: number | null = liveDeriv?.openInterestUsd ?? null;

              return (
                <tr
                  key={coin.id}
                  onClick={() => router.push(`/kripto/${coin.slug}/`)}
                  className="hover:bg-[var(--card-hover)] transition-colors cursor-pointer group"
                >
                  {/* # Rank & Asset */}
                  <td className="py-3 px-3.5 whitespace-nowrap">
                    <div className="flex items-center gap-2.5">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleWatchlist(coin.symbol);
                        }}
                        className="text-[var(--card-muted)] hover:text-amber-400 transition-colors cursor-pointer p-0.5"
                        title={isFav ? 'Takip listesinden çıkar' : 'Takip listesine sabitle'}
                      >
                        <Star className={`h-4 w-4 ${isFav ? 'fill-amber-400 text-amber-400' : ''}`} />
                      </button>

                      <span className="font-mono text-xs text-[var(--card-muted)] w-5 text-center shrink-0">
                        {coin.marketCapRank}
                      </span>

                      <CoinIcon
                        symbol={coin.symbol}
                        name={coin.name}
                        imageUrl={coin.imageUrl}
                        size={32}
                        className="border border-[var(--border)] rounded-full shadow-2xs group-hover:scale-105 transition-transform shrink-0"
                      />

                      <div className="min-w-0">
                        <div className="font-bold text-sm text-[var(--foreground)] group-hover:text-[#2962FF] transition-colors flex items-center gap-1.5 font-sans whitespace-nowrap">
                          <span>{coin.name}</span>
                          <span className="font-mono text-xs text-[var(--card-muted)]">{coin.symbol}</span>
                        </div>
                        <div className="text-[11px] text-[var(--card-muted)] font-mono whitespace-nowrap">
                          {coin.binanceSymbol}
                        </div>
                      </div>
                    </div>
                  </td>

                  {/* Price ($ and ₺) */}
                  <td className="py-3 px-3.5 whitespace-nowrap">
                    <div className="font-mono font-bold text-sm sm:text-base text-[var(--foreground)] tabular-nums">
                      {formatUsd(coin.effectivePrice)}
                    </div>
                    <div className="text-[11px] font-mono text-[var(--card-muted)] tabular-nums">
                      {formatTry(tryPrice)}
                    </div>
                  </td>

                  {/* 24h Change */}
                  <td className="py-3 px-3.5 whitespace-nowrap">
                    <span
                      className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 font-mono text-xs font-bold tabular-nums ${
                        isPos
                          ? 'bg-[#00E699]/15 text-[#00A86B] dark:text-[#00E699]'
                          : 'bg-[#FF3B56]/15 text-[#FF3B56]'
                      }`}
                    >
                      {isPos ? <TrendingUp className="h-3 w-3 shrink-0" /> : <TrendingDown className="h-3 w-3 shrink-0" />}
                      <span>{coin.hasQuote ? `${isPos ? '+' : ''}${coin.effectiveChange.toFixed(2)}%` : '—'}</span>
                    </span>
                  </td>

                  {/* 24h Price Range Slider */}
                  <td className="py-3 px-3.5 hidden lg:table-cell whitespace-nowrap">
                    <div className="space-y-1 w-32">
                      <div className="flex justify-between text-[11px] font-mono text-[var(--card-muted)] tabular-nums">
                        <span>{formatUsd(low24)}</span>
                        <span>{formatUsd(high24)}</span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-[var(--border)] relative overflow-hidden">
                        <div
                          className="absolute top-0 bottom-0 bg-[#2962FF] rounded-full"
                          style={{ width: `${rangePercent}%` }}
                        />
                      </div>
                    </div>
                  </td>

                  {/* 24h Liquidation Pool — gerçek veri (Bybit/Binance WS + OKX) */}
                  <td className="py-3 px-3.5 hidden md:table-cell whitespace-nowrap">
                    {(() => {
                      const bucket = realLiq.symbols[normalizePair(coin.binanceSymbol)];
                      if (!bucket || (!bucket.longUsd && !bucket.shortUsd)) {
                        return <span className="font-mono text-[var(--card-muted)]">—</span>;
                      }
                      const total = bucket.longUsd + bucket.shortUsd;
                      const shortPct = total > 0 ? (bucket.shortUsd / total) * 100 : 0;
                      return (
                        <div className="space-y-1">
                          <div className="font-mono font-bold text-[var(--foreground)] tabular-nums">
                            {formatUsd(total)}
                          </div>
                          <div className="flex items-center gap-1 text-[11px] font-mono tabular-nums">
                            <span className="text-[#FF3B56]">S:%{shortPct.toFixed(0)}</span>
                            <span className="text-[var(--border)]">•</span>
                            <span className="text-[#00E699]">L:%{(100 - shortPct).toFixed(0)}</span>
                          </div>
                        </div>
                      );
                    })()}
                  </td>

                  {/* Funding Rate (APR) */}
                  <td className="py-3 px-3.5 hidden sm:table-cell whitespace-nowrap">
                    <span
                      className={`font-mono font-bold text-[12px] tabular-nums ${
                        isFundingPos ? 'text-[#00A86B] dark:text-[#00E699]' : 'text-[#FF3B56]'
                      }`}
                    >
                      {fundingApr !== null ? `${isFundingPos ? '+' : ''}${fundingApr}%` : '—'}
                    </span>
                    <div className="text-[11px] text-[var(--card-muted)] font-mono whitespace-nowrap">
                      {fundingRate === null
                        ? 'Veri yok'
                        : `${fundingQuote?.name} · ${fundingQuote?.hours}s · ${isFundingPos ? 'Long öder' : 'Short öder'}`}
                    </div>
                  </td>

                  {/* Open Interest */}
                  <td className="py-3 px-3.5 hidden xl:table-cell whitespace-nowrap">
                    <div className="font-mono font-bold text-[var(--foreground)] tabular-nums">
                      {oiUsd !== null ? `$${(oiUsd / 1_000_000_000).toFixed(2)}B` : '—'}
                    </div>
                    {liveDeriv?.openInterestUsd != null ? (
                      <div className="text-[11px] font-mono text-[#00E699]">canlı</div>
                    ) : (
                      <div className="text-[11px] font-mono text-[var(--card-muted)]">veri yok</div>
                    )}
                  </td>

                  {/* Sparkline */}
                  <td className="py-3 px-3.5 hidden sm:table-cell text-center whitespace-nowrap">
                    <div className="flex justify-center">
                      <KlinesSparkline
                        symbol={coin.binanceSymbol}
                        change24h={coin.effectiveChange}
                        width={100}
                        height={26}
                      />
                    </div>
                  </td>

                  {/* Terminal Button */}
                  <td className="py-3 px-3.5 text-right whitespace-nowrap">
                    <Link
                      href={`/kripto/${coin.slug}/`}
                      onClick={(e) => e.stopPropagation()}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--card-subtle)] hover:border-[#2962FF] hover:bg-[#2962FF] hover:text-white px-2.5 py-1.5 text-xs font-bold text-[var(--foreground)] transition-all font-sans whitespace-nowrap shadow-2xs"
                    >
                      <span>Terminal</span>
                      <ArrowUpRight className="h-3 w-3 shrink-0" />
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        {filteredCoins.length === 0 && (
          <div className="py-12 text-center text-xs text-[var(--card-muted)] space-y-2">
            <p className="font-bold text-[var(--foreground)]">Eşleşen varlık bulunamadı</p>
            <p>Arama kriterinizi değiştirerek veya filtreleri temizleyerek tekrar deneyin.</p>
          </div>
        )}
      </div>

      {/* Enhanced Pagination Controls */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-4 pt-3 border-t border-[var(--border)] text-xs font-mono text-[var(--card-muted)]">
        {/* Left: Display Count & Page Size Selector */}
        <div className="flex flex-wrap items-center gap-3">
          <div>
            Gösterilen: <strong className="text-[var(--foreground)]">{pageSize === -1 ? filteredCoins.length : Math.min(filteredCoins.length, (currentPage - 1) * pageSize + 1)} - {pageSize === -1 ? filteredCoins.length : Math.min(filteredCoins.length, currentPage * pageSize)}</strong> / Toplam <strong className="text-[var(--foreground)]">{filteredCoins.length}</strong> Kripto Varlık
          </div>

          <div className="flex items-center gap-1 bg-[var(--background)] p-1 rounded-xl border border-[var(--border)]">
            <span className="px-2 text-[12px] text-[var(--card-muted)]">Sayfa Başı:</span>
            {[25, 50, 100, -1].map((size) => (
              <button
                key={size}
                onClick={() => {
                  setPageSize(size);
                  setCurrentPage(1);
                }}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  pageSize === size
                    ? 'bg-[#2962FF] text-white shadow-xs'
                    : 'text-[var(--card-muted)] hover:text-[var(--foreground)]'
                }`}
              >
                {size === -1 ? 'Tümü' : size}
              </button>
            ))}
          </div>
        </div>

        {/* Right: Page Buttons */}
        {pageSize !== -1 && totalPages > 1 && (
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="whitespace-nowrap shrink-0 rounded-xl border border-[var(--border)] bg-[var(--card)] px-3 py-1.5 font-bold text-[var(--foreground)] disabled:opacity-30 disabled:cursor-not-allowed hover:border-[#2962FF] transition-all cursor-pointer"
            >
              ← Önceki
            </button>

            {Array.from({ length: totalPages }, (_, i) => i + 1)
              .filter((page) => page === 1 || page === totalPages || Math.abs(page - currentPage) <= 1)
              .map((page, idx, arr) => {
                const prev = arr[idx - 1];
                const showEllipsis = prev && page - prev > 1;

                return (
                  <React.Fragment key={page}>
                    {showEllipsis && <span className="px-1 text-[var(--card-muted)]">...</span>}
                    <button
                      onClick={() => setCurrentPage(page)}
                      className={`h-8 w-8 rounded-xl font-bold transition-all cursor-pointer ${
                        currentPage === page
                          ? 'bg-[#2962FF] text-white shadow-xs'
                          : 'border border-[var(--border)] bg-[var(--card)] text-[var(--card-muted)] hover:text-[var(--foreground)] hover:border-[#2962FF]'
                      }`}
                    >
                      {page}
                    </button>
                  </React.Fragment>
                );
              })}

            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="whitespace-nowrap shrink-0 rounded-xl border border-[var(--border)] bg-[var(--card)] px-3 py-1.5 font-bold text-[var(--foreground)] disabled:opacity-30 disabled:cursor-not-allowed hover:border-[#2962FF] transition-all cursor-pointer"
            >
              Sonraki →
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
