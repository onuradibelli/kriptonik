'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useBinanceTickers } from '../lib/useBinanceTickers';
import ThemeToggle from './ThemeToggle';
import PreferencesPanel from './PreferencesPanel';
import WatchlistDropdown from './WatchlistDropdown';
import BreakingNewsTicker from './BreakingNewsTicker';
import { useKriptonikTv } from '../lib/useKriptonikTv';
import {
  BookOpen,
  Flame,
  DollarSign,
  Calendar,
  Compass,
  ShieldAlert,
  Newspaper,
  Search,
  BarChart3,
  Calculator,
  ChevronDown,
  Menu,
  X,
  Layers,
  ArrowRightLeft,
  Sparkles,
  TrendingDown,
  LayoutGrid,
  TrendingUp
} from 'lucide-react';

interface HeaderProps {
  announcements?: { id: number; tag: string; title: string; highlight?: string; date: string; link: string }[];
}

export default function Header({ announcements = [] }: HeaderProps) {
  const pathname = usePathname();
  const tv = useKriptonikTv();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
  const headerRef = useRef<HTMLElement>(null);
  const closeTimerRef = useRef<NodeJS.Timeout | null>(null);

  const clearCloseTimer = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const handleNavMouseEnter = (groupId: string) => {
    clearCloseTimer();
    setActiveDropdown(groupId);
  };

  const handleNavMouseLeave = () => {
    clearCloseTimer();
    closeTimerRef.current = setTimeout(() => {
      setActiveDropdown(null);
    }, 200);
  };

  const handleDropdownMouseEnter = () => {
    clearCloseTimer();
  };

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (headerRef.current && !headerRef.current.contains(event.target as Node)) {
        setActiveDropdown(null);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      clearCloseTimer();
    };
  }, []);

  // Close mobile menu on route change
  useEffect(() => {
    setMobileMenuOpen(false);
    setActiveDropdown(null);
  }, [pathname]);

  // Verified live seed tickers from Binance API

  const { tickers, isConnected } = useBinanceTickers();

  const handleOpenSearch = () => {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('open-command-palette'));
    }
  };

  const featuredSymbols = [
    { sym: 'BTCUSDT', name: 'BTC', slug: 'bitcoin' },
    { sym: 'ETHUSDT', name: 'ETH', slug: 'ethereum' },
    { sym: 'SOLUSDT', name: 'SOL', slug: 'solana' },
    { sym: 'BNBUSDT', name: 'BNB', slug: 'binancecoin' },
    { sym: 'XRPUSDT', name: 'XRP', slug: 'ripple' },
    { sym: 'DOGEUSDT', name: 'DOGE', slug: 'dogecoin' },
    { sym: 'SUIUSDT', name: 'SUI', slug: 'sui' }
  ];

  // Navigation Group Categories (Eliminating linear overcrowding)
  const navGroups = [
    {
      id: 'derivatives',
      title: 'Türev & Likidasyon',
      icon: Flame,
      items: [
        {
          label: 'Market Isı Şeması (Heatmap)',
          href: '/market-isi-semasi/',
          desc: 'Kripto varlıkların 24 saatlik getiri ve hacim ısı haritası',
          icon: LayoutGrid,
          color: 'text-[#00E699]'
        },
        {
          label: 'Likidasyon Isı Haritası',
          href: '/likidasyon/',
          desc: 'Kayıtlı tasfiyeler ve açıkça etiketlenmiş model bölgeleri',
          icon: Flame,
          color: 'text-[#FF3B56]'
        },
        {
          label: 'Fonlama Oranları (Funding Rate)',
          href: '/fonlama-oranlari/',
          desc: 'Gerçek ödeme aralıklarıyla borsalar arası fonlama karşılaştırması',
          icon: DollarSign,
          color: 'text-[#00E699]'
        },
        {
          label: 'Açık Pozisyon (Open Interest)',
          href: '/acik-pozisyon/',
          desc: 'Bybit vadeli kontrat açık pozisyon büyüklüğü',
          icon: Compass,
          color: 'text-[#2962FF]'
        }
      ]
    },
    {
      id: 'institutional',
      title: 'Kurumsal & On-Chain',
      icon: BarChart3,
      items: [
        {
          label: 'Getiri Performansı',
          href: '/performans/',
          desc: 'Aylık ısı haritası, yıllık getiri ve mevsimsellik',
          icon: TrendingUp,
          color: 'text-[#00E699]'
        },
        {
          label: 'Spot ETF Akışları',
          href: '/etf/',
          desc: 'Spot ETF toplam net akışları ve rapor geçmişi',
          icon: BarChart3,
          color: 'text-[#FF8A00]'
        },
        {
          label: 'Balina Takibi (Whale Tracker)',
          href: '/balina-takibi/',
          desc: 'Bitcoin zincirindeki büyük işlem çıktıları',
          icon: ShieldAlert,
          color: 'text-indigo-400'
        },
        {
          label: 'Token Kilit Açılımları',
          href: '/token-kilit-acilimlari/',
          desc: 'Arz etkisi hesaplama ve resmi proje kaynakları',
          icon: Calendar,
          color: 'text-amber-400'
        },
        {
          label: 'Makro & Fed Takvimi',
          href: '/takvim/',
          desc: 'FOMC faiz kararları, ABD TÜFE ve Bitcoin döngü sayacı',
          icon: Calendar,
          color: 'text-[#00E699]'
        }
      ]
    },
    {
      id: 'calculators',
      title: 'Hesaplayıcılar & Araçlar',
      icon: Calculator,
      items: [
        {label:'Borsa Makası & Arbitraj',href:'/makas/',desc:'Binance TR, BtcTürk, Paribu USDT/TRY ve kur makası radarı',icon:ArrowRightLeft,color:'text-[#FF8A00]'},
        {label:'Coin Karşılaştırma',href:'/karsilastir/',desc:'İkili ve çoklu kripto varlıkları canlı kıyaslayın',icon:ArrowRightLeft,color:'text-[#2962FF]'},
        {label:'Portföy & Fiyat Alarmları',href:'/portfoy/',desc:'Hedef fiyat uyarıları ve cihazınızda portföy takibi',icon:Layers,color:'text-[#00E699]'},

        {
          label: 'Borsa Komisyon & Kâr Simülatörü',
          href: '/hesaplayici/?arac=fees',
          desc: 'Binance TR, BtcTurk, Paribu komisyon farkları ve net ROI',
          icon: ArrowRightLeft,
          color: 'text-[#00E699]'
        },
        {
          label: 'Kaldıraç & Tasfiye Hesaplayıcı',
          href: '/hesaplayici/?arac=leverage',
          desc: '1x - 125x marj gereksinimi ve likidasyon fiyatı senaryoları',
          icon: Layers,
          color: 'text-[#2962FF]'
        },
        {
          label: 'Kaç TL? Canlı Çevirici',
          href: '/kac-tl/',
          desc: 'Dolar, Tether ve Bitcoin anlık Türk Lirası fiyat çeviricisi',
          icon: Calculator,
          color: 'text-cyan-400'
        }
      ]
    },
    {
      id: 'resources',
      title: 'Kaynaklar',
      icon: BookOpen,
      items: [
        {
          label: 'Kripto Rehberleri',
          href: '/rehber/',
          desc: 'Fonlama, likidasyon, OI ve risk konularında sade rehberler',
          icon: BookOpen,
          color: 'text-[#2962FF]'
        },
        {
          label: 'Kripto Sözlüğü',
          href: '/sozluk/',
          desc: 'Kripto terimlerinin örnekli ve detaylı Türkçe açıklamaları',
          icon: BookOpen,
          color: 'text-[#00E699]'
        },
        {
          label: 'Son Dakika & Haberler',
          href: '/haber/',
          desc: 'Piyasadaki anlık gelişmeler ve editör haber arşivi',
          icon: Newspaper,
          color: 'text-[#F59E0B]'
        },

      ]
    }
  ];

  const chosenGroup = navGroups.find((group) => group.id === activeDropdown);
  const shortTitles: Record<string, string> = {
    derivatives: 'Piyasalar',
    institutional: 'ETF & On-chain',
    calculators: 'Araçlar',
    resources: 'Kaynaklar',
  };

  return (
    <header
      ref={headerRef}
      className="site-header sticky top-0 z-50 w-full relative"
      onMouseLeave={handleNavMouseLeave}
      onMouseEnter={clearCloseTimer}
    >
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-[100] focus:rounded-lg focus:bg-[#2962FF] focus:p-3 focus:text-white"
      >
        Ana İçeriğe Atla
      </a>
      <div
        className="nav-shell relative mx-auto max-w-7xl px-4 sm:px-6"
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            setActiveDropdown(null);
            setMobileMenuOpen(false);
          }
        }}
      >
        <div className="flex h-[72px] items-center justify-between gap-4">
          <Link href="/" className="shrink-0" aria-label="Kriptonik ana sayfa">
            <img
              src="/logo-header-koyu.svg"
              alt="Kriptonik"
              className="hidden dark:block h-6 sm:h-8 w-auto"
            />
            <img
              src="/logo-header-acik.svg"
              alt="Kriptonik"
              className="block dark:hidden h-6 sm:h-8 w-auto"
            />
          </Link>
          <nav aria-label="Ana menü" className="hidden lg:flex items-center gap-1">
            <Link
              href="/"
              className={'nav-item ' + (pathname === '/' ? 'is-active' : '')}
            >
              Genel Bakış
            </Link>
            <Link
              href="/bulten/"
              className={'nav-item ' + (pathname === '/bulten/' ? 'is-active' : '')}
            >
              Piyasa Özeti
            </Link>
            {navGroups.map((group) => (
              <button
                key={group.id}
                type="button"
                aria-expanded={activeDropdown === group.id}
                aria-controls={'nav-' + group.id}
                className={
                  'nav-item ' +
                  (activeDropdown === group.id ||
                  group.items.some((item) => pathname.startsWith(item.href.split('?')[0]))
                    ? 'is-active'
                    : '')
                }
                onMouseEnter={() => handleNavMouseEnter(group.id)}
                onClick={() =>
                  setActiveDropdown(activeDropdown === group.id ? null : group.id)
                }
              >
                {shortTitles[group.id] ?? group.title}
                <ChevronDown
                  className={
                    'h-3.5 w-3.5 transition-transform ' +
                    (activeDropdown === group.id ? 'rotate-180' : '')
                  }
                />
              </button>
            ))}
          </nav>
          <div className="flex shrink-0 items-center gap-1 sm:gap-1.5 xl:gap-2">
            {tv.isLive && (
              <a
                href={tv.liveUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Kriptonik TV Canlı Yayını"
                className="inline-flex items-center gap-1.5 rounded-full border border-red-500/40 bg-red-500/15 hover:bg-red-500/25 px-2 sm:px-2.5 py-1 text-xs font-bold text-red-400 transition-all shadow-sm shadow-red-500/20 active:scale-95 animate-fadeIn whitespace-nowrap"
              >
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500" />
                </span>
                <span className="hidden sm:inline">Kriptonik TV</span>
                <span className="sm:hidden">TV</span>
                <span className="text-[9px] uppercase font-mono px-1 py-0.2 rounded bg-red-500 text-white font-black tracking-tight">
                  CANLI
                </span>
              </a>
            )}
            <button
              type="button"
              onClick={handleOpenSearch}
              aria-label="Varlık veya araç ara"
              className="nav-search whitespace-nowrap shrink-0"
            >
              <Search className="h-4 w-4 shrink-0" />
              <span className="hidden 2xl:inline">Ara</span>
              <kbd className="hidden 2xl:inline text-[10px] opacity-60">⌘K</kbd>
            </button>
            <WatchlistDropdown />
            <ThemeToggle />
            <PreferencesPanel />
            <button
              type="button"
              className="nav-search lg:hidden"
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-main-menu"
              aria-label={mobileMenuOpen ? 'Menüyü Kapat' : 'Menüyü Aç'}
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav
            id="mobile-main-menu"
            aria-label="Mobil ana menü"
            className="lg:hidden max-h-[calc(100dvh-140px)] overflow-y-auto pb-5 space-y-5"
          >
            {tv.isLive && (
              <a
                href={tv.liveUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center justify-between p-3 rounded-xl border border-red-500/40 bg-red-500/15 text-red-400 font-bold text-sm shadow-sm"
              >
                <div className="flex items-center gap-2.5">
                  <span className="relative flex h-2.5 w-2.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-red-500" />
                  </span>
                  <span>Kriptonik TV Canlı Yayın</span>
                </div>
                <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-red-500 text-white font-black tracking-wider">
                  CANLI
                </span>
              </a>
            )}
            <Link href="/" className="nav-item is-active">
              Genel Bakış
            </Link>
            <Link
              href="/bulten/"
              onClick={() => setMobileMenuOpen(false)}
              className="nav-item"
            >
              Piyasa Özeti
            </Link>
            {navGroups.map((group) => (
              <div key={group.id}>
                <p className="text-[10px] font-mono uppercase tracking-wider text-[var(--card-muted)] mb-2">
                  {group.title}
                </p>
                <div className="grid sm:grid-cols-2 gap-1">
                  {group.items.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className="mega-link p-3"
                    >
                      <item.icon className={'h-4 w-4 shrink-0 ' + item.color} />
                      <span className="text-xs font-semibold">{item.label}</span>
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </nav>
        )}
      </div>

      <BreakingNewsTicker items={announcements} />

      {/* Desktop Mega Menu Dropdown (Rendered directly under header so nothing overlaps it) */}
      {chosenGroup && (
        <div
          id={'nav-' + chosenGroup.id}
          className="desktop-mega hidden lg:grid absolute left-1/2 -translate-x-1/2 w-[calc(100%-2rem)] max-w-7xl top-full mt-1.5 grid-cols-[220px_1fr] gap-5 p-5 rounded-2xl border border-[var(--border)] bg-[var(--card)] shadow-2xl z-[60] before:absolute before:-top-3 before:left-0 before:right-0 before:h-3 before:content-['']"
          onMouseEnter={handleDropdownMouseEnter}
          onMouseLeave={handleNavMouseLeave}
        >
          <div className="rounded-xl bg-[var(--card-subtle)] p-5 flex flex-col justify-between gap-5">
            <div>
              <chosenGroup.icon className="h-7 w-7 text-[#2962FF] mb-4" />
              <p className="text-lg font-black">{chosenGroup.title}</p>
              <p className="mt-2 text-xs leading-relaxed text-[var(--card-muted)]">
                Piyasa verileri ve araştırma araçlarını tek yerden keşfedin.
              </p>
            </div>
            <span className="text-[10px] font-mono uppercase tracking-wider text-[var(--card-muted)]">
              Kriptonik / Terminal
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {chosenGroup.items.map((item) => (
              <Link
                href={item.href}
                key={item.href}
                onClick={() => setActiveDropdown(null)}
                className="mega-link"
              >
                <span className={'mega-icon ' + item.color}>
                  <item.icon className="h-5 w-5" />
                </span>
                <span className="min-w-0">
                  <strong className="block text-sm">{item.label}</strong>
                  <span className="block mt-1 text-xs leading-relaxed text-[var(--card-muted)]">
                    {item.desc}
                  </span>
                </span>
              </Link>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}
