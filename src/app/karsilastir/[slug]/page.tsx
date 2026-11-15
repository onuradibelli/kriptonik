import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Metadata } from 'next';
import { SITE_URL } from '../../../lib/site-url';
import { COINS_CLIENT_DATA as coins } from '../../../lib/coins-client';
import CompareClient from '../../../components/CompareClient';
import { GitCompareArrows, ArrowRight, ShieldCheck, Sparkles, TrendingUp, HelpCircle } from 'lucide-react';
import CoinIcon from '../../../components/CoinIcon';
import { formatLargeUsd } from '../../../lib/format';

export const POPULAR_COMPARISON_PAIRS = [
  'bitcoin-vs-ethereum',
  'solana-vs-ethereum',
  'bitcoin-vs-solana',
  'ripple-vs-cardano',
  'dogecoin-vs-shiba-inu',
  'avalanche-2-vs-solana',
  'binancecoin-vs-solana',
  'chainlink-vs-polkadot',
  'sui-vs-aptos',
  'pepe-vs-dogecoin'
];

export async function generateStaticParams() {
  return POPULAR_COMPARISON_PAIRS.map((pair) => ({ slug: pair }));
}

function parsePair(slug: string) {
  const parts = slug.split('-vs-');
  if (parts.length !== 2) return null;
  const coinA = coins.find((c) => c.slug === parts[0]);
  const coinB = coins.find((c) => c.slug === parts[1]);
  if (!coinA || !coinB) return null;
  return { coinA, coinB, slugA: parts[0], slugB: parts[1] };
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const pair = parsePair(slug);
  if (!pair) return { title: 'Karşılaştırma Bulunamadı | Kriptonik' };

  const { coinA, coinB } = pair;
  const title = `${coinA.name} (${coinA.symbol}) vs ${coinB.name} (${coinB.symbol}) Karşılaştırması | Kriptonik`;
  const description = `${coinA.name} ve ${coinB.name} canlı fiyat, 24 saatlik getiri, piyasa değeri, işlem hacmi, Bybit açık pozisyon ve Binance fonlama oranları ile yan yana kıyaslama rehberi.`;

  return {
    title,
    description,
    keywords: [
      `${coinA.name.toLowerCase()} vs ${coinB.name.toLowerCase()}`,
      `${coinA.symbol.toLowerCase()} vs ${coinB.symbol.toLowerCase()}`,
      `${coinA.name.toLowerCase()} mı ${coinB.name.toLowerCase()} mi`,
      `${coinA.symbol.toLowerCase()} ${coinB.symbol.toLowerCase()} karşılaştırma`,
      'kripto para karşılaştırma',
      'canlı kripto piyasa kıyaslama'
    ],
    alternates: {
      canonical: `${SITE_URL}/karsilastir/${slug}/`
    }
  };
}

export default async function DynamicComparePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const pair = parsePair(slug);
  if (!pair) notFound();

  const { coinA, coinB, slugA, slugB } = pair;

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: `${coinA.name} ve ${coinB.name} arasındaki temel fark nedir?`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: `${coinA.name} (${coinA.symbol}), ${coinA.category || 'Katman 1'} kategorisinde yer alırken ${coinB.name} (${coinB.symbol}), ${coinB.category || 'Katman 1'} ekosistemindedir. İki ağın konsensüs algoritmaları, işlem hızları ve piyasa büyüklükleri farklı dinamiklere sahiptir.`
        }
      },
      {
        '@type': 'Question',
        name: `${coinA.symbol} mi yoksa ${coinB.symbol} mi daha büyük piyasa değerine sahip?`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: `${coinA.name} yaklaşık ${formatLargeUsd(coinA.marketCapUsd)} piyasa değerine sahipken, ${coinB.name} ${formatLargeUsd(coinB.marketCapUsd)} seviyesindedir. Anlık borsa hareketleriyle bu sıralama canlı güncellenir.`
        }
      }
    ]
  };

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Kriptonik', item: `${SITE_URL}/` },
      { '@type': 'ListItem', position: 2, name: 'Karşılaştırma', item: `${SITE_URL}/karsilastirma/` },
      { '@type': 'ListItem', position: 3, name: `${coinA.symbol} vs ${coinB.symbol}`, item: `${SITE_URL}/karsilastir/${slug}/` }
    ]
  };

  return (
    <div className="space-y-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }} />

      {/* Breadcrumb Navigation */}
      <nav className="flex items-center gap-2 text-xs text-[var(--card-muted)] font-mono">
        <Link href="/" className="hover:text-[var(--foreground)]">Kriptonik</Link>
        <span>/</span>
        <Link href="/karsilastirma/" className="hover:text-[var(--foreground)]">Karşılaştırma</Link>
        <span>/</span>
        <span className="text-[var(--foreground)] font-semibold">{coinA.symbol} vs {coinB.symbol}</span>
      </nav>

      {/* Headliner Hero */}
      <div className="tool-hero p-5 sm:p-6 rounded-2xl bg-[var(--card)] border border-[var(--border)] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex items-center -space-x-2">
              <div className="p-1 rounded-full bg-[var(--background)] border border-[var(--border)] shadow-xs">
                <CoinIcon symbol={coinA.symbol} size={36} />
              </div>
              <div className="p-1 rounded-full bg-[var(--background)] border border-[var(--border)] shadow-xs">
                <CoinIcon symbol={coinB.symbol} size={36} />
              </div>
            </div>
            <div>
              <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-[#2962FF]/10 text-[#2962FF] text-[11px] font-bold">
                <GitCompareArrows className="h-3.5 w-3.5" />
                <span>CANLI KIYASLAMA RADARI</span>
              </div>
              <h1 className="text-xl sm:text-2xl font-black text-[var(--foreground)] mt-1">
                {coinA.name} ({coinA.symbol}) vs {coinB.name} ({coinB.symbol})
              </h1>
            </div>
          </div>

          <div className="text-xs font-mono text-[var(--card-muted)] flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[#00E699] animate-pulse" />
            <span>Binance & Bybit Canlı Besleme</span>
          </div>
        </div>

        <p className="text-xs sm:text-sm text-[var(--card-muted)] max-w-3xl leading-relaxed">
          {coinA.name} ve {coinB.name} arasındaki anlık fiyat farkını, 24 saatlik hacim üstünlüğünü, türev piyasalardaki açık pozisyon (OI) ve fonlama oranlarını canlı verilerle inceleyin.
        </p>
      </div>

      {/* Dynamic Comparison Matrix */}
      <CompareClient initialA={slugA} initialB={slugB} />

      {/* Quick Other Popular Comparisons */}
      <div className="panel-card p-5 space-y-3">
        <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--card-muted)]">
          Diğer Popüler Kripto Karşılaştırmaları
        </h3>
        <div className="flex flex-wrap gap-2">
          {POPULAR_COMPARISON_PAIRS.filter((p) => p !== slug).map((pairKey) => {
            const pData = parsePair(pairKey);
            if (!pData) return null;
            return (
              <Link
                key={pairKey}
                href={`/karsilastir/${pairKey}/`}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[var(--border)] bg-[var(--card)] hover:border-[#2962FF]/40 hover:bg-[var(--card-subtle)] text-xs font-semibold text-[var(--card-muted)] hover:text-[var(--foreground)] transition-all"
              >
                <span>{pData.coinA.symbol} vs {pData.coinB.symbol}</span>
                <ArrowRight className="h-3 w-3 text-[#2962FF]" />
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
