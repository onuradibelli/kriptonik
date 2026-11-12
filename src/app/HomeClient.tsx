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
import { useEtfOverview } from '../lib/useEtfOverview';
import LiquidationHeatmap from '../components/LiquidationHeatmap';
import LiquidationStatusCard from '../components/LiquidationStatusCard';
import LiveCryptoMarketTable from '../components/LiveCryptoMarketTable';
import AdSlot from '../components/AdSlot';
import CryptoMarketHeatmapGrid from '../components/CryptoMarketHeatmapGrid';
import MajorAssetsPulseBar from '../components/MajorAssetsPulseBar';
import MarketMoversBar from '../components/MarketMoversBar';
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
  ArrowRightLeft
} from 'lucide-react';

interface HomeClientProps {
  ads?: { client: string; homeMid: string; guideInContent: string; glossaryBottom: string };
}

export default function HomeClient({ ads }: HomeClientProps) {
  const [selectedCoinSlug, setSelectedCoinSlug] = useState('bitcoin');
  const kur = useLiveKurTr();
  const [watchlist, setWatchlist] = useState<string[]>([]);
  const [copiedBrief, setCopiedBrief] = useState(false);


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
  const etfOverview = useEtfOverview();

  const {data:fng,isFresh:fngFresh}=useSharedResource<any>('/api/fng',300000);
  const fngValue=fngFresh?fng?.items?.[0]?.value??null:null;
  const liveFearGreed={value:fngValue,classification:fngValue===null?'Veri bekleniyor':fngValue<=25?'Aşırı Korku':fngValue<=45?'Korku':fngValue<=55?'Nötr':fngValue<=75?'Açgözlülük':'Aşırı Açgözlülük',yesterday:fngFresh?fng?.items?.[1]?.value??null:null};
  const [briefStatus,setBriefStatus]=useState('');

  // Watchlist persistence
  useEffect(() => {
    try {
      const saved = localStorage.getItem('kriptonik_watchlist');
      if (saved) {
        setWatchlist(JSON.parse(saved));
      } else {
        setWatchlist(['BTC', 'ETH', 'SOL']);
      }
    } catch (e) {
      // Ignore
    }
  }, []);

  const toggleFavorite = (symbol: string) => {
    setWatchlist((prev) => {
      const next = prev.includes(symbol)
        ? prev.filter((s) => s !== symbol)
        : [...prev, symbol];
      try {
        localStorage.setItem('kriptonik_watchlist', JSON.stringify(next));
      } catch (e) {
        // Ignore
      }
      return next;
    });
  };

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
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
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

                    {/* Card 3: Spot ETF Kurumsal Akış — CANLI (SoSoValue) */}
          <div className="cockpit-card p-4 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[var(--card-muted)]">Spot ETF Kurumsal Akış</span>
              {etfOverview.isLive ? (
                <span className="rounded bg-[#00E699]/15 text-[#00E699] px-2 py-0.5 font-mono text-[11px] font-bold" title="SoSoValue gerçek günlük veri">
                  GÜNLÜK RAPOR
                </span>
              ) : (
                <span className="rounded bg-amber-400/15 text-amber-500 px-2 py-0.5 font-mono text-[11px] font-bold" title="Elle derlenmiş referans veri">
                  REFERANS
                </span>
              )}
            </div>
            <div className="space-y-0.5">
              <div className={`text-xl sm:text-2xl font-black font-mono flex items-center gap-1.5 ${etfOverview.isLive && etfOverview.items[0] ? (etfOverview.items[0].netInflow1d >= 0 ? 'text-[#00E699]' : 'text-[#FF3B56]') : 'text-[#FF3B56]'}`}>
                {etfOverview.isLive && etfOverview.items.length > 0 ? (
                  (() => {
                    const total = etfOverview.items.reduce((s, i) => s + i.netInflow1d, 0);
                    return total >= 0 ? <TrendingUp key="tu" className="h-5 w-5" /> : <TrendingDown key="td" className="h-5 w-5" />;
                  })()
                ) : <TrendingDown className="h-5 w-5" />}
                {etfOverview.isLive && etfOverview.items.length > 0
                  ? (() => {
                      const total = etfOverview.items.reduce((s, i) => s + i.netInflow1d, 0);
                      return `${total >= 0 ? '+' : '-'}$${Math.abs(total / 1e6).toFixed(1)}M`;
                    })()
                  : '—'}
              </div>
              <div className="text-[11px] font-mono text-[var(--card-muted)] font-bold">
                TÜM VARLIKLAR · Günlük Net Akış (rapor günü: {etfOverview.items[0]?.date??'—'})
              </div>
            </div>
            {/* Visual Distribution Bar */}
            <div className="space-y-1">
              <div className="h-2 w-full rounded-full bg-[var(--border)] overflow-hidden flex gap-0.5">
                {etfOverview.isLive && etfOverview.items.slice(0, 5).map((row) => {
                  const total = etfOverview.items.slice(0, 5).reduce((s, r) => s + Math.abs(r.netInflow1d), 0);
                  const pct = total > 0 ? (Math.abs(row.netInflow1d) / total) * 100 : 20;
                  const color = row.netInflow1d >= 0 ? '#00E699' : '#FF3B56';
                  return <div key={row.symbol} style={{ width: `${pct}%`, backgroundColor: color }} className="h-full" title={`${row.symbol} · ${row.date}: ${row.netInflow1d >= 0 ? '+' : '-'}$${Math.abs(row.netInflow1d / 1e6).toFixed(1)}M`} />;
                })}
                {!etfOverview.isLive && <>
                  <div style={{ width: '80%' }} className="bg-[#FF3B56] h-full" title="BTC ETF" />
                  <div style={{ width: '13%' }} className="bg-[#FF8A00] h-full" title="ETH ETF" />
                  <div style={{ width: '7%' }} className="bg-[#00E699] h-full" title="SOL ETF" />
                </>}
              </div>
              <div className="flex justify-between text-[11px] font-mono text-[var(--card-muted)]">
                {/* Satırlar tarih değil VARLIKTIR (BTC/ETH/SOL) — SoSoValue son raporlama günü */}
                {etfOverview.isLive && etfOverview.items.length >= 3 ? etfOverview.items.slice(0, 3).map((row) => (
                  <span key={row.symbol}>
                    {row.symbol}: <strong className={row.netInflow1d >= 0 ? 'text-[#00E699]' : 'text-[#FF3B56]'}>
                      {row.netInflow1d >= 0 ? '+' : '-'}${Math.abs(row.netInflow1d / 1e6).toFixed(1)}M
                    </strong>
                  </span>
                )) : <span>Veri alınamadı</span>}
              </div>
            </div>

          </div>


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

        {/* C) MARKET ISI ŞEMASI (Hacim Ağırlıklı Saydam Treemap) */}
        <p className="text-sm"><Link className="underline" href="/market-isi-semasi/">Piyasa ısı şeması →</Link> · <Link className="underline" href="/durum/">Kaynak durumu →</Link></p>

        {/* D) EN ÇOK YÜKSELENLER (24S) - EN ÇOK DÜŞENLER (24S) - 24S HACİM LİDERLERİ */}
        <Link href="/market-isi-semasi/" className="text-sm underline">Tam ekran piyasa haritası ve yükselenler →</Link>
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
      <p><Link className="underline" href="/likidasyon/">Gerçekleşmiş tasfiye kayıtlarını aç →</Link></p>

      {/* 3. MODÜL HUB'I — detaylı paneller adanmış sayfalarında yaşar (ana sayfa hızlı kalır) */}
      <section className="space-y-4">
        <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
          <h2 className="text-lg sm:text-xl font-black text-[var(--foreground)] tracking-tight">
            Detaylı Modüller
          </h2>
          <span className="text-[11px] font-mono text-[var(--card-muted)] hidden sm:inline">
            Her modül kendi sayfasında canlı veriyle çalışır
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {[
            { href: '/fonlama-oranlari/', icon: DollarSign, color: '#00E699', title: 'Fonlama & Açık Pozisyon', desc: 'Borsalar arası fonlama tablosu ve OI radarı' },
            { href: '/market-isi-semasi/', icon: Flame, color: '#F2C14E', title: 'Piyasa Isı Şeması', desc: 'Hacim ağırlıklı tam ekran treemap' },
            { href: '/etf/', icon: BarChart3, color: '#2962FF', title: 'Spot ETF Akışları', desc: 'BTC, ETH ve SOL kurumsal net akışlar' },
            { href: '/balina-takibi/', icon: Compass, color: '#8B5CF6', title: 'Balina & Kilit Açılımı', desc: 'Zincir üstü büyük transferler ve vesting' },
            { href: '/kac-tl/', icon: ArrowRightLeft, color: '#00C087', title: 'Kaç TL & USDT Primi', desc: 'Canlı kur çevirici ve arbitraj primi' },
            { href: '/hesaplayici/', icon: Calculator, color: '#FF8A00', title: 'Hesaplayıcılar', desc: 'Delta-nötr, kaldıraç, DCA ve komisyon' },
            { href: '/performans/', icon: Activity, color: '#22D3EE', title: 'Getiri Performansı', desc: 'Aylık ısı haritası, yıllık getiri ve mevsimsellik' },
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
    </div>
  );
}
