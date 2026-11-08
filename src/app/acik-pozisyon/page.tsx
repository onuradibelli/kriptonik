import React from 'react';
import Link from 'next/link';
import { Metadata } from 'next';
import { COINS_DATA } from '../../lib/data';
import OpenInterestRadar from '../../components/OpenInterestRadar';
import { Compass, TrendingUp } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Kripto Açık Pozisyon (OI) Radarı',
  description: 'Vadeli piyasalardaki açık kontrat büyüklüğü, 24 saatlik para giriş/çıkışları, long/short rasyoları, kurumsal para akışı ve trend kırılım anormallik analizi.',
  keywords: [
    'açık pozisyon kripto',
    'open interest nedir',
    'kripto oi analizi',
    'vadeli işlem açık pozisyon',
    'bitcoin open interest',
    'trend gücü radarı',
    'long short rasyosu',
    'coinglass open interest'
  ],
  alternates: {
    canonical: 'https://kriptonik.com/acik-pozisyon/'
  }
};

export default function OpenInterestHubPage() {
  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: 'Açık Pozisyon (Open Interest - OI) Nedir?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Vadeli kripto para borsalarında işlem gören ve henüz kapatılmamış, teslim edilmemiş veya likide olmamış toplam aktif vadeli sözleşmelerin toplam değeridir.'
        }
      },
      {
        '@type': 'Question',
        name: 'Fiyat Yükselirken Açık Pozisyon Artarsa Ne Anlama Gelir?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Fiyat yükselişine açık pozisyon artışı eşlik ediyorsa piyasaya taze yeni para giriyor demektir. Bu durum boğa trendinin güçlü olduğunu ve yükselişin devam etme olasılığını gösterir.'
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
        <span className="text-[var(--foreground)] font-semibold">Açık Pozisyon (OI)</span>
      </nav>

      {/* Hero */}
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#2962FF]/15 text-[#2962FF]">
            <Compass className="h-5 w-5" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-[var(--foreground)]">
            Açık Pozisyon (Open Interest - OI) & Trend Gücü Radarı
          </h1>
        </div>
        <p className="text-xs sm:text-sm text-[var(--card-muted)] max-w-3xl leading-relaxed">
          Vadeli işlem borsalarında henüz kapatılmamış veya likide olmamış toplam türev kontratlarının parasal büyüklüğü. Fiyat hareketleri ile Open Interest arasındaki pozitif/negatif sapmaları anlık olarak inceleyin.
        </p>
      </div>

      <OpenInterestRadar coins={COINS_DATA} />

      {/* Directory Links — kompakt pill'ler (tüm alt sayfa linkleri korunur, HTML küçük kalır) */}
      <div className="panel-card p-6 space-y-4">
        <h2 className="text-base font-bold text-[var(--foreground)]">Varlık Bazlı Açık Pozisyon Sayfaları</h2>
        <div className="flex flex-wrap gap-2">
          {COINS_DATA.map((coin) => (
            <Link
              key={coin.id}
              href={`/acik-pozisyon/${coin.slug}/`}
              className="rounded-full border border-[var(--border)] bg-[var(--card-subtle)] px-3 py-1.5 font-mono text-xs font-semibold text-[var(--card-muted)] hover:text-[var(--tab-active-bg)] hover:border-[var(--tab-active-bg)] transition-colors"
              title={`${coin.name} — Açık pozisyon: $${(coin.openInterestUsd / 1_000_000_000).toFixed(2)}B`}
            >
              {coin.symbol}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
