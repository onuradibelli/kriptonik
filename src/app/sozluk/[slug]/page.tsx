import { SITE_URL } from '../../../lib/site-url';
import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { GLOSSARY, getTerm, getRelatedTerms } from '../../../lib/glossary';
import { ArrowRight, Lightbulb, BookOpen } from 'lucide-react';

export function generateStaticParams() {
  return GLOSSARY.map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const term = getTerm(slug);
  if (!term) return {};
  return {
    title: `${term.term} Nedir? (${term.en}) — Kripto Sözlüğü`,
    description: term.shortDef.slice(0, 155),
    alternates: {
      canonical: `${SITE_URL}/sozluk/${term.slug}/`
    },
    openGraph: {
      title: `${term.term} Nedir? | Kriptonik Kripto Sözlüğü`,
      description: term.shortDef.slice(0, 155),
      url: `${SITE_URL}/sozluk/${term.slug}/`,
      type: 'article',
    },
  };
}

export default async function GlossaryTermPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const term = getTerm(slug);
  if (!term) notFound();

  const related = getRelatedTerms(term);

  const definedTermJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'DefinedTerm',
    name: term.term,
    alternateName: term.en,
    description: term.shortDef,
    url: `${SITE_URL}/sozluk/${term.slug}/`,
    inDefinedTermSet: {
      '@type': 'DefinedTermSet',
      name: 'Kriptonik Kripto Sözlüğü',
      url: SITE_URL + '/sozluk/',
    },
    inLanguage: 'tr-TR',
  };

  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: `${term.term} nedir?`,
        acceptedAnswer: { '@type': 'Answer', text: term.shortDef },
      },
      {
        '@type': 'Question',
        name: `${term.term} (${term.en}) Türkçesi ne demek?`,
        acceptedAnswer: { '@type': 'Answer', text: `${term.term}, kripto para literatüründeki "${term.en}" kavramının karşılığıdır. ${term.shortDef}` },
      },
    ],
  };

  return (
    <div className="space-y-8 max-w-3xl mx-auto">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(definedTermJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />

      <div className="space-y-2">
        <nav className="flex items-center gap-2 text-xs text-[var(--card-muted)] font-mono flex-wrap">
          <Link href="/" className="hover:text-[var(--foreground)]">Kriptonik</Link>
          <span>/</span>
          <Link href="/sozluk/" className="hover:text-[var(--foreground)]">Sözlük</Link>
          <span>/</span>
          <span className="text-[var(--foreground)] font-semibold">{term.category}</span>
        </nav>
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <h1 className="text-2xl sm:text-3xl font-black text-[var(--foreground)] tracking-tight">
            {term.term} Nedir?
          </h1>
          <span className="rounded-md bg-[#2962FF]/10 text-[#2962FF] px-2.5 py-1 text-[11px] font-bold">
            {term.category}
          </span>
        </div>
        <p className="text-xs text-[var(--card-muted)] font-mono">
          İngilizce karşılığı: <span className="text-[var(--foreground)] font-bold">{term.en}</span>
        </p>
      </div>

      <section className="rounded-2xl border border-[#2962FF]/25 bg-[#2962FF]/5 p-5 sm:p-6">
        <h2 className="text-sm font-black text-[var(--foreground)] mb-2">Kısa Tanım</h2>
        <p className="text-[16px] leading-[1.72] text-[var(--foreground)] font-medium">{term.shortDef}</p>
      </section>

      <article className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 sm:p-8 shadow-sm space-y-5">
        <h2 className="text-xl font-black text-[var(--foreground)] tracking-tight pb-2 border-b border-[var(--border)]/70">Detaylı Açıklama</h2>
        {term.body.map((p, i) => (
          <p key={i} className="text-[16px] sm:text-[16.5px] leading-[1.8] text-[var(--foreground)]/90">{p}</p>
        ))}
      </article>

      {term.example && (
        <section className="rounded-2xl border border-[#00E699]/25 bg-[#00E699]/5 p-5 space-y-1.5">
          <h2 className="text-sm font-black text-[var(--foreground)] flex items-center gap-2">
            <Lightbulb className="h-4 w-4 text-[#00E699]" />
            Örnek
          </h2>
          <p className="text-sm leading-relaxed text-[var(--foreground)]">{term.example}</p>
        </section>
      )}

      {related.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-base font-black text-[var(--foreground)] flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-[#2962FF]" />
            İlgili Terimler
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {related.map((r) => (
              <Link
                key={r.slug}
                href={`/sozluk/${r.slug}/`}
                className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 hover:border-[var(--tab-active-bg)] transition-all group"
              >
                <p className="text-sm font-bold text-[var(--foreground)] group-hover:text-[var(--tab-active-bg)] transition-colors">
                  {r.term}
                </p>
                <p className="mt-1 text-[11px] text-[var(--card-muted)] line-clamp-2">{r.shortDef}</p>
              </Link>
            ))}
          </div>
        </section>
      )}

      <Link
        href="/sozluk/"
        className="flex items-center gap-2 text-sm font-bold text-[var(--tab-active-bg)] hover:underline"
      >
        <ArrowRight className="h-4 w-4 rotate-180" />
        Tüm sözlük terimlerine dön
      </Link>

      <p className="text-[11px] text-[var(--card-muted)] border-t border-[var(--border)] pt-4">
        ⓘ Bu tanım bilgilendirme amaçlıdır; yatırım veya işlem tavsiyesi değildir. Kripto varlıklar yüksek risk içerir —
        bkz. <Link href="/risk-bildirimi/" className="underline hover:text-[var(--foreground)]">Risk Bildirimi</Link>.
      </p>
    </div>
  );
}