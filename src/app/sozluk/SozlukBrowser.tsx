'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { Search } from 'lucide-react';
import type { GlossaryTerm } from '../../lib/glossary-types';

interface SozlukBrowserProps {
  categories: string[];
  terms: GlossaryTerm[];
}

export default function SozlukBrowser({ categories, terms }: SozlukBrowserProps) {
  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('TÜMÜ');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return terms.filter((t) => {
      if (activeCategory !== 'TÜMÜ' && t.category !== activeCategory) return false;
      if (!q) return true;
      return (
        t.term.toLowerCase().includes(q) ||
        t.en.toLowerCase().includes(q) ||
        t.shortDef.toLowerCase().includes(q)
      );
    }).sort((a, b) => a.term.localeCompare(b.term, 'tr'));
  }, [query, activeCategory, terms]);

  return (
    <div className="space-y-4">
      {/* Arama */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--card-muted)]" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Terim ara (örn. likidasyon, seed, fonlama...)"
          aria-label="Sözlükte ara"
          className="w-full rounded-xl border border-[var(--border)] bg-[var(--card)] pl-10 pr-4 py-3 text-sm text-[var(--foreground)] placeholder-[var(--card-muted)] outline-none focus:border-[var(--tab-active-bg)] transition-colors"
        />
      </div>

      {/* Kategori filtreleri */}
      <div className="flex flex-wrap gap-2">
        {['TÜMÜ', ...categories].map((cat) => (
          <button
            key={cat}
            onClick={() => setActiveCategory(cat)}
            aria-pressed={activeCategory === cat}
            className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition-all cursor-pointer ${
              activeCategory === cat
                ? 'bg-[var(--tab-active-bg)] text-white shadow-xs'
                : 'border border-[var(--border)] text-[var(--card-muted)] hover:text-[var(--foreground)]'
            }`}
          >
            {cat === 'TÜMÜ' ? 'Tüm Terimler' : cat}
          </button>
        ))}
      </div>

      {/* Sonuç kartları */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {filtered.map((t) => (
          <Link
            key={t.slug}
            href={`/sozluk/${t.slug}/`}
            className="group rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 flex flex-col gap-1.5 hover:border-[var(--tab-active-bg)] transition-all"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-black text-[var(--foreground)] group-hover:text-[var(--tab-active-bg)] transition-colors">
                {t.term}
              </span>
              <span className="text-[11px] font-mono text-[var(--card-muted)] shrink-0">{t.category}</span>
            </div>
            <p className="text-[12px] text-[var(--card-muted)] leading-snug line-clamp-2">{t.shortDef}</p>
          </Link>
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="text-center py-10 text-sm text-[var(--card-muted)]">
          Aramanızla eşleşen terim bulunamadı. Farklı bir kelime deneyin.
        </div>
      )}
    </div>
  );
}