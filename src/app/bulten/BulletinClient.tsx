'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  ArrowUpRight,
  CalendarDays,
  Copy,
  Check,
  RefreshCw,
  ShieldCheck,
  TrendingUp,
  TrendingDown,
  Globe2,
  Share2,
  Sparkles,
  Flame,
  ArrowRight,
  Layers,
  Percent,
  Compass,
  Send
} from 'lucide-react';
import { COINS_CLIENT_DATA as COINS } from '../../lib/coins-client';
import CoinIcon from '../../components/CoinIcon';
import { useTickers } from '../../context/TickerContext';
import { useLiveKurTr } from '../../lib/useLiveKurTr';
import { useEtfOverview } from '../../lib/useEtfOverview';
import { useRealLiquidation24h } from '../../lib/useRealLiquidation24h';
import { useSharedResource } from '../../lib/useSharedResource';
import { formatUsd, formatMoney, formatPercent, formatLargeUsd, formatTry } from '../../lib/format';
import MarketShareCardModal from '../../components/MarketShareCardModal';

export default function BulletinClient() {
  const { getTicker, tickers } = useTickers();
  const kur = useLiveKurTr();
  const etf = useEtfOverview();
  const liq = useRealLiquidation24h();
  const { data: fng, isFresh: fngFresh } = useSharedResource<any>('/api/fng', 300000);
  const { data: globalMarket, isFresh: globalFresh } = useSharedResource<any>('/api/market-global', 300000);

  const [now, setNow] = useState<number | null>(null);
  const [copiedText, setCopiedText] = useState(false);
  const [shareModalOpen, setShareModalOpen] = useState(false);

  useEffect(() => {
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 15000);
    return () => clearInterval(timer);
  }, []);

  const btc = getTicker('BTCUSDT');
  const eth = getTicker('ETHUSDT');
  const sol = getTicker('SOLUSDT');
  const bnb = getTicker('BNBUSDT');
  const xrp = getTicker('XRPUSDT');

  const sentiment = fngFresh ? fng?.items?.[0] : null;
  const yesterdaySentiment = fngFresh ? fng?.items?.[1] : null;

  const fngValue = sentiment?.value ?? null;
  const fngLabel =
    fngValue === null
      ? 'Veri Bekleniyor'
      : fngValue <= 25
      ? 'Aşırı Korku'
      : fngValue <= 45
      ? 'Korku'
      : fngValue <= 55
      ? 'Nötr'
      : fngValue <= 75
      ? 'Açgözlülük'
      : 'Aşırı Açgözlülük';

  const liveFearGreed = {
    value: fngValue,
    classification: fngLabel,
    yesterday: yesterdaySentiment?.value ?? null
  };

  const real24 = {
    hasData: liq.isLive,
    total: {
      longUsd: liq.total?.longUsd ?? 0,
      shortUsd: liq.total?.shortUsd ?? 0
    }
  };

  const dateFormatted = now
    ? new Date(now).toLocaleString('tr-TR', {
        timeZone: 'Europe/Istanbul',
        dateStyle: 'full',
        timeStyle: 'short'
      })
    : 'Canlı veriler yükleniyor…';

  const movers = useMemo(() => {
    const items = COINS.flatMap((c) => {
      const t = tickers[c.binanceSymbol];
      return t && Number.isFinite(t.change24h) && Number.isFinite(t.price) && t.price > 0
        ? [{ ...c, ticker: t }]
        : [];
    });
    return {
      up: items
        .filter((c) => c.ticker.change24h > 0)
        .sort((a, b) => b.ticker.change24h - a.ticker.change24h)
        .slice(0, 5),
      down: items
        .filter((c) => c.ticker.change24h < 0)
        .sort((a, b) => a.ticker.change24h - b.ticker.change24h)
        .slice(0, 5),
      count: items.length
    };
  }, [tickers]);

  const summaryText = [
    `📊 KRİPTONİK GÜNLÜK PİYASA BÜLTENİ · ${dateFormatted}`,
    '───────────────────────────────────────',
    `• BTC/USDT: ${formatUsd(btc?.price)} (${formatPercent(btc?.change24h)})`,
    `• ETH/USDT: ${formatUsd(eth?.price)} (${formatPercent(eth?.change24h)})`,
    `• SOL/USDT: ${formatUsd(sol?.price)} (${formatPercent(sol?.change24h)})`,
    `• BNB/USDT: ${formatUsd(bnb?.price)} (${formatPercent(bnb?.change24h)})`,
    `• XRP/USDT: ${formatUsd(xrp?.price)} (${formatPercent(xrp?.change24h)})`,
    '───────────────────────────────────────',
    `💵 USDT/TRY: ${formatTry(kur.usdtTry)} ${
      kur.usdtPremiumPct != null
        ? `(Prim: ${kur.usdtPremiumPct > 0 ? '+' : ''}${kur.usdtPremiumPct.toFixed(2)}%)`
        : ''
    }`,
    `🏛️ USD/TRY: ${formatTry(kur.usdTry)}`,
    `🧠 Duyarlılık: ${fngValue ?? '—'}/100 (${fngLabel})`,
    `⚡ 24s Tasfiyeler: ${
      liq.isLive ? formatLargeUsd(liq.total.longUsd + liq.total.shortUsd) : '—'
    }`,
    '───────────────────────────────────────',
    '🔗 https://kriptonik.com/bulten/ · Bilgilendirme amaçlıdır.'
  ].join('\n');

  const copyBrief = async () => {
    try {
      await navigator.clipboard.writeText(summaryText);
      setCopiedText(true);
      setTimeout(() => setCopiedText(false), 2500);
    } catch {
      // fallback
    }
  };

  return (
    <div className="space-y-8">
      {/* 1. HERO COCKPIT HEADER */}
      <header className="rounded-3xl border border-[var(--border)] bg-gradient-to-b from-[var(--card)] via-[var(--card)]/80 to-[var(--background)] p-6 sm:p-8 shadow-xl relative overflow-hidden">
        {/* Subtle background glow */}
        <div className="absolute top-0 right-0 -mr-20 -mt-20 w-80 h-80 rounded-full bg-[#2962FF]/10 blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/3 -mb-20 w-80 h-80 rounded-full bg-[#00E699]/10 blur-3xl pointer-events-none" />

        <div className="relative flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#2962FF]/30 bg-[#2962FF]/10 px-3.5 py-1 text-xs font-black text-[#2962FF]">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#00E699] opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-[#00E699]" />
              </span>
              <span>CANLI PİYASA İSTİHBARATI & GÜNLÜK BÜLTEN</span>
            </div>

            <h1 className="text-2xl sm:text-4xl font-black text-[var(--foreground)] tracking-tight">
              Piyasayı Tek Bakışta Okuyun:{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#2962FF] via-[#00A86B] to-[#00E699]">
                Veri Odaklı Günlük Rapor
              </span>
            </h1>

            <p className="text-xs sm:text-sm text-[var(--card-muted)] max-w-2xl leading-relaxed">
              Binance spot fiyatları, küresel piyasa değeri, ETF kurumsal akışları, kaldıraçlı tasfiyeler ve duyarlılık verileri tek ekranda anlık olarak sentezlenir.
            </p>

            <div className="flex items-center gap-2 text-xs font-mono text-[var(--card-muted)]">
              <CalendarDays className="h-4 w-4 text-[#2962FF]" />
              <span className="font-semibold text-[var(--foreground)]">{dateFormatted}</span>
              <span>· İstanbul</span>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              onClick={() => setShareModalOpen(true)}
              className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-[#2962FF] via-[#00A86B] to-[#00E699] px-4 py-2.5 text-xs font-black text-white shadow-lg shadow-[#00E699]/15 hover:opacity-95 transition-all cursor-pointer"
            >
              <Share2 className="h-4 w-4" />
              <span>Görsel Kartı Paylaş (HD)</span>
            </button>

            <button
              onClick={() => {
                const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(summaryText)}`;
                window.open(url, '_blank', 'noopener,noreferrer');
              }}
              className="inline-flex items-center gap-1.5 rounded-2xl border border-[var(--border)] bg-[var(--card)] hover:border-white/40 px-3 py-2.5 text-xs font-bold text-[var(--foreground)] transition-all cursor-pointer shadow-xs"
              title="X'te Paylaş"
            >
              <span className="font-mono font-black text-xs">𝕏</span>
              <span>X'te Paylaş</span>
            </button>

            <button
              onClick={() => {
                const url = `https://t.me/share/url?url=${encodeURIComponent('https://kriptonik.com/bulten/')}&text=${encodeURIComponent(summaryText)}`;
                window.open(url, '_blank', 'noopener,noreferrer');
              }}
              className="inline-flex items-center gap-1.5 rounded-2xl border border-sky-500/30 bg-sky-500/10 hover:bg-sky-500/20 px-3 py-2.5 text-xs font-bold text-sky-500 dark:text-sky-400 transition-all cursor-pointer shadow-xs"
              title="Telegram'da Paylaş"
            >
              <Send className="h-3.5 w-3.5" />
              <span>Telegram</span>
            </button>

            <button
              onClick={copyBrief}
              className="inline-flex items-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--card)] hover:border-[#2962FF]/50 px-3.5 py-2.5 text-xs font-bold text-[var(--foreground)] transition-all cursor-pointer shadow-xs"
            >
              {copiedText ? (
                <>
                  <Check className="h-4 w-4 text-[#00E699]" />
                  <span className="text-[#00E699]">Metin Kopyalandı!</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4 text-[#2962FF]" />
                  <span>Metni Kopyala</span>
                </>
              )}
            </button>

            <button
              onClick={() => location.reload()}
              className="inline-flex items-center gap-1.5 rounded-2xl border border-[var(--border)] bg-[var(--card)] hover:bg-[var(--card-subtle)] p-2.5 text-xs font-semibold text-[var(--card-muted)] hover:text-[var(--foreground)] transition-all cursor-pointer"
              title="Sayfayı yenile"
            >
              <RefreshCw className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* 2. LİDER KRİPTO VARLIKLAR (CANLI FİYAT ŞERİDİ) */}
      <section aria-label="Lider Varlıklar" className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {[
          { label: 'Bitcoin', symbol: 'BTC', data: btc, icon: '₿' },
          { label: 'Ethereum', symbol: 'ETH', data: eth, icon: 'Ξ' },
          { label: 'Solana', symbol: 'SOL', data: sol, icon: '◎' },
          {
            label: 'USDT / TRY',
            symbol: 'USDT',
            customPrice: formatMoney(kur.usdtTry, 'TRY'),
            customNote: kur.usdtPremiumPct != null ? `Prim: ${kur.usdtPremiumPct > 0 ? '+' : ''}${kur.usdtPremiumPct.toFixed(2)}%` : kur.usdtSource || 'Veri bekleniyor',
            change: kur.usdtPremiumPct,
            icon: '₺'
          }
        ].map((c) => {
          const price = c.customPrice || formatUsd(c.data?.price);
          const changeVal = c.data ? c.data.change24h : c.change;
          const isUp = changeVal != null && changeVal >= 0;

          return (
            <div
              key={c.symbol}
              className="cockpit-card p-4 sm:p-5 flex flex-col justify-between hover:border-[#2962FF]/40 transition-all duration-200"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-[#2962FF]/10 text-[#2962FF] font-black text-xs">
                    {c.icon}
                  </span>
                  <div>
                    <h2 className="text-xs font-black text-[var(--foreground)]">{c.symbol}</h2>
                    <span className="text-[11px] text-[var(--card-muted)]">{c.label}</span>
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded-md bg-[var(--card-subtle)] border border-[var(--border)] text-[10px] font-mono text-[var(--card-muted)]">
                  CANLI
                </span>
              </div>

              <div className="mt-4 space-y-1">
                <div className="text-xl sm:text-2xl font-black font-mono tracking-tight text-[var(--foreground)]">
                  {price}
                </div>
                <div className="flex items-center gap-1.5 text-xs font-mono font-bold">
                  {changeVal != null ? (
                    <span className={`inline-flex items-center gap-0.5 ${isUp ? 'text-[#00A86B] dark:text-[#00E699]' : 'text-[#FF3B56]'}`}>
                      {isUp ? <TrendingUp className="h-3.5 w-3.5" /> : <TrendingDown className="h-3.5 w-3.5" />}
                      {c.customNote || `${formatPercent(changeVal)} 24s`}
                    </span>
                  ) : (
                    <span className="text-[var(--card-muted)]">—</span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </section>

      {/* 3. KÜRESEL PİYASA & MAKRO GÖSTERGELER (4 ODAS KARTI) */}
      <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Card 1: Korku & Açgözlülük */}
        <div className="cockpit-card p-5 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-[var(--card-muted)] uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles className="h-4 w-4 text-purple-400" />
              Piyasa Duyarlılığı
            </span>
            <span className="text-[10px] font-mono text-[var(--card-muted)]">Alternative.me</span>
          </div>

          <div className="flex items-baseline justify-between pt-1">
            <div>
              <div
                className={`text-2xl font-black font-mono ${
                  (fngValue ?? 50) >= 55
                    ? 'text-[#00A86B] dark:text-[#00E699]'
                    : (fngValue ?? 50) <= 45
                    ? 'text-[#FF3B56]'
                    : 'text-amber-500'
                }`}
              >
                {fngValue ?? '—'} <span className="text-xs text-[var(--card-muted)] font-normal">/ 100</span>
              </div>
              <div className="text-xs font-bold text-[var(--foreground)] mt-0.5">{fngLabel}</div>
            </div>
            <div className="text-right text-[11px] font-mono text-[var(--card-muted)]">
              Dün: <strong>{liveFearGreed.yesterday ?? '—'}</strong>
            </div>
          </div>

          <div className="w-full bg-[var(--border)] h-2 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-500 ${
                (fngValue ?? 50) >= 55
                  ? 'bg-gradient-to-r from-emerald-500 to-[#00E699]'
                  : (fngValue ?? 50) <= 45
                  ? 'bg-gradient-to-r from-rose-500 to-[#FF3B56]'
                  : 'bg-amber-400'
              }`}
              style={{ width: `${Math.min(100, Math.max(5, fngValue ?? 50))}%` }}
            />
          </div>
          <p className="text-[11px] text-[var(--card-muted)]">
            Aşırı korku tarihsel akümülasyon, aşırı açgözlülük ise kâr realizasyonlarını tetikleyebilir.
          </p>
        </div>

        {/* Card 2: Küresel Piyasa Değeri & Dominans */}
        <div className="cockpit-card p-5 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-[var(--card-muted)] uppercase tracking-wider flex items-center gap-1.5">
              <Globe2 className="h-4 w-4 text-[#2962FF]" />
              Küresel Piyasa Değeri
            </span>
            <span className="text-[10px] font-mono text-[var(--card-muted)]">
              {globalMarket?.source || 'Global API'}
            </span>
          </div>

          <div className="pt-1">
            <div className="text-2xl font-black font-mono text-[var(--foreground)]">
              {globalFresh ? formatLargeUsd(globalMarket?.totalMarketCapUsd) : '—'}
            </div>
            <div className="text-xs text-[var(--card-muted)] font-mono mt-0.5">
              24s Hacim: {globalFresh ? formatLargeUsd(globalMarket?.volume24hUsd) : '—'}
            </div>
          </div>

          {/* BTC Dominance progress */}
          <div className="space-y-1">
            <div className="flex justify-between text-[11px] font-mono text-[var(--card-muted)]">
              <span>Bitcoin Dominansı</span>
              <strong className="text-[var(--foreground)]">
                {globalFresh && Number.isFinite(globalMarket?.btcDominancePct)
                  ? `%${Number(globalMarket.btcDominancePct).toFixed(2)}`
                  : '—'}
              </strong>
            </div>
            <div className="w-full bg-[var(--border)] h-2 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#2962FF] to-[#00E699]"
                style={{
                  width: `${Math.min(
                    100,
                    Math.max(0, Number(globalMarket?.btcDominancePct || 55))
                  )}%`
                }}
              />
            </div>
          </div>
        </div>

        {/* Card 3: 24s Kaldıraçlı Tasfiyeler */}
        <div className="cockpit-card p-5 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-[var(--card-muted)] uppercase tracking-wider flex items-center gap-1.5">
              <Flame className="h-4 w-4 text-[#FF3B56]" />
              24s Tasfiye Havuzu
            </span>
            <Link
              href="/likidasyon/"
              className="text-[10px] font-mono text-[#2962FF] hover:underline flex items-center gap-0.5"
            >
              Harita <ArrowUpRight className="h-3 w-3" />
            </Link>
          </div>

          <div className="pt-1">
            <div className="text-2xl font-black font-mono text-[#FF3B56]">
              {liq.isLive ? formatLargeUsd(liq.total.longUsd + liq.total.shortUsd) : '—'}
            </div>
            <div className="text-xs text-[var(--card-muted)] font-mono mt-0.5">
              İzlenen kaldıraçlı tasfiyeler
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex justify-between text-[11px] font-mono">
              <span className="text-[#00A86B] dark:text-[#00E699]">
                Long: {formatLargeUsd(liq.total?.longUsd)}
              </span>
              <span className="text-[#FF3B56]">
                Short: {formatLargeUsd(liq.total?.shortUsd)}
              </span>
            </div>
            <div className="w-full bg-rose-500/20 h-2 rounded-full overflow-hidden flex">
              <div
                className="h-full bg-[#00E699]"
                style={{
                  width: `${
                    liq.total?.longUsd + liq.total?.shortUsd > 0
                      ? (liq.total.longUsd / (liq.total.longUsd + liq.total.shortUsd)) * 100
                      : 50
                  }%`
                }}
              />
              <div
                className="h-full bg-[#FF3B56]"
                style={{
                  width: `${
                    liq.total?.longUsd + liq.total?.shortUsd > 0
                      ? (liq.total.shortUsd / (liq.total.longUsd + liq.total.shortUsd)) * 100
                      : 50
                  }%`
                }}
              />
            </div>
          </div>
        </div>

        {/* Card 4: Kurumsal Spot ETF Akışları */}
        <div className="cockpit-card p-5 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-[var(--card-muted)] uppercase tracking-wider flex items-center gap-1.5">
              <Activity className="h-4 w-4 text-cyan-400" />
              Spot ETF Akışları
            </span>
            <Link
              href="/etf/"
              className="text-[10px] font-mono text-[#2962FF] hover:underline flex items-center gap-0.5"
            >
              Tümü <ArrowUpRight className="h-3 w-3" />
            </Link>
          </div>

          <div className="pt-1 space-y-2">
            {etf.loading ? (
              <p className="text-xs text-[var(--card-muted)]">Raporlar yükleniyor…</p>
            ) : etf.error ? (
              <p className="text-xs text-[var(--card-muted)]">ETF verisi alınamadı</p>
            ) : (
              etf.items.slice(0, 2).map((r) => {
                const isPos = (r.netInflow1d || 0) >= 0;
                return (
                  <div key={r.symbol} className="flex items-center justify-between text-xs font-mono">
                    <span className="font-bold text-[var(--foreground)]">{r.symbol} ETF:</span>
                    <span className={`font-black ${isPos ? 'text-[#00A86B] dark:text-[#00E699]' : 'text-[#FF3B56]'}`}>
                      {formatLargeUsd(r.netInflow1d)}
                    </span>
                  </div>
                );
              })
            )}
          </div>

          <p className="text-[11px] text-[var(--card-muted)] leading-tight pt-1">
            SoSoValue son seans verisi. Kurumsal fon giriş/çıkışları doğrudan spot piyasa derinliğini etkiler.
          </p>
        </div>
      </section>

      {/* 4. 24 SAATLİK PİYASA HAREKETLERİ (EN ÇOK YÜKSELENLER & DÜŞENLER) */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4" aria-label="Piyasa Hareketleri">
        {([
          { title: 'En Çok Yükselenler', items: movers.up, up: true },
          { title: 'En Çok Düşenler', items: movers.down, up: false }
        ] as const).map((group) => (
          <div key={group.title} className="cockpit-card p-5 sm:p-6 space-y-4">
            <div className="flex justify-between items-center pb-2 border-b border-[var(--border)]">
              <h2 className="text-base font-black flex items-center gap-2 text-[var(--foreground)]">
                {group.up ? (
                  <TrendingUp className="h-5 w-5 text-[#00A86B] dark:text-[#00E699]" />
                ) : (
                  <TrendingDown className="h-5 w-5 text-[#FF3B56]" />
                )}
                <span>{group.title}</span>
              </h2>
              <span className="text-xs font-mono text-[var(--card-muted)]">24 Saat</span>
            </div>

            <div className="divide-y divide-[var(--border)]">
              {group.items.length > 0 ? (
                group.items.map((c, i) => (
                  <Link
                    href={`/kripto/${c.slug}/`}
                    key={c.id}
                    className="flex items-center justify-between py-2.5 px-2 hover:bg-[var(--card-subtle)] rounded-xl transition-colors group"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="text-xs font-mono text-[var(--card-muted)] w-4 text-center">
                        {i + 1}
                      </span>
                      <CoinIcon symbol={c.symbol} name={c.name} imageUrl={c.imageUrl} size={28} />
                      <div className="min-w-0">
                        <span className="block text-xs font-bold text-[var(--foreground)] group-hover:text-[#2962FF] transition-colors truncate">
                          {c.symbol}
                        </span>
                        <span className="block text-[11px] text-[var(--card-muted)] truncate">
                          {c.name}
                        </span>
                      </div>
                    </div>

                    <div className="text-right font-mono">
                      <div
                        className={`text-xs font-black ${
                          group.up ? 'text-[#00A86B] dark:text-[#00E699]' : 'text-[#FF3B56]'
                        }`}
                      >
                        {formatPercent(c.ticker.change24h)}
                      </div>
                      <div className="text-[11px] text-[var(--card-muted)]">
                        {formatUsd(c.ticker.price)}
                      </div>
                    </div>
                  </Link>
                ))
              ) : (
                <p className="py-6 text-center text-xs text-[var(--card-muted)]">
                  Canlı fiyatlar bekleniyor…
                </p>
              )}
            </div>

            <p className="text-[11px] text-[var(--card-muted)]">
              500+ varlık arasından canlı Binance WebSocket verileriyle hesaplanır.
            </p>
          </div>
        ))}
      </section>

      {/* 5. GÜNÜN 30 SANİYELİK ÖZETİ (METİN EDİTORYAL PANEL) */}
      <section className="cockpit-card p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[var(--border)]">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-black text-[#2962FF] uppercase tracking-wider">
                GÜNLÜK EDİTORYAL ÖZET
              </span>
              <span className="px-2 py-0.5 rounded-md bg-[#2962FF]/10 text-[#2962FF] text-[10px] font-bold font-mono">
                TELEGRAM & X UYUMLU
              </span>
            </div>
            <h2 className="text-lg font-black text-[var(--foreground)] mt-0.5">
              Günün 30 Saniyelik Özeti
            </h2>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={() => {
                const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(summaryText)}`;
                window.open(url, '_blank', 'noopener,noreferrer');
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--background)] hover:border-white/40 text-xs font-bold text-[var(--foreground)] transition-all cursor-pointer shadow-xs"
              title="X'te Paylaş"
            >
              <span className="font-mono font-black text-xs">𝕏</span>
              <span>X'te Paylaş</span>
            </button>

            <button
              onClick={() => {
                const url = `https://t.me/share/url?url=${encodeURIComponent('https://kriptonik.com/bulten/')}&text=${encodeURIComponent(summaryText)}`;
                window.open(url, '_blank', 'noopener,noreferrer');
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-sky-500/30 bg-sky-500/10 hover:bg-sky-500/20 px-3 py-2 text-xs font-bold text-sky-500 dark:text-sky-400 transition-all cursor-pointer shadow-xs"
              title="Telegram'da Paylaş"
            >
              <Send className="h-3.5 w-3.5" />
              <span>Telegram</span>
            </button>

            <button
              onClick={copyBrief}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#2962FF] to-[#00E699] text-white text-xs font-bold hover:opacity-95 transition-all cursor-pointer shadow-xs"
            >
              {copiedText ? (
                <>
                  <Check className="h-4 w-4" />
                  <span>Kopyalandı!</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" />
                  <span>Panoya Kopyala</span>
                </>
              )}
            </button>
          </div>
        </div>

        <pre className="rounded-2xl border border-[var(--border)] bg-[var(--background)] p-4 whitespace-pre-wrap break-words text-xs sm:text-sm font-mono leading-relaxed text-[var(--foreground)] selection:bg-[#2962FF] selection:text-white">
          {summaryText}
        </pre>
      </section>

      {/* 6. KRİPTONİK ANALİZ & TERMİNAL EKOSİSTEMİ HIZLI GEÇİŞ */}
      <section className="space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--card-muted)]">
          İlgili Analiz & Araştırma Terminalleri
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            {
              title: 'Balina Takibi',
              desc: 'Bitcoin mempool ve EVM stablecoin transferleri',
              href: '/balina-takibi/',
              color: '#00E699'
            },
            {
              title: 'Likidasyon Haritası',
              desc: 'Kaldıraçlı tasfiye havuzları ve ısı dengesi',
              href: '/likidasyon/',
              color: '#FF3B56'
            },
            {
              title: 'Market Isı Şeması',
              desc: '500+ kripto varlığın interaktif getiri haritası',
              href: '/market-isi-semasi/',
              color: '#2962FF'
            },
            {
              title: 'Hesaplayıcılar',
              desc: 'Kaldıraç, delta-nötr ve borsa komisyon simülatörü',
              href: '/hesaplayici/',
              color: '#FF8A00'
            }
          ].map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="cockpit-card p-4 hover:border-[#2962FF]/50 transition-all group flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-black text-[var(--foreground)] group-hover:text-[#2962FF] transition-colors">
                    {item.title}
                  </span>
                  <ArrowRight className="h-4 w-4 text-[var(--card-muted)] group-hover:text-[#2962FF] group-hover:translate-x-0.5 transition-all" />
                </div>
                <p className="mt-1 text-xs text-[var(--card-muted)] leading-relaxed">
                  {item.desc}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Modal */}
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
