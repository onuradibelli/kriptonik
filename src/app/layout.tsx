import type { Metadata } from 'next';
import './globals.css';
import Header from '../components/Header';
import Footer from '../components/Footer';
import CommandPalette from '../components/CommandPalette';
import MobileBottomNav from '../components/MobileBottomNav';
import { TickerProvider } from '../context/TickerContext';
import Analytics from '../components/Analytics';
import { GA_MEASUREMENT_ID } from '../lib/analytics';
import { getSiteSettings, getAnnouncements, getAdsConfig } from '../lib/site-content';
import ConsentBanner from '../components/ConsentBanner';
import PwaRegister from '../components/PwaRegister';

export const metadata: Metadata = {
  title: {
    default: 'Kriptonik — Canlı Kripto ve Likidasyon Terminali',
    template: '%s | Kriptonik'
  },
  description:
    'Sıfır gürültü, maksimum sinyal. Canlı likidasyon ısı haritası, borsalar arası fonlama oranları (funding rate), kurumsal Spot ETF net akışları, balina hareketleri, borsa komisyon ve kaldıraç hesaplayıcı.',
  authors: [{ name: 'Kriptonik', url: 'https://kriptonik.com' }],
  creator: 'Kriptonik',
  publisher: 'Kriptonik',
  metadataBase: new URL('https://kriptonik.com'),
  icons: {
    icon: [
      { url: '/favicon.svg', type: 'image/svg+xml' },
      { url: '/favicon.ico', sizes: '48x48', type: 'image/x-icon' },
      { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icon-512.png', sizes: '512x512', type: 'image/png' }
    ],
    apple: [
      { url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }
    ]
  },
  openGraph: {
    title: 'Kriptonik — Canlı Kripto ve Likidasyon Terminali',
    description:
      'Halka açık borsa ve zincir üstü verilerle canlı kripto türev, likidasyon ısı haritası ve fonlama analizi terminali.',
    url: 'https://kriptonik.com',
    siteName: 'Kriptonik',
    locale: 'tr_TR',
    type: 'website',
    images: [
      {
        url: 'https://kriptonik.com/og-image.png',
        width: 1200,
        height: 630,
        type: 'image/png',
        alt: 'Kriptonik Terminal'
      }
    ]
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Kriptonik — Finansal Kripto Analiz Terminali',
    description: 'Canlı Likidasyon Isı Haritası, Spot ETF Girişleri, Fonlama Oranları ve Açık Pozisyon Radarı.',
    images: ['https://kriptonik.com/og-image.png']
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const announcements = getAnnouncements();
  const siteSettings = getSiteSettings();
  const { client: adsClient } = getAdsConfig();
  const websiteJsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': 'https://kriptonik.com/#website',
        url: 'https://kriptonik.com',
        name: 'Kriptonik',
        description: 'Canlı Kripto Veri, Likidasyon Haritası ve On-Chain Türev İstihbarat Terminali',
        publisher: {
          '@id': 'https://kriptonik.com/#organization'
        },
        inLanguage: 'tr-TR'
      },
      {
        '@type': 'Organization',
        '@id': 'https://kriptonik.com/#organization',
        name: 'Kriptonik',
        url: 'https://kriptonik.com',
        logo: {
          '@type': 'ImageObject',
          url: 'https://kriptonik.com/icon-512.png'
        },
        ...(siteSettings.twitterUrl || siteSettings.xUrl || siteSettings.telegramUrl
          ? {
              sameAs: [siteSettings.twitterUrl, siteSettings.xUrl, siteSettings.telegramUrl].filter(Boolean)
            }
          : {})
      },
      {
        '@type': 'WebApplication',
        '@id': 'https://kriptonik.com/#app',
        name: 'Kriptonik Kripto Veri Terminali',
        url: 'https://kriptonik.com',
        applicationCategory: 'FinanceApplication',
        operatingSystem: 'All',
        description: 'Canlı likidasyon havuzları, borsalar arası fonlama arbitrajı, açık pozisyon ve spot ETF sermaye akışları takip arayüzü.'
      }
    ]
  };

  return (
    <html lang="tr" className="dark" suppressHydrationWarning>
      <head>
        <meta name="theme-color" media="(prefers-color-scheme: dark)" content="#090D16" />
        <meta name="theme-color" media="(prefers-color-scheme: light)" content="#F8FAFD" />
        <link rel="preload" href="/fonts/schibsted-400.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="preload" href="/fonts/schibsted-700.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="manifest" href="/manifest.json" />
        <link rel="alternate" type="application/rss+xml" title="Kriptonik Bülten (RSS)" href="/rss.xml" />
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
        
        <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd) }}
        />
        {/* Google Consent Mode v2 — varsayılan: tüm ölçüm kapalı; banner onayı ile açılır */}
        <script
          dangerouslySetInnerHTML={{
            __html: `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'denied',wait_for_update:500});gtag('js',new Date());`
          }}
        />
        {GA_MEASUREMENT_ID && (
          <script async src={`https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`} />
        )}
        {adsClient && (
          <script async src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${adsClient}`} crossOrigin="anonymous" />
        )}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var raw=localStorage.getItem('kriptonik-prefs');var p=null;try{p=raw?JSON.parse(raw):null}catch(e){}
var t=(p&&p.theme)||localStorage.getItem('kriptonik-theme')||'system';
var eff=(t==='system')?(window.matchMedia('(prefers-color-scheme: light)').matches?'light':'dark'):(t==='light'?'light':'dark');
var d=document.documentElement;
d.classList.remove('dark','light');d.classList.add(eff);
if(p){
if(p.theme==='oled')d.setAttribute('data-oled','true');
d.setAttribute('data-accent',p.accent||'blue');
d.setAttribute('data-palette',p.palette||'default');
d.setAttribute('data-fontsize',p.fontSize||'md');
d.setAttribute('data-motion',p.reduceMotion?'reduced':'full');
d.setAttribute('data-blur',p.reduceBlur?'reduced':'full');
}
}catch(e){}})();`
          }}
        />
      </head>
      <body className="min-h-screen bg-[var(--background)] text-[var(--foreground)] antialiased selection:bg-[#2962FF] selection:text-white flex flex-col transition-colors duration-200">
        <TickerProvider>
          <Header announcements={announcements} />
          <main id="main-content" className="flex-1 w-full max-w-7xl mx-auto px-4 py-6 pb-20 md:pb-6">
            {children}
          </main>
          <Footer />
          <CommandPalette />
          <MobileBottomNav />
        </TickerProvider>
        <Analytics />
        <PwaRegister />
        <ConsentBanner />
      </body>
    </html>
  );
}
