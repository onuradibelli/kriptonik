'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Newspaper, Clock, ArrowRight, Zap } from 'lucide-react';

interface NewsItem {
  id: number;
  slug: string;
  title: string;
  summary: string;
  category: string;
  image_url?: string | null;
  is_breaking: number;
  created_at: number;
}

function getDefaultHaberCover(category?: string): string {
  const c = (category || '').toLowerCase();
  if (c.includes('etf') || c.includes('kurumsal')) return '/images/haber/etf-kurumsal.png';
  if (c.includes('düzenleme') || c.includes('regülasyon')) return '/images/haber/duzenleme.png';
  if (c.includes('teknoloji') || c.includes('protokol')) return '/images/haber/teknoloji.png';
  if (c.includes('zincir') || c.includes('on-chain')) return '/images/haber/zincir-ustu.png';
  if (c.includes('piyasa')) return '/images/haber/piyasa.png';
  return '/images/haber/son-dakika.png';
}

export default function NewsHubClient() {
  const [items, setItems] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/news')
      .then((r) => r.json())
      .then((d) => {
        if (d?.ok && Array.isArray(d.items)) setItems(d.items);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      <div className="space-y-2">
        <nav className="flex items-center gap-2 text-xs text-[var(--card-muted)] font-mono">
          <Link href="/" className="hover:text-[var(--foreground)]">Kriptonik</Link>
          <span>/</span>
          <span className="text-[var(--foreground)] font-semibold">Haberler</span>
        </nav>
        <h1 className="text-2xl sm:text-3xl font-black text-[var(--foreground)] tracking-tight flex items-center gap-2.5">
          <Newspaper className="h-7 w-7 text-[#2962FF]" />
          Son Dakika &amp; Gelişmeler
        </h1>
        <p className="text-sm text-[var(--card-muted)] max-w-2xl leading-relaxed">
          Kripto piyasasındaki anlık gelişmeler, önemli duyurular ve editör notları. Bilgilendirme amaçlıdır; yatırım tavsiyesi değildir.
        </p>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-44 rounded-2xl border border-[var(--border)] bg-[var(--card)] animate-pulse" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-8 text-center space-y-3">
          <p className="text-base font-bold text-[var(--foreground)]">Henüz eklenmiş bir son dakika haberi bulunmuyor.</p>
          <p className="text-sm text-[var(--card-muted)]">Canlı piyasa verileri ve günlük analizler için Piyasa Özeti veya Rehberler bölümünü inceleyebilirsiniz.</p>
          <div className="flex items-center justify-center gap-3 pt-2">
            <Link href="/bulten/" className="rounded-xl bg-[#2962FF] px-4 py-2 text-xs font-bold text-white">Piyasa Özeti</Link>
            <Link href="/rehber/" className="rounded-xl border border-[var(--border)] px-4 py-2 text-xs font-bold text-[var(--foreground)]">Kripto Rehberleri</Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {items.map((item) => (
            <Link
              key={item.id}
              href={`/haber/${item.slug}/`}
              className="group rounded-2xl overflow-hidden border border-[var(--border)] bg-[var(--card)] flex flex-col hover:border-[#2962FF] transition-all"
            >
              <img
                src={item.image_url || getDefaultHaberCover(item.category)}
                alt={item.title}
                className="w-full aspect-[16/9] object-cover bg-[#080f1b]"
                loading="lazy"
              />
              <div className="p-5 flex flex-col gap-3 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 rounded-md bg-[#2962FF]/10 text-[#2962FF] px-2.5 py-0.5 text-[11px] font-bold">
                    {item.is_breaking === 1 && <Zap className="h-3 w-3 text-[#FF3B56]" />}
                    {item.category || 'Son Dakika'}
                  </span>
                  <span className="text-[11px] text-[var(--card-muted)] flex items-center gap-1 font-mono">
                    <Clock className="h-3 w-3" />
                    {new Date(Number(item.created_at)).toLocaleDateString('tr-TR', {
                      day: 'numeric',
                      month: 'short',
                      hour: '2-digit',
                      minute: '2-digit',
                      timeZone: 'Europe/Istanbul',
                    })}
                  </span>
                </div>
                <h2 className="text-lg font-black text-[var(--foreground)] group-hover:text-[#2962FF] transition-colors leading-snug">
                  {item.title}
                </h2>
                <p className="text-sm text-[var(--foreground)]/80 leading-relaxed line-clamp-3">{item.summary}</p>
                <span className="mt-auto pt-2 text-xs font-bold text-[#2962FF] flex items-center gap-1">
                  Haberi Oku <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
