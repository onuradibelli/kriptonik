import { SITE_URL } from '../../../lib/site-url';
import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Metadata } from 'next';
import KacTlSlugLive, { KacTlSlugLiveHero } from './KacTlSlugLive';
import { getKacTlItems } from '../../../lib/data';
import InteractiveKacTlBox from '../../../components/InteractiveKacTlBox';
import { Calculator, HelpCircle, ArrowLeft, TrendingUp, TableProperties, ArrowRight } from 'lucide-react';

export async function generateStaticParams() {
  const items = getKacTlItems();
  return items.map((it) => ({
    slug: it.slug,
  }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const items = getKacTlItems();
  const item = items.find((it) => it.slug === slug);
  if (!item) return { title: 'Dönüştürücü Bulunamadı' };

  return {
    title: `${item.unitAmount} ${item.symbol} Kaç TL? (${item.name})`,
    description: `${item.unitAmount} ${item.symbol} (${item.name}) anlık kaç Türk Lirası? 1, 10, 50, 100, 500, 1000 ${item.symbol} hızlı hesaplama tablosu, TCMB ve serbest piyasa teyitli veriler.`,
    keywords: [
      `${item.unitAmount} ${item.symbol.toLowerCase()} kaç tl`,
      `10 ${item.symbol.toLowerCase()} kaç tl`,
      `100 ${item.symbol.toLowerCase()} kaç tl`,
      `1000 ${item.symbol.toLowerCase()} kaç tl`,
      `${item.name.toLowerCase()} kaç tl`,
      `${item.symbol.toLowerCase()} tl çevirici`,
      `canlı ${item.symbol.toLowerCase()} kuru`,
      'kripto kaç tl'
    ],
    alternates: {
      canonical: `${SITE_URL}/kac-tl/${item.slug}/`
    }
  };
}

export default async function KacTlDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const items = getKacTlItems();
  const item = items.find((it) => it.slug === slug);

  if (!item) {
    notFound();
  }

  // Pre-calculate conversion tiers
  const isHighValueCrypto = item.symbol === 'BTC' || item.symbol === 'ETH';
  const tiers = isHighValueCrypto
    ? [0.001, 0.005, 0.01, 0.05, 0.1, 0.25, 0.5, 1, 2, 5, 10]
    : [1, 5, 10, 25, 50, 100, 250, 500, 1000, 2500, 5000, 10000];

  const formatTry = (val: number) => {
    return val > 10 ? val.toLocaleString('tr-TR', { maximumFractionDigits: 2 }) : val.toFixed(4);
  };

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Kriptonik', item: SITE_URL },
          { '@type': 'ListItem', position: 2, name: 'Kaç TL? Çevirici', item: SITE_URL + '/kac-tl/' },
          { '@type': 'ListItem', position: 3, name: `${item.unitAmount} ${item.symbol} Kaç TL?`, item: `${SITE_URL}/kac-tl/${item.slug}/` }
        ]
      },
      {
        '@type': 'WebApplication',
        name: `${item.unitAmount} ${item.symbol} Kaç TL? Canlı Hesaplayıcı`,
        url: `${SITE_URL}/kac-tl/${item.slug}/`,
        applicationCategory: 'FinanceApplication',
        operatingSystem: 'All',
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'TRY'
        }
      },
      {
        '@type': 'FAQPage',
        mainEntity: [
          {
            '@type': 'Question',
            name: `1 ${item.symbol} (${item.name}) şu an kaç TL?`,
            acceptedAnswer: {
              '@type': 'Answer',
              text: `Güncel ${item.symbol}/TRY değeri sayfadaki canlı panelde gösterilir; veriler Binance canlı fiyatı ve BtcTürk USDT/TRY kurundan gerçek zamanlı hesaplanır.`
            }
          },
          {
            '@type': 'Question',
            name: `10 ${item.symbol} kaç TL eder?`,
            acceptedAnswer: {
              '@type': 'Answer',
              text: `10 ${item.symbol} karşılığı TL değerini canlı dönüşüm çizelgesinden görebilirsiniz; değer güncel kurla anlık hesaplanır.`
            }
          },
          {
            '@type': 'Question',
            name: `100 ${item.symbol} kaç TL eder?`,
            acceptedAnswer: {
              '@type': 'Answer',
              text: `100 ${item.symbol} karşılığı TL değerini canlı dönüşüm çizelgesinden görebilirsiniz.`
            }
          },
          {
            '@type': 'Question',
            name: `1.000 ${item.symbol} kaç TL eder?`,
            acceptedAnswer: {
              '@type': 'Answer',
              text: `1.000 ${item.symbol} karşılığı TL değerini canlı dönüşüm çizelgesinden görebilirsiniz.`
            }
          },
          {
            '@type': 'Question',
            name: `${item.symbol} kuru serbest piyasada ve bankalarda farklı mıdır?`,
            acceptedAnswer: {
              '@type': 'Answer',
              text: `Evet, TCMB resmi gösterge kuru ile serbest piyasa ve kripto borsası (Binance TR) makas aralıkları farklılık gösterebilir. Kriptonik üzerinde her üç kaynağın da anlık verileri şeffaf olarak kıyaslanmaktadır.`
            }
          }
        ]
      }
    ]
  };

  return (
    <div className="space-y-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-xs text-[var(--card-muted)] font-mono">
        <Link href="/" className="hover:text-[var(--foreground)]">Kriptonik</Link>
        <span>/</span>
        <Link href="/kac-tl/" className="hover:text-[var(--foreground)]">Kaç TL?</Link>
        <span>/</span>
        <span className="text-[var(--foreground)] font-semibold">{item.unitAmount} {item.symbol} Kaç TL?</span>
      </nav>

      {/* Hero Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border)] pb-4">
        <div>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#00C087]/15 text-[#00C087] font-mono font-bold text-sm border border-[#00C087]/20">
              {item.symbol}
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-black text-[var(--foreground)]">
                {item.unitAmount} {item.symbol} Kaç TL? ({item.name})
              </h1>
              <p className="text-xs text-[var(--card-muted)] mt-0.5 font-mono">
                {item.description}
              </p>
            </div>
          </div>
        </div>

        <KacTlSlugLiveHero symbol={item.symbol} />
      </div>

      {/* Interactive Custom Amount Converter */}
      <InteractiveKacTlBox
        initialAmount={item.unitAmount}
        symbol={item.symbol}
        name={item.name}
      />

      {/* Popular Conversion Tiers — canlı */}
      <section className="panel-card p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-3">
          <div className="flex items-center gap-2">
            <TableProperties className="h-5 w-5 text-[#2962FF]" />
            <h2 className="text-base font-bold text-[var(--foreground)]">
              {item.name} ({item.symbol}) Hızlı Dönüşüm ve Fiyat Çizelgesi
            </h2>
          </div>
          <span className="font-mono text-[12px] text-[var(--card-muted)]">
            Binance WS + BtcTürk canlı veri
          </span>
        </div>
        <KacTlSlugLive symbol={item.symbol} tiers={tiers} />
      </section>

      {/* Programmatic Editorial Section */}
      <section className="panel-card p-6 space-y-4">
        <h2 className="text-base font-bold text-[var(--foreground)] flex items-center gap-2">
          <Calculator className="h-4 w-4 text-[#00C087]" />
          <span>{item.unitAmount} {item.symbol} ({item.name}) Türk Lirası Fiyat Analizi</span>
        </h2>
        <div className="space-y-3 text-xs sm:text-sm text-[var(--card-muted)] leading-relaxed">
          <p>
            {item.name} fiyatı, küresel USD fiyatı (Binance canlı) ile BtcTürk USDT/TRY kurunun çarpımıyla gerçek zamanlı hesaplanır ve yukarıdaki panelde gösterilir. Statik fiyat kullanılmaz.
          </p>
          <p>
            Kripto borsalarındaki TL fiyatları ile banka kurları arasındaki fark (prim/makas), transfer maliyetlerini etkileyen başlıca unsurdur. USDT/TRY ile USD/TRY arasındaki güncel primi <Link href="/kac-tl/" className="text-[#2962FF] hover:underline">Kaç TL sayfasında</Link> izleyebilirsiniz. Veriler bilgilendirme amaçlıdır; yatırım tavsiyesi değildir.
          </p>
        </div>
      </section>

      {/* Expanded FAQs with Rich Schema */}
      <section className="panel-card p-6 space-y-4">
        <h3 className="text-base font-bold text-[var(--foreground)] flex items-center gap-2">
          <HelpCircle className="h-4 w-4 text-[#2962FF]" />
          <span>Sıkça Sorulan Sorular — {item.symbol} / TL Kuru</span>
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="rounded-xl border border-[var(--border)] bg-[var(--card-subtle)] p-4 text-xs">
            <h4 className="font-bold text-[var(--foreground)] text-sm">1 {item.symbol} şu anda kaç TL?</h4>
            <p className="mt-1.5 text-[var(--card-muted)] leading-relaxed">
              1 {item.symbol} karşılığı canlı TL değeri yukarıdaki panelde gösterilir.
            </p>
          </div>
          <div className="rounded-xl border border-[var(--border)] bg-[var(--card-subtle)] p-4 text-xs">
            <h4 className="font-bold text-[var(--foreground)] text-sm">100 {item.symbol} kaç TL eder?</h4>
            <p className="mt-1.5 text-[var(--card-muted)] leading-relaxed">
              100 {item.symbol} anlık olarak {item.symbol} başına canlı TL değeri çizelgede gösterilir.
            </p>
          </div>
          <div className="rounded-xl border border-[var(--border)] bg-[var(--card-subtle)] p-4 text-xs">
            <h4 className="font-bold text-[var(--foreground)] text-sm">Fiyatlar nereden çekilmektedir?</h4>
            <p className="mt-1.5 text-[var(--card-muted)] leading-relaxed">
              Fiyatlar doğrudan Binance global spot API'leri, Binance TR tahtası ve uluslararası döviz kurları üzerinden kaynak sıklığına göre güncellenmektedir.
            </p>
          </div>
          <div className="rounded-xl border border-[var(--border)] bg-[var(--card-subtle)] p-4 text-xs">
            <h4 className="font-bold text-[var(--foreground)] text-sm">Hafta sonu kurlar güncellenir mi?</h4>
            <p className="mt-1.5 text-[var(--card-muted)] leading-relaxed">
              Kripto para piyasaları 7/24 kesintisiz açık olduğu için Kriptonik üzerindeki fiyatlar hafta sonu da canlı olarak güncellenmeye devam eder.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
