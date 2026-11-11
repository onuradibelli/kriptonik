import React from 'react';
import Link from 'next/link';
import { Metadata } from 'next';
import { buildPageMetadata } from '../../lib/seo';
import { COINS_DATA } from '../../lib/data';
import FundingMatrix from '../../components/FundingMatrix';
import FundingArbCalculator from '../../components/FundingArbCalculator';
import { DollarSign, ArrowRight } from 'lucide-react';

export const metadata: Metadata = buildPageMetadata({
  title: 'Kripto Fonlama Oranları — Binance, Bybit, OKX Canlı Karşılaştırma | Kriptonik',
  description: '135+ kripto varlığının Binance, Bybit ve OKX vadeli piyasalarındaki canlı fonlama oranları, borsalar arası arbitraj farkları ve yıllıklandırılmış APR karşılaştırması.',
  path: '/fonlama-oranlari/',
});

export default function FundingHubPage() {
  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: 'Kriptoda Fonlama Oranı (Funding Rate) Nedir?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Sürekli vadeli işlem (perpetual futures) fiyatının spot fiyata yakın kalmasını sağlayan periyodik ödemedir. Pozitif oranda Long pozisyonlar Short pozisyonlara, negatif oranda ise Short pozisyonlar Long pozisyonlara ödeme yapar.'
        }
      },
      {
        '@type': 'Question',
        name: 'Fonlama Arbitrajı (Funding Arbitrage) Nasıl Yapılır?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Farklı borsalarda (örneğin Binance ve Bybit) aynı varlık için farklı fonlama oranları oluştuğunda; yüksek fonlama ödeyen borsada short, düşük olan borsada long açılarak fiyattan bağımsız risksiz faiz geliri elde edilir.'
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
        <span className="text-[var(--foreground)] font-semibold">Fonlama Oranları</span>
      </nav>

      {/* Hero */}
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#2962FF]/15 text-[#2962FF]">
            <DollarSign className="h-5 w-5" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-[var(--foreground)]">
            Borsalar Arası Fonlama Oranları & Arbitraj Matrisi
          </h1>
        </div>
        <p className="text-xs sm:text-sm text-[var(--card-muted)] max-w-3xl leading-relaxed">
          Tüm büyük türev borsalarında (Binance, Bybit, OKX) 8 saatlik fonlama oranlarını canlı kıyaslayın. Pozitif oranlarda boğa primini, negatif oranlarda ayı baskısını ve delta-nötr fonlama arbitraj fırsatlarını keşfedin.
        </p>
      </div>

      {/* Main Funding Matrix Component */}
      <FundingMatrix  />

      {/* P3-4: borsa karşılaştırmalı fonlama arbitraj hesabı */}
      <FundingArbCalculator />

      {/* Directory Cards */}
      <div className="panel-card p-6 space-y-4">
        <h2 className="text-base font-bold text-[var(--foreground)]">Varlık Bazlı Fonlama Detayları</h2>
        <div className="flex flex-wrap gap-2">
          {COINS_DATA.map((coin) => (
            <Link
              key={coin.id}
              href={`/fonlama-oranlari/${coin.slug}/`}
              className="rounded-full border border-[var(--border)] bg-[var(--card-subtle)] px-3 py-1.5 font-mono text-xs font-semibold text-[var(--card-muted)] hover:text-[#00C087] hover:border-[#00C087] transition-colors"
              title={`${coin.name} — Canlı fonlama oranı`}
            >
              {coin.symbol}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
