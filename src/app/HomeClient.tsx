'use client';

import { SITE_URL } from '../lib/site-url';
import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { COINS_CLIENT_DATA as COINS_DATA } from '../lib/coins-client';
import { useBinanceTickers } from '../lib/useBinanceTickers';
import {formatUsd,formatTry,formatPercent} from '../lib/format';
import {useSharedResource} from '../lib/useSharedResource';
import { formatLargeUsd } from '../lib/format';
import { useLiquidationUnified } from '../lib/useLiquidationUnified';
import { useLiveDerivatives } from '../lib/useLiveDerivatives';
import { useRealLiquidation24h } from '../lib/useRealLiquidation24h';
import { useLiveKurTr } from '../lib/useLiveKurTr';
import EtfStatusCard from '../components/EtfStatusCard';
import LiquidationHeatmap from '../components/LiquidationHeatmap';
import LiquidationStatusCard from '../components/LiquidationStatusCard';
import LiveCryptoMarketTable from '../components/LiveCryptoMarketTable';
import AdSlot from '../components/AdSlot';
import CryptoMarketHeatmapGrid from '../components/CryptoMarketHeatmapGrid';
import MajorAssetsPulseBar from '../components/MajorAssetsPulseBar';
import MarketMoversBar from '../components/MarketMoversBar';
import MarketShareCardModal from '../components/MarketShareCardModal';
import { useWatchlist } from '../lib/useWatchlist';
import {
  TrendingUp,
  Flame,
  DollarSign,
  Compass,
  ArrowUpRight,
  TrendingDown,
  BarChart3,
  Calculator,
  Activity,
  Share2,
  CheckCircle2,
  ArrowRightLeft,
  GitCompareArrows,
  Wallet,
  BookOpen,
  ShieldCheck,
  Image as ImageIcon
} from 'lucide-react';

interface HomeClientProps {
  ads?: { client: string; homeMid: string; guideInContent: string; glossaryBottom: string };
}

