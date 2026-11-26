'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Clock, Zap } from 'lucide-react';

interface NewsArticle {
  id: number;
  slug: string;
  title: string;
  summary: string;
  content: string;
  category: string;
  image_url?: string | null;
  is_breaking: number;
  created_at: number;
}

export default function NewsArticleClient() {
  const [article, setArticle] = useState<NewsArticle | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    let slug = params.get('s') || '';
    if (!slug) {
      const parts = window.location.pathname.split('/').filter(Boolean);
      if (parts[0] === 'haber' && parts[1] && parts[1] !== 'oku') {
        slug = parts[1];
      }
    }
    if (!slug) {
      setLoading(false);
      return;
    }
    fetch(`/api/news?slug=${encodeURIComponent(slug)}`)
      .then((r) => r.json())
      .then((d) => {
        if (d?.ok && d.article) {
          setArticle(d.article);
          document.title = `${d.article.title} | Kriptonik`;
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="h-10 w-2/3 rounded-xl bg-[var(--card)] animate-pulse" />
        <div className="h-64 rounded-2xl bg-[var(--card)] animate-pulse" />
      </div>
    );
  }

  if (!article) {
    return (
      <div className="max-w-3xl mx-auto rounded-2xl border border-[var(--border)] bg-[var(--card)] p-8 text-center space-y-4">
        <h1 className="text-xl font-black text-[var(--foreground)]">Haber bulunamadı</h1>
        <p className="text-sm text-[var(--card-muted)]">Aradığınız haber kaldırılmış veya adresi değişmiş olabilir.</p>
        <Link href="/haber/" className="inline-flex items-center gap-2 rounded-xl bg-[#2962FF] px-4 py-2 text-xs font-bold text-white">
          <ArrowLeft className="h-4 w-4" /> Tüm Haberlere Dön
        </Link>
      </div>
    );
  }

  const paragraphs = article.content
    .split(/\n{2,}|\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <div className="space-y-8 max-w-3xl mx-auto">
      <div className="space-y-3">
        <nav className="flex items-center gap-2 text-xs text-[var(--card-muted)] font-mono">
          <Link href="/" className="hover:text-[var(--foreground)]">Kriptonik</Link>
          <span>/</span>
          <Link href="/haber/" className="hover:text-[var(--foreground)]">Haberler</Link>
          <span>/</span>
          <span className="text-[var(--foreground)] font-semibold">{article.category}</span>
        </nav>

        <h1 className="text-2xl sm:text-3xl font-black text-[var(--foreground)] tracking-tight leading-snug">
          {article.title}
        </h1>

        <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--card-muted)]">
          <span className="inline-flex items-center gap-1 rounded-md bg-[#2962FF]/10 text-[#2962FF] px-2.5 py-0.5 font-bold">
            {article.is_breaking === 1 && <Zap className="h-3 w-3 text-[#FF3B56]" />}
            {article.category || 'Son Dakika'}
          </span>
          <span className="flex items-center gap-1 font-mono">
            <Clock className="h-3.5 w-3.5" />
            {new Date(Number(article.created_at)).toLocaleString('tr-TR', {
              day: 'numeric',
              month: 'long',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
              timeZone: 'Europe/Istanbul',
            })}
          </span>
          <span>· Kriptonik Editoryal</span>
        </div>
      </div>

      {article.image_url && (
        <figure>
          <img
            src={article.image_url}
            alt={article.title}
            className="rounded-2xl w-full max-h-[460px] object-cover border border-[var(--border)] bg-[#080f1b]"
          />
        </figure>
      )}

      <article className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 sm:p-8 shadow-sm space-y-5">
        {paragraphs.map((p, idx) => (
          <p key={idx} className="text-[16px] sm:text-[16.5px] leading-[1.8] text-[var(--foreground)]/90">
            {p}
          </p>
        ))}
      </article>

      <div className="flex items-center justify-between pt-2">
        <Link href="/haber/" className="inline-flex items-center gap-2 text-sm font-bold text-[#2962FF] hover:underline">
          <ArrowLeft className="h-4 w-4" /> Tüm Haberlere Dön
        </Link>
        <Link href="/bulten/" className="text-sm font-bold text-[var(--card-muted)] hover:text-[var(--foreground)]">
          Piyasa Özeti →
        </Link>
      </div>

      <p className="text-[11px] text-[var(--card-muted)] border-t border-[var(--border)] pt-4">
        ⓘ Bu içerik bilgilendirme amaçlıdır; yatırım veya işlem tavsiyesi değildir. Kripto varlıklar yüksek risk içerir —
        bkz. <Link href="/risk-bildirimi/" className="underline hover:text-[var(--foreground)]">Risk Bildirimi</Link>.
      </p>
    </div>
  );
}
