'use client';
import {useTickers} from '../context/TickerContext';
import {formatUsd,formatPercent,formatLargeUsd} from '../lib/format';

import React, { useState } from 'react';
import Link from 'next/link';
import { CoinData } from '../lib/types';
import { COINS_CLIENT_DATA as COINS_DATA } from '../lib/coins-client';
import { useLiveDerivatives, normalizePair } from '../lib/useLiveDerivatives';
import { Compass, TrendingUp, TrendingDown, AlertCircle, Search, ArrowUpRight, Flame, Layers } from 'lucide-react';

interface OpenInterestRadarProps {
}

export default function OpenInterestRadar({ }: OpenInterestRadarProps) {
  const { data: liveDerivs,loading,error } = useLiveDerivatives(120000);
  const {getTicker}=useTickers();
  const [searchTerm, setSearchTerm] = useState('');
  const [viewLimit, setViewLimit] = useState<number>(9);

  // Canlı veriye göre sinyal: OI yoksa '—' göster
  const getLiveO = (coin: CoinData) => {
    const l = liveDerivs[normalizePair(coin.binanceSymbol)];
    return { oi: l?.openInterestUsd ?? null, funding: l?.funding.bybit ?? null,hours:l?.bybitFundingIntervalHours };
  };

  const filteredCoins = COINS_DATA.filter((coin) => {
    const matchesSearch =
      coin.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      coin.symbol.toLowerCase().includes(searchTerm.toLowerCase());
    if (!matchesSearch) return false;
    const l = getLiveO(coin);
    if (l.oi === null) return false; // canlı OI verisi olmayan varlık gösterilmez
    return true;
  });

  const displayedCoins = filteredCoins.slice(0, viewLimit);

  // Total Open Interest across all COINS_DATA
  const totalOiSum = filteredCoins.reduce((acc, c) => acc + (getLiveO(c).oi || 0), 0);

  return (
    <div className="panel-card p-5 sm:p-6 space-y-5">
      {(loading||error)&&<p role="status" className="text-sm">{loading?'Açık pozisyon verisi yükleniyor…':'Kaynağa erişilemedi; yeniden denenecek.'}</p>}
      {/* 1. Header */}
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 border-b border-[var(--border)] pb-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#2962FF]/15 text-[#2962FF] border border-[#2962FF]/25 font-bold">
              <Compass className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black text-[var(--foreground)] flex items-center gap-2">
                <span>Açık Pozisyon (Open Interest - OI) & Trend Gücü Radarı</span>
                <span className="rounded bg-[#2962FF]/15 text-[#2962FF] px-2 py-0.5 text-xs font-mono font-bold">
                  BYBIT AÇIK POZİSYON
                </span>
              </h2>
              <p className="mt-0.5 text-xs text-[var(--card-muted)]">
                Bybit açık pozisyon büyüklüğü. Tüm borsaların toplamı değildir; tarihsel OI değişimi bu görünümde sunulmaz.
              </p>
            </div>
          </div>
        </div>

        {/* Global Total Metric */}
        <div className="flex items-center gap-2 font-mono text-xs rounded-xl border border-[var(--border)] bg-[var(--background)] px-3.5 py-2">
          <span className="text-[var(--card-muted)]">İzlenen Toplam OI:</span>
          <strong className="text-sm font-black text-[#2962FF]">
            {filteredCoins.length?'$'+(totalOiSum/1_000_000_000).toFixed(2)+'B USD':'Veri bekleniyor'}
          </strong>
        </div>
      </div>

      {/* 2. Controls: Search */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div />

        <div className="relative">
          <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[var(--card-muted)]" />
          <input
            type="text"
            placeholder="OI varlığı ara..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="rounded-xl border border-[var(--border)] bg-[var(--background)] pl-8 pr-3 py-1.5 text-xs text-[var(--foreground)] placeholder-[var(--card-muted)] outline-none focus:border-[#2962FF] w-40 sm:w-48 transition-colors"
          />
        </div>
      </div>

      {/* 3. Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 font-mono text-xs">
        {displayedCoins.map((coin) => {
          const live = getLiveO(coin);
          const oi = live.oi;
          const funding = live.funding;
          const isPriceUp = coin.change24h >= 0;

          // OI / Market Cap Ratio % (Kaldıraç Doygunluk Oranı)
          const oiRatioPercent = oi !== null && coin.marketCapUsd > 0 ? (oi / coin.marketCapUsd) * 100 : null;
          const isLeverageHeavy = (oiRatioPercent ?? 0) > 3.0;

          return (
            <div
              key={coin.id}
              className="rounded-2xl border border-[var(--border)] bg-gradient-to-br from-[var(--background)] via-[var(--card)] to-[var(--background)] p-4 flex flex-col justify-between hover:border-[#2962FF] transition-all group shadow-sm hover:shadow-md"
            >
              <div>
                {/* Header */}
                <div className="flex items-center justify-between border-b border-[var(--border)] pb-2.5">
                  <Link href={`/acik-pozisyon/${coin.slug}/`} className="flex items-center gap-2 group">
                    <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--card-subtle)] border border-[var(--border)] font-bold text-xs text-[var(--foreground)] group-hover:scale-105 transition-transform">
                      {coin.symbol.slice(0, 3)}
                    </div>
                    <div>
                      <span className="font-sans font-bold text-[var(--foreground)] group-hover:text-[#2962FF] transition-colors text-sm">
                        {coin.name}
                      </span>
                      <span className="text-[11px] text-[var(--card-muted)] font-mono ml-1">
                        ({coin.symbol})
                      </span>
                    </div>
                  </Link>
                  <div className="text-right">
                    <div className="font-bold text-[var(--foreground)]">
                      {formatUsd(getTicker(coin.binanceSymbol)?.price)}
                    </div>
                    <div className={`text-[11px] font-bold ${isPriceUp ? 'text-[#00E699]' : 'text-[#FF3B56]'}`}>
                      {formatPercent(getTicker(coin.binanceSymbol)?.change24h)}
                    </div>
                  </div>
                </div>

                {/* Metrics */}
                <div className="mt-3 space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-[var(--card-muted)]">Toplam Açık Pozisyon (OI):</span>
                    <strong className="text-sm font-black text-[var(--foreground)]">
                      {oi !== null ? `$${(oi / 1_000_000_000).toFixed(2)}B USD` : '—'}
                    </strong>
                  </div>

                  <div className="flex justify-between items-center">
                    <span className="text-[var(--card-muted)]">Fonlama (Bybit · {live.hours??'—'}s):</span>
                    <span className={`font-bold flex items-center gap-1 ${funding === null ? 'text-[var(--card-muted)]' : funding >= 0 ? 'text-[#00E699]' : 'text-[#FF3B56]'}`}>
                      {funding !== null ? (
                        <>{funding >= 0 ? '+' : ''}{(funding * 100).toFixed(4)}%</>
                      ) : '—'}
                    </span>
                  </div>

                  {/* Kaynak satırı */}
                  <div className="text-[11px] text-[var(--card-muted)] font-mono">
                    OI ve fonlama: Bybit · spot fiyat: etkin borsa kaynağı
                  </div>

                  {/* OI / Market Cap Ratio */}
                  <div className="flex justify-between items-center pt-1 text-[12px] text-[var(--card-muted)]">
                    <span>Bybit OI / referans piyasa değeri:</span>
                    <span className={`font-bold ${isLeverageHeavy ? 'text-[#FF8A00]' : 'text-[var(--foreground)]'}`}>
                      %{oiRatioPercent.toFixed(2)} {isLeverageHeavy && '⚠️ Yüksek'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div className="mt-3.5 pt-2.5 border-t border-[var(--border)] flex items-center justify-between">
                <div>
                  <div className="text-[11px] uppercase tracking-wider text-[var(--card-muted)] font-mono">Kaynak</div>
                  <div className="text-xs font-sans font-black mt-0.5 text-[#2962FF]">
                    Binance · Bybit · OKX
                  </div>
                </div>
                <Link
                  href={`/acik-pozisyon/${coin.slug}/`}
                  className="rounded-lg bg-[var(--card-subtle)] hover:bg-[#2962FF]/15 text-[#2962FF] p-1.5 transition-colors"
                  title="Detaylı Grafiğe Git"
                >
                  <ArrowUpRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          );
        })}
      </div>

      {/* 4. Pagination / Load More Controls */}
      {filteredCoins.length > 9 && (
        <div className="flex items-center justify-center gap-2 pt-2">
          {viewLimit < filteredCoins.length ? (
            <>
              <button
                onClick={() => setViewLimit((v) => Math.min(filteredCoins.length, v + 9))}
                className="rounded-xl border border-[var(--border)] bg-[var(--background)] px-4 py-2 text-xs font-bold text-[var(--foreground)] hover:border-[#2962FF] transition-all cursor-pointer"
              >
                +9 Varlık Daha Göster ({viewLimit}/{filteredCoins.length})
              </button>
              <button
                onClick={() => setViewLimit(filteredCoins.length)}
                className="rounded-xl bg-[#2962FF]/15 border border-[#2962FF]/30 px-4 py-2 text-xs font-bold text-[#2962FF] hover:bg-[#2962FF]/25 transition-all cursor-pointer"
              >
                Tümünü Göster ({filteredCoins.length})
              </button>
            </>
          ) : (
            <button
              onClick={() => setViewLimit(9)}
              className="rounded-xl border border-[var(--border)] bg-[var(--background)] px-4 py-2 text-xs font-bold text-[var(--card-muted)] hover:text-[var(--foreground)] transition-all cursor-pointer"
            >
              Daha Az Göster (İlk 9)
            </button>
          )}
        </div>
      )}
    </div>
  );
}
