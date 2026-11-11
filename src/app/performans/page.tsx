import { SITE_URL } from '../../lib/site-url';
import React from 'react';
import { Metadata } from 'next';
import MarketIndicators from '../../components/MarketIndicators';
import PerformanceClient from './PerformanceClient';

export const metadata: Metadata = {
  title: 'Kripto Getiri Performansı — Aylık Isı Haritası, Yıllık Getiri ve Mevsimsellik | Kriptonik',
  description: 'Bitcoin, Ethereum ve 50+ kripto varlığının 24 saat, 7 gün, 30 gün ve 1 yıllık getiri performansı. Aylık getiri ısı haritası, yıllık toplamlar ve tarihsel mevsimsellik analizi — gerçek borsa verisiyle, ücretsiz.',
  keywords: ['kripto performans', 'bitcoin aylık getiri', 'btc ısı haritası', 'kripto yıllık getiri', 'kripto mevsimsellik', 'coin performans karşılaştırma', 'btc ne kadar kazandırdı', 'kripto getiri analizi'],
  alternates: { canonical: SITE_URL + '/performans/' },
  openGraph: {
    title: 'Kripto Getiri Performansı — Aylık Isı Haritası | Kriptonik',
    description: '50+ kripto varlığının çoklu dönem getiri performansı, aylık ısı haritası ve mevsimsellik analizi.',
    url: SITE_URL + '/performans/',
    type: 'website',
  },
};

const faqJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'Kripto getiri performansı nasıl hesaplanır?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Her varlığın getirisi, borsanın günlük kapanış fiyatlarından hesaplanır: seçilen dönem başındaki fiyat ile bugünkü fiyat arasındaki yüzde değişim. Kriptonik bu hesabı Bybit gerçek klines verisiyle yapar.',
      },
    },
    {
      '@type': 'Question',
      name: 'Aylık getiri ısı haritası nedir?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Bir coinin yıl bazında her ay ne kadar kazandırdığını gösteren renk kodlu tablodur. Yeşil hücreler pozitif, kırmızı hücreler negatif aylık getiri ifade eder. Coin sembolüne tıklayarak detay sayfasına ulaşabilirsiniz.',
      },
    },
    {
      '@type': 'Question',
      name: 'Kripto mevsimsellik analizi güvenilir mi?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Mevsimsellik, tarihsel medyan getirileri gösterir ve geçmiş performans gelecek getiri garanti etmez. Bilgilendirme amaçlıdır, yatırım tavsiyesi değildir.',
      },
    },
  ],
};

const breadcrumbLd = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Kriptonik', item: SITE_URL + '/' },
    { '@type': 'ListItem', position: 2, name: 'Getiri Performansı', item: SITE_URL + '/performans/' },
  ],
};

export default function PerformancePage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }} />
      {/* P3-5: ek piyasa göstergeleri — halving geri sayımı + ETH/BTC */}
      <MarketIndicators />
      <PerformanceClient />
    </>
  );
}
