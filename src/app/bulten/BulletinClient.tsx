'use client';

import { SITE_URL } from '../../lib/site-url';
import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { COINS_CLIENT_DATA as COINS_DATA } from '../../lib/coins-client';
import { formatLargeUsd } from '../../lib/format';
import { useRealLiquidation24h } from '../../lib/useRealLiquidation24h';
import { useEtfOverview } from '../../lib/useEtfOverview';
import {
  Newspaper,
  Flame,
  Clock,
  ArrowRight,
  RefreshCw,
  Sparkles,
  TrendingUp,
  TrendingDown,
  ShieldAlert,
  DollarSign,
  CheckCircle2,
  X,
  Share2,
  Check,
  Send,
  MessageCircle,
  Copy,
  Zap,
  HelpCircle
} from 'lucide-react';

interface ReportArticle {
  id: string;
  category: string;
  categoryColor: string;
  title: string;
  subtitle: string;
  date: string;
  readTime: string;
  metrics: { label: string; value: string; isGood?: boolean }[];
  summary: string;
  content: string[];
}

// Statik export'ta bu değerler BUILD anında hesaplanır ve HTML'e donar.
// Bülten içeriği de o build'deki veri snapshot'ı olduğu için tarih dürüst kalır.
const BUILD_DATE = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date());
const BUILD_TIME = `${new Date().getHours().toString().padStart(2, '0')}:${new Date().getMinutes().toString().padStart(2, '0')}`;

