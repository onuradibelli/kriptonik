import LiveCoinQuote from '../../../components/LiveCoinQuote';
import { SITE_URL } from '../../../lib/site-url';
import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Metadata } from 'next';
import { COINS_DATA, generateProgrammaticAnalysis } from '../../../lib/data';
import { DollarSign, ArrowLeft, Zap, HelpCircle } from 'lucide-react';
import FundingCardsLive from './FundingCardsLive';

export async function generateStaticParams() {
  return COINS_DATA.map((coin) => ({ slug: coin.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const coin = COINS_DATA.find(
    (c) => c.slug.toLowerCase() === slug.toLowerCase() || c.symbol.toLowerCase() === slug.toLowerCase()
  );
  if (!coin) return { title: 'Coin Bulunamadı' };

  return {
    title: `${coin.symbol} Canlı Fonlama Oranları`,
    description: `${coin.name} için Binance, Bybit ve OKX borsaları anlık fonlama oranları, arbitraj spreadi ve sonraki fonlama tahminleri.`,
    keywords: [
      `${coin.name.toLowerCase()} fonlama oranı`,
      `${coin.symbol.toLowerCase()} funding rate`,
      `${coin.symbol.toLowerCase()} bybit binance fonlama`,
      `${coin.name.toLowerCase()} arbitraj`
    ],
    robots: {
      index: false,
      follow: true,
    },
    alternates: {
      canonical: `${SITE_URL}/fonlama-oranlari/${coin.slug}/`
    }
  };
}

export default async function CoinFundingPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const coin = COINS_DATA.find(
    (c) => c.slug.toLowerCase() === slug.toLowerCase() || c.symbol.toLowerCase() === slug.toLowerCase()
  );

  if (!coin) {
    notFound();
  }

  const analysis = generateProgrammaticAnalysis(coin, 'fonlama');

  // Fonlama oranları canlı API'den (FundingCards) alınır — statik/sentetik değer gösterilmez

  // JSON-LD Structured Data
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Kriptonik', item: SITE_URL },
          { '@type': 'ListItem', position: 2, name: 'Fonlama Oranları', item: SITE_URL + '/fonlama-oranlari/' },
          { '@type': 'ListItem', position: 3, name: `${coin.name} Fonlama`, item: `${SITE_URL}/fonlama-oranlari/${coin.slug}/` }
        ]
      },
      {
        '@type': 'FAQPage',
        mainEntity: analysis.faqs.map((f) => ({
          '@type': 'Question',
          name: f.q,
          acceptedAnswer: {
            '@type': 'Answer',
            text: f.a
          }
        }))
      }
    ]
  };

  return (
    <div className="space-y-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-xs text-[var(--card-muted)] font-mono">
        <Link href="/" className="hover:text-[var(--foreground)]">Kriptonik</Link>
        <span>/</span>
        <Link href="/fonlama-oranlari/" className="hover:text-[var(--foreground)]">Fonlama Oranları</Link>
        <span>/</span>
        <span className="text-[var(--foreground)] font-semibold">{coin.name} ({coin.symbol})</span>
      </nav>

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border)] pb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--border)] font-mono font-bold text-sm text-[var(--foreground)]">
            {coin.symbol.slice(0, 3)}
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-[var(--foreground)]">
              {coin.name} ({coin.symbol}) Fonlama Oranı (Funding Rate)
            </h1>
            <div className="flex items-center gap-3 text-xs text-[var(--card-muted)] mt-0.5 font-mono">
              <LiveCoinQuote symbol={coin.binanceSymbol}/>
              <span>•</span>
              <span>Canlı fonlama verisi — Binance · Bybit · OKX</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href={`/likidasyon/${coin.slug}/`}
            className="rounded-lg border border-[var(--border)] bg-[var(--card)] px-3 py-1.5 text-xs font-semibold text-[var(--foreground)] hover:border-[#2962FF] transition-all"
          >
            Likidasyon Haritası →
          </Link>
          <Link
            href={`/kripto/${coin.slug}/`}
            className="rounded-lg bg-[#2962FF] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#2563EB] transition-colors"
          >
            360° Terminal
          </Link>
        </div>
      </div>

      {/* Multi-Exchange Funding Cards — canlı */}
      <FundingCardsLive binanceSymbol={coin.binanceSymbol} />

      {/* Programmatic Analysis Paragraphs */}
      <section className="panel-card p-6 space-y-4">
        <h2 className="text-base font-bold text-[var(--foreground)] flex items-center gap-2">
          <Zap className="h-4 w-4 text-[#00C087]" />
          <span>{analysis.title}</span>
        </h2>
        <div className="space-y-3 text-xs sm:text-sm text-[var(--card-muted)] leading-relaxed">
          {analysis.paragraphs.map((para, i) => (
            <p key={i}>{para}</p>
          ))}
        </div>
      </section>

      {/* FAQ Schema Accordions */}
      <section className="panel-card p-6 space-y-4">
        <h3 className="text-base font-bold text-[var(--foreground)] flex items-center gap-2">
          <HelpCircle className="h-4 w-4 text-[#2962FF]" />
          <span>Sıkça Sorulan Sorular (SSS) — {coin.name} Fonlama</span>
        </h3>
        <div className="space-y-3">
          {analysis.faqs.map((faq, i) => (
            <div key={i} className="rounded-xl border border-[var(--border)] bg-[var(--card-subtle)] p-4 text-xs">
              <h4 className="font-bold text-[var(--foreground)] text-sm">{faq.q}</h4>
              <p className="mt-1.5 text-[var(--card-muted)] leading-relaxed">{faq.a}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
