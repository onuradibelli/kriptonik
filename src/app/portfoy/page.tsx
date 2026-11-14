import React from 'react';
import Link from 'next/link';
import { buildPageMetadata } from '../../lib/seo';
import PortfolioClient from '../../components/PortfolioClient';
import { Wallet } from 'lucide-react';

export const metadata = buildPageMetadata({
  title: 'Portföy Takibi ve Fiyat Alarmları — Hesapsız, Cihazınızda | Kriptonik',
  description:
    'Kripto pozisyonlarınızı manuel girin, canlı Binance fiyatlarıyla kâr/zararınızı anlık izleyin. Hedef fiyata ulaşıldığında tarayıcı bildirimiyle alarm alın. Hesap gerekmez; veriler yalnızca cihazınızda saklanır.',
  path: '/portfoy/',
});

export default function PortfolioPage() {
  return (
    <div className="space-y-6">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-xs text-[var(--card-muted)] font-mono">
        <Link href="/" className="hover:text-[var(--foreground)]">Kriptonik</Link>
        <span>/</span>
        <span className="text-[var(--foreground)] font-semibold">Portföy & Alarmlar</span>
      </nav>

      <div className="tool-hero space-y-3">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#2962FF]/15 text-[#2962FF]">
            <Wallet className="h-5 w-5" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-[var(--foreground)]">
            Fiyat Alarmları ve Portföy Takibi
          </h1>
        </div>
        <p className="text-xs sm:text-sm text-[var(--card-muted)] max-w-3xl leading-relaxed">
          Hedef fiyatlarınızı belirleyin; sekme açıkken ekran içi ve isteğe bağlı sesli uyarı alın. Portföyünüzü güncel borsa fiyatlarıyla takip edin. Alarm ve pozisyon kayıtlarınız yalnızca kendi tarayıcınızda saklanır.
        </p>
      </div>

      <PortfolioClient />
    </div>
  );
}
