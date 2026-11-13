import React from 'react';
import Link from 'next/link';
import { Metadata } from 'next';
import { buildPageMetadata } from '../../lib/seo';
import { COINS_DATA } from '../../lib/data';
import LiquidationHubClient from '../../components/LiquidationHubClient';
import LiquidationHistoryChart from '../../components/LiquidationHistoryChart';
import { Flame } from 'lucide-react';

export const metadata: Metadata = buildPageMetadata({
  title: 'Toplu Likidasyon Isı Haritası ve Tasfiye Kayıtları | Kriptonik',
  description: '1, 4, 12 ve 24 saatlik izlenen tasfiyelerin coin bazında toplu ısı haritası. OKX kayıtları ve Binance/Bybit örneklemeleri; uzun/kısa dağılımı ve veri kapsamı.',
  path: '/likidasyon/',
});

export default function LiquidationHubPage() {
  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: 'Likidasyon Isı Haritası (Liquidation Heatmap) Nedir?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Bu sayfadaki harita gerçekleşmiş tasfiye kayıtlarını gösterir. Kutunun büyüklüğü seçilen dönemdeki USD tasfiye tutarıyla, rengi uzun veya kısa tasfiye ağırlığıyla belirlenir. Gelecekteki tasfiye fiyatlarını tahmin etmez; izlenen kaynakların kapsamı sınırlıdır.'
        }
      },
      {
        '@type': 'Question',
        name: 'Short Squeeze ve Long Cascade Nasıl Gerçekleşir?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Fiyat yoğun short tasfiye kümelerinin bulunduğu seviyeye ulaştığında, borsalar otomatik piyasa alım emirleri gönderir. Bu zincirleme alımlar fiyatı aniden yukarı fırlatarak Short Squeeze yaratır.'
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
        <span className="text-[var(--foreground)] font-semibold">Türev Piyasası</span>
        <span>/</span>
        <span className="text-[#FF3B56] font-semibold">Likidasyon Isı Haritası</span>
      </nav>

      {/* Hero */}
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FF3B56]/15 text-[#FF3B56] border border-[#FF3B56]/25">
            <Flame className="h-5 w-5" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-[var(--foreground)] tracking-tight">
            Likidasyon Isı Haritası ve Tasfiye Kayıtları
          </h1>
        </div>
        <p className="text-xs sm:text-sm text-[var(--card-muted)] max-w-3xl leading-relaxed">
          İzlenen gerçekleşmiş tasfiye kayıtlarını seçili dönemde görüntüleyin. Olası tasfiye seviyesi veya emir defteri tahmini yapılmaz.
        </p>
      </div>

      <LiquidationHubClient  />

      {/* P3-3: 48 saatlik gerçek likidasyon zaman serisi */}
      <LiquidationHistoryChart />
    </div>
  );
}