export default function HomeClient({ ads }: HomeClientProps) {
  const [selectedCoinSlug, setSelectedCoinSlug] = useState('bitcoin');
  const kur = useLiveKurTr();
  const { watchlist, toggleWatchlist: toggleFavorite } = useWatchlist();
  const [copiedBrief, setCopiedBrief] = useState(false);
  const [shareModalOpen, setShareModalOpen] = useState(false);


  const { tickers } = useBinanceTickers();
  const selectedCoin = COINS_DATA.find((c) => c.slug === selectedCoinSlug) || COINS_DATA[0];

  // TEK KAYNAK kuralı: anasayfa likidasyon kartı ile /likidasyon/ sayfası aynı hook'u kullanır.
  const liq = useLiquidationUnified();
  const real24 = liq.real24;
  const liveLiq = liq.live;
  const liveLongUsd = liq.display.mode === 'live' ? (liq.display.longUsd ?? 0) : 0;
  const liveShortUsd = liq.display.mode === 'live' ? (liq.display.shortUsd ?? 0) : 0;
  const liveTotal = liq.display.mode === 'live' ? (liq.display.totalUsd ?? 0) : 0;
  const liveLongPct = liq.display.longPct ?? 50;

  const {data:fng,isFresh:fngFresh}=useSharedResource<any>('/api/fng',300000);
  const fngValue=fngFresh?fng?.items?.[0]?.value??null:null;
  const liveFearGreed={value:fngValue,classification:fngValue===null?'Veri bekleniyor':fngValue<=25?'Aşırı Korku':fngValue<=45?'Korku':fngValue<=55?'Nötr':fngValue<=75?'Açgözlülük':'Aşırı Açgözlülük',yesterday:fngFresh?fng?.items?.[1]?.value??null:null};
  const [briefStatus,setBriefStatus]=useState('');

  // Rich Telegram / X / WhatsApp formatted market brief with clean double linebreaks and live data
  const handleCopyBrief = async() => {
    const lines=['Kriptonik piyasa özeti · '+new Date().toLocaleString('tr-TR',{timeZone:'Europe/Istanbul'}),...['BTC','ETH','SOL','BNB','XRP'].map(s=>{const q=tickers[s+'USDT'];return `${s}/USDT: ${formatUsd(q?.price)} · 24s ${formatPercent(q?.change24h)}`;}),`USDT/TRY: ${formatTry(kur.usdtTry)} · ${kur.usdtSource||'veri yok'}`,`USD/TRY: ${formatTry(kur.usdTry)} · ${kur.usdSource||'veri yok'}`,`İzlenen 24s tasfiye: ${real24.hasData?formatLargeUsd(real24.total.longUsd+real24.total.shortUsd):'—'} · sınırlı kapsam`,`Günlük duyarlılık: ${liveFearGreed.value??'—'} / 100`,`${SITE_URL}/metodoloji/ · Bilgilendirme amaçlıdır.`];
    try{await navigator.clipboard.writeText(lines.join('\n'));setCopiedBrief(true);setBriefStatus('Özet kopyalandı.');setTimeout(()=>setCopiedBrief(false),2500);}catch{setBriefStatus('Kopyalama kullanılamıyor. Güncel özeti bülten sayfasından okuyabilirsiniz.');}
  };

  return (
    <div className="space-y-8">
      {briefStatus&&<p role="status" className="text-sm">{briefStatus}</p>}
      {/* 1. VISUAL MARKET COCKPIT (Görsel ve Derli Toplu Piyasa Özeti) */}
      <section className="space-y-4">
        {/* Cockpit Header Row */}
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#2962FF]/30 bg-[#2962FF]/10 px-3 py-1 text-xs font-bold text-[#2962FF]">
              <span className="h-2 w-2 rounded-full bg-[#00E699] pulse-bull" />
              <span>CANLI PİYASA KOKPİTİ</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-[var(--foreground)] tracking-tight">
              Piyasa Nabzı & <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#2962FF] to-[#00E699]">Anlık Takip</span>
            </h1>
            <p className="text-xs sm:text-sm text-[var(--card-muted)] max-w-2xl">
              Karmaşık on-chain tabloları geride bırakın. Kaldıraçlı tasfiyeler, borsalar arası arbitraj ve kurumsal ETF akışları tek ekranda.
            </p>
          </div>

          {/* Quick Actions */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={handleCopyBrief}
              className="inline-flex items-center gap-2 rounded-xl border border-[#2962FF]/40 bg-[#2962FF]/10 hover:bg-[#2962FF]/20 px-3.5 py-2 text-xs font-bold text-[#2962FF] transition-all cursor-pointer shadow-xs"
            >
              {copiedBrief ? (
                <>
                  <CheckCircle2 className="h-4 w-4 text-[#00E699]" />
                  <span className="text-[#00E699]">Bülten Kopyalandı! (Telegram / X)</span>
                </>
              ) : (
                <>
                  <Share2 className="h-4 w-4" />
                  <span>30sn Günlük Özeti Kopyala</span>
                </>
              )}
            </button>

            <button
              onClick={() => setShareModalOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-[#00E699]/40 bg-[#00E699]/10 hover:bg-[#00E699]/20 px-3.5 py-2 text-xs font-bold text-[#00A86B] dark:text-[#00E699] transition-all cursor-pointer shadow-xs"
              title="Piyasa özetini görsel kart olarak indir veya paylaş"
            >
              <ImageIcon className="h-4 w-4" />
              <span>Görsel Kartı Paylaş</span>
            </button>

            <Link
              href="/hesaplayici/"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--card)] hover:border-[#00E699]/40 px-3.5 py-2 text-xs font-semibold text-[var(--card-muted)] hover:text-[var(--foreground)] transition-all shadow-xs"
            >
              <Calculator className="h-4 w-4 text-[#00E699]" />
              <span>Komisyon Simülatörü</span>
            </Link>
          </div>
        </div>

        {/* A) LİDER KRİPTO VARLIKLAR (BTC, ETH, SOL, BNB with Real-Time Ticks) */}
        <MajorAssetsPulseBar tickers={tickers} />

        {/* B) PİYASA DUYARLILIĞI - 24S TASFİYE ISI DENGESİ - SPOT ETF KURUMSAL AKIŞ - TETHER & DOLAR KURU (4 Odak Kartı) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {/* Card 1: Fear & Greed Visual Segmented Gauge */}
          <div className="cockpit-card p-4 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[var(--card-muted)]">Piyasa Duyarlılığı</span>
              <span className="rounded bg-[#00E699]/15 text-[#00A86B] dark:text-[#00E699] px-2 py-0.5 font-mono text-[11px] font-bold border border-[#00E699]/30 flex items-center gap-1">
                <span className="h-1.5 w-1.5 rounded-full bg-[#00E699] animate-pulse" />
                GÜNLÜK ENDEKS
              </span>
            </div>
            <div className="flex items-baseline justify-between">
              <div>
                <div className="text-2xl font-black font-mono text-[#FF3B56]">
                  {liveFearGreed.value ?? '—'}
                </div>
                <div className="text-xs font-bold text-[#FF3B56]">
                  {liveFearGreed.classification}
                </div>
              </div>
              <div className="text-right text-[11px] font-mono text-[var(--card-muted)]">
                Dün: <strong>{liveFearGreed.yesterday ?? '—'}</strong>
              </div>
            </div>

            {/* Visual Segmented Gauge */}
            <div className="space-y-1">
              <div className="h-2 w-full rounded-full bg-[var(--border)] overflow-hidden flex gap-0.5">
                <div className="h-full w-1/4 bg-[#FF3B56]" />
                <div className="h-full w-1/4 bg-[#FF8A00]" />
                <div className="h-full w-1/4 bg-[#F2C14E]" />
                <div className="h-full w-1/4 bg-[#00E699]" />
              </div>
              <div className="flex justify-between text-[11px] font-mono text-[var(--card-muted)]">
                <span className="text-[#FF3B56] font-bold">▲ Aşırı Korku</span>
                <span>Nötr</span>
                <span>Açgözlülük</span>
              </div>
            </div>
          </div>

          {/* Card 2: 24h Likidasyon — /likidasyon/ ile TEK KAYNAK, değişimde yanma efekti */}
          <LiquidationStatusCard data={liq} />

          <EtfStatusCard />

          {/* Card 4:
          {/* Card 4: USDT/TRY and USD/TRY Live Spread */}
          {(() => {
            const liveUsdt = kur.usdtTry;
            // Flash efekti: WS tick yönüne göre yeşil/kırmızı yanma
            const liveFlash = tickers['USDTTRY']?.flashDirection ?? null;
            // Binance TR (api.binance.me) Cloudflare worker'dan engelleniyor → WS'ten anlık Binance tickers['USDTTRY'] yedek
            const bnTr = kur.binanceTrUsdtTry;
            // USD spot: Yahoo Finance canlı (TRY=X, 1dk) öncelikli; yoksa serbest piyasa (er-api/Frankfurter); o da yoksa TCMB; en son ≈USDT
            const usdExact = kur.usdTry;
            const usdApprox = null;
            const usdSource = kur.usdSource||'Veri alınamadı';
            // prim göstergesi: gerçek kur kaynağı (Yahoo veya serbest) yoksa henüz '…' göster — sahte %0 yazma
            const spreadRef = kur.usdTry;
            const spreadApprox = false;
            const premiumReady = spreadRef !== null;
            return (
              <div className="cockpit-card p-4 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[var(--card-muted)]">Tether & Dolar Kuru</span>
                  <span className="rounded bg-[#00E699]/15 text-[#00A86B] dark:text-[#00E699] px-2 py-0.5 font-mono text-[11px] font-bold flex items-center gap-1 border border-[#00E699]/30">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#00E699] animate-pulse" />
                    BORSA / REFERANS
                  </span>
                </div>
                {/* Kompakt düzen: USDT sol (Binance WS canlı) + USD sağ (Yahoo Finance canlı) */}
                <div className="flex items-baseline justify-between">
                  <div>
                    <span className="text-xs text-[var(--card-muted)] mr-1">USDT:</span>
                    <span className={`text-2xl font-black font-mono px-1 rounded transition-colors inline-block ${
                      liveFlash === 'UP' ? 'tick-flash-up text-[#00E699]' : liveFlash === 'DOWN' ? 'tick-flash-down text-[#FF3B56]' : 'text-[#00A86B] dark:text-[#00E699]'
                    }`}>
                      {liveUsdt !== null ? `₺${liveUsdt.toFixed(2)}` : '₺—'}
                    </span>
                  </div>
                  <div className="text-right">
                    <div className="text-xs font-mono text-[var(--card-muted)]">
                      USD (gösterge): <strong className="text-[var(--foreground)]" title={usdSource}>{usdExact !== null ? `₺${usdExact.toFixed(2)}` : usdApprox !== null ? `≈₺${usdApprox.toFixed(2)}` : '₺—'}</strong>
                    </div>
                  </div>
                </div>

                {/* 5 borsa kaynak satırı — kompakt liste, saniyelik WS tick + REST tazeleme */}
                <div className="grid grid-cols-1 gap-y-0.5">
                  {([['Binance TR', bnTr], ['Bybit TR', kur.bybitTrUsdtTry], ['OKX TR', kur.okxTrUsdtTry], ['BtcTürk', kur.btcturkUsdtTry], ['Paribu', kur.paribuUsdtTry]] as Array<[string, number | null]>).map(([label, value]) => (
                    <div key={label} className="flex items-center justify-between text-[11px] font-mono leading-tight">
                      <span className="text-[var(--card-muted)]">{label}:</span>
                      <strong className="text-[var(--foreground)]">{value !== null ? `₺${value.toFixed(2)}` : '—'}</strong>
                    </div>
                  ))}
                </div>
                {/* Prim/iskonto — USDT vs serbest dolar (Yahoo) */}
                <div className="flex items-center justify-between text-[11px] font-mono">
                  <span className="text-[var(--card-muted)]">USDT primi/iskontosu</span>
                  <span
                    className={`font-bold whitespace-nowrap ${spreadRef !== null && liveUsdt !== null ? (liveUsdt - spreadRef) <= 0 ? 'text-[#00E699]' : 'text-[#00A86B] dark:text-[#00E699]' : 'text-[var(--card-muted)]'}`}
                    title={spreadApprox ? 'Yaklaşık (USDT bazlı)' : 'USDT\'in serbest dolar kuruna göre primi/iskontosu'}
                  >
                    {!premiumReady
                      ? "…"
                      : spreadRef !== null && liveUsdt !== null
                        ? `${(liveUsdt - spreadRef) <= 0 ? 'İskonto' : 'Prim'} %${Math.abs(((liveUsdt - spreadRef) / spreadRef) * 100).toFixed(2)}${spreadApprox ? '*' : ''}`
                        : "—"}
                  </span>
                </div>

              </div>
            );
          })()}
        </div>

        <div className="grid sm:grid-cols-2 gap-3" aria-label="Piyasa araçlarına hızlı erişim">
          {[{href:'/market-isi-semasi/',icon:Flame,color:'#F2C14E',title:'Piyasa Isı Şeması',description:'Tam ekran harita, yükselenler ve hacim liderleri'},
            {href:'/likidasyon/#toplu-tasfiye',icon:Flame,color:'#FF3B56',title:'Likidasyon Isı Haritası',description:'Toplu tasfiyeler, coin dağılımı ve uzun/kısa dengesi'}].map(item=><Link key={item.href} href={item.href} className="group flex items-center gap-3 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4 hover:border-[var(--tab-active-bg)] transition-colors"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl" style={{backgroundColor:item.color+'18',color:item.color}}><item.icon className="h-5 w-5"/></span><span className="min-w-0 flex-1"><strong className="block text-sm font-bold">{item.title}</strong><span className="block mt-1 text-xs text-[var(--card-muted)]">{item.description}</span></span><ArrowUpRight className="h-4 w-4 shrink-0 text-[var(--card-muted)] group-hover:text-[var(--tab-active-bg)]"/></Link>)}
        </div>
      </section>

      {/* E) CANLI KRİPTO VARLIKLAR TABLOSU */}
      <section className="space-y-4">
        <LiveCryptoMarketTable
          tickers={tickers}
          watchlist={watchlist}
          onToggleWatchlist={toggleFavorite}
        />
      </section>

      {/* Reklam alanı: tablo ile harita arası (AdSense ID girilince görünür) */}
      <AdSlot adClient={ads?.client} slotId={ads?.homeMid} className="my-2" />

      {/* F) CANLI LİKİDASYON ISI HARİTASI */}
      <Link href="/likidasyon/#toplu-tasfiye" className="group panel-card flex flex-wrap items-center gap-4 p-4 sm:p-5 hover:border-[#FF3B56]/50 transition-colors"><span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#FF3B56]/10 text-[#FF3B56]"><Flame className="h-5 w-5"/></span><span className="flex-1 min-w-[180px]"><strong className="block text-sm sm:text-base font-bold">Toplu Likidasyon Haritası</strong><span className="block text-xs text-[var(--card-muted)] mt-1">Gerçekleşmiş tasfiyeler · Coin bazında dağılım · 1 / 4 / 12 / 24 saat</span></span><span className="inline-flex items-center gap-1 text-xs font-bold text-[#FF3B56]">Haritayı aç <ArrowUpRight className="h-4 w-4"/></span></Link>

      {/* 3. MODÜL HUB'I — detaylı paneller adanmış sayfalarında yaşar (ana sayfa hızlı kalır) */}
      <section className="space-y-4">
        <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
          <h2 className="text-lg sm:text-xl font-black text-[var(--foreground)] tracking-tight">
            Detaylı Modüller
          </h2>
          <span className="text-[11px] font-mono text-[var(--card-muted)] hidden sm:inline">
            Piyasa verileri, araçlar ve kripto rehberleri
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-3">
          {[
            { href: '/fonlama-oranlari/', icon: DollarSign, color: '#00E699', title: 'Fonlama & Açık Pozisyon', desc: 'Borsalar arası fonlama tablosu ve OI radarı' },
            { href: '/market-isi-semasi/', icon: Flame, color: '#F2C14E', title: 'Piyasa Isı Şeması', desc: 'Hacim ağırlıklı tam ekran treemap' },
            { href: '/etf/', icon: BarChart3, color: '#2962FF', title: 'Spot ETF Akışları', desc: 'Günlük raporlar ve ortak gün ETF akışları' },
            { href: '/balina-takibi/', icon: Compass, color: '#8B5CF6', title: 'Balina & Kilit Açılımı', desc: 'Zincir üstü büyük transferler ve vesting' },
            { href: '/kac-tl/', icon: ArrowRightLeft, color: '#00C087', title: 'Kaç TL & USDT Primi', desc: 'Canlı kur çevirici ve arbitraj primi' },
            { href: '/hesaplayici/', icon: Calculator, color: '#FF8A00', title: 'Hesaplayıcılar', desc: 'Delta-nötr, kaldıraç, DCA ve komisyon' },
            { href: '/performans/', icon: Activity, color: '#22D3EE', title: 'Getiri Performansı', desc: 'Aylık ısı haritası, yıllık getiri ve mevsimsellik' },
            { href: '/karsilastirma/', icon: GitCompareArrows, color: '#8B5CF6', title: 'Coin Karşılaştırma', desc: 'Varlıkların fiyat, getiri ve piyasa verileri' },
            { href: '/portfoy/', icon: Wallet, color: '#00C087', title: 'Portföy & Alarmlar', desc: 'Portföy takibi ve tarayıcı fiyat alarmları' },
            { href: '/rehber/', icon: BookOpen, color: '#F2C14E', title: 'Kripto Rehberleri', desc: 'Kaynaklı makaleler ve kripto bilgi rehberi' },
          ].map((mod) => {
            const Icon = mod.icon;
            return (
              <Link
                key={mod.href}
                href={mod.href}
                className="group rounded-xl border border-[var(--border)] bg-[var(--card)] p-3.5 flex flex-col gap-1.5 hover:border-[var(--tab-active-bg)] hover:shadow-lg hover:shadow-[#2962FF]/5 transition-all"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-lg" style={{ backgroundColor: `${mod.color}1A` }}>
                  <Icon className="h-4 w-4" style={{ color: mod.color }} />
                </span>
                <span className="text-xs font-black text-[var(--foreground)] group-hover:text-[var(--tab-active-bg)] transition-colors leading-tight">
                  {mod.title}
                </span>
                <span className="text-[11px] text-[var(--card-muted)] leading-snug">
                  {mod.desc}
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Social Media Snapshot Card Modal */}
      <MarketShareCardModal
        isOpen={shareModalOpen}
        onClose={() => setShareModalOpen(false)}
        tickers={tickers}
        kur={kur}
        fearGreed={liveFearGreed}
        real24={real24}
      />
    </div>
  );
}
