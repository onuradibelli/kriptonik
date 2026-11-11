import { SITE_URL } from '../../lib/site-url';
import { buildPageMetadata } from '../../lib/seo';
import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { GLOSSARY, GLOSSARY_CATEGORIES } from '../../lib/glossary';
import SozlukBrowser from './SozlukBrowser';
import AdSlot from '../../components/AdSlot';
import { getAdsConfig } from '../../lib/site-content';

export const metadata: Metadata = buildPageMetadata({
  title: 'Kripto Sözlük — 60+ Terim, Sade Türkçe Açıklamalar | Kriptonik',
  description: 'Likidasyon, fonlama oranı, açık pozisyon, vesting gibi kripto terimlerinin sade Türkçe açıklamaları — terminal verileriyle bağlantılı sözlük.',
  path: '/sozluk/',
});

export default function GlossaryHubPage() {
  const ads = getAdsConfig();
  const definedTermSetJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'DefinedTermSet',
    name: 'Kriptonik Kripto Sözlüğü',
    url: SITE_URL + '/sozluk/',
    inLanguage: 'tr-TR',
    description: 'Kripto para terimlerinin Türkçe açıklamaları',
    hasDefinedTerm: GLOSSARY.map((t) => ({
      '@type': 'DefinedTerm',
      name: t.term,
      alternateName: t.en,
      description: t.shortDef,
      url: `${SITE_URL}/sozluk/${t.slug}/`,
    })),
  };

  return (
    <div className="space-y-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(definedTermSetJsonLd) }} />

      <div className="space-y-2">
        <nav className="flex items-center gap-2 text-xs text-[var(--card-muted)] font-mono">
          <Link href="/" className="hover:text-[var(--foreground)]">Kriptonik</Link>
          <span>/</span>
          <span className="text-[var(--foreground)] font-semibold">Sözlük</span>
        </nav>
        <h1 className="text-2xl sm:text-3xl font-black text-[var(--foreground)] tracking-tight">
          Kripto Sözlüğü
        </h1>
        <p className="text-sm text-[var(--card-muted)] max-w-3xl leading-relaxed">
          {GLOSSARY.length} terim — blok zincirinden fonlama oranına, soğuk cüzdandan likidasyona kadar kripto
          dünyasının her terimi sade Türkçe, gerçekçi örnekler ve ilgili canlı araçlara bağlantılarla açıklanır.
          Her terim kendi detaylı sayfasına sahiptir.
        </p>
      </div>

      <h2 className="text-xl font-black text-[var(--foreground)] tracking-tight">Terimleri Keşfet</h2>
      <SozlukBrowser categories={[...GLOSSARY_CATEGORIES]} terms={GLOSSARY} />

      <AdSlot adClient={ads.client} slotId={ads.glossaryBottom} className="mt-6" />

      <p className="text-[11px] text-[var(--card-muted)] border-t border-[var(--border)] pt-4">
        ⓘ Sözlük içerikleri bilgilendirme amaçlıdır; yatırım veya işlem tavsiyesi değildir. Terim tanımları zamanla
        güncellenir ve genişletilir.
      </p>
    </div>
  );
}