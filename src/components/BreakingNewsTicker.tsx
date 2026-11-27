'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, ExternalLink } from 'lucide-react';

interface NewsItem {
  id: number;
  tag: string;
  title: string;
  date: string;
  link: string;
  highlight?: string;
}

interface BreakingNewsTickerProps {
  items?: NewsItem[];
}

const getTagBadgeStyle = (tag: string) => {
  const t = (tag || '').toUpperCase();
  if (t.includes('SON DAKİKA') || t.includes('BREAKING') || t.includes('ACİL')) {
    return 'bg-[#FF3B56] text-white border-[#FF3B56] shadow-sm shadow-[#FF3B56]/25';
  }
  if (t.includes('ETF')) return 'bg-cyan-500/15 text-cyan-500 dark:text-cyan-400 border-cyan-500/30';
  if (t.includes('LİKİD') || t.includes('TÜREV')) return 'bg-rose-500/15 text-rose-500 dark:text-rose-400 border-rose-500/30';
  if (t.includes('BALİNA')) return 'bg-emerald-500/15 text-[#00A86B] dark:text-[#00E699] border-[#00E699]/30';
  if (t.includes('PSİKOLOJİ') || t.includes('DUYARLI')) return 'bg-purple-500/15 text-purple-600 dark:text-purple-400 border-purple-500/30';
  if (t.includes('DÖVİZ') || t.includes('ARBİTRAJ')) return 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30';
  if (t.includes('KİLİT')) return 'bg-sky-500/15 text-sky-600 dark:text-sky-400 border-sky-500/30';
  if (t.includes('ISI')) return 'bg-orange-500/15 text-orange-600 dark:text-orange-400 border-orange-500/30';
  if (t.includes('HESAP')) return 'bg-blue-500/15 text-[#2962FF] border-[#2962FF]/30';
  return 'bg-[#2962FF]/12 text-[#2962FF] border-[#2962FF]/30';
};

