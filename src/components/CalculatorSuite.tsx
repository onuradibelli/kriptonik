'use client';

import React, { useState, useEffect } from 'react';
import LeverageCalculator from './LeverageCalculator';
import DcaCalculator from './DcaCalculator';
import ExchangeFeeCalculator from './ExchangeFeeCalculator';
import CryptoProfitCalculator from './CryptoProfitCalculator';
import { Calculator, Layers, Zap, ArrowRightLeft, TrendingUp } from 'lucide-react';

export default function CalculatorSuite() {
  const [activeTab, setActiveTab] = useState<'profit' | 'leverage' | 'dca' | 'fees'>('profit');

  useEffect(()=>{const read=()=>{const t=new URLSearchParams(location.search).get('arac');if(['profit','leverage','dca','fees'].includes(t||''))setActiveTab(t as any)};read();window.addEventListener('popstate',read);return()=>window.removeEventListener('popstate',read)},[]);
  const select=(t:typeof activeTab)=>{setActiveTab(t);const u=new URL(location.href);u.searchParams.set('arac',t);history.replaceState(null,'',u)};
  return (
    <div className="space-y-6">
      {/* Tab Switcher */}
      <div className="tool-surface grid sm:grid-cols-2 xl:grid-cols-4 gap-2 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-2" role="group" aria-label="Hesaplama aracı">
        <button
          aria-pressed={activeTab==='profit'}
          onClick={() => select('profit')}
          className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'profit'
              ? 'bg-gradient-to-r from-[#2962FF] to-[#00E699] text-white shadow-xs'
              : 'text-[var(--card-muted)] hover:text-[var(--foreground)]'
          }`}
        >
          <TrendingUp className="h-4 w-4" />
          <span>Kâr / Zarar & Hedef Fiyat (PnL)</span>
          <span className="rounded bg-white/20 px-1.5 py-0.2 text-[11px] font-mono">POPÜLER</span>
        </button>

        <button
          aria-pressed={activeTab==='leverage'}
          onClick={() => select('leverage')}
          className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'leverage'
              ? 'bg-[#2962FF] text-white shadow-xs'
              : 'text-[var(--card-muted)] hover:text-[var(--foreground)]'
          }`}
        >
          <Zap className="h-4 w-4" />
          <span>Kaldıraç & Likidasyon Simülatörü</span>
        </button>

        <button
          aria-pressed={activeTab==='dca'}
          onClick={() => select('dca')}
          className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'dca'
              ? 'bg-[#00E699] text-black shadow-xs'
              : 'text-[var(--card-muted)] hover:text-[var(--foreground)]'
          }`}
        >
          <Layers className="h-4 w-4" />
          <span>DCA & Maliyet Düşürme</span>
        </button>

        <button
          aria-pressed={activeTab==='fees'}
          onClick={() => select('fees')}
          className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'fees'
              ? 'bg-[#2962FF] text-white shadow-xs'
              : 'text-[var(--card-muted)] hover:text-[var(--foreground)]'
          }`}
        >
          <ArrowRightLeft className="h-4 w-4" />
          <span>Borsa Komisyon & Kâr Kıyaslama</span>
        </button>
      </div>

      {/* Active Tab View */}
      {activeTab === 'profit' && <CryptoProfitCalculator />}
      {activeTab === 'leverage' && <LeverageCalculator />}
      {activeTab === 'dca' && <DcaCalculator />}
      {activeTab === 'fees' && <ExchangeFeeCalculator />}
    </div>
  );
}