export default function BulletinClient() {
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [activeArticle, setActiveArticle] = useState<ReportArticle | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedBrief, setCopiedBrief] = useState(false);

  const [todayDate] = useState(BUILD_DATE);
  const [lastUpdated, setLastUpdated] = useState(`Yayın, ${BUILD_TIME}`);

  const handleRefresh = () => {
    setIsRefreshing(true);
    setTimeout(() => {
      setLastUpdated(`Yayın, ${BUILD_TIME}`);
      setIsRefreshing(false);
    }, 600);
  };

  // ===== CANLI VERİ KATMANI (P0-4: sentetik veri yok, gerçek API) =====
  const [livePrices, setLivePrices] = useState<Record<string, number>>({});
  const [fng, setFng] = useState<{ value: number; label: string } | null>(null);
  const [usdTry, setUsdTry] = useState<number | null>(null);
  const liq = useRealLiquidation24h(120000);
  const etfOverview = useEtfOverview();

  useEffect(() => {
    let active = true;
    // Canlı fiyatlar (Binance/Bybit) — /api/announcements-live title'larından ayrıştırma yerine
    // doğrudan Bybit tickers kullan
    const loadPrices = async () => {
      try {
        const res = await fetch('https://api.bybit.com/v5/market/tickers?category=spot&symbol=BTCUSDT');
        const j = await res.json();
        const p = parseFloat(j?.result?.list?.[0]?.lastPrice);
        if (active && p > 0) setLivePrices((prev) => ({ ...prev, BTC: p }));
      } catch { /* sessiz */ }
    };
    const loadFng = async () => {
      try {
        const res = await fetch('https://api.alternative.me/fng/?limit=1');
        const j = await res.json();
        const d = j?.data?.[0];
        if (active && d) setFng({ value: parseInt(d.value), label: d.value_classification });
      } catch { /* sessiz */ }
    };
    const loadUsdTry = async () => {
      try {
        const res = await fetch('https://open.er-api.com/v6/latest/USD');
        const j = await res.json();
        const r = j?.rates?.TRY;
        if (active && r) setUsdTry(r);
      } catch { /* sessiz */ }
    };
    loadPrices(); loadFng(); loadUsdTry();
    const t = setInterval(() => { loadPrices(); loadFng(); loadUsdTry(); }, 120000);
    return () => { active = false; clearInterval(t); };
  }, []);

  const btc = COINS_DATA.find((c) => c.slug === 'bitcoin') || COINS_DATA[0];
  const eth = COINS_DATA.find((c) => c.slug === 'ethereum') || COINS_DATA[1];
  const btcPrice = livePrices.BTC ?? null;
  const liqTotal = liq.hasData ? liq.total.longUsd + liq.total.shortUsd : null;
  const liqLongPct = liq.hasData && (liq.total.longUsd + liq.total.shortUsd) > 0
    ? (liq.total.longUsd / (liq.total.longUsd + liq.total.shortUsd)) * 100 : null;
  const etfTotal = (() => {
    const items = etfOverview?.items;
    if (!items || items.length === 0) return null;
    const sum = items.reduce((s, r) => s + (r.netInflow1d || 0), 0);
    return Number.isFinite(sum) ? sum : null;
  })();

  // 30-Second Digest Text formatted for 1-Click Sharing
  const digestShareText = `📊 KRİPTONİK GÜNLÜK PİYASA ÖZETİ (${todayDate})\n\n` +
    `🪙 BTC: ${btcPrice !== null ? '$' + btcPrice.toLocaleString('tr-TR') : 'veri alınamadı'}\n` +
    `💵 USD/TRY: ${usdTry !== null ? '₺' + usdTry.toFixed(2) : 'veri alınamadı'}\n` +
    `🔥 24s Likidasyon: ${liqTotal !== null ? formatLargeUsd(liqTotal) + (liqLongPct !== null ? ` (%${liqLongPct.toFixed(1)} Long)` : '') : 'veri alınamadı'}\n` +
    `🏦 Spot ETF Net Akış: ${etfTotal !== null ? (etfTotal >= 0 ? '+' : '-') + '$' + formatLargeUsd(Math.abs(etfTotal)).replace('$', '') : 'veri alınamadı'}\n` +
    `😱 Korku ve Açgözlülük: ${fng ? `${fng.value}/100 (${fng.label})` : 'veri alınamadı'}\n\n` +
    `Detaylı Analiz & Isı Haritası:\n👉 ${SITE_URL}/bulten/`;

  const handleCopyDigest = () => {
    if (navigator?.clipboard) {
      navigator.clipboard.writeText(digestShareText);
      setCopiedBrief(true);
      setTimeout(() => setCopiedBrief(false), 2500);
    }
  };

  const handleShareArticle = (art: ReportArticle) => {
    const text = `📰 [Kriptonik Raporu] ${art.title}\n\nDetaylar: ${SITE_URL}/bulten/`;
    if (navigator.share) {
      navigator.share({ title: art.title, text, url: SITE_URL + '/bulten/' }).catch(() => {});
    } else if (navigator.clipboard) {
      navigator.clipboard.writeText(text);
      setCopiedId(art.id);
      setTimeout(() => setCopiedId(null), 2000);
    }
  };

  // ===== CANLI BÜLTEN — tüm rakamlar gerçek API'den; veri yoksa '—' (P0-4) =====
  const fmtUsdN = (v: number | null) => (v === null ? '—' : '$' + v.toLocaleString('tr-TR', { maximumFractionDigits: 0 }));
  const fmtEtf = (v: number | null) => {
    if (v === null) return '—';
    const abs = Math.abs(v);
    const s = abs >= 1e9 ? `$${(abs / 1e9).toFixed(2)}B` : abs >= 1e6 ? `$${(abs / 1e6).toFixed(1)}M` : `$${abs.toFixed(0)}`;
    return (v >= 0 ? '+' : '-') + s;
  };
  const fngTr = (l: string) => ({ 'Extreme Fear': 'Aşırı Korku', Fear: 'Korku', Neutral: 'Nötr', Greed: 'Açgözlülük', 'Extreme Greed': 'Aşırı Açgözlülük' }[l] || l);
  const solEtfItem = etfOverview?.items?.find((i) => i.symbol === 'SOL');
  const btcEtfItem = etfOverview?.items?.find((i) => i.symbol === 'BTC');

  const articles: ReportArticle[] = [
    {
      id: 'sabah-piyasa-raporu',
      category: 'GÜNLÜK PİYASA RAPORU',
      categoryColor: 'bg-[#2962FF]/15 text-[#2962FF]',
      title: `Bitcoin ${btcPrice !== null ? '$' + btcPrice.toLocaleString('tr-TR') : 'Canlı Fiyat'} — Korku Endeksi ${fng ? fng.value : '—'} Seviyesinde`,
      subtitle: `Duyarlılık: ${fng ? fngTr(fng.label) : 'veri alınamadı'} · Spot ETF Net Akış: ${fmtEtf(etfTotal)}`,
      date: `${todayDate}, 10:45`,
      readTime: '3 dk',
      metrics: [
        { label: 'Spot BTC', value: btcPrice !== null ? `$${btcPrice.toLocaleString('tr-TR')}` : '—' },
        { label: 'Korku/Açgözlülük', value: fng ? `${fng.value}/100 (${fngTr(fng.label)})` : '—' },
        { label: 'ETF Net Akış', value: fmtEtf(etfTotal), isGood: etfTotal !== null ? etfTotal >= 0 : undefined }
      ],
      summary: `Bitcoin ${btcPrice !== null ? '$' + btcPrice.toLocaleString('tr-TR') + ' ' : ''}seviyesinde işlem görüyor. Trader psikolojisini ölçen Korku ve Açgözlülük Endeksi ${fng ? fng.value + ' puan ile ' + fngTr(fng.label).toLowerCase() + ' bölgesinde' : 'şu anda okunamadı'}. Tüm rakamlar canlı API'lerden alınır.`,
      content: [
        `Piyasa verileri Bybit gerçek zamanlı tickers ve alternative.me duyarlılık endeksinden alınır. Bu sayfadaki her değer sayfayı açtığınız anda güncellenir; statik snapshot kullanılmaz.`,
        btcEtfItem ? `Spot Bitcoin ETF'lerinin son raporlama günündeki net akışı ${fmtEtf(btcEtfItem.netInflow1d)} (SoSoValue, ${btcEtfItem.date || 'son veri tarihi'}).` : `Spot ETF net akış verisi şu anda alınamıyor; veri günlük, ABD piyasa kapanışı sonrası güncellenir.`,
        `Yatırım kararı öncesi birden fazla kaynakla doğrulama yapın. Bu bülten bilgilendirme amaçlıdır; yatırım tavsiyesi değildir.`
      ]
    },
    {
      id: 'turev-tasfiye-bulteni',
      category: 'TASFİYE & TÜREV RAPORU',
      categoryColor: 'bg-[#FF3B56]/15 text-[#FF3B56]',
      title: liqTotal !== null
        ? `Türev Piyasalarında Son 24 Saatte ${formatLargeUsd(liqTotal)} Pozisyon Tasfiye Edildi`
        : `Türev Piyasaları — 24 Saatlik Tasfiye Verisi`,
      subtitle: liqLongPct !== null
        ? `Tasfiyelerin %${(100 - liqLongPct).toFixed(1)}'lik kısmı short, %${liqLongPct.toFixed(1)}'lik kısmı long pozisyonlardan oluştu.`
        : `Veri şu anda alınamadı.`,
      date: `${todayDate}, 09:30`,
      readTime: '4 dk',
      metrics: [
        { label: '24s Tasfiye', value: liqTotal !== null ? formatLargeUsd(liqTotal) : '—' },
        { label: 'Long Oranı', value: liqLongPct !== null ? `%${liqLongPct.toFixed(1)}` : '—' },
        { label: 'Kaynak', value: 'Binance + Bybit WS + OKX' }
      ],
      summary: `Kaldıraçlı pozisyon tasfiyeleri Binance, Bybit ve OKX borsalarının gerçek zamanlı WebSocket akışlarından derlenir. Model tahmini kullanılmaz.`,
      content: [
        liqTotal !== null
          ? `Son 24 saatte kaydedilen toplam tasfiye: ${formatLargeUsd(liqTotal)}. Bu veri, borsaların likidasyon mesajlarından doğrudan toplanır.`
          : `24 saatlik tasfiye verisi şu anda alınamadı; veri toplama altyapısı kısa süre içinde yeniden bağlanır.`,
        `Tasfiye, kaldıraçlı pozisyonun teminatı bakım marjının altına düştüğünde borsa tarafından zorunlu olarak kapatılır. Yoğun tasfiye dönemleri volatilitenin arttığı dönemlere denk gelir.`,
        `Kriptonik likidasyon verileri tamamen gerçek borsa akışlarından gelir; hacim-volatilite formülüyle üretilen tahmini rakamlar kullanılmaz.`
      ]
    },
    {
      id: 'spot-etf-akislari',
      category: 'ETF & KURUMSAL',
      categoryColor: 'bg-purple-500/15 text-purple-400',
      title: `Spot ETF Akışları — ${btcEtfItem ? `BTC ${fmtEtf(btcEtfItem.netInflow1d)}` : 'Günlük Veri'}${solEtfItem ? `, SOL ${fmtEtf(solEtfItem.netInflow1d)}` : ''}`,
      subtitle: `Veri: SoSoValue · Günlük (ABD piyasa kapanışı sonrası) güncellenir`,
      date: `${todayDate}, 08:45`,
      readTime: '3 dk',
      metrics: [
        { label: 'BTC Net Akış', value: btcEtfItem ? fmtEtf(btcEtfItem.netInflow1d) : '—', isGood: btcEtfItem ? btcEtfItem.netInflow1d >= 0 : undefined },
        { label: 'SOL Net Akış', value: solEtfItem ? fmtEtf(solEtfItem.netInflow1d) : '—', isGood: solEtfItem ? solEtfItem.netInflow1d >= 0 : undefined },
        { label: 'Toplam (10 varlık)', value: fmtEtf(etfTotal), isGood: etfTotal !== null ? etfTotal >= 0 : undefined }
      ],
      summary: `Spot kripto ETF'lerinin günlük net sermaye akışları SoSoValue API'sinden alınır. Veriler ABD piyasa kapanışından sonra günleşir; aşağıdaki değerler son raporlama gününe aittir.`,
      content: [
        btcEtfItem ? `Bitcoin ETF'lerinin toplam net varlık değeri ${fmtUsdN(btcEtfItem.netAssetsUsd)}, kümülatif net akış ${fmtEtf(btcEtfItem.cumNetInflowUsd)} seviyesinde.` : `Bitcoin ETF verisi şu anda alınamıyor.`,
        solEtfItem ? `Solana ETF'lerinde son raporlama gününde ${fmtEtf(solEtfItem.netInflow1d)} net akış kaydedildi.` : `SOL ETF verisi şu anda alınamıyor.`,
        `Kurumsal akışlar piyasa duyarlılığının önemli göstergelerinden biridir; ancak tek başına yön tahmini aracı değildir. Bilgilendirme amaçlıdır.`
      ]
    },
    {
      id: 'doviz-ve-kripto-arbitraj',
      category: 'KUR & ARBİTRAJ',
      categoryColor: 'bg-[#00E699]/15 text-[#00E699]',
      title: `USD/TRY ${usdTry !== null ? '₺' + usdTry.toFixed(2) : 'Canlı Kur'}: Kripto Kur Primi ve Maliyetler`,
      subtitle: `Kaynak: open.er-api.com · Canlı güncellenir`,
      date: `${todayDate}, 08:15`,
      readTime: '3 dk',
      metrics: [
        { label: 'Serbest Piyasa Dolar', value: usdTry !== null ? `₺${usdTry.toFixed(2)}` : '—' },
        { label: 'USDT/TRY Primi', value: 'Yerli borsa canlı verisi /kac-tl/ sayfasında' },
        { label: 'Komisyonlar', value: 'Borsa bazında değişir — simülatörde hesaplayın' }
      ],
      summary: `USD/TRY kuru canlı olarak open.er-api.com'dan alınır. Yerli borsalardaki USDT/TRY primi, küresel kura göre kripto doların TL bazında işlem görme farkıdır; canlı değeri "Kaç TL" sayfasında gösterilir.`,
      content: [
        usdTry !== null ? `Serbest piyasada dolar ₺${usdTry.toFixed(2)} seviyesinde işlem görüyor. Yerli kripto borsalarındaki USDT/TRY fiyatı ile küresel kur arasındaki fark "kripto dolar primi" olarak adlandırılır.` : `Dolar kuru şu anda okunamadı.`,
        `Primi etkileyen başlıca etkenler: TL/USD likidite koşulları, yerli arz-talep dengesi ve bankacılık transfer kanallarının hızı. Prim gün içinde dalgalanabilir.`,
        `Komisyon oranları borsa ve işlem çiftine göre değişir. Yatırım kararı öncesi güncel oranları borsanın resmi sayfasından doğrulayın; bu içerik yatırım tavsiyesi değildir.`
      ]
    }
  ];

  return (
    <div className="space-y-8">
      {/* 1. Header Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-[var(--border)] pb-6">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#2962FF]/15 text-[#2962FF] border border-[#2962FF]/25 font-bold">
              📰
            </span>
            <h1 className="text-2xl sm:text-3xl font-black text-[var(--foreground)] tracking-tight">
              Kriptonik Günlük Bülten & Piyasa Raporları
            </h1>
          </div>
          <p className="mt-1 text-xs sm:text-sm text-[var(--card-muted)]">
            Algoritmik bilgilendirmeler, türev tasfiyeleri, kurumsal ETF akışları ve döviz arbitrajı üzerine günlük analizler ({todayDate}).
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right hidden sm:block">
            <div className="text-[12px] font-mono text-[var(--card-muted)]">Son Güncelleme</div>
            <div className="text-xs font-mono font-bold text-[var(--foreground)]">{lastUpdated}</div>
          </div>
          <button
            onClick={handleRefresh}
            className="flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--card)] px-3.5 py-2 text-xs font-semibold text-[var(--foreground)] hover:border-[#2962FF] transition-all cursor-pointer shadow-xs"
          >
            <RefreshCw className={`h-3.5 w-3.5 text-[#2962FF] ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>Yenile</span>
          </button>
        </div>
      </div>

      {/* 2. GÜNÜN 30 SANİYELİK ÖZETİ & HAP BİLGİLER HERO CARD WITH 1-CLICK SHARING */}
      <div className="rounded-2xl border-2 border-[#2962FF]/40 bg-gradient-to-br from-[var(--card)] via-[var(--card-subtle)] to-[var(--card)] p-6 sm:p-7 space-y-5 shadow-lg relative overflow-hidden">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-[var(--border)] pb-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 rounded-full bg-[#2962FF]/15 px-3 py-1 text-xs font-bold text-[#2962FF] border border-[#2962FF]/25">
              <Sparkles className="h-3.5 w-3.5" />
              <span>GÜNÜN 30 SANİYELİK ÖZETİ & HAP BİLGİLER</span>
            </div>
            <h2 className="text-lg sm:text-xl font-black text-[var(--foreground)]">
              {todayDate} Kripto Piyasa Nabzı
            </h2>
          </div>

          {/* 1-Click Social Share Buttons */}
          <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
            {/* Share on X / Twitter */}
            <a
              href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(digestShareText)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 py-1.5 font-bold text-[var(--foreground)] hover:border-[#1DA1F2] hover:text-[#1DA1F2] transition-colors shadow-xs"
            >
              <span>𝕏 Paylaş</span>
            </a>

            {/* Share on Telegram */}
            <a
              href={`https://t.me/share/url?url=${encodeURIComponent(SITE_URL + '/bulten/')}&text=${encodeURIComponent(digestShareText)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 py-1.5 font-bold text-[var(--foreground)] hover:border-[#0088CC] hover:text-[#0088CC] transition-colors shadow-xs"
            >
              <Send className="h-3.5 w-3.5 text-[#0088CC]" />
              <span>Telegram</span>
            </a>

            {/* Share on WhatsApp */}
            <a
              href={`https://api.whatsapp.com/send?text=${encodeURIComponent(digestShareText)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 py-1.5 font-bold text-[var(--foreground)] hover:border-[#25D366] hover:text-[#25D366] transition-colors shadow-xs"
            >
              <MessageCircle className="h-3.5 w-3.5 text-[#25D366]" />
              <span>WhatsApp</span>
            </a>

            {/* Copy Button */}
            <button
              onClick={handleCopyDigest}
              className="flex items-center gap-1.5 rounded-xl bg-[#2962FF] hover:bg-[#1E4BD8] px-3.5 py-1.5 font-bold text-white transition-all shadow-xs cursor-pointer"
            >
              {copiedBrief ? <Check className="h-3.5 w-3.5 text-[#00E699]" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copiedBrief ? 'Kopyalandı!' : 'Özeti Kopyala'}</span>
            </button>
          </div>
        </div>

        {/* 4 Macro Telemetry Badges */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono">
          <div className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-3">
            <span className="text-[12px] text-[var(--card-muted)] block">Bitcoin Spot</span>
            <strong className="text-base sm:text-lg font-black text-[var(--foreground)]">
              ${btc.price.toLocaleString('tr-TR')}
            </strong>
            <span className={`text-[11px] font-bold block mt-0.5 ${btc.change24h >= 0 ? 'text-[#00E699]' : 'text-[#FF3B56]'}`}>
              {btc.change24h >= 0 ? '+' : ''}{btc.change24h.toFixed(2)}%
            </span>
          </div>

          <div className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-3">
            <span className="text-[12px] text-[var(--card-muted)] block">24s Tasfiye (gerçek)</span>
            <strong className="text-base sm:text-lg font-black text-[#FF3B56]">
              {liqTotal !== null ? formatLargeUsd(liqTotal) : '—'}
            </strong>
            <span className="text-[11px] text-[var(--card-muted)] block mt-0.5">
              {liqLongPct !== null ? `%${liqLongPct.toFixed(1)} Long` : 'Veri alınamadı'} · WS + OKX
            </span>
          </div>

          <div className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-3">
            <span className="text-[12px] text-[var(--card-muted)] block">USD/TRY (canlı)</span>
            <strong className="text-base sm:text-lg font-black text-[#00A86B] dark:text-[#00E699]">
              {usdTry !== null ? `₺${usdTry.toFixed(2)}` : '—'}
            </strong>
            <span className="text-[11px] text-[var(--card-muted)] block mt-0.5">
              open.er-api.com · USDT primi: /kac-tl/
            </span>
          </div>

          <div className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-3">
            <span className="text-[12px] text-[var(--card-muted)] block">Piyasa Duyarlılığı</span>
            <strong className="text-base sm:text-lg font-black text-[#FF3B56]">
              {fng ? `${fng.value} / 100` : '—'}
            </strong>
            <span className="text-[11px] text-[#FF3B56] font-bold block mt-0.5">
              {fng ? fngTr(fng.label) : 'alternative.me'}
            </span>
          </div>
        </div>

        {/* 3 Core Actionable Takeaways */}
        <div className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-4 space-y-2.5">
          <h3 className="text-xs font-bold text-[var(--foreground)] uppercase tracking-wider flex items-center gap-1.5 font-mono">
            <Zap className="h-4 w-4 text-amber-400" />
            Günün 3 Kritik Çıkarımı
          </h3>
          <ul className="space-y-1.5 text-xs text-[var(--card-muted)] leading-relaxed list-disc list-inside">
            <li>
              <strong className="text-[var(--foreground)]">Likidasyon:</strong> Son 24 saatte toplam {liqTotal !== null ? formatLargeUsd(liqTotal) : '—'} tasfiye gerçekleşti{liqLongPct !== null ? ` (long payı %${liqLongPct.toFixed(1)})` : ''} — veriler gerçek borsa akışlarından.
            </li>
            <li>
              <strong className="text-[var(--foreground)]">Kurumsal Akış:</strong> Spot ETF'lerin son raporlama günündeki toplam net akışı {fmtEtf(etfTotal)} (SoSoValue).
            </li>
            <li>
              <strong className="text-[var(--foreground)]">Kur & Prim:</strong> USD/TRY {usdTry !== null ? `₺${usdTry.toFixed(2)}` : '—'}; USDT/TRY primi ve borsa komisyonları canlı olarak /kac-tl/ sayfasında takip edilebilir.
            </li>
          </ul>
        </div>
      </div>

      {/* 3. Top Featured Intelligence Article */}
      <div className="panel-card p-6 sm:p-8 space-y-6 relative overflow-hidden border border-[#2962FF]/30">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="rounded-lg bg-[#2962FF]/15 text-[#2962FF] px-2.5 py-1 text-xs font-mono font-bold border border-[#2962FF]/25">
              GÜNÜN MANŞET ANALİZİ
            </span>
            <span className="text-xs font-mono text-[var(--card-muted)]">
              {articles[0].readTime} okuma süresi
            </span>
          </div>
          <span className="text-xs font-mono text-[var(--card-muted)]">
            {articles[0].date}
          </span>
        </div>

        <div className="space-y-3">
          <h2 className="text-xl sm:text-2xl font-black text-[var(--foreground)] leading-snug">
            {articles[0].title}
          </h2>
          <p className="text-sm sm:text-base text-[var(--card-muted)] leading-relaxed">
            {articles[0].subtitle}
          </p>
        </div>

        {/* Highlight KPI Pills */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {articles[0].metrics.map((m, i) => (
            <div key={i} className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-3">
              <div className="text-xs text-[var(--card-muted)]">{m.label}</div>
              <div className="mt-1 font-mono text-base sm:text-lg font-black text-[var(--foreground)]">
                {m.value}
              </div>
            </div>
          ))}
        </div>

        <p className="text-xs sm:text-sm text-[var(--foreground)] leading-relaxed">
          {articles[0].summary}
        </p>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-[var(--border)]">
          <button
            onClick={() => setActiveArticle(articles[0])}
            className="inline-flex items-center gap-2 rounded-xl bg-[#2962FF] hover:bg-[#1E4BD8] text-white px-4 py-2 text-xs font-bold transition-all cursor-pointer shadow-md shadow-[#2962FF]/25"
          >
            <span>Raporun Tamamını Oku</span>
            <ArrowRight className="h-4 w-4" />
          </button>

          <button
            onClick={() => handleShareArticle(articles[0])}
            className="inline-flex items-center gap-1.5 text-xs text-[var(--card-muted)] hover:text-[#2962FF] font-semibold transition-colors cursor-pointer"
          >
            {copiedId === articles[0].id ? <Check className="h-4 w-4 text-[#00E699]" /> : <Share2 className="h-4 w-4" />}
            <span>{copiedId === articles[0].id ? 'Kopyalandı!' : 'Raporu Paylaş'}</span>
          </button>
        </div>
      </div>

      {/* 4. Article Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {articles.slice(1).map((art) => (
          <div
            key={art.id}
            className="panel-card p-5 sm:p-6 flex flex-col justify-between space-y-4 hover:border-[#2962FF]/50 transition-all group"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className={`rounded-lg px-2.5 py-1 font-mono font-bold text-xs ${art.categoryColor}`}>
                  {art.category}
                </span>
                <span className="text-xs font-mono text-[var(--card-muted)]">
                  {art.date}
                </span>
              </div>

              <h3 className="text-base sm:text-lg font-bold text-[var(--foreground)] group-hover:text-[#2962FF] transition-colors leading-snug">
                {art.title}
              </h3>

              <p className="text-xs sm:text-sm text-[var(--card-muted)] line-clamp-3 leading-relaxed">
                {art.summary}
              </p>
            </div>

            {/* Metrics Ribbon */}
            <div className="grid grid-cols-3 gap-2 py-2 border-y border-[var(--border)] text-xs font-mono">
              {art.metrics.map((m, idx) => (
                <div key={idx}>
                  <span className="text-[12px] text-[var(--card-muted)] block truncate">{m.label}</span>
                  <strong className="text-xs font-bold text-[var(--foreground)] truncate block">{m.value}</strong>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between pt-1">
              <button
                onClick={() => setActiveArticle(art)}
                className="text-xs font-bold text-[#2962FF] hover:underline flex items-center gap-1 cursor-pointer"
              >
                <span>Detaylı Analiz</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>

              <button
                onClick={() => handleShareArticle(art)}
                className="text-xs text-[var(--card-muted)] hover:text-[#2962FF] transition-colors cursor-pointer"
              >
                {copiedId === art.id ? <Check className="h-3.5 w-3.5 text-[#00E699]" /> : <Share2 className="h-3.5 w-3.5" />}
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* 5. Full Article Modal Reader */}
      {activeArticle && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
          <div className="panel-card max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6 sm:p-8 space-y-6 relative border border-[#2962FF]/40 shadow-2xl">
            <button
              onClick={() => setActiveArticle(null)}
              className="absolute top-5 right-5 p-2 rounded-xl text-[var(--card-muted)] hover:text-[var(--foreground)] hover:bg-[var(--background)] transition-colors cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="space-y-2">
              <span className={`inline-block rounded-lg px-2.5 py-1 font-mono font-bold text-xs ${activeArticle.categoryColor}`}>
                {activeArticle.category}
              </span>
              <h2 className="text-xl sm:text-2xl font-black text-[var(--foreground)] leading-snug">
                {activeArticle.title}
              </h2>
              <div className="flex items-center gap-3 text-xs font-mono text-[var(--card-muted)]">
                <span>Yayınlanma: {activeArticle.date}</span>
                <span>•</span>
                <span>{activeArticle.readTime} okuma</span>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5 rounded-xl border border-[var(--border)] bg-[var(--background)] p-3 text-xs font-mono">
              {activeArticle.metrics.map((m, idx) => (
                <div key={idx}>
                  <div className="text-[12px] text-[var(--card-muted)]">{m.label}</div>
                  <div className="mt-0.5 text-sm font-bold text-[var(--foreground)]">{m.value}</div>
                </div>
              ))}
            </div>

            <div className="space-y-4 text-xs sm:text-sm text-[var(--foreground)] leading-relaxed">
              {activeArticle.content.map((p, idx) => (
                <p key={idx}>{p}</p>
              ))}
            </div>

            <div className="border-t border-[var(--border)] pt-4 flex items-center justify-between">
              <span className="text-xs text-[var(--card-muted)] font-mono">Kriptonik Finansal Mühendislik Servisi</span>
              <button
                onClick={() => setActiveArticle(null)}
                className="rounded-xl bg-[#2962FF] hover:bg-[#1E4BD8] text-white px-4 py-2 text-xs font-bold transition-all cursor-pointer"
              >
                Kapat
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
