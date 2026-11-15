'use client';

import React, { useState, useEffect } from 'react';
import { Calendar, Clock, AlertCircle, TrendingUp, CheckCircle2, Timer, Bell, ChevronRight } from 'lucide-react';

export interface CalendarEvent {
  id: string;
  title: string;
  dateStr: string;
  isoDate: string; // ISO 8601 for dynamic comparison & countdown
  category: 'FED' | 'CPI' | 'CRYPTO';
  impact: 'HIGH' | 'MEDIUM';
  description: string;
}

// Resmî Federal Reserve (FOMC), ABD Çalışma İstatistikleri Bürosu (BLS) ve Kripto Ağ Takvimi
const CALENDAR_EVENTS: CalendarEvent[] = [
  {
    id: 'fomc-2026-12',
    title: 'Fed (FOMC) Faiz Oranı Kararı & Powell Basın Toplantısı',
    dateStr: '10 Aralık 2026 · 22:00 TSİ',
    isoDate: '2026-12-10T19:00:00Z',
    category: 'FED',
    impact: 'HIGH',
    description: 'Federal Açık Piyasa Komitesi (FOMC) faiz oranı kararı ve Jerome Powell basın toplantısı. Kripto piyasalarında yüksek volatilite beklenir.'
  },
  {
    id: 'cpi-2026-12',
    title: 'ABD TÜFE (Tüketici Fiyat Endeksi - CPI) Açıklaması',
    dateStr: '18 Aralık 2026 · 16:30 TSİ',
    isoDate: '2026-12-18T13:30:00Z',
    category: 'CPI',
    impact: 'HIGH',
    description: 'ABD Çalışma İstatistikleri Bürosu yıllık ve aylık enflasyon verilerini açıklar. Beklenti altı veriler kripto için güçlü alım iştahı yaratır.'
  },
  {
    id: 'fomc-2027-01',
    title: 'Fed 2027 İlk FOMC Faiz Kararı & Ekonomik Projeksiyonlar',
    dateStr: '28 Ocak 2027 · 22:00 TSİ',
    isoDate: '2027-01-28T19:00:00Z',
    category: 'FED',
    impact: 'HIGH',
    description: '2027 yılının ilk faiz kararı. Fed yetkililerinin faiz indirimi takvimi ve enflasyon hedefleri piyasalar tarafından fiyatlanır.'
  },
  {
    id: 'cpi-2027-01',
    title: 'ABD Ocak 2027 TÜFE (CPI) Enflasyon Verisi',
    dateStr: '14 Ocak 2027 · 16:30 TSİ',
    isoDate: '2027-01-14T13:30:00Z',
    category: 'CPI',
    impact: 'HIGH',
    description: 'Yeni yılın ilk tüketici enflasyonu verisi. Fed’in faiz politikası beklentilerini doğrudan şekillendirir.'
  },
  {
    id: 'fomc-2027-03',
    title: 'Fed Mart FOMC Faiz Kararı & Noktasal Grafik (Dot Plot)',
    dateStr: '18 Mart 2027 · 21:00 TSİ',
    isoDate: '2027-03-18T18:00:00Z',
    category: 'FED',
    impact: 'HIGH',
    description: 'Fed üyelerinin gelecek 3 yıl için faiz tahminlerini gösteren Dot Plot tablosu yayımlanır.'
  },
  {
    id: 'eth-pectra',
    title: 'Ethereum Pectra (Prague + Electra) Ana Ağ Yükseltmesi',
    dateStr: '2027 Q1 (Tahmini Mart 2027)',
    isoDate: '2027-03-31T00:00:00Z',
    category: 'CRYPTO',
    impact: 'MEDIUM',
    description: 'Ethereum validatör staking üst limitini 32 ETH\'den 2048 ETH\'ye çıkaran ve hesap soyutlama (EIP-7702) getiren ana ağ yükseltmesi.'
  },
  {
    id: 'fomc-2027-05',
    title: 'Fed Mayıs FOMC Faiz Kararı',
    dateStr: '06 Mayıs 2027 · 21:00 TSİ',
    isoDate: '2027-05-06T18:00:00Z',
    category: 'FED',
    impact: 'HIGH',
    description: 'Bahar dönemi likidite ve küresel para politikası görünümü.'
  }
];

