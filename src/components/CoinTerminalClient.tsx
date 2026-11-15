'use client';

import { SITE_URL } from '../lib/site-url';
import React, { useState } from 'react';
import Link from 'next/link';
import { CoinData } from '../lib/types';
import { useBinanceTickers } from '../lib/useBinanceTickers';
import { useKlines, computeRsi, getRsiZone } from '../lib/useKlines';
import { useLiveDerivatives, normalizePair, LiveDerivativeItem } from '../lib/useLiveDerivatives';
import { useLiveKurTr } from '../lib/useLiveKurTr';
import { formatUsd, formatTry } from '../lib/format';
import TradingViewChart from './TradingViewChart';
import FundingVenueCards from './FundingVenueCards';
import CoinMarketQuotes from './CoinMarketQuotes';
import LiquidationHeatmap from './LiquidationHeatmap';
import Sparkline from './Sparkline';
import CoinIcon from './CoinIcon';
import CommunitySentiment from './CommunitySentiment';
import { useWatchlist } from '../lib/useWatchlist';
import {
  Star,
  BookOpen,
  Flame,
  DollarSign,
  Compass,
  Calendar,
  ArrowRight,
  TrendingUp,
  TrendingDown,
  ShieldCheck,
  Activity,
  BarChart3,
  Layers,
  ArrowUpRight,
  Calculator,
  Share2,
  Check,
  Zap,
  Gauge,
  SlidersHorizontal,
  Info,
  Globe,
  FileText,
  Search,
  MessageSquare,
  Code2,
  HelpCircle,
  ExternalLink,
  Coins,
  Repeat,
  Copy,
  Building2,
  ChevronDown,
  ChevronUp
} from 'lucide-react';

interface CoinTerminalClientProps {
  coin: CoinData;
  glossaryTerms?: { slug: string; term: string; shortDef: string }[];
}

