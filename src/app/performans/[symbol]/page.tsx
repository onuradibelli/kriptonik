import { SITE_URL } from '../../../lib/site-url';
import React from 'react';
import { Metadata } from 'next';
import CoinPerformanceClient from './CoinPerformanceClient';
import { PERF_COINS } from '../../../lib/perf-coins';

export function generateStaticParams() {
  return PERF_COINS.map((s) => ({ symbol: s }));
}

export async function generateMetadata({ params }: { params: Promise<{ symbol: string }> }): Promise<Metadata> {
  const { symbol } = await params;
  const S = symbol.toUpperCase();
  return {
    title: `${S} Aylık Getiri Isı Haritası — Yıllık Performans ve Mevsimsellik | Kriptonik`,
    description: `${S} kripto varlığının aylık getiri ısı haritası, yıllık toplam getiriler ve tarihsel mevsimsellik analizi. Hangi ay ${S} tarihsel olarak ne kadar kazandırdı? Gerçek borsa verisiyle, ücretsiz.`,
    keywords: [`${S} aylık getiri`, `${S} performans`, `${S} ısı haritası`, `${S.toLowerCase()} mevsimsellik`, `kripto ${S.toLowerCase()} yıllık getiri`, `${S} kaç para kazandırdı`, 'kripto performans analizi'],
    alternates: { canonical: `${SITE_URL}/performans/${S}/` },
    openGraph: {
      title: `${S} Aylık Getiri Isı Haritası | Kriptonik`,
      description: `${S} coininin yıl bazında aylık getirileri ve mevsimsellik analizi — gerçek veriyle.`,
      url: `${SITE_URL}/performans/${S}/`,
      type: 'website',
    },
  };
}

export default async function CoinPerformancePage({ params }: { params: Promise<{ symbol: string }> }) {
  const { symbol } = await params;
  const S = symbol.toUpperCase();
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: `${S} aylık getirileri nerede görülür?`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: `Kriptonik ${S} performans sayfası, ${S} coininin yıl bazında her ayki getirisini renk kodlu ısı haritası tablosunda gösterir. Ayrıca yıllık toplam getiriler ve tarihsel mevsimsellik analizi sunar.`,
        },
      },
      {
        '@type': 'Question',
        name: `${S} tarihsel olarak hangi ayda en çok kazanır?`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: `Sayfadaki mevsimsellik grafiği, ${S} coininin her ay için tarihsel medyan getirisini ve kazanma oranını gösterir. Bu veriler Bybit gerçek klines verisinden hesaplanır.`,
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
      { '@type': 'ListItem', position: 3, name: S, item: `${SITE_URL}/performans/${S}/` },
    ],
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }} />
      <h1 className="text-3xl font-bold">{S} Aylık Getiri Isı Haritası</h1><p className="text-sm">Bybit vadeli mum verisi; açık ay ve eksik yıl kısmi dönemdir.</p><CoinPerformanceClient symbol={S} />
    </>
  );
}
