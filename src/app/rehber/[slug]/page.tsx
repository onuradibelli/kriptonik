import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { GUIDES, getGuide } from '../../../lib/guides';
import { Clock, CheckCircle2, ArrowRight, BookOpen } from 'lucide-react';
import AdSlot from '../../../components/AdSlot';
import { getAdsConfig } from '../../../lib/site-content';

export function generateStaticParams() {
  return GUIDES.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const guide = getGuide(slug);
  if (!guide) return {};
  return {
    title: guide.title,
    description: guide.description,
    alternates: {
      canonical: `https://kriptonik.com/rehber/${guide.slug}/`
    },
    openGraph: {
      title: guide.title,
      description: guide.description,
      url: `https://kriptonik.com/rehber/${guide.slug}/`,
      type: 'article',
    },
  };
}

export default async function GuideArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const guide = getGuide(slug);
  if (!guide) notFound();

  const others = GUIDES.filter((g) => g.slug !== guide.slug).slice(0, 3);

  const articleJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: guide.title,
    description: guide.description,
    url: `https://kriptonik.com/rehber/${guide.slug}/`,
    inLanguage: 'tr-TR',
    author: { '@type': 'Organization', name: guide.author || 'Kriptonik Araştırma', url: 'https://kriptonik.com' },
    publisher: { '@type': 'Organization', name: 'Kriptonik', url: 'https://kriptonik.com' },
    ...(guide.publishedAt ? { datePublished: guide.publishedAt } : {}),
    ...(guide.updatedAt ? { dateModified: guide.updatedAt } : {}),
  };

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Kriptonik', item: 'https://kriptonik.com' },
      { '@type': 'ListItem', position: 2, name: 'Rehber', item: 'https://kriptonik.com/rehber/' },
      { '@type': 'ListItem', position: 3, name: guide.category },
    ],
  };

  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: guide.faqs.map((f) => ({
      '@type': 'Question',
      name: f.question,
      acceptedAnswer: { '@type': 'Answer', text: f.answer },
    })),
  };

  const ads = getAdsConfig();

  return (
    <div className="space-y-8 max-w-3xl">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />

      <div className="space-y-2">
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-[var(--card-muted)] font-mono">
          <Link href="/" className="hover:text-[var(--foreground)]">Kriptonik</Link>
          <span aria-hidden="true">/</span>
          <Link href="/rehber/" className="hover:text-[var(--foreground)]">Rehber</Link>
          <span aria-hidden="true">/</span>
          <span className="text-[var(--foreground)] font-semibold">{guide.category}</span>
        </nav>
        {guide.hero && (
          <img src={guide.hero} alt={guide.title} className="rounded-2xl w-full object-cover" />
        )}
        <h1 className="text-2xl sm:text-3xl font-black text-[var(--foreground)] tracking-tight leading-snug mt-2">
          {guide.title}
        </h1>
        <div className="flex items-center gap-3 text-xs text-[var(--card-muted)]">
          <span className="rounded-md bg-[#2962FF]/10 text-[#2962FF] px-2 py-0.5 font-bold">{guide.category}</span>
          <span className="flex items-center gap-1"><Clock className="h-3 w-3" /> {guide.readMinutes} dk okuma</span>
          {guide.publishedAt && (
            <span className="font-mono">
              Yayın: {new Date(guide.publishedAt).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })}
              {guide.updatedAt && guide.updatedAt !== guide.publishedAt && (
                <> · Güncelleme: {new Date(guide.updatedAt).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })}</>
              )}
            </span>
          )}
        </div>
      </div>

      <p className="text-[17px] text-[var(--foreground)] leading-relaxed font-medium">{guide.intro}</p>

      <article className="space-y-8">
        {guide.sections.map((section) => (
          <section key={section.heading} className="space-y-3">
            <h2 className="text-lg sm:text-xl font-black text-[var(--foreground)] tracking-tight">
              {section.heading}
            </h2>
            {section.paragraphs.map((p, i) => (
              <p key={i} className="text-[15px] leading-relaxed text-[var(--card-muted)]">{p}</p>
            ))}
            {section.bullets && (
              <ul className="space-y-2">
                {section.bullets.map((b, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm leading-relaxed text-[var(--card-muted)]">
                    <CheckCircle2 className="h-4 w-4 text-[#00E699] shrink-0 mt-0.5" />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </article>

      <AdSlot adClient={ads.client} slotId={ads.guideInContent} className="my-6" />

      <section className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 space-y-3">
        <h2 className="text-base font-black text-[var(--foreground)] flex items-center gap-2">
          <BookOpen className="h-4 w-4 text-[#2962FF]" />
          Sık Sorulan Sorular
        </h2>
        <div className="divide-y divide-[var(--border)]">
          {guide.faqs.map((f) => (
            <div key={f.question} className="py-3">
              <h3 className="text-sm font-bold text-[var(--foreground)]">{f.question}</h3>
              <p className="mt-1 text-[15px] text-[var(--card-muted)] leading-relaxed">{f.answer}</p>
            </div>
          ))}
        </div>
      </section>

      <Link
        href={guide.relatedTool.href}
        className="block rounded-2xl border border-[#2962FF]/30 bg-[#2962FF]/5 p-5 hover:bg-[#2962FF]/10 transition-colors"
      >
        <span className="text-[11px] font-bold text-[var(--card-muted)] uppercase tracking-wider">İlgili Canlı Araç</span>
        <span className="mt-1 flex items-center justify-between text-base font-black text-[#2962FF]">
          {guide.relatedTool.label}
          <ArrowRight className="h-4 w-4" />
        </span>
      </Link>

      <section className="space-y-3">
        <h2 className="text-base font-black text-[var(--foreground)]">Diğer Rehberler</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {others.map((g) => (
            <Link
              key={g.slug}
              href={`/rehber/${g.slug}/`}
              className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 hover:border-[var(--tab-active-bg)] transition-all"
            >
              <span className="text-[11px] text-[#2962FF] font-bold">{g.category}</span>
              <p className="mt-1 text-sm font-bold text-[var(--foreground)] leading-snug">{g.title}</p>
            </Link>
          ))}
        </div>
      </section>

      <p className="text-[11px] text-[var(--card-muted)] border-t border-[var(--border)] pt-4">
        ⓘ Bu rehber bilgilendirme amaçlıdır; yatırım veya işlem tavsiyesi değildir. Kripto varlıklar yüksek risk içerir —
        bkz. <Link href="/risk-bildirimi/" className="underline hover:text-[var(--foreground)]">Risk Bildirimi</Link>.
      </p>
    </div>
  );
}