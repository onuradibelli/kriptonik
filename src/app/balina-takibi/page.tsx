import React from 'react';
import Link from 'next/link';
import { Metadata } from 'next';
import { buildPageMetadata } from '../../lib/seo';
import WhaleTracker from '../../components/WhaleTracker';
import EvmWhaleSnapshot from '../../components/EvmWhaleSnapshot';
import { ShieldAlert, ArrowRight } from 'lucide-react';

export const metadata: Metadata = buildPageMetadata({
  title: 'Balina Takibi — Bitcoin ve Stablecoin Transferleri | Kriptonik',
  description: 'Bitcoin mempool işlemleri ve seçili ağlardaki büyük stablecoin transferleri, kapsam ve kaynaklarıyla.',
  path: '/balina-takibi/',
});

export default function WhaleTrackerPage() {
  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: 'Kriptoda Balina Transferleri (Whale Alert) Neden Önemlidir?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Büyük transferler zincir üzerinde hareketi gösterir; tek başına cüzdan sahibini, satış niyetini veya piyasanın yönünü belirlemez.'
        }
      }
    ]
  };

  return (
    <div className="space-y-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-xs text-[var(--card-muted)] font-mono">
        <Link href="/" className="hover:text-[var(--foreground)]">Kriptonik</Link>
        <span>/</span>
        <span className="text-[var(--foreground)] font-semibold">Balina Takibi</span>
      </nav>

      {/* Hero */}
      <div className="tool-hero whale-hero space-y-3">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#00C087]/15 text-[#00C087]">
            <ShieldAlert className="h-5 w-5" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-[var(--foreground)]">
            Büyük Transfer Radarı
          </h1>
        </div>
        <p className="text-xs sm:text-sm text-[var(--card-muted)] max-w-3xl leading-relaxed">
          Bitcoin mempool gözlemleri ve Ethereum, BNB Chain, Arbitrum üzerindeki seçili stablecoin transferlerini kaynak kapsamlarıyla takip edin. Adres sahipliği ve transfer amacı belirlenmez.
        </p>
      </div>

      <EvmWhaleSnapshot />
      <WhaleTracker />
    </div>
  );
}
