import { SITE_URL } from '../../../lib/site-url';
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
    keywords: guide.keywords,
    alternates: {
      canonical: `${SITE_URL}/rehber/${guide.slug}/`
    },
    twitter: { card: 'summary_large_image', title: guide.title, description: guide.description, images: guide.socialImage ? [SITE_URL + guide.socialImage] : undefined },
    openGraph: {
      title: guide.title,
      description: guide.description,
      url: `${SITE_URL}/rehber/${guide.slug}/`,
      type: 'article',
      locale: 'tr_TR',
      publishedTime: guide.publishedAt,
      modifiedTime: guide.updatedAt,
      images: guide.socialImage ? [{ url: SITE_URL + guide.socialImage, width: 1200, height: 630, alt: guide.title }] : undefined,
    },
  };
}

export default async function GuideArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const guide = getGuide(slug);
  if (!guide) notFound();

  const related = guide.relatedGuides?.map((id) => getGuide(id)).filter((g): g is NonNullable<typeof g> => Boolean(g)) || [];
  const others = related.length ? related : GUIDES.filter((g) => g.slug !== guide.slug && g.category === guide.category).slice(0, 3);
  const date = (value: string) => new Date(value).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

  const articleJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: guide.title,
    description: guide.description,
    url: `${SITE_URL}/rehber/${guide.slug}/`,
    inLanguage: 'tr-TR',
    image: guide.hero ? [SITE_URL + guide.hero] : undefined,
    mainEntityOfPage: `${SITE_URL}/rehber/${guide.slug}/`,
    citation: guide.sources?.map((source) => source.url),
    author: { '@type': 'Organization', name: guide.author || 'Kriptonik Araştırma', url: SITE_URL },
    publisher: { '@type': 'Organization', name: 'Kriptonik', url: SITE_URL },
    ...(guide.publishedAt ? { datePublished: guide.publishedAt } : {}),
    ...(guide.updatedAt ? { dateModified: guide.updatedAt } : {}),
  };

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Kriptonik', item: SITE_URL },
      { '@type': 'ListItem', position: 2, name: 'Rehber', item: SITE_URL + '/rehber/' },
      { '@type': 'ListItem', position: 3, name: guide.title, item: `${SITE_URL}/rehber/${guide.slug}/` },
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
    <div className="space-y-8 max-w-3xl mx-auto">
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

        <h1 className="text-2xl sm:text-3xl font-black text-[var(--foreground)] tracking-tight leading-snug mt-2">
          {guide.title}
        </h1>
        <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--card-muted)]">
          <span className="rounded-md bg-[#2962FF]/10 text-[#2962FF] px-2 py-0.5 font-bold">{guide.category}</span>
          <span className="flex items-center gap-1"><Clock className="h-3 w-3" /> {guide.readMinutes} dk okuma</span>
          {guide.publishedAt && (
            <span className="font-mono">
              Yayın: <time dateTime={guide.publishedAt}>{date(guide.publishedAt)}</time>
              {guide.updatedAt && guide.updatedAt !== guide.publishedAt && (
                <> · Güncelleme: <time dateTime={guide.updatedAt}>{date(guide.updatedAt)}</time></>
              )}
            </span>
          )}
        </div>
      </div>

      <p className="text-xs text-[var(--card-muted)]">{guide.author || 'Kriptonik Editoryal'}{guide.reviewedAt && <> · Kaynak kontrolü: <time dateTime={guide.reviewedAt}>{date(guide.reviewedAt)}</time></>}</p>

      <p className="text-[17px] sm:text-[18px] text-[var(--foreground)] leading-[1.72] font-medium">{guide.intro}</p>

        {guide.hero && (
          <figure><img src={guide.hero} srcSet={guide.thumbnail ? `${guide.thumbnail} 600w, ${guide.hero} 1200w` : undefined} sizes="(max-width: 768px) 100vw, 768px" alt={guide.heroAlt || guide.title} width={1200} height={630} fetchPriority="high" className="rounded-2xl w-full aspect-[40/21] object-cover" /><figcaption className="mt-2 text-[11px] text-[var(--card-muted)]">Temsili editoryal illüstrasyon · Canlı veri veya gerçek işlem ekranı değildir.</figcaption></figure>
        )}
      <nav aria-label="Bu rehberde" className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5">
        <p className="text-sm font-bold text-[var(--foreground)] mb-3">Bu rehberde</p>
        <ol className="space-y-2 text-sm text-[var(--foreground)]/80">{guide.sections.map((section, index) => <li key={section.heading}><a className="underline underline-offset-4 hover:text-[#2962FF] transition-colors" href={`#bolum-${index + 1}`}>{section.heading}</a></li>)}</ol>
      </nav>

      <article className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 sm:p-8 shadow-sm space-y-9">
        {guide.sections.map((section, index) => (
          <section id={`bolum-${index + 1}`} key={section.heading} className="space-y-4 scroll-mt-24">
            <h2 className="text-xl sm:text-[22px] font-black text-[var(--foreground)] tracking-tight pb-2 border-b border-[var(--border)]/70">
              {section.heading}
            </h2>
            {section.paragraphs.map((p, i) => (
              <p key={i} className="text-[16px] sm:text-[16.5px] leading-[1.8] text-[var(--foreground)]/90">{p}</p>
            ))}
            {section.bullets && section.bullets.length > 0 && (
              <ul className="space-y-2.5 pt-1">
                {section.bullets.map((b, i) => (
                  <li key={i} className="flex items-start gap-2.5 text-[15.5px] leading-[1.7] text-[var(--foreground)]/90">
                    <CheckCircle2 className="h-4 w-4 text-[#00E699] shrink-0 mt-1" />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            )}
            {!!section.sourceIds?.length && <p className="text-xs text-[var(--card-muted)] pt-1">İlgili kaynaklar: {section.sourceIds.map((id, i) => <React.Fragment key={id}>{i > 0 && ' · '}<a href={`#kaynak-${id}`} className="underline underline-offset-2 hover:text-[var(--foreground)]">[{(guide.sources?.findIndex((source) => source.id === id) ?? -1) + 1}]</a></React.Fragment>)}</p>}
          </section>
        ))}
      </article>

      <AdSlot adClient={ads.client} slotId={ads.guideInContent} className="my-6" />

      {/* Kaynaklar */}
      {guide.sources && guide.sources.length > 0 && (
        <section className="rounded-2xl border border-[var(--border)] bg-[var(--card-subtle)] p-5 space-y-2">
          <h2 className="text-base font-bold text-[var(--foreground)]">Kaynaklar ve doğrulama notu</h2>
          <p className="text-sm text-[var(--card-muted)] leading-relaxed">Tanımlar için resmî protokol belgeleri, kamu kurumları ve hizmet sağlayıcıların birincil açıklamaları karşılaştırılmıştır. Kuruluşların kendi ürün açıklamaları bağımsız güvenlik garantisi değildir. Örnek sayılar varsayımsaldır; kaynaklar değişebilir.</p>
          <ol className="space-y-3 text-sm text-[var(--card-muted)]">
            {guide.sources.map((src, index) => (
              <li id={`kaynak-${src.id}`} key={src.id} className="scroll-mt-24 break-words">[{index + 1}] <a href={src.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4 hover:text-[var(--foreground)]">{src.title}</a><span className="block mt-1 text-xs">{src.organization} · Erişim: {date(src.accessedAt)}</span></li>
            ))}
          </ol>
        </section>
      )}

      <section className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 space-y-3">
        <h2 className="text-base font-black text-[var(--foreground)] flex items-center gap-2">
          <BookOpen className="h-4 w-4 text-[#2962FF]" />
          Sık Sorulan Sorular
        </h2>
        <div className="divide-y divide-[var(--border)]">
          {guide.faqs.map((f) => (
            <div key={f.question} className="py-3.5">
              <h3 className="text-[15px] font-bold text-[var(--foreground)]">{f.question}</h3>
              <p className="mt-1.5 text-[15.5px] text-[var(--foreground)]/85 leading-[1.72]">{f.answer}</p>
            </div>
          ))}
        </div>
      </section>

      <Link
        href={guide.relatedTool.href}
        className="block rounded-2xl border border-[#2962FF]/30 bg-[#2962FF]/5 p-5 hover:bg-[#2962FF]/10 transition-colors"
      >
        <span className="text-[11px] font-bold text-[var(--card-muted)] uppercase tracking-wider">İlgili sayfa</span>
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
              className="rounded-xl overflow-hidden border border-[var(--border)] bg-[var(--card)] hover:border-[var(--tab-active-bg)] transition-all"
            >
              {g.hero && <img src={g.thumbnail || g.hero} alt={g.heroAlt || g.title} width={600} height={315} loading="lazy" className="w-full aspect-[40/21] object-cover" />}
              <div className="p-4"><span className="text-[11px] text-[#2962FF] font-bold">{g.category}</span>
              <p className="mt-1 text-sm font-bold text-[var(--foreground)] leading-snug">{g.title}</p></div>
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