import { SITE_URL } from '../../../lib/site-url';
import React from 'react';
import { notFound } from 'next/navigation';
import { Metadata } from 'next';
import { COINS_DATA } from '../../../lib/data';
import CoinTerminalClient from '../../../components/CoinTerminalClient';
import { getCoinRelatedGlossarySlugs } from '../../../lib/coin-glossary-map';
import { getTerm } from '../../../lib/glossary';

export async function generateStaticParams() {
  return COINS_DATA.map((coin) => ({ slug: coin.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const coin = COINS_DATA.find(
    (c) => c.slug.toLowerCase() === slug.toLowerCase() || c.symbol.toLowerCase() === slug.toLowerCase()
  );
  if (!coin) return { title: 'Coin Bulunamadı' };

  const ath = coin.athUsd ? `$${coin.athUsd.toLocaleString('tr-TR')}` : 'Tüm zamanların zirvesi';

  const coinRank = COINS_DATA.findIndex((c) => c.id === coin.id);
  const isIndexable = coinRank >= 0 && coinRank < 40; // P1-4: ilk 40 likit coin

  return {
    title: `${coin.symbol} Canlı Fiyatı ve Analizi`,
    description: `${coin.name} (${coin.symbol}) anlık canlı fiyatı, TL karşılığı, ATH (${ath}), izlenen gerçekleşmiş tasfiye kayıtları, fonlama arbitrajı ve teknik analiz göstergeleri.`,
    keywords: [
      `${coin.name.toLowerCase()} canlı fiyat`,
      `${coin.symbol.toLowerCase()} kaç tl`,
      `${coin.symbol.toLowerCase()} usdt`,
      `${coin.name.toLowerCase()} likidasyon haritası`,
      `${coin.symbol.toLowerCase()} fonlama oranı`,
      `${coin.name.toLowerCase()} analiz terminali`,
      `${coin.symbol.toLowerCase()} grafik`,
      `${coin.name.toLowerCase()} ath`,
      `${coin.name.toLowerCase()} nedir`,
      `${coin.name.toLowerCase()} yorum`,
      `${coin.symbol.toLowerCase()} arzı`,
      `binance tr ${coin.symbol.toLowerCase()}`
    ],
    robots: isIndexable ? undefined : { index: false, follow: true },
    openGraph: {
      title: `${coin.symbol} Canlı Fiyatı ve Terminali`,
      description: `${coin.name} için anlık fiyat, ₺ çevirici, ATH verileri ve izlenen gerçekleşmiş tasfiye kayıtları.`,
      url: `${SITE_URL}/kripto/${coin.slug}/`,
      type: 'website'
    },
    twitter: {
      card: 'summary_large_image',
      title: `${coin.symbol} Canlı Analiz Terminali`,
      description: `${coin.name} canlı türev ve spot piyasa analizleri.`
    },
    alternates: {
      canonical: `${SITE_URL}/kripto/${coin.slug}/`
    }
  };
}

export default async function CoinTerminalPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const coin = COINS_DATA.find(
    (c) => c.slug.toLowerCase() === slug.toLowerCase() || c.symbol.toLowerCase() === slug.toLowerCase()
  );

  if (!coin) {
    notFound();
  }

  // Schema.org FAQPage Structured Data for Google Rich Snippets
  const faqs = coin.faqs || [
    {
      question: `1 ${coin.name} (${coin.symbol}) Kaç TL?`,
      answer: `1 ${coin.name} (${coin.symbol}) etkin spot borsa fiyatı ve kaynaklı USDT/TRY kuru ile hesaplanmaktadır.`
    },
    {
      question: `${coin.name} En Yüksek Kaç Doları (ATH) Gördü?`,
      answer: coin.athUsd?`${coin.name} için veri setindeki tarihsel ATH referansı $${coin.athUsd.toLocaleString('tr-TR')} olarak kayıtlıdır.`:'Bu varlık için doğrulanmış ATH verisi bulunmuyor.'
    }
  ];

  const faqLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({
      '@type': 'Question',
      name: f.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: f.answer
      }
    }))
  };

  return (
    <div className="space-y-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }}
      />
      <CoinTerminalClient
        coin={coin}
        glossaryTerms={getCoinRelatedGlossarySlugs(coin.symbol, coin.category)
          .map((s) => getTerm(s))
          .filter(Boolean)}
      />
    </div>
  );
}
