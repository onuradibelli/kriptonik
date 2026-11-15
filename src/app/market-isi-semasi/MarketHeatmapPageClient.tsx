'use client';

import React, { useState } from 'react';
import { COINS_CLIENT_DATA as COINS_DATA } from '../../lib/coins-client';
import { useBinanceTickers } from '../../lib/useBinanceTickers';
import CryptoMarketHeatmapGrid from '../../components/CryptoMarketHeatmapGrid';
import MarketMoversBar from '../../components/MarketMoversBar';
import { Flame, Layers, Sparkles, Filter } from 'lucide-react';

export default function MarketHeatmapPageClient() {

  const { tickers } = useBinanceTickers();
  const [selectedCategory, setSelectedCategory] = useState<'ALL' | 'layer-1' | 'defi' | 'ai' | 'meme'>('ALL');



  return (
    <div className="space-y-6">
      {/* Category Pills Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[var(--card)] border border-[var(--border)] p-3 rounded-2xl">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {[
            { id: 'ALL', label: `Tüm Varlıklar (${COINS_DATA.length})` },
            { id: 'layer-1', label: '⛓️ Katman 1 (L1)' },
            { id: 'defi', label: '🏦 DeFi & DEX' },
            { id: 'ai', label: '🤖 Yapay Zeka (AI)' },
            { id: 'meme', label: '🐸 Meme Coinler' }
          ].map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id as any)}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                selectedCategory === cat.id
                  ? 'bg-[#2962FF] text-white shadow-xs'
                  : 'text-[var(--card-muted)] hover:text-[var(--foreground)] hover:bg-[var(--card-subtle)]'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <div className="text-xs font-mono text-[var(--card-muted)] hidden sm:block">
          Varlık evreni: <strong className="text-[var(--foreground)]">{COINS_DATA.length} Varlık</strong> · Stabilcoinler (USDC, USDS vb.) hariç tutulur
        </div>
      </div>

      {/* Main Heatmap Grid with Translucent Colors */}
      <CryptoMarketHeatmapGrid tickers={tickers} categoryFilter={selectedCategory} />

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
