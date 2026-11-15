'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, BookOpen, ExternalLink } from 'lucide-react';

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

export default function BreakingNewsTicker({ items: staticNews = [] }: BreakingNewsTickerProps) {
  const [liveNews, setLiveNews] = useState<NewsItem[]>([]);
  const [fngData, setFngData] = useState<{ value: number; label: string } | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);

  // Canlı otomatik haberleri ve Korku & Açgözlülük verisini çek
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
      } catch { /* sessizce statik habere dön */ }

      try {
        const fngRes = await fetch('/api/fng', { cache: 'no-store' });
        if (fngRes.ok) {
          const fngJson = await fngRes.json();
          const first = fngJson.items?.[0];
          if (first && typeof first.value === 'number' && active) {
            const v = first.value;
            const label = v <= 25 ? 'Aşırı Korku' : v <= 45 ? 'Korku' : v <= 55 ? 'Nötr' : v <= 75 ? 'Açgözlülük' : 'Aşırı Açgözlülük';
            setFngData({ value: v, label });
          }
        }
      } catch { /* sessiz geç */ }
    };
    load();
    const timer = setInterval(load, 120000);
    return () => { active = false; clearInterval(timer); };
  }, []);

  const news = liveNews.length > 0 ? liveNews : staticNews;
  const [typedText, setTypedText] = useState('');
  const [isTypingDone, setIsTypingDone] = useState(false);
  const typeTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const currentNews = news[currentIndex];

  // Auto-rotate: 8 saniyede bir sonraki habere geç
  useEffect(() => {
    if (news.length <= 1) return;
    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % news.length);
    }, 8000);
    return () => clearInterval(timer);
  }, [news.length]);

  // Typewriter: currentIndex değişince metni harf harf yaz
  useEffect(() => {
    const current = news[currentIndex];
    if (!current) { setTypedText(''); setIsTypingDone(false); return; }
    const target = current.title || '';
    if(window.matchMedia('(prefers-reduced-motion: reduce)').matches){setTypedText(target);setIsTypingDone(true);return;}
    setTypedText('');
    setIsTypingDone(false);
    if (typeTimerRef.current) clearInterval(typeTimerRef.current);

    let i = 0;
    typeTimerRef.current = setInterval(() => {
      if (i < target.length) {
        setTypedText(target.slice(0, i + 1));
        i++;
      } else {
        if (typeTimerRef.current) clearInterval(typeTimerRef.current);
        setIsTypingDone(true);
      }
    }, 15);
    return () => { if (typeTimerRef.current) clearInterval(typeTimerRef.current); };
  }, [currentIndex, news]);

  // Manuel navigasyon (ok butonları) typewriter'ı yeniden başlatır
  const goTo = useCallback((idx: number) => {
    setCurrentIndex(idx);
  }, []);

  if (news.length === 0 || !currentNews) return null;

  return (
    <div className="news-strip w-full select-none overflow-hidden">
      <div className="max-w-7xl mx-auto flex items-center gap-3 px-4 sm:px-6 py-2.5 text-xs">
        {/* Sol rozet */}
        <div className="flex items-center gap-2 shrink-0">
          <span className="flex items-center gap-1.5 rounded-lg bg-[#2962FF]/10 px-2.5 py-1 font-mono font-bold text-[#2962FF] border border-[#2962FF]/20">
            <BookOpen className="h-3.5 w-3.5" />
            <span className="hidden sm:inline text-[11px]">PİYASA GÜNDEMİ</span>
            <span className="sm:hidden text-[11px]">GÜNDEM</span>
          </span>
        </div>

        {/* Orta: haber başlığı + typewriter */}
        <div className="flex-1 min-w-0">
          <Link
            href={currentNews.link}
            className="group flex items-center gap-2 truncate"
          >
            {/* Tag */}
            <span className="rounded-md bg-[var(--card)] border border-[var(--border)] px-2 py-0.5 font-mono text-[11px] font-bold text-[var(--card-muted)] shrink-0 hidden md:inline-block">
              {currentNews.tag}
            </span>

            {/* Typewriter başlık */}
            <span className="truncate font-medium text-[13px] text-[var(--foreground)]">
              {typedText}
              <span
                className={`inline-block w-[2px] h-[14px] ml-0.5 align-middle ${isTypingDone ? 'animate-pulse' : ''}`}
                style={{ backgroundColor: isTypingDone ? '#2962FF' : '#00E699' }}
              />
            </span>

            {/* Highlight — yalnızca yazım bittikten sonra */}


            <ExternalLink className="h-3 w-3 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity text-[#2962FF]" />
          </Link>
        </div>

        {/* Korku & Açgözlülük Rozeti */}
        {fngData && (
          <span
            title={`Korku & Açgözlülük Endeksi: ${fngData.value}/100 (${fngData.label})`}
            className="hidden lg:inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--card)] px-2.5 py-0.5 font-mono text-[11px] font-bold shrink-0"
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
            <span className={fngData.value >= 55 ? 'text-[#00E699]' : fngData.value <= 45 ? 'text-[#FF3B56]' : 'text-amber-400'}>
              {fngData.value} · {fngData.label}
            </span>
          </span>
        )}

        {/* Sağ: tarih + navigasyon */}
        <div className="flex items-center gap-2 shrink-0 text-xs font-mono text-[var(--card-muted)]">
          <span className="hidden md:inline text-[11px] font-semibold">{currentNews.date}</span>
          <div className="flex items-center gap-0.5 border-l border-[var(--border)] pl-2">
            <button
              onClick={() => goTo((currentIndex - 1 + news.length) % news.length)}
              className="p-1 rounded-md hover:bg-[var(--card-subtle)] text-[var(--card-muted)] hover:text-[var(--foreground)] transition-colors"
              aria-label="Önceki haber"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <span className="text-[11px] font-bold px-1 tabular-nums">
              {currentIndex + 1}/{news.length}
            </span>
            <button
              onClick={() => goTo((currentIndex + 1) % news.length)}
              className="p-1 rounded-md hover:bg-[var(--card-subtle)] text-[var(--card-muted)] hover:text-[var(--foreground)] transition-colors"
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