import React from 'react';
import Link from 'next/link';
import { Metadata } from 'next';
import { buildPageMetadata } from '../../lib/seo';
import WhaleTracker from '../../components/WhaleTracker';
import EvmWhaleSnapshot from '../../components/EvmWhaleSnapshot';
import { Activity, ShieldAlert, Sparkles, HelpCircle } from 'lucide-react';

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
      },
      {
        '@type': 'Question',
        name: '0-Konfirmasyon Mempool Transferi Ne Anlama Gelir?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Henüz bir bloğa dahil edilmemiş ancak madenciler tarafından hafıza havuzunda (mempool) bekletilen yeni yayınlanmış Bitcoin transferleridir.'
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
      <header className="rounded-3xl border border-[var(--border)] bg-gradient-to-b from-[var(--card)] via-[var(--card)]/80 to-[var(--background)] p-6 sm:p-8 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 -mr-20 -mt-20 w-80 h-80 rounded-full bg-[#00E699]/10 blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/3 -mb-20 w-80 h-80 rounded-full bg-[#2962FF]/10 blur-3xl pointer-events-none" />

        <div className="relative space-y-3">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#00E699]/30 bg-[#00E699]/10 px-3.5 py-1 text-xs font-black text-[#00A86B] dark:text-[#00E699]">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#00E699] opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-[#00E699]" />
            </span>
            <span>ON-CHAIN RADAR & BALİNA TAKİBİ</span>
          </div>

          <h1 className="text-2xl sm:text-4xl font-black text-[var(--foreground)] tracking-tight">
            Zincir Üstü Büyük Transfer Radarı
          </h1>

          <p className="text-xs sm:text-sm text-[var(--card-muted)] max-w-3xl leading-relaxed">
            Bitcoin mempool (onaysız havuz) gözlemleri ile Ethereum, BNB Chain ve Arbitrum ağlarındaki yüksek tutarlı USDT / USDC akıllı kontrat transferlerini tek ekranda anlık takip edin.
          </p>
        </div>
      </header>

      {/* EVM Stablecoin Tracker */}
      <EvmWhaleSnapshot />

      {/* Bitcoin Mempool Whale Tracker */}
      <WhaleTracker />

      {/* FAQ & Bilgilendirme */}
      <section className="cockpit-card p-6 space-y-4">
        <div className="flex items-center gap-2 text-sm font-black text-[var(--foreground)]">
          <HelpCircle className="h-4 w-4 text-[#2962FF]" />
          <span>Balina Takibi & Metodoloji Notları</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-[var(--card-muted)] leading-relaxed">
          <div className="p-4 rounded-2xl bg-[var(--background)] border border-[var(--border)] space-y-1.5">
            <h2 className="font-bold text-[var(--foreground)]">Transferler Satış Anlamına Gelir mi?</h2>
            <p>
              Hayır. Borsalar arası arbitraj, kullanıcı yatırma/çekme işlemleri, soğuk cüzdan transferleri veya saklama (custody) dengelemeleri bu transferleri tetikleyebilir. Zincir üstü veriler tek başına alım veya satım sinyali oluşturmaz.
            </p>
          </div>
          <div className="p-4 rounded-2xl bg-[var(--background)] border border-[var(--border)] space-y-1.5">
            <h2 className="font-bold text-[var(--foreground)]">Veri Kaynakları & Doğruluk</h2>
            <p>
              Bitcoin verileri doğrudan mempool.space ve açık Esplora düğümlerinden; EVM stablecoin verileri ise genel JSON-RPC sağlayıcılarından (PublicNode & dRPC) çekilir. Olaylar kaynak düğümlerin gözlemlediği şekliyle aktarılır.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
