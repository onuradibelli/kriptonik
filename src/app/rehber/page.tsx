import ContentFilter from '../../components/ContentFilter';
import { SITE_URL } from '../../lib/site-url';
import { buildPageMetadata } from '../../lib/seo';
import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { GUIDES } from '../../lib/guides';
import { BookOpen, Clock, ArrowRight } from 'lucide-react';

export const metadata: Metadata = buildPageMetadata({
  title: 'Kripto Rehberleri — Likidasyon, Fonlama, Risk ve Güvenlik',
  description: 'Kripto türev piyasaları, likidasyon mekanizması, fonlama oranları, cüzdan güvenliği ve Bitcoin konularında kaynaklı, verinin sınırlarını açıklayan Türkçe rehberler.',
  path: '/rehber/',
});

export default function GuideHubPage() {
  const itemListJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'Kriptonik Rehberleri',
    url: SITE_URL + '/rehber/',
    inLanguage: 'tr-TR',
    hasPart: GUIDES.map((g) => ({
      '@type': 'Article',
      headline: g.title,
      url: `${SITE_URL}/rehber/${g.slug}/`,
      image: g.hero ? SITE_URL + g.hero : undefined,
    })),
  };

  const orderedGuides = [...GUIDES].sort((a, b) => (b.publishedAt || '').localeCompare(a.publishedAt || '') || a.title.localeCompare(b.title, 'tr'));

  return (
    <div className="space-y-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListJsonLd) }} />

      <div className="space-y-2">
        <nav className="flex items-center gap-2 text-xs text-[var(--card-muted)] font-mono">
          <Link href="/" className="hover:text-[var(--foreground)]">Kriptonik</Link>
          <span>/</span>
          <span className="text-[var(--foreground)] font-semibold">Rehber</span>
        </nav>
        <h1 className="text-2xl sm:text-3xl font-black text-[var(--foreground)] tracking-tight flex items-center gap-2">
          <BookOpen className="h-7 w-7 text-[#2962FF]" />
          Kripto Rehberleri
        </h1>
        <p className="text-sm text-[var(--card-muted)] max-w-3xl leading-relaxed">
          Bitcoin, piyasa verileri, türevler, token ekonomisi ve cüzdan güvenliği üzerine {GUIDES.length} kaynaklı rehber.
          Kavramları, örnek hesapları ve verinin sınırlarını birlikte okuyun. Bilgilendirme amaçlıdır; yatırım tavsiyesi değildir.
        </p>
      </div>

      <ContentFilter><div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {orderedGuides.map((g) => (
          <Link
            data-search-item key={g.slug}
            href={`/rehber/${g.slug}/`}
            className="group rounded-2xl overflow-hidden border border-[var(--border)] bg-[var(--card)] flex flex-col hover:border-[var(--tab-active-bg)] transition-all"
          >
            {g.hero && <img src={g.thumbnail || g.hero} alt={g.heroAlt || g.title} width={600} height={315} loading="lazy" decoding="async" className="w-full aspect-[40/21] object-cover bg-[#080f1b]" />}
            <div className="p-5 flex flex-col gap-3 flex-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="rounded-md bg-[#2962FF]/10 text-[#2962FF] px-2 py-0.5 text-[11px] font-bold">{g.category}</span>
                <span className="text-[11px] text-[var(--card-muted)] flex items-center gap-1"><Clock className="h-3 w-3" /> {g.readMinutes} dk</span>
              </div>
              <h2 className="text-base font-black text-[var(--foreground)] group-hover:text-[var(--tab-active-bg)] transition-colors leading-snug">{g.title}</h2>
              <p className="text-[13px] text-[var(--card-muted)] leading-relaxed line-clamp-3">{g.description}</p>
              <span className="mt-auto pt-2 text-[12px] font-bold text-[var(--tab-active-bg)] flex items-center gap-1">Rehberi Oku <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" /></span>
            </div>
          </Link>
        ))}
      </div></ContentFilter>
    </div>
  );
}