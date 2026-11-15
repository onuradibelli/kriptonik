import { buildPageMetadata } from '../../lib/seo';
import React from 'react';
import type { Metadata } from 'next';
import CalculatorSuite from '../../components/CalculatorSuite';
import Link from 'next/link';
import { ArrowLeft, HelpCircle, Calculator } from 'lucide-react';

export const metadata: Metadata = buildPageMetadata({
  title: 'Kripto Hesaplayıcılar — Kaldıraç, Komisyon, DCA | Kriptonik',
  description: 'Kaldıraç ve tasfiye hesaplayıcı, delta-nötr fonlama arbitraj simülatörü, borsa komisyon karşılaştırma ve DCA planlayıcı — ücretsiz araçlar.',
  path: '/hesaplayici/',
});

export default function CalculatorPage() {
  const structuredData = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebApplication',
        name: 'Kriptonik Kripto Kaldıraç, Komisyon ve Kâr Hesaplayıcı',
        url: 'https://kriptonik.com/hesaplayici/',
        applicationCategory: 'FinanceApplication',
        operatingSystem: 'All',
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'TRY'
        },
        featureList: [
          'Vadeli İşlemler Likidasyon Fiyatı Hesaplayıcı',
          'Delta-Nötr Fonlama Arbitraj Simülatörü',
          'Borsa Komisyon Farkları Karşılaştırması',
          'DCA Kademeli Alım Ortalama Maliyet Düşürme'
        ]
      },
      {
        '@type': 'FAQPage',
        mainEntity: [
          {
            '@type': 'Question',
            name: 'Kripto vadeli işlemlerde likidasyon fiyatı nasıl hesaplanır?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'Likidasyon fiyatı; açılan pozisyon yönü (Long/Short), kullanılan kaldıraç katsayısı, yatırılan teminat ve borsanın zorunlu Bakım Teminat Oranına (MMR) göre belirlenir. Zararınız teminatınızı aştığında borsa pozisyonu otomatik kapatır.'
            }
          },
          {
            '@type': 'Question',
            name: 'Kaldıraç oranı arttıkça likidasyon riski nasıl değişir?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'Kaldıraç arttıkça likidasyon fiyatı giriş fiyatına yaklaşır. Örneğin 10x kaldıraçta piyasanın %10 ters gitmesi likidasyona yol açarken, 50x kaldıraçta yalnızca %2 ters hareket tüm teminatın erimesine neden olur.'
            }
          },
          {
            '@type': 'Question',
            name: 'Kriptonik kaldıraç hesaplayıcı komisyonları dahil eder mi?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'Evet, hesaplayıcımız hem giriş hem çıkış için standart borsa taker komisyonlarını (%0.05 x 2) düşerek gerçek net kâr/zararınızı simüle eder.'
            }
          }
        ]
      }
    ]
  };

  return (
    <div className="space-y-8">
      {/* Structured Data (FAQ + WebApplication) */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />

      {/* Navigation Breadcrumb */}
      <div className="flex items-center gap-2 text-xs font-mono text-[var(--card-muted)]">
        <Link href="/" className="hover:text-[var(--foreground)] transition-colors flex items-center gap-1">
          <ArrowLeft className="h-3 w-3" />
          Terminal Ana Sayfa
        </Link>
        <span>/</span>
        <span className="text-[var(--foreground)] font-bold">Kaldıraç & Likidasyon Hesaplayıcı</span>
      </div>

      {/* Headliner Hero */}
      <div className="tool-hero p-5 sm:p-6 rounded-2xl bg-[var(--card)] border border-[var(--border)] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 rounded-xl bg-gradient-to-tr from-[#2962FF]/20 to-[#00E699]/20 text-[#2962FF] border border-[#2962FF]/30">
              <Calculator className="h-6 w-6" />
            </div>
            <div>
              <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-[#00E699]/15 text-[#00E699] text-[11px] font-bold">
                <span className="w-1.5 h-1.5 rounded-full bg-[#00E699] animate-pulse" />
                CANLI VERİ ENTEGRELİ SİMÜLATÖR
              </div>
              <h1 className="text-xl sm:text-2xl font-black text-[var(--foreground)] tracking-tight mt-1">
                Kripto Kaldıraç, Komisyon ve Kâr Hesaplayıcı
              </h1>
            </div>
          </div>

          <div className="text-xs font-mono text-[var(--card-muted)]">
            Spot & Vadeli Piyasa Standartları
          </div>
        </div>

        <p className="text-xs sm:text-sm text-[var(--card-muted)] max-w-3xl leading-relaxed">
          Canlı borsa tahtasından anlık fiyatları çekin; net kâr/zararınızı, izole likidasyon eşiğinizi, kademeli alım (DCA) ortalama maliyetinizi ve borsa komisyon tasarrufunuzu tek ekranda hesaplayın.
        </p>
      </div>

      {/* Main Interactive Tool Suite */}
      <CalculatorSuite />

      {/* Educational & SEO FAQ Section */}
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 space-y-4">
        <h3 className="text-base font-bold text-[var(--foreground)] flex items-center gap-2">
          <HelpCircle className="h-4 w-4 text-[#2962FF]" />
          Kaldıraç ve Likidasyon Hakkında Sıkça Sorulan Sorular
        </h3>

        <div className="space-y-4 text-xs text-[var(--card-muted)] leading-relaxed">
          <div>
            <h4 className="font-bold text-[var(--foreground)] text-sm mb-1">
              Likidasyon (Tasfiye) tam olarak nedir?
            </h4>
            <p>
              Vadeli kripto işlemlerinde (Binance Futures, Bybit vb.), piyasa pozisyonunuzun tersine hareket ettiğinde ve teminatınız borsanın minimum şart koştuğu bakım marjının altına indiğinde borsa pozisyonunuzu piyasa emriyle kapatır. Buna tasfiye (likidasyon) denir.
            </p>
          </div>

          <div>
            <h4 className="font-bold text-[var(--foreground)] text-sm mb-1">
              Cross Margin (Çapraz) ile Isolated Margin (İzole) farkı nedir?
            </h4>
            <p>
              İzole marjinde yalnızca o pozisyona tahsis ettiğiniz teminat risk altındadır. Çapraz marjinde ise cüzdanınızdaki tüm kullanılabilir bakiye teminat olarak sayılır; bu likidasyonu uzaklaştırsa da ters bir sert iğnede tüm bakiyenizi kaybetme riski yaratır.
            </p>
          </div>

          <div>
            <h4 className="font-bold text-[var(--foreground)] text-sm mb-1">
              Funding Rate (Fonlama Oranı) likidasyonu etkiler mi?
            </h4>
            <p>
              Evet. Açık tuttuğunuz pozisyonda 8 saatte bir fonlama primi ödüyorsanız, bu ödeme teminatınızdan eksileceği için likidasyon fiyatınız zamanla giriş fiyatınıza doğru yaklaşabilir.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
