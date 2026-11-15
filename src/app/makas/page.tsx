import React from 'react';
import Link from 'next/link';
import { SITE_URL } from '../../lib/site-url';
import { buildPageMetadata } from '../../lib/seo';
import MakasClient from './MakasClient';
import { ArrowRightLeft } from 'lucide-react';

export const metadata = buildPageMetadata({
  title: 'Kripto Para Makas & Arbitraj Radarı — TR Borsaları ve Dolar Kuru | Kriptonik',
  description:
    'Binance TR, BtcTürk, Paribu, Bybit TR ve OKX TR arasındaki anlık USDT/TRY fiyat makası, TCMB Dolar primi/iskontosu ve borsalar arası arbitraj farklarını canlı takip edin.',
  path: '/makas/',
});

export default function MakasPage() {
  return (
    <div className="space-y-6">
      <nav className="flex items-center gap-2 text-xs text-[var(--card-muted)] font-mono">
        <Link href="/" className="hover:text-[var(--foreground)]">Kriptonik</Link>
        <span>/</span>
        <span className="text-[var(--foreground)] font-semibold">Makas & Arbitraj</span>
      </nav>

      <div className="tool-hero p-5 sm:p-6 rounded-2xl bg-[var(--card)] border border-[var(--border)] space-y-3">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-xl bg-[#2962FF]/10 text-[#2962FF]">
            <ArrowRightLeft className="h-5 w-5" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-[var(--foreground)]">
            Borsa Makas & Arbitraj Radarı
          </h1>
        </div>
        <p className="text-xs sm:text-sm text-[var(--card-muted)] max-w-3xl leading-relaxed">
          Türkiye kripto varlık borsaları arasındaki anlık USDT/TRY kurlarını, Kapalıçarşı/TCMB resmî dolar kuruna göre oluşan prim veya iskonto farklarını ve potansiyel arbitraj marjlarını canlı izleyin.
        </p>
      </div>

      <MakasClient />
    </div>
  );
}
