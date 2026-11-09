'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { COINS_DATA, LIVE_CURRENCY_RATES } from '../lib/data';
import { useBinanceTickers } from '../lib/useBinanceTickers';
import { formatLargeUsd } from '../lib/format';
import { getLiquidationSummary } from '../lib/liquidationModel';
import { useMultiExchangeLiquidationStream } from '../lib/useMultiExchangeLiquidationStream';
import { useLiveDerivatives } from '../lib/useLiveDerivatives';
import { useRealLiquidation24h } from '../lib/useRealLiquidation24h';
import { useEtfFlows } from '../lib/useEtfFlows';
import LiquidationHeatmap from '../components/LiquidationHeatmap';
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
  Share2,
  CheckCircle2,
  ArrowRightLeft
} from 'lucide-react';

interface HomeClientProps {
  ads?: { client: string; homeMid: string; guideInContent: string; glossaryBottom: string };
}

export default function HomeClient({ ads }: HomeClientProps) {
  const [selectedCoinSlug, setSelectedCoinSlug] = useState('bitcoin');
  const [watchlist, setWatchlist] = useState<string[]>([]);
  const [copiedBrief, setCopiedBrief] = useState(false);

  const defaultTickers = {
    BTCUSDT: { price: 75728.00, change24h: -0.11 },
    ETHUSDT: { price: 2227.60, change24h: -0.85 },
    SOLUSDT: { price: 90.50, change24h: 0.85 },
    BNBUSDT: { price: 695.50, change24h: 1.04 },
    XRPUSDT: { price: 1.185, change24h: -4.63 },
    DOGEUSDT: { price: 0.0729, change24h: 1.87 },
    SUIUSDT: { price: 0.871, change24h: 2.85 },
    USDTTRY: { price: 50.09, change24h: 0.08 }
  };

  const { tickers } = useBinanceTickers(defaultTickers);
  const selectedCoin = COINS_DATA.find((c) => c.slug === selectedCoinSlug) || COINS_DATA[0];

  // Dynamic liquidation summary derived proportionally from active coin volumes & volatility
  const liqSummary = useMemo(() => getLiquidationSummary(COINS_DATA), []);
  // GERÇEK canlı likidasyon akışı: Binance forceOrder WS (30 dk pencere) + OKX REST (120 sn cache)
  const liveLiq = useMultiExchangeLiquidationStream(30);
  const { liquidations: okxLiq, liquidationSource } = useLiveDerivatives();
  const real24 = useRealLiquidation24h();
  const etfFlows = useEtfFlows('BTC');
  // OKX gerçek verisini toparla (sayfa açılışından bu yana / son pencere)
  const okxTotals = useMemo(() => {
    let longUsd = 0, shortUsd = 0, count = 0;
    if (okxLiq) {
      Object.values(okxLiq).forEach((b) => { longUsd += b.longUsd; shortUsd += b.shortUsd; count += b.count; });
    }
    return { longUsd, shortUsd, count, hasData: count > 0 };
  }, [okxLiq]);
  const liveLongUsd = liveLiq.totalLongUsd + okxTotals.longUsd;
  const liveShortUsd = liveLiq.totalShortUsd + okxTotals.shortUsd;
  const liveTotal = liveLongUsd + liveShortUsd;
  const liveLongPct = liveTotal > 0 ? (liveLongUsd / liveTotal) * 100 : 50;

  // Dynamic Real-Time Macro Telemetry State
  const [liveFearGreed, setLiveFearGreed] = useState<{ value: number; classification: string; yesterday: number }>({
    value: 25,
    classification: 'Aşırı Korku',
    yesterday: 28
  });
  const [liveUsdTry, setLiveUsdTry] = useState<number>(50.18);

  useEffect(() => {
    // 1. Fetch live Fear and Greed from Alternative.me
    const fetchFng = async () => {
      try {
        const res = await fetch('https://api.alternative.me/fng/?limit=2');
        if (res.ok) {
          const data = await res.json();
          if (data?.data?.[0]) {
            const today = data.data[0];
            const yesterday = data.data[1];
            const val = parseInt(today.value) || 25;
            const cls =
              val <= 25 ? 'Aşırı Korku' : val <= 45 ? 'Korku' : val <= 55 ? 'Nötr' : val <= 75 ? 'Açgözlülük' : 'Aşırı Açgözlülük';
            setLiveFearGreed({
              value: val,
              classification: cls,
              yesterday: yesterday ? parseInt(yesterday.value) || 28 : 28
            });
          }
        }
      } catch {}
    };

    // 2. Fetch live USD/TRY rate from Open Forex API
    const fetchUsd = async () => {
      try {
        const res = await fetch('https://open.er-api.com/v6/latest/USD');
        if (res.ok) {
          const data = await res.json();
          if (data?.rates?.TRY) {
            setLiveUsdTry(parseFloat(data.rates.TRY));
          }
        }
      } catch {}
    };

    fetchFng();
    fetchUsd();
    const timer = setInterval(() => {
      fetchFng();
      fetchUsd();
    }, 45000);
    return () => clearInterval(timer);
  }, []);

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
  const handleCopyBrief = () => {
    const btcTick = tickers['BTCUSDT'] || defaultTickers.BTCUSDT;
    const ethTick = tickers['ETHUSDT'] || defaultTickers.ETHUSDT;
    const solTick = tickers['SOLUSDT'] || defaultTickers.SOLUSDT;
    const bnbTick = tickers['BNBUSDT'] || defaultTickers.BNBUSDT;
    const xrpTick = tickers['XRPUSDT'] || defaultTickers.XRPUSDT;

    const dateStr = new Date().toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
    const timeStr = new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
    
    const usdtTry = tickers['USDTTRY']?.price || 50.09;
    const usdTry = liveUsdTry > 0 ? liveUsdTry : 50.18;
    const spreadPct = ((usdtTry - usdTry) / usdTry) * 100;

    const btcVolBillion = ((((btcTick as any)?.volumeUsd || 4500000000)) / 1e9).toFixed(2);

    const text = `📊 KRİPTONİK GÜNLÜK PİYASA RAPORU\r\n` +
      `📅 Tarih: ${dateStr} - ${timeStr}\r\n` +
      `--------------------------------------------------\r\n\r\n` +
      `🪙 LİDER KRİPTO VARLIKLAR (CANLI FİYATLAR)\r\n` +
      `• BTC/USDT: $${btcTick.price.toLocaleString('tr-TR')} (${btcTick.change24h >= 0 ? '+' : ''}${btcTick.change24h.toFixed(2)}%) | ₺${(btcTick.price * usdtTry).toLocaleString('tr-TR', { maximumFractionDigits: 0 })}\r\n` +
      `• ETH/USDT: $${ethTick.price.toLocaleString('tr-TR')} (${ethTick.change24h >= 0 ? '+' : ''}${ethTick.change24h.toFixed(2)}%) | ₺${(ethTick.price * usdtTry).toLocaleString('tr-TR', { maximumFractionDigits: 0 })}\r\n` +
      `• SOL/USDT: $${solTick.price.toLocaleString('tr-TR')} (${solTick.change24h >= 0 ? '+' : ''}${solTick.change24h.toFixed(2)}%) | ₺${(solTick.price * usdtTry).toLocaleString('tr-TR', { maximumFractionDigits: 0 })}\r\n` +
      `• BNB/USDT: $${bnbTick.price.toLocaleString('tr-TR')} (${bnbTick.change24h >= 0 ? '+' : ''}${bnbTick.change24h.toFixed(2)}%)\r\n` +
      `• XRP/USDT: $${xrpTick.price.toLocaleString('tr-TR', { minimumFractionDigits: 3 })} (${xrpTick.change24h >= 0 ? '+' : ''}${xrpTick.change24h.toFixed(2)}%)\r\n\r\n` +
      `💵 SERBEST PİYASA & DÖVİZ MAKASI\r\n` +
      `• Tether (USDT/TRY): ₺${usdtTry.toFixed(2)} (Binance TR Canlı)\r\n` +
      `• Dolar (USD/TRY): ₺${usdTry.toFixed(2)}\r\n` +
      `• Kripto Dolar Arbitraj Primi: %${spreadPct.toFixed(2)} (${spreadPct <= 0 ? 'İskontolu Alım Avantajı' : 'Primli'})\r\n\r\n` +
      `🔥 PİYASA HACMİ & TASFİYE\r\n` +
      `• Bitcoin 24s Hacim: $${btcVolBillion} Milyar\r\n` +
      `• 24s Modellenen Tasfiye: ${formatLargeUsd(liqSummary.totalLiqUsd)} (%${liqSummary.longPct.toFixed(1)} Long / %${liqSummary.shortPct.toFixed(1)} Short)\r\n` +
      `• Piyasa Duyarlılığı: ${liveFearGreed.value} / 100 (${liveFearGreed.classification})\r\n` +
      `• Genel Trend: ${btcTick.change24h >= 0 ? 'Pozitif (Boğa Eğilimli)' : 'Satış Baskısı (Düzeltme)'}\r\n\r\n` +
      `🔗 Detaylı Canlı Isı Haritası, TradingView Grafikleri & Arbitraj:\r\n` +
      `👉 https://kriptonik.com\r\n`;

    if (navigator?.clipboard) {
      navigator.clipboard.writeText(text);
      setCopiedBrief(true);
      setTimeout(() => setCopiedBrief(false), 2500);
    }
  };

  return (
    <div className="space-y-8">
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
                CANLI İNDEKS
              </span>
            </div>
            <div className="flex items-baseline justify-between">
              <div>
                <div className="text-2xl font-black font-mono text-[#FF3B56]">
                  {liveFearGreed.value}
                </div>
                <div className="text-xs font-bold text-[#FF3B56]">
                  {liveFearGreed.classification}
                </div>
              </div>
              <div className="text-right text-[11px] font-mono text-[var(--card-muted)]">
                Dün: <strong>{liveFearGreed.yesterday}</strong>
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
              <div className="flex justify-between text-[10px] font-mono text-[var(--card-muted)]">
                <span className="text-[#FF3B56] font-bold">▲ Aşırı Korku</span>
                <span>Nötr</span>
                <span>Açgözlülük</span>
              </div>
            </div>
          </div>

          {/* Card 2: 24h Liquidation Visual Duel Bar */}
          <div className="cockpit-card p-4 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[var(--card-muted)]">Likidasyon Durumu</span>
              <span className={`font-mono text-[11px] font-bold ${
                real24.hasData || liveTotal > 0 ? 'text-[#00E699]' : 'text-amber-400'
              }`}>
                {real24.hasData ? 'CANLI · GERÇEK' : liveTotal > 0 ? 'CANLI AKIŞ' : 'MODEL'}
              </span>
            </div>
            <div>
              <div className="text-2xl font-black font-mono text-[var(--foreground)]">
                {real24.hasData
                  ? formatLargeUsd(real24.total.longUsd + real24.total.shortUsd)
                  : liveTotal > 0
                    ? formatLargeUsd(liveTotal)
                    : formatLargeUsd(liqSummary.totalLiqUsd)}
              </div>
              <div className={`mt-1 self-start text-[11px] font-mono px-1.5 py-0.5 rounded border w-fit ${
                real24.hasData || liveTotal > 0
                  ? 'text-[#00E699] bg-[#00E699]/5 border-[#00E699]/30'
                  : 'text-[var(--card-muted)] bg-[var(--background)] border-[var(--border)]'
              }`}>
                {real24.hasData
                  ? `CANLI · Gerçek 24s — ${real24.total.count} emir (OKX)`
                  : liveTotal > 0
                    ? `CANLI — Son ${liveLiq.windowMinutes} dk Gerçek Veri`
                    : 'Model Tahmini (İlk 20 Coin)'}
              </div>
            </div>

            {/* Visual Duel Bar (Long vs Short) — canlı veri öncelikli */}
            <div className="space-y-1">
              <div className="h-2.5 w-full rounded-full bg-[var(--border)] overflow-hidden flex">
                <div
                  style={{ width: `${real24.hasData ? (real24.total.longUsd / Math.max(1, real24.total.longUsd + real24.total.shortUsd)) * 100 : liveTotal > 0 ? liveLongPct : liqSummary.longPct}%` }}
                  className="bg-[#00C087] h-full transition-all duration-300"
                  title={real24.hasData ? `Gerçek 24s Long: ${formatLargeUsd(real24.total.longUsd)}` : liveTotal > 0 ? `Gerçek Long Tasfiye: ${formatLargeUsd(liveLongUsd)}` : `Model Long: ${formatLargeUsd(liqSummary.totalLongUsd)}`}
                />
                <div
                  style={{ width: `${real24.hasData ? 100 - (real24.total.longUsd / Math.max(1, real24.total.longUsd + real24.total.shortUsd)) * 100 : liveTotal > 0 ? 100 - liveLongPct : liqSummary.shortPct}%` }}
                  className="bg-[#FF3B56] h-full transition-all duration-300"
                  title={real24.hasData ? `Gerçek 24s Short: ${formatLargeUsd(real24.total.shortUsd)}` : liveTotal > 0 ? `Gerçek Short Tasfiye: ${formatLargeUsd(liveShortUsd)}` : `Model Short: ${formatLargeUsd(liqSummary.totalShortUsd)}`}
                />
              </div>
              <div className="flex justify-between text-[11px] font-mono">
                <span className="text-[#00A86B] dark:text-[#00E699] font-bold">
                  %{(real24.hasData ? (real24.total.longUsd / Math.max(1, real24.total.longUsd + real24.total.shortUsd)) * 100 : liveTotal > 0 ? liveLongPct : liqSummary.longPct).toFixed(1)} Long ({formatLargeUsd(real24.hasData ? real24.total.longUsd : liveTotal > 0 ? liveLongUsd : liqSummary.totalLongUsd)})
                </span>
                <span className="text-[#FF3B56] font-bold">
                  %{(real24.hasData ? 100 - (real24.total.longUsd / Math.max(1, real24.total.longUsd + real24.total.shortUsd)) * 100 : liveTotal > 0 ? 100 - liveLongPct : liqSummary.shortPct).toFixed(1)} Short ({formatLargeUsd(real24.hasData ? real24.total.shortUsd : liveTotal > 0 ? liveShortUsd : liqSummary.totalShortUsd)})
                </span>
              </div>
              <div className="text-[10px] font-mono text-[var(--card-muted)]">
                {real24.hasData
                  ? `Kaynak: OKX gerçek tasfiye kayıtları — 19 coin, cron ile 5 dk'da bir biriktirilir`
                  : liveTotal > 0
                    ? `Kaynak: Binance + Bybit canlı akışı (${liveLiq.binance.connected || liveLiq.bybit.connected ? 'bağlı' : 'yeniden bağlanıyor'}) + OKX (${okxTotals.count} emir)`
                    : liquidationSource === 'okx-live'
                      ? 'OKX canlı verisi bağlanıyor...'
                      : 'Canlı akış açılıyor — geçici olarak model tahmini'}
              </div>
            </div>
          </div>

                    {/* Card 3: Spot ETF Kurumsal Akış — CANLI (SoSoValue) */}
          <div className="cockpit-card p-4 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[var(--card-muted)]">Spot ETF Kurumsal Akış</span>
              {etfFlows.isLive ? (
                <span className="rounded bg-[#00E699]/15 text-[#00E699] px-2 py-0.5 font-mono text-[10px] font-bold" title="SoSoValue gerçek günlük veri">
                  CANLI · GERÇEK
                </span>
              ) : (
                <span className="rounded bg-amber-400/15 text-amber-500 px-2 py-0.5 font-mono text-[10px] font-bold" title="Elle derlenmiş referans veri">
                  REFERANS
                </span>
              )}
            </div>
            <div className="flex items-baseline justify-between">
              <div className={`text-2xl font-black font-mono flex items-center gap-1 ${etfFlows.isLive && etfFlows.items[0] ? (etfFlows.items[0].netInflowUsd >= 0 ? 'text-[#00E699]' : 'text-[#FF3B56]') : 'text-[#FF3B56]'}`}>
                {etfFlows.isLive && etfFlows.items[0] ? (
                  etfFlows.items[0].netInflowUsd >= 0
                    ? <TrendingUp className="h-5 w-5" />
                    : <TrendingDown className="h-5 w-5" />
                ) : <TrendingDown className="h-5 w-5" />}
                {etfFlows.isLive && etfFlows.items[0]
                  ? `${etfFlows.items[0].netInflowUsd >= 0 ? '+' : '-'}$${Math.abs(etfFlows.items[0].netInflowUsd / 1e6).toFixed(1)}M`
                  : '-$470.6M'}
              </div>
              <div className="text-[11px] font-mono text-[var(--card-muted)] font-bold">
                {etfFlows.isLive && etfFlows.items[0] ? etfFlows.items[0].date : 'Net Akış'}
              </div>
            </div>
            {/* Visual Distribution Bar */}
            <div className="space-y-1">
              <div className="h-2 w-full rounded-full bg-[var(--border)] overflow-hidden flex gap-0.5">
                {etfFlows.isLive && etfFlows.items.slice(0, 5).map((row) => {
                  const total = etfFlows.items.slice(0, 5).reduce((s, r) => s + Math.abs(r.netInflowUsd), 0);
                  const pct = total > 0 ? (Math.abs(row.netInflowUsd) / total) * 100 : 20;
                  const color = row.netInflowUsd >= 0 ? '#00E699' : '#FF3B56';
                  return <div key={row.date} style={{ width: `${pct}%`, backgroundColor: color }} className="h-full" title={`${row.date}: ${row.netInflowUsd >= 0 ? '+' : '-'}$${Math.abs(row.netInflowUsd / 1e6).toFixed(1)}M`} />;
                })}
                {!etfFlows.isLive && <>
                  <div style={{ width: '80%' }} className="bg-[#FF3B56] h-full" title="BTC ETF" />
                  <div style={{ width: '13%' }} className="bg-[#FF8A00] h-full" title="ETH ETF" />
                  <div style={{ width: '7%' }} className="bg-[#00E699] h-full" title="SOL ETF" />
                </>}
              </div>
              <div className="flex justify-between text-[11px] font-mono text-[var(--card-muted)]">
                {etfFlows.isLive && etfFlows.items.length >= 3 ? etfFlows.items.slice(0, 3).map((row) => (
                  <span key={row.date}>
                    {row.date.slice(5)}: <strong className={row.netInflowUsd >= 0 ? 'text-[#00E699]' : 'text-[#FF3B56]'}>
                      {row.netInflowUsd >= 0 ? '+' : '-'}${Math.abs(row.netInflowUsd / 1e6).toFixed(1)}M
                    </strong>
                  </span>
                )) : <>
                  <span>BTC: <strong className="text-[#FF3B56]">-$438M</strong></span>
                  <span>ETH: <strong className="text-[#FF8A00]">-$68M</strong></span>
                  <span>SOL: <strong className="text-[#00E699]">+$36M</strong></span>
                </>}
              </div>
            </div>
            {etfFlows.isLive && (
              <div className="text-[10px] font-mono text-[var(--card-muted)]">
                Kaynak: SoSoValue gerçek günlük veri
              </div>
            )}
          </div>

          {/* Card 4: USDT/TRY and USD/TRY Live Spread */}
          {(() => {
            const liveUsdt = tickers['USDTTRY']?.price || 50.09;
            const liveFlash = tickers['USDTTRY']?.flashDirection;
            const spread = ((liveUsdt - liveUsdTry) / liveUsdTry) * 100;
            return (
              <div className="cockpit-card p-4 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[var(--card-muted)]">Tether & Dolar Kuru</span>
                  <span className="rounded bg-[#00E699]/15 text-[#00A86B] dark:text-[#00E699] px-2 py-0.5 font-mono text-[11px] font-bold flex items-center gap-1 border border-[#00E699]/30">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#00E699] animate-pulse" />
                    CANLI TAHTA
                  </span>
                </div>
                <div className="flex items-baseline justify-between">
                  <div>
                    <span className="text-xs text-[var(--card-muted)] mr-1">USDT:</span>
                    <span className={`text-2xl font-black font-mono px-1 rounded transition-colors inline-block ${
                      liveFlash === 'UP' ? 'tick-flash-up text-[#00E699]' : liveFlash === 'DOWN' ? 'tick-flash-down text-[#FF3B56]' : 'text-[#00A86B] dark:text-[#00E699]'
                    }`}>
                      ₺{liveUsdt.toFixed(2)}
                    </span>
                  </div>
                  <div className="text-right">
                    <div className="text-xs font-mono text-[var(--card-muted)]">
                      USD: <strong className="text-[var(--foreground)]">₺{liveUsdTry.toFixed(2)}</strong>
                    </div>
                  </div>
                </div>

                {/* Visual Premium Spread Indicator */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px] font-mono">
                    <span className="text-[var(--card-muted)]">Bybit TR & Binance TR: <strong>₺{liveUsdt.toFixed(2)}</strong></span>
                    <span className="text-[#00A86B] dark:text-[#00E699] font-bold">%{spread.toFixed(2)} {spread <= 0 ? 'İskonto' : 'Prim'}</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-[var(--border)] overflow-hidden">
                    <div style={{ width: '48%' }} className="bg-[#00E699] h-full" />
                  </div>
                </div>
              </div>
            );
          })()}
        </div>

        {/* C) MARKET ISI ŞEMASI (Hacim Ağırlıklı Saydam Treemap) */}
        <CryptoMarketHeatmapGrid tickers={tickers} />

        {/* D) EN ÇOK YÜKSELENLER (24S) - EN ÇOK DÜŞENLER (24S) - 24S HACİM LİDERLERİ */}
        <MarketMoversBar tickers={tickers} />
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
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-3">
          <div className="flex items-center gap-2">
            <Flame className="h-5 w-5 text-[#FF3B56]" />
            <h2 className="text-lg sm:text-xl font-black text-[var(--foreground)]">
              Canlı Likidasyon Isı Haritası
            </h2>
            <span className="text-xs text-[var(--card-muted)] hidden sm:inline">
              • 25x, 50x, 100x Tasfiye Kümeleri ve Fiyat Duvarları
            </span>
          </div>

          {/* Quick Coin Switcher */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {COINS_DATA.slice(0, 8).map((c) => (
              <button
                key={c.id}
                onClick={() => setSelectedCoinSlug(c.slug)}
                className={`rounded-lg px-3 py-1 text-xs font-mono font-bold transition-all cursor-pointer ${
                  selectedCoinSlug === c.slug
                    ? 'bg-[#2962FF] text-white shadow-xs'
                    : 'bg-[var(--card)] text-[var(--card-muted)] hover:text-[var(--foreground)] border border-[var(--border)]'
                }`}
              >
                {c.symbol}
              </button>
            ))}
            <Link
              href="/likidasyon/"
              className="rounded-lg px-3 py-1 text-xs text-[#2962FF] hover:underline flex items-center gap-1 font-bold"
            >
              Tüm Isı Haritaları <ArrowUpRight className="h-3 w-3" />
            </Link>
          </div>
        </div>

        <LiquidationHeatmap
          coin={{
            ...selectedCoin,
            price: tickers[selectedCoin.binanceSymbol]?.price || selectedCoin.price,
            change24h: tickers[selectedCoin.binanceSymbol]?.change24h !== undefined ? tickers[selectedCoin.binanceSymbol].change24h : selectedCoin.change24h
          }}
        />
      </section>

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
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {[
            { href: '/fonlama-oranlari/', icon: DollarSign, color: '#00E699', title: 'Fonlama & Açık Pozisyon', desc: 'Borsalar arası fonlama tablosu ve OI radarı' },
            { href: '/market-isi-semasi/', icon: Flame, color: '#F2C14E', title: 'Piyasa Isı Şeması', desc: 'Hacim ağırlıklı tam ekran treemap' },
            { href: '/etf/', icon: BarChart3, color: '#2962FF', title: 'Spot ETF Akışları', desc: 'BTC, ETH ve SOL kurumsal net akışlar' },
            { href: '/balina-takibi/', icon: Compass, color: '#8B5CF6', title: 'Balina & Kilit Açılımı', desc: 'Zincir üstü büyük transferler ve vesting' },
            { href: '/kac-tl/', icon: ArrowRightLeft, color: '#00C087', title: 'Kaç TL & USDT Primi', desc: 'Canlı kur çevirici ve arbitraj primi' },
            { href: '/hesaplayici/', icon: Calculator, color: '#FF8A00', title: 'Hesaplayıcılar', desc: 'Delta-nötr, kaldıraç, DCA ve komisyon' },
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