export default function CoinTerminalClient({ coin, glossaryTerms = [] }: CoinTerminalClientProps) {
  const { tickers } = useBinanceTickers();
  const { isWatchlisted, toggleWatchlist } = useWatchlist();
  const isFav = isWatchlisted(coin.symbol);
  const kur = useLiveKurTr();
  const [activeTab, setActiveTab] = useState<'chart' | 'heatmap' | 'arbitrage' | 'markets'>('chart');
  const [copied, setCopied] = useState(false);
  const [converterAmount, setConverterAmount] = useState<number>(1);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  // Live dynamic price from WebSocket engine
  const liveTick = tickers[coin.binanceSymbol];
  const price = liveTick?.price ?? 0;
  const change = liveTick?.change24h !== undefined ? liveTick.change24h : 0;
  const isPos = change >= 0;

  const usdtRate: number | null = kur.usdtTry;
  const tryPrice = usdtRate !== null && liveTick ? price * usdtRate : null;

  // High & Low 24h calculations
  const high24 = liveTick?.high24h ?? 0;
  const low24 = liveTick?.low24h ?? 0;
  const rangePct = high24>low24?Math.min(100, Math.max(0, ((price - low24) / (high24 - low24)) * 100)):0;

  // Real technical indicator: Wilder RSI-14 computed from live 1h Binance klines.
  // Informational zones only — deliberately NO buy/sell signals.
  const { closes: klineCloses, failed: klinesFailed } = useKlines(coin.binanceSymbol, 100);
  const rsi = computeRsi(klineCloses, 14);
  const rsiZone = rsi !== undefined ? getRsiZone(rsi) : undefined;
  const sparklineCloses = klineCloses ? klineCloses.slice(-24) : undefined;



  // Gerçek türev verileri (worker /api/derivatives). Yoksa model tahminine düşer.
  const { data: liveDerivs, isLive: derivsLive, updatedAt: derivsUpdatedAt } = useLiveDerivatives(120000,coin.binanceSymbol);
  const liveDeriv: LiveDerivativeItem | undefined = liveDerivs[normalizePair(coin.binanceSymbol)];

  // Key Statistics
  const ath = coin.athUsd ?? null;
  const athChange = ath&&liveTick ? ((price-ath)/ath)*100 : 0;
  const athDate = coin.athDate || 'tarih yok';

  const atl = coin.atlUsd ?? null;
  const atlChange = atl&&liveTick ? ((price-atl)/atl)*100 : 0;
  const atlDate = coin.atlDate || 'tarih yok';

  // P0-3: FDV = fiyat × maksimum arz (snapshot yoksa canlı fiyat × maxSupply). MarketCap fallback'i FDV'yi yanlış etiketler — kaldırıldı.
  const fdv: number | null = coin.fdvUsd ?? (coin.maxSupply && price > 0 ? coin.maxSupply * price : null);
  const volToMcapRatio = (coin.volume24hUsd / coin.marketCapUsd) * 100;
  const supplyProgress = coin.maxSupply ? Math.min(100, (coin.circulatingSupply / coin.maxSupply) * 100) : 100;

  // Converter Calculations
  const convertedUsd = converterAmount * price;
  const convertedTry = usdtRate !== null ? convertedUsd * usdtRate : null;

  const handleShare = () => {
    const text = `🚨 ${coin.name} (${coin.symbol}) Canlı Fiyatı: $${price.toLocaleString('tr-TR')}${tryPrice !== null ? ` (₺${tryPrice.toLocaleString('tr-TR', { maximumFractionDigits: 0 })})` : ''}. Likidasyon haritası ve türev göstergeleri: ${SITE_URL}/kripto/${coin.slug}/`;
    if (navigator.share) {
      navigator.share({
        title: `${coin.name} Analiz Terminali | Kriptonik`,
        text,
        url: `${SITE_URL}/kripto/${coin.slug}/`
      }).catch(() => {});
    } else {
      navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  // Verified Cross-Exchange Market Pairs with Smart Listing Intelligence
  // Default FAQs
  const faqs=coin.faqs||[
    {question:`1 ${coin.name} (${coin.symbol}) Kaç TL?`,answer:'TL karşılığı, güncel spot kotasyonu ve kaynaklı USDT/TRY kuru ile hesaplanır. Canlı değer ve veri zamanı ilgili panelde gösterilir.'},
    {question:`${coin.name} için tarihsel zirve nedir?`,answer:ath?`Veri setindeki ATH referansı $${ath.toLocaleString('tr-TR')} (${athDate}). Tarihsel referans, canlı fiyat değildir.`:'Doğrulanmış ATH verisi bulunmuyor.'},
    {question:`${coin.name} hangi borsalarda listeleniyor?`,answer:'Spot Borsa Fiyatları sekmesinde yalnızca geçerli kotasyon döndüren borsalar yer alır. Parite erişimi, likidite ve ücretler borsaya göre değişir.'}
  ];

  return (
    <div className="space-y-6">
      {/* 1. Breadcrumb Navigation */}
      <nav className="flex items-center gap-2 text-xs text-[var(--card-muted)] font-mono">
        <Link href="/" className="hover:text-[var(--foreground)]">Kriptonik</Link>
        <span>/</span>
        <span className="text-[var(--foreground)] font-semibold">Kripto Varlık Terminali</span>
        <span>/</span>
        <span className="text-[#2962FF] font-semibold">{coin.name} ({coin.symbol})</span>
      </nav>

      {/* 2. Main Terminal Hero Header (Real-Time Live WebSocket Ticking) */}
      <div className="panel-card p-5 sm:p-7 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 border border-[#2962FF]/20">
        <div className="flex items-center gap-4">
          <CoinIcon
            symbol={coin.symbol}
            name={coin.name}
            imageUrl={coin.imageUrl}
            size={56}
            className="border border-[var(--border)] shadow-md"
          />
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl sm:text-3xl font-black text-[var(--foreground)] tracking-tight">
                {coin.name}
              </h1>
              <span className="rounded-lg bg-[var(--background)] px-2.5 py-0.5 font-mono text-xs font-bold text-[var(--foreground)] border border-[var(--border)]">
                {coin.symbol}
              </span>
              <span className="rounded-lg bg-[#2962FF]/15 px-2.5 py-0.5 text-xs font-bold text-[#2962FF] border border-[#2962FF]/25">
                Sıralama #{coin.marketCapRank}
              </span>
              <span className="rounded-lg bg-[var(--background)] px-2.5 py-0.5 text-xs font-semibold text-[var(--card-muted)] border border-[var(--border)] hidden sm:inline-block">
                {coin.category || 'Katman 1'}
              </span>
              <span className="rounded-lg bg-[#00E699]/15 text-[#00E699] px-2 py-0.5 text-xs font-mono font-bold flex items-center gap-1">
                <span className="h-1.5 w-1.5 rounded-full bg-[#00E699]" />
                {liveTick?`${({'binance':'Binance','bybit':'Bybit','okx':'OKX','gate':'Gate','kucoin':'KuCoin','bitget':'Bitget','mexc':'MEXC'}[liveTick.source]??liveTick.source??'Borsa')} spot`:'Fiyat bekleniyor'}
              </span>
              <button
                type="button"
                onClick={() => toggleWatchlist(coin.symbol)}
                aria-label={isFav ? `${coin.name} takipten çıkar` : `${coin.name} takip listesine ekle`}
                title={isFav ? 'İzleme Listesinden Çıkar' : 'İzleme Listeme Ekle'}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-0.5 text-xs font-bold transition-all border cursor-pointer ${
                  isFav
                    ? 'bg-amber-500/15 border-amber-500/30 text-amber-500 dark:text-amber-400'
                    : 'bg-[var(--background)] border-[var(--border)] text-[var(--card-muted)] hover:text-[var(--foreground)] hover:border-[#2962FF]/50'
                }`}
              >
                <Star className={`h-3.5 w-3.5 ${isFav ? 'fill-amber-400 text-amber-400' : ''}`} />
                <span>{isFav ? 'İzleniyor' : 'İzleme Listeme Ekle'}</span>
              </button>
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs font-mono text-[var(--card-muted)]">
              <span>Spot parite: <strong className="text-[var(--foreground)]">{coin.binanceSymbol}</strong></span>
              <span>•</span>
              <span>Piyasa değeri (referans): <strong className="text-[var(--foreground)]">${(coin.marketCapUsd / 1_000_000_000).toFixed(2)}B</strong></span>
              <span>•</span>
              <span>24s hacim (referans): <strong className="text-[var(--foreground)]">${(coin.volume24hUsd / 1_000_000).toFixed(1)}M</strong></span>
            </div>
          </div>
        </div>

        {/* Live Ticking Price & Change Box */}
        <div className="flex items-center gap-6 w-full lg:w-auto justify-between lg:justify-end border-t lg:border-t-0 pt-4 lg:pt-0 border-[var(--border)]">
          <div className="hidden sm:block w-28 h-10 shrink-0">
            <Sparkline
              change24h={change}
              width={112}
              height={40}
              data={sparklineCloses}
            />
          </div>

          <div className="text-right">
            <div className="font-mono text-2xl sm:text-3xl font-black text-[var(--foreground)]">
              {formatUsd(price)}
            </div>
            <div className="font-mono text-xs font-semibold text-[var(--card-muted)] mt-0.5">
              {formatTry(tryPrice)}
            </div>
            <div className={`text-xs sm:text-sm font-mono font-bold flex items-center justify-end gap-1 mt-1 ${isPos ? 'text-[#00E699]' : 'text-[#FF3B56]'}`}>
              {isPos ? <TrendingUp className="h-4 w-4" /> : <TrendingDown className="h-4 w-4" />}
              <span>{liveTick?`${isPos?'+':''}${change.toFixed(2)}% (24s)`:'Veri alınamadı'}</span>
            </div>
          </div>
        </div>
      </div>

      {/* 3. CoinMarketCap-Style Key Statistics Grid (6 Cards) */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5 font-mono text-xs">
        {/* Card 1: Market Cap */}
        <div className="panel-card p-4 space-y-1">
          <span className="text-[var(--card-muted)] block text-[12px] font-sans font-medium">Piyasa Değeri</span>
          <div className="text-base font-black text-[var(--foreground)]">
            ${(coin.marketCapUsd / 1_000_000_000).toFixed(2)}B
          </div>
          <div className="text-[12px] text-[#2962FF] font-semibold">
            Sıra #{coin.marketCapRank}
          </div>
        </div>

        {/* Card 2: 24h Volume & Volume/MCap */}
        <div className="panel-card p-4 space-y-1">
          <span className="text-[var(--card-muted)] block text-[12px] font-sans font-medium">24s Hacim</span>
          <div className="text-base font-black text-[var(--foreground)]">
            ${(coin.volume24hUsd / 1_000_000).toFixed(1)}M
          </div>
          <div className="text-[12px] text-[var(--card-muted)]">
            Hacim/Değer: %{volToMcapRatio.toFixed(2)}
          </div>
        </div>

        {/* Card 3: Fully Diluted Valuation (FDV) */}
        <div className="panel-card p-4 space-y-1">
          <span className="text-[var(--card-muted)] block text-[12px] font-sans font-medium">Tam Seyreltilmiş (referans FDV)</span>
          <div className="text-base font-black text-[var(--foreground)]">
            {fdv !== null ? `$${(fdv / 1_000_000_000).toFixed(2)}B` : '—'}
          </div>
          <div className="text-[12px] text-[var(--card-muted)]">
            Hakimiyet (referans): %{coin.dominancePercent ? coin.dominancePercent.toFixed(2) : '—'}
          </div>
        </div>

        {/* Card 4: Circulating Supply */}
        <div className="panel-card p-4 space-y-1">
          <span className="text-[var(--card-muted)] block text-[12px] font-sans font-medium">Dolaşımdaki Arz</span>
          <div className="text-base font-black text-[var(--foreground)]">
            {coin.circulatingSupply > 1000000000 ? `${(coin.circulatingSupply / 1000000000).toFixed(2)}B` : `${(coin.circulatingSupply / 1000000).toFixed(2)}M`} {coin.symbol}
          </div>
          <div className="w-full bg-[var(--background)] h-1 rounded-full overflow-hidden mt-1">
            <div style={{ width: `${supplyProgress}%` }} className="bg-[#2962FF] h-full" />
          </div>
          <div className="text-[11px] text-[var(--card-muted)] truncate">
            Maks: {coin.maxSupply ? `${(coin.maxSupply / 1000000).toFixed(0)}M` : 'Sınırsız'}
          </div>
        </div>

        {/* Card 5: All-Time High (ATH) */}
        <div className="panel-card p-4 space-y-1">
          <span className="text-[var(--card-muted)] block text-[12px] font-sans font-medium">Tüm Zamanlar Zirvesi (ATH)</span>
          <div className="text-base font-black text-[var(--foreground)]">
            {formatUsd(ath)}
          </div>
          <div className="text-[12px] text-[#FF3B56] font-semibold">
            {ath&&liveTick ? (athChange>0?"+":"")+athChange.toFixed(1)+"%" : "—"} ({athDate})
          </div>
        </div>

        {/* Card 6: All-Time Low (ATL) */}
        <div className="panel-card p-4 space-y-1">
          <span className="text-[var(--card-muted)] block text-[12px] font-sans font-medium">Tüm Zamanlar Dibi (ATL)</span>
          <div className="text-base font-black text-[var(--foreground)]">
            {formatUsd(atl)}
          </div>
          <div className="text-[12px] text-[#00E699] font-semibold">
            {atl&&liveTick ? (atlChange>=0?"+":"")+atlChange.toFixed(0)+"%" : "—"} ({atlDate})
          </div>
        </div>
      </div>

      {/* 4. 24h High/Low Slider, Technical Momentum & Community Sentiment */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs font-mono">
        <div className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-4 flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between text-[var(--card-muted)]">
            <span className="flex items-center gap-1.5 font-bold font-sans">
              <SlidersHorizontal className="h-4 w-4 text-[#2962FF]" />
              24 Saatlik Spot Fiyat Koridoru
            </span>
            <span>Mevcut: %{rangePct.toFixed(0)}</span>
          </div>
          <div className="space-y-1.5">
            <div className="h-2 w-full rounded-full bg-[var(--card)] overflow-hidden border border-[var(--border)]">
              <div
                style={{ width: `${rangePct}%` }}
                className="h-full bg-gradient-to-r from-[#2962FF] via-[#00E699] to-amber-400 transition-all duration-300"
              />
            </div>
            <div className="flex items-center justify-between font-bold text-[11px]">
              <span className="text-[#FF3B56]">En Düşük: {formatUsd(low24)}</span>
              <span className="text-[#00E699]">En Yüksek: {formatUsd(high24)}</span>
            </div>
          </div>
          <div className="text-[11px] text-[var(--card-muted)] text-center font-sans">
            Son 24 saatin en düşük ve en yüksek işlem fiyatları arasındaki oransal seviye.
          </div>
        </div>

        {/* Technical Oscillator — real Wilder RSI-14 from 1h klines */}
        <div className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-4 flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between text-[var(--card-muted)]">
            <span className="flex items-center gap-1.5 font-bold font-sans">
              <Gauge className="h-4 w-4 text-[#00E699]" />
              Teknik Gösterge (RSI 14 · 1s)
            </span>
            {rsi !== undefined && <span className="font-bold">RSI: {rsi.toFixed(0)}</span>}
          </div>
          {rsi === undefined || !rsiZone ? (
            <div className="h-9 rounded-md bg-[var(--card-subtle)] animate-pulse" aria-hidden="true" />
          ) : (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[12px] text-[var(--card-muted)]">Aşırı Satış</span>
                <span className={`rounded-lg border px-3 py-1 font-black text-xs ${rsiZone.colorClass}`}>
                  {rsiZone.label}
                </span>
                <span className="text-[12px] text-[var(--card-muted)]">Aşırı Alış</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-[var(--card)] overflow-hidden flex">
                <div style={{ width: `${Math.min(100, Math.max(0, rsi))}%` }} className={`h-full ${rsi >= 70 ? 'bg-[#FF3B56]' : rsi <= 30 ? 'bg-[#00E699]' : 'bg-[#2962FF]'}`} />
              </div>
            </div>
          )}
          <div className="text-[11px] text-[var(--card-muted)] text-center font-sans">
            1 saatlik periyot kapanışlarından Wilder yöntemiyle hesaplanmıştır.
          </div>
        </div>

        {/* Community Bullish / Bearish Sentiment */}
        <CommunitySentiment
          symbol={coin.symbol}
          name={coin.name}
          change24h={change}
        />
      </div>


      {/* 5. Live Interactive Crypto-to-TRY & USD Converter */}
      <div className="panel-card p-5 sm:p-6 space-y-4 border border-[#00E699]/20">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-3">
          <div className="flex items-center gap-2">
            <Repeat className="h-5 w-5 text-[#00E699]" />
            <h3 className="text-base font-bold text-[var(--foreground)]">
              {coin.name} ({coin.symbol}) Canlı Fiyat Dönüştürücü & Hesaplayıcı
            </h3>
          </div>
          <div className="text-xs font-mono text-[var(--card-muted)]">
            {usdtRate !== null ? `1 USDT = ₺${usdtRate.toFixed(2)} (${kur.usdtSource||'borsa kaynağı'})` : '1 USDT = ₺— (kur yükleniyor)'}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
          {/* Input Amount */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[var(--card-muted)]">Miktar ({coin.symbol})</label>
            <div className="relative">
              <input
                type="number"
                min="0"
                step="any"
                value={converterAmount}
                onChange={(e) => setConverterAmount(Math.max(0, parseFloat(e.target.value) || 0))}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3.5 py-2.5 font-mono text-base font-black text-[var(--foreground)] focus:border-[#2962FF] focus:outline-none"
              />
              <span className="absolute right-3.5 top-3 text-xs font-mono font-bold text-[var(--card-muted)]">
                {coin.symbol}
              </span>
            </div>
            <div className="flex items-center gap-1 mt-1">
              {[0.1, 0.5, 1, 5, 10].map((amt) => (
                <button
                  key={amt}
                  onClick={() => setConverterAmount(amt)}
                  className="rounded-md border border-[var(--border)] bg-[var(--card)] px-2 py-0.5 text-[11px] font-mono hover:border-[#2962FF] cursor-pointer"
                >
                  {amt}
                </button>
              ))}
            </div>
          </div>

          {/* USD Output */}
          <div className="space-y-1.5 rounded-xl border border-[var(--border)] bg-[var(--background)] p-3">
            <div className="text-xs font-semibold text-[var(--card-muted)]">USDT Karşılığı</div>
            <div className="font-mono text-xl sm:text-2xl font-black text-[var(--foreground)]">
              {formatUsd(convertedUsd)}
            </div>
            <div className="text-[12px] font-mono text-[var(--card-muted)]">
              1 {coin.symbol} = {formatUsd(price)}
            </div>
          </div>

          {/* TRY Output */}
          <div className="space-y-1.5 rounded-xl border border-[#00E699]/30 bg-[#00E699]/5 p-3">
            <div className="text-xs font-semibold text-[#00E699] flex items-center justify-between">
              <span>Türk Lirası (₺) Karşılığı</span>
              <button
                onClick={() => {
                  navigator.clipboard.writeText(formatTry(convertedTry));
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2000);
                }}
                className="hover:text-[var(--foreground)] cursor-pointer"
                title="Kopyala"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-[#00E699]" /> : <Copy className="h-3.5 w-3.5" />}
              </button>
            </div>
            <div className="font-mono text-xl sm:text-2xl font-black text-[#00E699]">
              {formatTry(convertedTry)}
            </div>
            <div className="text-[12px] font-mono text-[var(--card-muted)]">
              1 {coin.symbol} = {formatTry(tryPrice)}
            </div>
          </div>
        </div>
      </div>

      {/* 6. Terminal Suite View Tabs (TradingView Chart vs Liquidation Depth Heatmap vs Arbitrage vs Borsalar) */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-3">
          <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--background)] p-1 text-xs font-semibold">
            <button
              onClick={() => setActiveTab('chart')}
              className={`rounded-lg px-3.5 py-1.5 transition-all cursor-pointer ${
                activeTab === 'chart' ? 'bg-[#2962FF] text-white shadow-xs' : 'text-[var(--card-muted)] hover:text-[var(--foreground)]'
              }`}
            >
              TradingView Canlı Grafik
            </button>
            <button
              onClick={() => setActiveTab('heatmap')}
              className={`rounded-lg px-3.5 py-1.5 transition-all cursor-pointer ${
                activeTab === 'heatmap' ? 'bg-[#FF3B56] text-white shadow-xs' : 'text-[var(--card-muted)] hover:text-[var(--foreground)]'
              }`}
            >
              Likidasyon Isı Haritası
            </button>
            <button
              onClick={() => setActiveTab('arbitrage')}
              className={`rounded-lg px-3.5 py-1.5 transition-all cursor-pointer ${
                activeTab === 'arbitrage' ? 'bg-[#00E699] text-black shadow-xs' : 'text-[var(--card-muted)] hover:text-[var(--foreground)]'
              }`}
            >
              Fonlama Oranı Arbitrajı
            </button>
            <button
              onClick={() => setActiveTab('markets')}
              className={`rounded-lg px-3.5 py-1.5 transition-all cursor-pointer ${
                activeTab === 'markets' ? 'bg-amber-500 text-black shadow-xs' : 'text-[var(--card-muted)] hover:text-[var(--foreground)]'
              }`}
            >
              Spot Borsa Fiyatları
            </button>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/hesaplayici/"
              className="flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--card)] px-3 py-1.5 text-xs font-semibold text-[var(--foreground)] hover:border-[#2962FF] transition-all"
            >
              <Calculator className="h-3.5 w-3.5 text-[#2962FF]" />
              <span>{coin.symbol} Kaldıraç Hesapla</span>
            </Link>

            <button
              onClick={handleShare}
              className="flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--card)] px-3 py-1.5 text-xs font-semibold text-[var(--foreground)] hover:border-[#2962FF] transition-all cursor-pointer"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-[#00E699]" /> : <Share2 className="h-3.5 w-3.5 text-[var(--card-muted)]" />}
              <span>{copied ? 'Kopyalandı!' : 'Paylaş'}</span>
            </button>
          </div>
        </div>

        {/* View Content */}
        {activeTab === 'chart' && (
          <TradingViewChart
            symbol={coin.symbol}
            price={price}
            exchange={liveTick?.source==='gate'?'GATEIO':liveTick?.source?.toUpperCase()??'BINANCE'}
            change24h={change}
            high24h={liveTick?.high24h}
            low24h={liveTick?.low24h}
          />
        )}

        {activeTab === 'heatmap' && (
          <LiquidationHeatmap
            coin={{
              ...coin,
              price
            }}
          />
        )}

        {activeTab === 'arbitrage' && <FundingVenueCards item={liveDeriv} symbol={coin.symbol} updatedAt={derivsUpdatedAt} />}

        {activeTab === 'markets' && <CoinMarketQuotes symbol={coin.symbol} binanceSymbol={coin.binanceSymbol}/>}
      </div>

      {/* 7. Deep Fundamental Intelligence & Project Guide (Rich SEO Content) */}
      <div className="panel-card p-5 sm:p-7 space-y-6">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-[var(--foreground)] tracking-tight">
            {coin.name} ({coin.symbol}) Nedir, Nasıl Çalışır ve Teknik Mimarisi
          </h2>
          <p className="mt-3 text-sm text-[var(--foreground)]/85 leading-relaxed font-sans">
            {coin.descriptionTr || `${coin.name} (${coin.symbol}), bu terminalde izlenen bir kripto varlıktır. Proje özellikleri için resmi kaynakları, fiyat ve kapsam için ilgili veri panellerini inceleyin.`}
          </p>
        </div>

        {/* Official Links & Resources */}
        <div className="border-t border-[var(--border)] pt-4">
          <h3 className="text-xs font-mono font-bold text-[var(--card-muted)] uppercase tracking-wider mb-3">
            Doğrulanmış Resmi Kaynaklar & Blokzincir Gezginleri
          </h3>
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
            {coin.officialWebsite && (
              <a
                href={coin.officialWebsite}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 py-1.5 text-[var(--foreground)] hover:border-[#2962FF] transition-colors"
              >
                <Globe className="h-3.5 w-3.5 text-[#2962FF]" />
                <span>Resmi Web Sitesi</span>
                <ExternalLink className="h-3 w-3 text-[var(--card-muted)]" />
              </a>
            )}
            {coin.explorerUrl && (
              <a
                href={coin.explorerUrl}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 py-1.5 text-[var(--foreground)] hover:border-[#00E699] transition-colors"
              >
                <Search className="h-3.5 w-3.5 text-[#00E699]" />
                <span>Blok Gezgini (Explorer)</span>
                <ExternalLink className="h-3 w-3 text-[var(--card-muted)]" />
              </a>
            )}
            {coin.twitterUrl && (
              <a
                href={coin.twitterUrl}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 py-1.5 text-[var(--foreground)] hover:border-[#1DA1F2] transition-colors"
              >
                <MessageSquare className="h-3.5 w-3.5 text-[#1DA1F2]" />
                <span>X / Twitter</span>
                <ExternalLink className="h-3 w-3 text-[var(--card-muted)]" />
              </a>
            )}
          </div>
        </div>
      </div>

      <p className="text-xs text-[var(--card-muted)]">Piyasa değeri, arz, hacim ve tarihsel kayıtlar derleme referansıdır; canlı spot fiyatla aynı anda güncellenmez. Kaynağın kapsamadığı canlı değerler gösterilmez.</p>
      {/* 8. Frequently Asked Questions (SSS / FAQ Accordion) for Top Google Ranking */}
      <div className="panel-card p-5 sm:p-7 space-y-4">
        <div className="flex items-center gap-2 border-b border-[var(--border)] pb-3">
          <HelpCircle className="h-5 w-5 text-[#2962FF]" />
          <h3 className="text-base sm:text-lg font-bold text-[var(--foreground)]">
            {coin.name} ({coin.symbol}) Hakkında Sıkça Sorulan Sorular
          </h3>
        </div>

        <div className="divide-y divide-[var(--border)]">
          {faqs.map((faq, idx) => {
            const isOpen = openFaqIndex === idx;
            return (
              <div key={idx} className="py-3">
                <button
                  onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="flex w-full items-center justify-between text-left font-sans font-bold text-sm text-[var(--foreground)] hover:text-[#2962FF] transition-colors cursor-pointer"
                >
                  <span>{faq.question}</span>
                  {isOpen ? <ChevronUp className="h-4 w-4 text-[#2962FF] shrink-0" /> : <ChevronDown className="h-4 w-4 text-[var(--card-muted)] shrink-0" />}
                </button>
                {isOpen && (
                  <p className="mt-2 text-xs sm:text-sm text-[var(--card-muted)] leading-relaxed font-sans pr-4">
                    {faq.answer}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>
        {glossaryTerms && glossaryTerms.length > 0 && (
          <section className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5 space-y-3">
            <h3 className="text-base font-bold text-[var(--foreground)] flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-[#2962FF]" />
              İlgili Sözlük Terimleri
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {glossaryTerms.map((t) => (
                <Link key={t.slug} href={`/sozluk/${t.slug}/`} className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-3.5 hover:border-[var(--tab-active-bg)] transition-all group">
                  <p className="text-sm font-bold text-[var(--foreground)] group-hover:text-[var(--tab-active-bg)] transition-colors">{t.term}</p>
                  <p className="mt-1 text-[11px] text-[var(--card-muted)] line-clamp-2">{t.shortDef}</p>
                </Link>
              ))}
            </div>
          </section>
        )}

    </div>

  );
}