export default function MacroCalendar() {
  const [filter, setFilter] = useState<'ALL' | 'UPCOMING' | 'FED' | 'CPI' | 'CRYPTO'>('ALL');
  const [now, setNow] = useState<Date>(new Date());

  useEffect(() => {
    // 1 dakikada bir zamanı güncelle (otomatik geri sayım ve durum geçişi)
    const iv = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(iv);
  }, []);

  // Halving Days Calculation (20 Nisan 2024 halving referansı)
  const halvingDate = new Date('2024-04-20T00:00:00Z');
  const daysSinceHalving = Math.max(0, Math.floor((now.getTime() - halvingDate.getTime()) / (1000 * 60 * 60 * 24)));

  // Olayları durumuna göre sınıflandır (Yaklaşan / Tamamlanan)
  const classifiedEvents = CALENDAR_EVENTS.map((event) => {
    const eventTime = new Date(event.isoDate).getTime();
    const diffMs = eventTime - now.getTime();
    const isPast = diffMs < -4 * 60 * 60 * 1000; // 4 saat sonra tamamlandı say
    const isToday = Math.abs(diffMs) <= 12 * 60 * 60 * 1000;

    let countdownText = '';
    if (diffMs > 0) {
      const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diffMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      countdownText = days > 0 ? `${days} gün ${hours} sa kaldı` : `${hours} saat kaldı`;
    }

    return {
      ...event,
      isPast,
      isToday,
      diffMs,
      countdownText
    };
  });

  // Filtreleme
  const filteredEvents = classifiedEvents.filter((e) => {
    if (filter === 'UPCOMING') return !e.isPast;
    if (filter === 'FED') return e.category === 'FED';
    if (filter === 'CPI') return e.category === 'CPI';
    if (filter === 'CRYPTO') return e.category === 'CRYPTO';
    return true;
  });

  // Sıralama: Yaklaşanlar en yakın tarihe göre
  const sortedEvents = [...filteredEvents].sort((a, b) => {
    if (a.isPast && !b.isPast) return 1;
    if (!a.isPast && b.isPast) return -1;
    return a.diffMs - b.diffMs;
  });

  // En yakın yaklaşan olay
  const nextEvent = classifiedEvents.find((e) => !e.isPast);

  return (
    <div className="space-y-6">
      {/* 1. Canlı Halving & Sıradaki Olay Panosu */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Halving Counter */}
        <div className="cockpit-card p-4 space-y-2 border-l-4 border-l-[#FF8A00]">
          <div className="flex items-center justify-between text-xs text-[var(--card-muted)]">
            <span className="font-semibold">Bitcoin Halving Sayacı</span>
            <span className="font-mono text-[11px] text-[#FF8A00] font-bold">4. DÖNGÜ</span>
          </div>
          <div className="text-2xl font-black font-mono text-[#FF8A00]">
            +{daysSinceHalving} Gün
          </div>
          <p className="text-[11px] text-[var(--card-muted)]">
            20 Nisan 2024 halvinginden bu yana canlı sayılır
          </p>
        </div>

        {/* Next Up Event Focus */}
        <div className="cockpit-card p-4 space-y-2 border-l-4 border-l-[#00E699]">
          <div className="flex items-center justify-between text-xs text-[var(--card-muted)]">
            <span className="font-semibold">Sıradaki Kritik Olay</span>
            <span className="font-mono text-[11px] text-[#00E699] font-bold flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-[#00E699] animate-pulse" />
              YAKLAŞIYOR
            </span>
          </div>
          <div className="text-sm font-black text-[var(--foreground)] line-clamp-1">
            {nextEvent?.title || 'Yakında yeni olay'}
          </div>
          <div className="flex items-center justify-between text-[11px] font-mono">
            <span className="text-[#00E699] font-bold">{nextEvent?.countdownText || '—'}</span>
            <span className="text-[var(--card-muted)]">{nextEvent?.dateStr}</span>
          </div>
        </div>

        {/* 5. Halving Projection */}
        <div className="cockpit-card p-4 space-y-2 border-l-4 border-l-[#2962FF]">
          <div className="flex items-center justify-between text-xs text-[var(--card-muted)]">
            <span className="font-semibold">Sonraki Halving (5. Blok)</span>
            <span className="font-mono text-[11px] text-[#2962FF] font-bold">2028 NİSAN</span>
          </div>
          <div className="text-2xl font-black font-mono text-[#2962FF]">
            1.5625 BTC
          </div>
          <p className="text-[11px] text-[var(--card-muted)]">
            Sonraki madenci ödül yarılanması (Blok 1.050.000)
          </p>
        </div>
      </div>

      {/* 2. Filtre Butonları */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="inline-flex p-1 rounded-xl bg-[var(--card-subtle)] border border-[var(--border)] overflow-x-auto no-scrollbar">
          {[
            { id: 'ALL', label: 'Tüm Olaylar' },
            { id: 'UPCOMING', label: '⏳ Sadece Yaklaşanlar' },
            { id: 'FED', label: '🏛️ Fed Faiz Kararları' },
            { id: 'CPI', label: '📊 ABD Enflasyon (TÜFE)' },
            { id: 'CRYPTO', label: '⚡ Kripto Ağ Olayları' }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilter(tab.id as any)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                filter === tab.id
                  ? 'bg-[#2962FF] text-white shadow-xs'
                  : 'text-[var(--card-muted)] hover:text-[var(--foreground)]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="text-xs font-mono text-[var(--card-muted)] flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-[#00E699]" />
          <span>Otomatik Saat & Gün Sayımı Aktif</span>
        </div>
      </div>

      {/* 3. Olay Kartları Listesi */}
      <div className="space-y-3">
        {sortedEvents.map((item) => (
          <div
            key={item.id}
            className={`panel-card p-5 rounded-2xl space-y-3 transition-all ${
              item.isToday
                ? 'border-[#00E699] shadow-[0_0_20px_rgba(0,230,153,0.15)] bg-[#00E699]/5'
                : item.isPast
                ? 'opacity-60 bg-[var(--card-subtle)]'
                : 'hover:border-[#2962FF]/40'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {/* Kategori Rozeti */}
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

                {/* Etki Seviyesi */}
                <span className="px-2 py-0.5 rounded bg-red-500/15 text-red-400 text-[10px] font-extrabold uppercase tracking-wider">
                  {item.impact === 'HIGH' ? '🔥 Yüksek Etki' : '⚡ Orta Etki'}
                </span>

                {/* Dinamik Durum / Geri Sayım Rozeti */}
                {item.isToday ? (
                  <span className="px-2.5 py-0.5 rounded bg-[#00E699] text-black text-[11px] font-black animate-pulse">
                    ● BUGÜN GERÇEKLEŞİYOR
                  </span>
                ) : item.isPast ? (
                  <span className="px-2 py-0.5 rounded bg-slate-700/30 text-slate-400 text-[10px] font-bold">
                    ✓ TAMAMLANDI
                  </span>
                ) : (
                  <span className="px-2.5 py-0.5 rounded bg-[#2962FF]/10 text-[#2962FF] text-[11px] font-bold font-mono">
                    ⏳ {item.countdownText}
                  </span>
                )}
              </div>

              {/* Tarih & Saat */}
              <div className="flex items-center gap-1.5 text-xs font-mono font-bold text-[var(--foreground)]">
                <Calendar className="h-3.5 w-3.5 text-[#2962FF]" />
                <span>{item.dateStr}</span>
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
