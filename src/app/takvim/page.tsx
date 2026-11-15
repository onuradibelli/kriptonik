import React from 'react';
import Link from 'next/link';
import { SITE_URL } from '../../lib/site-url';
import { buildPageMetadata } from '../../lib/seo';
import MacroCalendar from '../../components/MacroCalendar';
import { Calendar } from 'lucide-react';

export const metadata = buildPageMetadata({
  title: 'Kripto Para Ekonomik & Makro Takvimi — Fed, TÜFE ve Halving | Kriptonik',
  description:
    'Fed FOMC faiz kararları, ABD TÜFE (CPI) enflasyon tarihleri, Bitcoin halving döngü sayacı ve kritik kripto ağ yükseltmelerini gösteren kapsamlı piyasa takvimi.',
  path: '/takvim/',
});

export default function TakvimPage() {
  return (
    <div className="space-y-6">
      <nav className="flex items-center gap-2 text-xs text-[var(--card-muted)] font-mono">
        <Link href="/" className="hover:text-[var(--foreground)]">Kriptonik</Link>
        <span>/</span>
        <span className="text-[var(--foreground)] font-semibold">Ekonomik Takvim</span>
      </nav>

      <div className="tool-hero p-5 sm:p-6 rounded-2xl bg-[var(--card)] border border-[var(--border)] space-y-3">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-xl bg-[#2962FF]/10 text-[#2962FF]">
            <Calendar className="h-5 w-5" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-[var(--foreground)]">
            Kripto & Makro Ekonomi Takvimi
          </h1>
        </div>
        <p className="text-xs sm:text-sm text-[var(--card-muted)] max-w-3xl leading-relaxed">
          Kripto para piyasalarında ani volatilite yaratan Fed faiz toplantıları, ABD enflasyon (TÜFE) açıklamaları, Bitcoin halving döngü günleri ve ana ağ yükseltmelerini tek ekranda takip edin.
        </p>
      </div>

      <MacroCalendar />
    </div>
  );
}
