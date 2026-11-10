'use client';

import React, { useState, useEffect } from 'react';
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

export default function BreakingNewsTicker({ items: news = [] }: BreakingNewsTickerProps) {
  if (news.length === 0) return null;
  
  const [currentIndex, setCurrentIndex] = useState(0);
  const [typedText, setTypedText] = useState('');

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % news.length);
    }, 8000);
    return () => clearInterval(timer);
  }, [news.length]);

  // Typewriter effect — başlık harf harf yazılır
  useEffect(() => {
    const current = news[currentIndex];
    if (!current) { setTypedText(''); return; }
    const target = current.title || '';
    setTypedText('');
    let i = 0;
    const typeTimer = setInterval(() => {
      if (i < target.length) {
        setTypedText(target.slice(0, i + 1));
        i++;
      } else {
        clearInterval(typeTimer);
      }
    }, 25);
    return () => clearInterval(typeTimer);
  }, [currentIndex, news]);

  const currentNews = news[currentIndex];

  return (
    <div className="w-full border-b border-[var(--border)] bg-[var(--background)] px-4 py-2 select-none">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-3 text-xs">
        {/* Left Badge */}
        <div className="flex items-center gap-2 shrink-0">
          <span className="flex items-center gap-1.5 rounded-lg bg-[#2962FF]/10 px-2.5 py-1 font-mono font-bold text-[#2962FF] border border-[#2962FF]/20">
            <BookOpen className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">PİYASA GÜNDEMİ</span>
            <span className="sm:hidden">GÜNDEM</span>
          </span>
          <span className="rounded bg-[var(--card)] px-1.5 py-0.5 font-mono text-[11px] font-bold text-[var(--card-muted)] border border-[var(--border)] hidden md:inline">
            {currentNews.tag}
          </span>
        </div>

        {/* Center Headline */}
        <div className="flex-1 min-w-0 overflow-hidden border-y border-[#2962FF]/25 bg-gradient-to-r from-[#2962FF]/8 via-transparent to-[#00E699]/8">
          <Link
            href={currentNews.link}
            className="group flex items-center gap-2 truncate text-[var(--foreground)] hover:text-[#2962FF] transition-colors"
          >
            <span className="truncate font-medium">{typedText}<span className="animate-pulse text-[#2962FF] font-black">▎</span></span>
            {typedText === (currentNews.title || '') && currentNews.highlight && (
              <span className="hidden lg:inline text-[var(--card-muted)] font-mono text-[12px] truncate">
                — {currentNews.highlight}
              </span>
            )}
            <ExternalLink className="h-3 w-3 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity text-[#2962FF]" />
          </Link>
        </div>

        {/* Right Date & Controls */}
        <div className="flex items-center gap-2 shrink-0 text-xs font-mono text-[var(--card-muted)]">
          <span className="hidden sm:inline text-[12px] font-semibold">{currentNews.date}</span>
          <div className="flex items-center gap-0.5 border-l border-[var(--border)] pl-2">
            <button
              onClick={() => setCurrentIndex((prev) => (prev - 1 + news.length) % news.length)}
              className="p-1 rounded hover:bg-[var(--card-subtle)] text-[var(--card-muted)] hover:text-[var(--foreground)] transition-colors"
              aria-label="Önceki haber"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <span className="text-[11px] font-bold px-1">
              {currentIndex + 1}/{news.length}
            </span>
            <button
              onClick={() => setCurrentIndex((prev) => (prev + 1) % news.length)}
              className="p-1 rounded hover:bg-[var(--card-subtle)] text-[var(--card-muted)] hover:text-[var(--foreground)] transition-colors"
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
