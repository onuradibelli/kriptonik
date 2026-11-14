import React from 'react';
import Link from 'next/link';
import { buildPageMetadata } from '../../lib/seo';
import CompareClient from '../../components/CompareClient';
import { GitCompareArrows } from 'lucide-react';

export const metadata = buildPageMetadata({
  title: 'Kripto Karşılaştırma — İki Varlığı Yan Yana Kıyasla | Kriptonik',
  description:
    'Bitcoin vs Ethereum, Solana vs Ripple… İki kripto varlığı canlı fiyat, 24s değişim, piyasa değeri, hacim, fonlama oranı ve açık pozisyon verileriyle yan yana karşılaştırın.',
  path: '/karsilastirma/',
});

export default function KarsilastirmaPage() {
  return (
    <div className="space-y-6">
      <nav className="flex items-center gap-2 text-xs text-[var(--card-muted)] font-mono">
        <Link href="/" className="hover:text-[var(--foreground)]">Kriptonik</Link>
        <span>/</span>
        <span className="text-[var(--foreground)] font-semibold">Karşılaştırma</span>
      </nav>

      <div className="tool-hero space-y-3">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#00C087]/15 text-[#00C087]">
            <GitCompareArrows className="h-5 w-5" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-[var(--foreground)]">
            Kripto Varlık Karşılaştırma
          </h1>
        </div>
        <p className="text-xs sm:text-sm text-[var(--card-muted)] max-w-3xl leading-relaxed">
          İki varlığı seçin; fiyat, değişim, piyasa değeri, hacim, borsalar arası fonlama oranı ve açık pozisyon verileri yan yana gelsin. Veriler canlı borsa API'lerinden beslenir.
        </p>
      </div>

      <CompareClient initialA="bitcoin" initialB="ethereum" />
    </div>
  );
}
