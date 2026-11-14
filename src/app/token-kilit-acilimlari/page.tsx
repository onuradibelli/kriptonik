import React from 'react';
import Link from 'next/link';
import { Metadata } from 'next';
import { buildPageMetadata } from '../../lib/seo';
import { COINS_DATA } from '../../lib/data';
import TokenUnlockCalendar from '../../components/TokenUnlockCalendar';
import UpcomingUnlocks from '../../components/UpcomingUnlocks';
import { Calendar, ArrowRight } from 'lucide-react';

export const metadata: Metadata = buildPageMetadata({
  title: 'Token Kilit Açılımları (Unlocks) Takvimi | Kriptonik',
  description: 'Token kilit açılımlarını değerlendirmek için kaynak kontrolü ve arz etkisi hesaplayıcı. Doğrulanmamış tarihler yayımlanmaz.',
  path: '/token-kilit-acilimlari/',
});

export default function TokenUnlockHubPage() {
  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: 'Token Kilit Açılımı (Token Unlock) Nedir?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Erken aşama yatırımcılar, proje ekibi veya ekosistem fonları için önceden kilitlenen tokenların belirli bir takvime göre serbest kalarak transfer edilebilir veya satılabilir hale gelmesidir.'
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
        <span className="text-[var(--foreground)] font-semibold">Token Kilit Açılımları</span>
      </nav>

      {/* Hero */}
      <div className="tool-hero unlock-hero space-y-3">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#D97706]/15 text-[#D97706] dark:text-[#F2C14E]">
            <Calendar className="h-5 w-5" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-[var(--foreground)]">
            Token Kilit Açılımları & Arz Etkisi
          </h1>
        </div>
        <p className="text-xs sm:text-sm text-[var(--card-muted)] max-w-3xl leading-relaxed">
          Cliff ve doğrusal açılımları proje belgelerinden doğrulayın. Token adedinin referans dolaşımdaki arza oranını hesaplayın; açılım tek başına satış veya fiyat düşüşü anlamına gelmez.
        </p>
      </div>

      {/* Main Calendar Component */}
      <UpcomingUnlocks />
      <TokenUnlockCalendar  />
    </div>
  );
}
