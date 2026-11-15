import React from 'react';
import Link from 'next/link';
import { SITE_URL } from '../../lib/site-url';
import { buildPageMetadata } from '../../lib/seo';
import { POPULAR_COMPARISON_PAIRS } from '../../lib/comparison-pairs';
import { COINS_CLIENT_DATA as coins } from '../../lib/coins-client';
import { GitCompareArrows, ArrowRight, Sparkles } from 'lucide-react';
import CoinIcon from '../../components/CoinIcon';

export const metadata = buildPageMetadata({
  title: 'Kripto Para Karşılaştırmaları — İkili Varlık Kıyaslama Dizini | Kriptonik',
  description:
    'Bitcoin vs Ethereum, Solana vs Ethereum, XRP vs Cardano… En popüler kripto para ikili karşılaştırmalarını canlı fiyat, piyasa değeri ve fonlama verileriyle inceleyin.',
  path: '/karsilastir/',
});

export default function KarsilastirIndexPage() {
  return (
    <div className="space-y-6">
      <nav className="flex items-center gap-2 text-xs text-[var(--card-muted)] font-mono">
        <Link href="/" className="hover:text-[var(--foreground)]">Kriptonik</Link>
        <span>/</span>
        <span className="text-[var(--foreground)] font-semibold">Karşılaştırmalar</span>
      </nav>

      <div className="tool-hero p-5 sm:p-6 rounded-2xl bg-[var(--card)] border border-[var(--border)] space-y-3">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-xl bg-[#2962FF]/10 text-[#2962FF]">
            <GitCompareArrows className="h-5 w-5" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-[var(--foreground)]">
            Kripto Karşılaştırma Dizini
          </h1>
        </div>
        <p className="text-xs sm:text-sm text-[var(--card-muted)] max-w-3xl leading-relaxed">
          Piyasanın en çok merak edilen kripto ikililerini doğrudan canlı spot fiyatları, 24 saatlik değişimleri, piyasa büyüklükleri ve türev fonlama oranlarıyla tek ekranda karşılaştırın.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {POPULAR_COMPARISON_PAIRS.map((pairKey) => {
          const parts = pairKey.split('-vs-');
          const coinA = coins.find((c) => c.slug === parts[0]);
          const coinB = coins.find((c) => c.slug === parts[1]);
          if (!coinA || !coinB) return null;

          return (
            <Link
              key={pairKey}
              href={`/karsilastir/${pairKey}/`}
              className="group p-4 rounded-xl border border-[var(--border)] bg-[var(--card)] hover:border-[#2962FF]/50 hover:shadow-md transition-all flex items-center justify-between"
            >
              <div className="flex items-center gap-3">
                <div className="flex items-center -space-x-1.5">
                  <CoinIcon symbol={coinA.symbol} size={28} />
                  <CoinIcon symbol={coinB.symbol} size={28} />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-[var(--foreground)] group-hover:text-[#2962FF] transition-colors">
                    {coinA.name} vs {coinB.name}
                  </h2>
                  <p className="text-xs text-[var(--card-muted)] font-mono">
                    {coinA.symbol} / {coinB.symbol}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 text-xs font-bold text-[#2962FF]">
                <span>İncele</span>
                <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
