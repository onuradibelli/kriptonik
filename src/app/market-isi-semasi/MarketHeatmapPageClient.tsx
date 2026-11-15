'use client';

import React from 'react';
import { useBinanceTickers } from '../../lib/useBinanceTickers';
import CryptoMarketHeatmapGrid from '../../components/CryptoMarketHeatmapGrid';
import MarketMoversBar from '../../components/MarketMoversBar';
import { Flame } from 'lucide-react';

export default function MarketHeatmapPageClient() {
  const { tickers } = useBinanceTickers();

  return (
    <div className="space-y-6">
      {/* Main Heatmap Grid with Unified Cockpit Header */}
      <CryptoMarketHeatmapGrid tickers={tickers} />

      {/* 24s Market Movers (Top Gainers, Losers, Volume Leaders) */}
      <div className="space-y-3 pt-2">
        <h2 className="text-base sm:text-lg font-black text-[var(--foreground)] flex items-center gap-2">
          <Flame className="h-4.5 w-4.5 text-[#FF8A00]" />
          <span>24 Saatlik Piyasa Kutuplaşması (En Çok Kazandıranlar & Düşenler)</span>
        </h2>
        <MarketMoversBar tickers={tickers} />
      </div>
    </div>
  );
}