export default function BreakingNewsTicker({ items: staticNews = [] }: BreakingNewsTickerProps) {
  const [liveNews, setLiveNews] = useState<NewsItem[]>([]);
  const [fngData, setFngData] = useState<{ value: number; label: string } | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
    setIsPaused(true);
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const diff = e.changedTouches[0].clientX - touchStartX.current;
    if (Math.abs(diff) > 40) {
      if (diff > 0) prevItem();
      else nextItem();
    }
    touchStartX.current = null;
    setIsPaused(false);
  };

  // Canlı otomatik haberleri ve Korku & Açgözlülük verisini arka planda çek
  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const res = await fetch('/api/announcements-live', { cache: 'no-store' });
        if (res.ok) {
          const json = await res.json();
          if (json.items && Array.isArray(json.items) && json.items.length > 0 && active) {
            setLiveNews(json.items);
          }
        }
      } catch {
        /* sessizce statik habere dön */
      }

      try {
        const fngRes = await fetch('/api/fng', { cache: 'no-store' });
        if (fngRes.ok) {
          const fngJson = await fngRes.json();
          const first = fngJson.items?.[0];
          if (first && typeof first.value === 'number' && active) {
            const v = first.value;
            const label =
              v <= 25 ? 'Aşırı Korku' : v <= 45 ? 'Korku' : v <= 55 ? 'Nötr' : v <= 75 ? 'Açgözlülük' : 'Aşırı Açgözlülük';
            setFngData({ value: v, label });
          }
        }
      } catch {
        /* sessiz geç */
      }
    };
    load();
    const timer = setInterval(load, 120000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  const news = liveNews.length > 0 ? liveNews : staticNews;

  // Smooth slide change with directional cross-fade
  const changeIndex = useCallback(
    (newIdx: number) => {
      setIsTransitioning(true);
      setTimeout(() => {
        setCurrentIndex(newIdx);
        setIsTransitioning(false);
      }, 160);
    },
    []
  );

  const nextItem = useCallback(() => {
    if (news.length <= 1) return;
    changeIndex((currentIndex + 1) % news.length);
  }, [currentIndex, news.length, changeIndex]);

  const prevItem = useCallback(() => {
    if (news.length <= 1) return;
    changeIndex((currentIndex - 1 + news.length) % news.length);
  }, [currentIndex, news.length, changeIndex]);

  // Otomatik rotasyon: kullanıcı üzerine gelince (hover) duraklar
  useEffect(() => {
    if (news.length <= 1 || isPaused) return;
    const timer = setInterval(() => {
      nextItem();
    }, 6500);
    return () => clearInterval(timer);
  }, [news.length, isPaused, nextItem]);

  const currentNews = news[currentIndex];
  if (news.length === 0 || !currentNews) return null;

  return (
    <div
      className="news-strip w-full border-b border-[var(--border)] bg-[var(--card)]/60 backdrop-blur-md select-none transition-colors duration-200"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      role="region"
      aria-label="Piyasa Gündemi Ticker"
    >
      <div className="max-w-7xl mx-auto flex items-center gap-2 sm:gap-3 px-2.5 sm:px-6 py-1.5 sm:py-2 text-xs">
        {/* Desktop: PİYASA GÜNDEMİ Rozeti */}
        <div className="hidden sm:flex items-center gap-2 shrink-0">
          <span className="flex items-center gap-1.5 rounded-lg bg-[#2962FF]/10 dark:bg-[#2962FF]/15 px-2.5 py-1 font-mono font-black text-[#2962FF] border border-[#2962FF]/25 shadow-xs">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#00E699] opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-[#00E699]" />
            </span>
            <span className="text-[11px] tracking-wide">PİYASA GÜNDEMİ</span>
          </span>
        </div>

        {/* Mobil: Kompakt Canlı Rozet (Yeşil Sinyal Noktası + Kategori) */}
        <div className="sm:hidden flex items-center shrink-0">
          <span
            className={`inline-flex items-center gap-1 whitespace-nowrap rounded-md border px-1.5 py-0.5 font-mono text-[10px] font-black uppercase tracking-wider shadow-2xs ${getTagBadgeStyle(
              currentNews.tag
            )}`}
          >
            <span className="relative flex h-1.5 w-1.5 shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#00E699] opacity-75" />
              <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-[#00E699]" />
            </span>
            <span>{currentNews.tag}</span>
          </span>
        </div>

        {/* Mobil: Kayan Yazı (Marquee Ticker) — Yazının hiçbir kısmı kırpılmaz, kesintisiz kayar */}
        <div className="sm:hidden flex-1 min-w-0 overflow-hidden relative [mask-image:linear-gradient(to_right,transparent,black_6px,black_calc(100%-6px),transparent)]">
          <Link
            href={currentNews.link}
            className={`block py-0.5 transition-opacity duration-150 ${
              isTransitioning ? 'opacity-0' : 'opacity-100'
            }`}
          >
            <div
              key={currentIndex}
              className={`ticker-marquee-track ${isPaused ? 'is-paused' : ''}`}
            >
              <span className="text-[12px] font-semibold text-[var(--foreground)] pr-10 inline-block">
                {currentNews.title}
              </span>
              <span
                className="text-[12px] font-semibold text-[var(--foreground)] pr-10 inline-block"
                aria-hidden="true"
              >
                {currentNews.title}
              </span>
            </div>
          </Link>
        </div>

        {/* Masaüstü: Standart Akıcı Fading / Sliding Haber Kartı */}
        <div className="hidden sm:block flex-1 min-w-0 overflow-hidden">
          <Link
            href={currentNews.link}
            className={`group flex items-center gap-2 py-0.5 transition-all duration-150 transform ${
              isTransitioning
                ? 'opacity-0 -translate-y-1 scale-[0.99]'
                : 'opacity-100 translate-y-0 scale-100'
            }`}
          >
            <span
              className={`rounded-md border px-2 py-0.5 font-mono text-[11px] font-black uppercase tracking-wider shrink-0 shadow-2xs ${getTagBadgeStyle(
                currentNews.tag
              )}`}
            >
              {currentNews.tag}
            </span>

            <span className="truncate text-[13px] font-semibold text-[var(--foreground)] group-hover:text-[#2962FF] transition-colors tracking-tight">
              {currentNews.title}
              {currentNews.highlight && (
                <span className="hidden xl:inline text-[var(--card-muted)] font-normal ml-2">
                  — {currentNews.highlight}
                </span>
              )}
            </span>

            <ExternalLink className="h-3 w-3 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity text-[#2962FF] hidden sm:block" />
          </Link>
        </div>

        {/* Sağ: Korku & Açgözlülük Rozeti (Büyük Ekran) */}
        {fngData && (
          <span
            title={`Korku & Açgözlülük Endeksi: ${fngData.value}/100 (${fngData.label})`}
            className="hidden lg:inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--background)] px-2.5 py-1 font-mono text-[11px] font-bold shrink-0 shadow-2xs"
          >
            <span
              className={`h-2 w-2 rounded-full ${
                fngData.value >= 55
                  ? 'bg-[#00E699]'
                  : fngData.value <= 45
                  ? 'bg-[#FF3B56]'
                  : 'bg-amber-400'
              }`}
            />
            <span className="text-[var(--card-muted)]">Duyarlılık:</span>
            <span
              className={
                fngData.value >= 55
                  ? 'text-[#00A86B] dark:text-[#00E699]'
                  : fngData.value <= 45
                  ? 'text-[#FF3B56]'
                  : 'text-amber-500 dark:text-amber-400'
              }
            >
              {fngData.value} · {fngData.label}
            </span>
          </span>
        )}

        {/* Sağ: Ticker Navigasyon Kontrolü */}
        <div className="flex items-center gap-1 shrink-0 text-xs font-mono text-[var(--card-muted)]">
          <span className="hidden md:inline text-[11px] font-medium text-[var(--card-muted)] mr-1">
            {currentNews.date}
          </span>
          <div className="flex items-center gap-0.5 sm:border-l sm:border-[var(--border)] sm:pl-2">
            <button
              onClick={prevItem}
              className="p-1 rounded-md hover:bg-[var(--card-subtle)] text-[var(--card-muted)] hover:text-[var(--foreground)] transition-colors cursor-pointer"
              aria-label="Önceki haber"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <span className="text-[10px] sm:text-[11px] font-bold px-0.5 sm:px-1 tabular-nums text-[var(--foreground)]">
              {(currentIndex + 1).toString().padStart(2, '0')}/{news.length.toString().padStart(2, '0')}
            </span>
            <button
              onClick={nextItem}
              className="p-1 rounded-md hover:bg-[var(--card-subtle)] text-[var(--card-muted)] hover:text-[var(--foreground)] transition-colors cursor-pointer"
              aria-label="Sonraki haber"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
