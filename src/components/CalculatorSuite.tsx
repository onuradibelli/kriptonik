'use client';

import React, { useState, useEffect } from 'react';
import LeverageCalculator from './LeverageCalculator';
import DcaCalculator from './DcaCalculator';
import ExchangeFeeCalculator from './ExchangeFeeCalculator';
import CryptoProfitCalculator from './CryptoProfitCalculator';
import { useTickers } from '../context/TickerContext';
import { useLiveKurTr } from '../lib/useLiveKurTr';
import { formatUsd, formatTry } from '../lib/format';
import { Calculator, Layers, Zap, ArrowRightLeft, TrendingUp, Sparkles, Activity } from 'lucide-react';
import CoinIcon from './CoinIcon';

export default function CalculatorSuite() {
  const [activeTab, setActiveTab] = useState<'profit' | 'leverage' | 'dca' | 'fees'>('profit');
  const { getTicker } = useTickers();
  const { usdtTry } = useLiveKurTr();

  const btcTicker = getTicker('BTCUSDT');
  const ethTicker = getTicker('ETHUSDT');
  const solTicker = getTicker('SOLUSDT');

  useEffect(() => {
    const read = () => {
      const t = new URLSearchParams(location.search).get('arac');
      if (['profit', 'leverage', 'dca', 'fees'].includes(t || '')) {
        setActiveTab(t as any);
      }
    };
    read();
    window.addEventListener('popstate', read);
    return () => window.removeEventListener('popstate', read);
  }, []);

  const select = (t: typeof activeTab) => {
    setActiveTab(t);
    const u = new URL(location.href);
    u.searchParams.set('arac', t);
    history.replaceState(null, '', u);
  };

  const tabs = [
    {
      id: 'profit',
      label: 'Kâr / Zarar & Hedef (PnL)',
      desc: 'Net getiri ve komisyon simülatörü',
      icon: TrendingUp,
      badge: 'POPÜLER'
    },
    {
      id: 'leverage',
      label: 'Kaldıraç & Likidasyon',
      desc: 'İzole tasfiye eşiği ve risk analizi',
      icon: Zap
    },
    {
      id: 'dca',
      label: 'DCA Kademeli Alım',
      desc: 'Ortalama maliyet ve başabaş noktası',
      icon: Layers
    },
    {
      id: 'fees',
      label: 'Borsa Komisyon Kıyaslama',
      desc: 'Binance TR, BtcTürk, Paribu farkı',
      icon: ArrowRightLeft
    }
  ] as const;

  return (
    <div className="space-y-6">
      {/* 1. Canlı Piyasa Referans Bandı (Market Reference Bar) */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-2xl bg-[var(--card)] border border-[var(--border)] text-xs font-mono">
        <div className="flex items-center gap-1.5 text-[var(--card-muted)]">
          <Activity className="h-4 w-4 text-[#00E699] animate-pulse" />
          <span className="font-bold uppercase tracking-wider text-[var(--foreground)]">Canlı Referans Fiyatları:</span>
        </div>

        <div className="flex items-center gap-4 overflow-x-auto no-scrollbar">
          <div className="flex items-center gap-1.5 shrink-0">
            <CoinIcon symbol="BTC" size={16} />
            <span className="font-bold text-[var(--foreground)]">BTC:</span>
            <span className="text-[#00E699] font-extrabold">{formatUsd(btcTicker?.price ?? 91400)}</span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <CoinIcon symbol="ETH" size={16} />
            <span className="font-bold text-[var(--foreground)]">ETH:</span>
            <span className="text-[#00E699] font-extrabold">{formatUsd(ethTicker?.price ?? 3180)}</span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <CoinIcon symbol="SOL" size={16} />
            <span className="font-bold text-[var(--foreground)]">SOL:</span>
            <span className="text-[#00E699] font-extrabold">{formatUsd(solTicker?.price ?? 218)}</span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <span className="font-bold text-[#2962FF]">USDT/TRY:</span>
            <span className="text-[var(--foreground)] font-extrabold">{formatTry(usdtTry ?? 34.42)}</span>
          </div>
        </div>
      </div>

      {/* 2. Modern Segmented Tab Switcher */}
      <div
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2.5 p-2 rounded-2xl bg-[var(--card)] border border-[var(--border)] shadow-xs"
        role="group"
        aria-label="Kriptonik Hesaplama Araçları"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;

          return (
            <button
              key={tab.id}
              type="button"
              aria-pressed={isActive}
              onClick={() => select(tab.id as any)}
              className={`flex items-start gap-3 p-3 rounded-xl text-left transition-all cursor-pointer border ${
                isActive
                  ? 'bg-gradient-to-tr from-[#2962FF]/15 to-[#00E699]/15 border-[#2962FF]/60 shadow-[0_0_15px_rgba(41,98,255,0.15)] text-[var(--foreground)]'
                  : 'bg-[var(--card-subtle)] border-transparent text-[var(--card-muted)] hover:text-[var(--foreground)] hover:border-[var(--border)]'
              }`}
            >
              <div
                className={`p-2 rounded-lg shrink-0 ${
                  isActive
                    ? 'bg-[#2962FF] text-white shadow-xs'
                    : 'bg-[var(--background)] text-[var(--card-muted)]'
                }`}
              >
                <Icon className="h-4 w-4" />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-black truncate text-[var(--foreground)]">
                    {tab.label}
                  </span>
                  {'badge' in tab && (
                    <span className="px-1.5 py-0.2 rounded bg-[#00E699]/20 text-[#00E699] font-mono text-[9px] font-black uppercase tracking-wider shrink-0">
                      {tab.badge}
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-[var(--card-muted)] truncate mt-0.5">
                  {tab.desc}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* 3. Aktif Hesaplama Aracı Görünümü */}
      <div className="transition-all duration-300">
        {activeTab === 'profit' && <CryptoProfitCalculator />}
        {activeTab === 'leverage' && <LeverageCalculator />}
        {activeTab === 'dca' && <DcaCalculator />}
        {activeTab === 'fees' && <ExchangeFeeCalculator />}
      </div>
    </div>
  );
}
