'use client';

import React, { useState } from 'react';
import { Calendar, Clock, AlertCircle, TrendingUp, Flag, CheckCircle2, ChevronRight } from 'lucide-react';

interface CalendarEvent {
  id: string;
  title: string;
  date: string;
  category: 'FED' | 'CPI' | 'CRYPTO' | 'GLOBAL';
  impact: 'HIGH' | 'MEDIUM';
  description: string;
  isPast?: boolean;
}

const EVENTS: CalendarEvent[] = [
  {
    id: 'fomc-1',
    title: 'Fed (FOMC) Faiz Kararı & Basın Toplantısı',
    date: '10-11 Aralık 2026',
    category: 'FED',
    impact: 'HIGH',
    description: 'Federal Açık Piyasa Komitesi (FOMC) faiz oranı kararı ve Jerome Powell basın toplantısı. Kripto piyasalarında yüksek volatilite beklenir.'
  },
  {
    id: 'cpi-1',
    title: 'ABD TÜFE (Tüketici Fiyat Endeksi - CPI) Verisi',
    date: '18 Aralık 2026',
    category: 'CPI',
    impact: 'HIGH',
    description: 'ABD Çalışma İstatistikleri Bürosu yıllık ve aylık enflasyon verilerini açıklar. Beklenti altı veriler kripto için olumlu fiyatlanır.'
  },
  {
    id: 'fomc-2',
    title: 'Fed 2027 İlk FOMC Faiz Kararı',
    date: '28-29 Ocak 2027',
    category: 'FED',
    impact: 'HIGH',
    description: 'Yeni yılın ilk faiz kararı ve Fed ekonomik projeksiyonlarının değerlendirilmesi.'
  },
  {
    id: 'halving-tracker',
    title: 'Bitcoin 4. Halving Sonrası Döngü Takibi',
    date: 'Sürekli (Döngü Zirvesi Penceresi)',
    category: 'CRYPTO',
    impact: 'HIGH',
    description: 'Nisan 2024 halvinginden bu yana blok ödülü 3.125 BTC olarak işleniyor. Tarihsel döngülerde halving sonrası 12-18 ay boğa koşusu dönemi olarak izlenir.'
  },
  {
    id: 'eth-upgrade',
    title: 'Ethereum Pectra / Osaka Ağ Yükseltmesi',
    date: '2027 Q1',
    category: 'CRYPTO',
    impact: 'MEDIUM',
    description: 'Ethereum validatör staking limitlerini artıran ve hesap soyutlama (EIP-7702) getiren ana ağ yükseltmesi.'
  }
];

export default function MacroCalendar() {
  const [filter, setFilter] = useState<'ALL' | 'FED' | 'CPI' | 'CRYPTO'>('ALL');

  const filtered = filter === 'ALL' ? EVENTS : EVENTS.filter((e) => e.category === filter);

  // Halving Days Calculation (Nisan 2024 halving reference: 2024-04-20)
  const halvingDate = new Date('2024-04-20T00:00:00Z');
  const now = new Date();
  const daysSinceHalving = Math.max(0, Math.floor((now.getTime() - halvingDate.getTime()) / (1000 * 60 * 60 * 24)));

  return (
    <div className="space-y-6">
      {/* Halving & Cycle Focus Bar */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="cockpit-card p-4 space-y-2">
          <div className="flex items-center justify-between text-xs text-[var(--card-muted)]">
            <span>Bitcoin Halving Sayacı</span>
            <span className="font-mono text-[11px] text-[#FF8A00] font-bold">4. DÖNGÜ</span>
          </div>
          <div className="text-2xl font-black font-mono text-[#FF8A00]">
            +{daysSinceHalving} Gün
          </div>
          <p className="text-[11px] text-[var(--card-muted)]">
            20 Nisan 2024 halvinginden bu yana geçen süre
          </p>
        </div>

        <div className="cockpit-card p-4 space-y-2">
          <div className="flex items-center justify-between text-xs text-[var(--card-muted)]">
            <span>Blok Başına Madenci Ödülü</span>
            <span className="font-mono text-[11px] text-[#00E699] font-bold">GÜNCEL</span>
          </div>
          <div className="text-2xl font-black font-mono text-[var(--foreground)]">
            3.125 BTC
          </div>
          <p className="text-[11px] text-[var(--card-muted)]">
            Günlük yaklaşık 450 yeni BTC piyasaya giriyor
          </p>
        </div>

        <div className="cockpit-card p-4 space-y-2">
          <div className="flex items-center justify-between text-xs text-[var(--card-muted)]">
            <span>5. Halving Tahmini</span>
            <span className="font-mono text-[11px] text-[#2962FF] font-bold">2028 NİSAN</span>
          </div>
          <div className="text-2xl font-black font-mono text-[#2962FF]">
            1.5625 BTC
          </div>
          <p className="text-[11px] text-[var(--card-muted)]">
            Sonraki ödül yarılanması blok 1,050,000
          </p>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="inline-flex p-1 rounded-xl bg-[var(--card-subtle)] border border-[var(--border)]">
          {[
            { id: 'ALL', label: 'Tüm Olaylar' },
            { id: 'FED', label: '🏛️ Fed Faiz Kararları' },
            { id: 'CPI', label: '📊 ABD Enflasyon (TÜFE)' },
            { id: 'CRYPTO', label: '⚡ Kripto Ağ Olayları' }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilter(tab.id as any)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                filter === tab.id ? 'bg-[#2962FF] text-white shadow-xs' : 'text-[var(--card-muted)] hover:text-[var(--foreground)]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <span className="text-xs font-mono text-[var(--card-muted)]">
          {filtered.length} kritik piyasa olayı listeleniyor
        </span>
      </div>

      {/* Event Timeline Cards */}
      <div className="space-y-3">
        {filtered.map((item) => (
          <div
            key={item.id}
            className="panel-card p-5 rounded-2xl space-y-3 hover:border-[#2962FF]/40 transition-all"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span
                  className={`px-2.5 py-0.5 rounded-md text-[11px] font-extrabold font-mono ${
                    item.category === 'FED'
                      ? 'bg-[#2962FF]/15 text-[#2962FF]'
                      : item.category === 'CPI'
                      ? 'bg-[#00E699]/15 text-[#00E699]'
                      : 'bg-[#FF8A00]/15 text-[#FF8A00]'
                  }`}
                >
                  {item.category}
                </span>

                <span className="px-2 py-0.5 rounded bg-red-500/15 text-red-400 text-[10px] font-extrabold uppercase tracking-wider">
                  {item.impact === 'HIGH' ? '🔥 Yüksek Etki' : '⚡ Orta Etki'}
                </span>
              </div>

              <div className="flex items-center gap-1.5 text-xs font-mono font-bold text-[var(--foreground)]">
                <Calendar className="h-3.5 w-3.5 text-[#2962FF]" />
                <span>{item.date}</span>
              </div>
            </div>

            <div>
              <h3 className="text-base font-extrabold text-[var(--foreground)]">
                {item.title}
              </h3>
              <p className="text-xs sm:text-sm text-[var(--card-muted)] leading-relaxed mt-1">
                {item.description}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
