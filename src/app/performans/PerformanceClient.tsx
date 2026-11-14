'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { TrendingUp, TrendingDown, ArrowUpRight, ArrowDownRight, Search, Activity, Gauge, Flame, RefreshCw } from 'lucide-react';
import { usePerformanceData } from '../../lib/usePerformanceData';

const PERIODS = [
  { key: '24h', label: '24 Saat' },
  { key: '7d', label: '7 Gün' },
  { key: '14d', label: '14 Gün' },
  { key: '30d', label: '30 Gün' },
  { key: '60d', label: '60 Gün' },
  { key: '90d', label: '90 Gün' },
  { key: '200d', label: '200 Gün' },
  { key: '1y', label: '1 Yıl' },
] as const;

type PeriodKey = typeof PERIODS[number]['key'];

interface Summary {
  fng?: { value: number; label: string } | null;
  btc?: { price: number; ath: number; athDist: number } | null;
  etf?: { date: string; netInflow: number } | null;
  liq24h?: { usd: number; events: number } | null;
}

function fmtPct(v: number | null | undefined): string {
  if (v === null || v === undefined) return '—';
  return `${v >= 0 ? '+' : ''}${v.toFixed(2)}%`;
}

function fmtUsd(v: number, digits = 1): string {
  const abs = Math.abs(v);
  if (abs >= 1e12) return `$${(v / 1e12).toFixed(2)}T`;
  if (abs >= 1e9) return `$${(v / 1e9).toFixed(digits)}B`;
  if (abs >= 1e6) return `$${(v / 1e6).toFixed(digits)}M`;
  if (abs >= 1e3) return `$${(v / 1e3).toFixed(0)}K`;
  return `$${v.toFixed(2)}`;
}

function heatText(v: number | null | undefined): string {
  if (v === null || v === undefined) return 'text-[var(--card-muted)]';
  return v >= 0 ? 'text-[#00E699]' : 'text-[#FF3B56]';
}

function heatBgSoft(v: number | null | undefined): string {
  if (v === null || v === undefined) return '';
  return v >= 0 ? 'bg-[#00E699]/10' : 'bg-[#FF3B56]/10';
}

const FNG_LABEL_TR: Record<string, string> = {
  'Extreme Fear': 'Aşırı Korku', 'Fear': 'Korku', 'Neutral': 'Nötr',
  'Greed': 'Açgözlülük', 'Extreme Greed': 'Aşırı Açgözlülük',
};

export default function PerformanceClient() {
  const { items, isLive, refresh } = usePerformanceData();
  const [activePeriod, setActivePeriod] = useState<PeriodKey>('30d');
  const [query, setQuery] = useState('');
  const [summary, setSummary] = useState<Summary | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/performance-summary')
      .then((r) => r.json())
      .then((j) => { if (active) setSummary(j); })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  // Arama filtresi (sembol + isim)
  const filtered = useMemo(() => {
    if (!query.trim()) return items;
    const q = query.trim().toUpperCase();
    return items.filter((i) => i.symbol.includes(q) || (i.name || '').toUpperCase().includes(q));
  }, [items, query]);

  const key = activePeriod as keyof (typeof items)[number]['returns'];

  const sorted = useMemo(
    () => [...filtered].sort((a, b) => (b.returns[key] ?? -Infinity) - (a.returns[key] ?? -Infinity)),
    [filtered, key],
  );

  const gainers = useMemo(() => sorted.filter((i) => (i.returns[key] ?? 0) > 0).slice(0, 5), [sorted, key]);
  const losers = useMemo(() => sorted.filter((i) => (i.returns[key] ?? 0) < 0).slice(-5).reverse(), [sorted, key]);

  return (
    <div className="space-y-8">
      <p className="text-xs text-[var(--card-muted)]">1 saat ve 24 saat getirisi Bybit ticker referanslarıdır. 7 gün ve üzeri dönemler UTC günlük mum kapanışlarına göre yaklaşık hesaplanır; kısa dönemle aynı gözlem saati varsayılmaz.</p>
      {/* Üst başlık */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-2">
          <h1 className="text-2xl sm:text-3xl font-black text-[var(--foreground)] tracking-tight">
            Getiri Performansı
          </h1>
          <p className="text-sm text-[var(--card-muted)] max-w-3xl leading-relaxed">
            Kripto varlıklarının 24 saat, 7 gün, 14 gün, 30 gün, 60 gün, 90 gün, 200 gün ve 1 yıllık getiri
            performansları — Bybit gerçek klines verisiyle. Analiz edin, dönemleri karşılaştırın, coin
            detaylarına gidin.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {isLive ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#00E699]/10 px-3 py-1.5 text-[11px] font-mono font-bold text-[#00E699]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#00E699] animate-pulse" />
              CANLI · GERÇEK VERİ
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F2C14E]/10 px-3 py-1.5 text-[11px] font-mono font-bold text-[#F2C14E]">
              BAĞLANIYOR…
            </span>
          )}
          <button onClick={refresh} aria-label="Yenile"
            className="rounded-lg border border-[var(--border)] p-2 hover:bg-[var(--secondary)] transition-colors">
            <RefreshCw className="h-3.5 w-3.5 text-[var(--card-muted)]" />
          </button>
        </div>
      </div>

      {/* Özet Kartları */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="cockpit-card p-4 space-y-1.5">
          <div className="flex items-center gap-1.5 text-[11px] font-mono text-[var(--card-muted)] uppercase tracking-wide">
            <Gauge className="h-3.5 w-3.5" /> Korku & Açgözlülük
          </div>
          <div className={`text-2xl font-black font-mono tabular-nums ${summary?.fng ? (summary.fng.value < 25 ? 'text-[#FF3B56]' : summary.fng.value < 45 ? 'text-[#F2C14E]' : summary.fng.value < 55 ? 'text-[var(--foreground)]' : summary.fng.value < 75 ? 'text-[#00E699]' : 'text-[#00E699]') : 'text-[var(--card-muted)]'}`}>
            {summary?.fng ? summary.fng.value : '—'}
          </div>
          <div className="text-[11px] text-[var(--card-muted)]">
            {summary?.fng ? (FNG_LABEL_TR[summary.fng.label] || summary.fng.label) : 'alternative.me'}
          </div>
        </div>

        <div className="cockpit-card p-4 space-y-1.5">
          <div className="flex items-center gap-1.5 text-[11px] font-mono text-[var(--card-muted)] uppercase tracking-wide">
            <Activity className="h-3.5 w-3.5" /> BTC Fiyatı
          </div>
          <div className="text-2xl font-black font-mono tabular-nums text-[var(--foreground)]">
            {summary?.btc ? `$${summary.btc.price.toLocaleString('tr-TR', { maximumFractionDigits: 0 })}` : '—'}
          </div>
          <div className="text-[11px] font-mono">
            {summary?.btc ? (
              <span className={summary.btc.athDist >= 0 ? 'text-[#00E699]' : 'text-[#FF3B56]'}>
                Son 370 gün zirvesinden {fmtPct(summary.btc.athDist)}
              </span>
            ) : 'Bybit'}
          </div>
        </div>

        <div className="cockpit-card p-4 space-y-1.5">
          <div className="flex items-center gap-1.5 text-[11px] font-mono text-[var(--card-muted)] uppercase tracking-wide">
            <TrendingUp className="h-3.5 w-3.5" /> BTC ETF Net Akış
          </div>
          <div className={`text-2xl font-black font-mono tabular-nums ${summary?.etf ? (summary.etf.netInflow >= 0 ? 'text-[#00E699]' : 'text-[#FF3B56]') : 'text-[var(--card-muted)]'}`}>
            {summary?.etf ? fmtUsd(summary.etf.netInflow) : '—'}
          </div>
          <div className="text-[11px] text-[var(--card-muted)]">
            {summary?.etf ? `SoSoValue · ${summary.etf.date}` : 'SoSoValue'}
          </div>
        </div>

        <div className="cockpit-card p-4 space-y-1.5">
          <div className="flex items-center gap-1.5 text-[11px] font-mono text-[var(--card-muted)] uppercase tracking-wide">
            <Flame className="h-3.5 w-3.5" /> 24s Likidasyon
          </div>
          <div className="text-2xl font-black font-mono tabular-nums text-[#FF3B56]">
            {summary?.liq24h ? fmtUsd(summary.liq24h.usd) : '—'}
          </div>
          <div className="text-[11px] text-[var(--card-muted)]">
            {summary?.liq24h ? `${summary.liq24h.events.toLocaleString('tr-TR')} olay` : 'Kriptonik D1'}
          </div>
        </div>
      </div>

      {/* Dönem seçici */}
      <div className="flex flex-wrap gap-1.5">
        {PERIODS.map((p) => (
          <button key={p.key} onClick={() => setActivePeriod(p.key)}
            className={`rounded-full px-4 py-2 text-sm font-bold transition-colors ${
              activePeriod === p.key
                ? 'bg-[var(--tab-active-bg)] text-white'
                : 'border border-[var(--border)] text-[var(--card-muted)] hover:bg-[var(--secondary)]'
            }`}>
            {p.label}
          </button>
        ))}
      </div>

      {/* Top movers */}
      <div className="grid md:grid-cols-2 gap-4">
        {[
          { title: `En Çok Kazandıranlar (${PERIODS.find(p => p.key === activePeriod)?.label})`, rows: gainers, pos: true, icon: TrendingUp },
          { title: `En Çok Kaybettirenler (${PERIODS.find(p => p.key === activePeriod)?.label})`, rows: losers, pos: false, icon: TrendingDown },
        ].map((box) => {
          const Icon = box.icon;
          return (
            <div key={box.title} className="cockpit-card p-4 space-y-3">
              <div className={`flex items-center gap-1.5 text-xs font-mono font-bold uppercase tracking-wide ${box.pos ? 'text-[#00E699]' : 'text-[#FF3B56]'}`}>
                <Icon className="h-4 w-4" /> {box.title}
              </div>
              {box.rows.length === 0 ? (
                <div className="text-sm text-[var(--card-muted)] py-2">{box.pos ? 'Pozitif getiri yok' : 'Negatif getiri yok'}</div>
              ) : (
                <div className="space-y-2">
                  {box.rows.map((i) => (
                    <Link key={i.symbol} href={`/performans/${i.symbol}/`}
                      className={`flex items-center justify-between rounded-lg px-3 py-2.5 hover:bg-[var(--secondary)] transition-colors ${heatBgSoft(i.returns[key])}`}>
                      <span className="flex items-center gap-2">
                        <span className="text-base font-black text-[var(--foreground)]">{i.symbol}</span>
                        <span className="text-xs text-[var(--card-muted)]">{i.name}</span>
                      </span>
                      <span className={`text-lg font-black font-mono tabular-nums ${heatText(i.returns[key])}`}>
                        {i.returns[key] >= 0 ? '↗' : '↘'} {fmtPct(i.returns[key])}
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Arama + Matris */}
      <div className="cockpit-card p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg sm:text-xl font-black text-[var(--foreground)] tracking-tight">
            Çoklu Dönem Getiri Matrisi
          </h2>
          <span className="text-[11px] font-mono text-[var(--card-muted)]">Bybit gerçek klines verisi</span>
        </div>

        {/* Arama çubuğu */}
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--card-muted)]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Coin ara: BTC, ETH, SOL, DOGE…"
            aria-label="Coin ara"
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)] py-2.5 pl-10 pr-4 text-sm text-[var(--foreground)] placeholder:text-[var(--card-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--tab-active-bg)]/40"
          />
        </div>

        <div className="overflow-x-auto -mx-2 px-2">
          <table className="w-full min-w-[760px] text-sm border-collapse">
            <thead>
              <tr className="border-b border-[var(--border)]">
                <th scope="col" className="py-3 pr-3 text-left text-xs font-bold text-[var(--card-muted)] uppercase tracking-wide sticky left-0 bg-[var(--card)]">Varlık</th>
                {PERIODS.map((p) => (
                  <th scope="col" key={p.key} className={`px-3 py-3 text-right text-xs font-bold uppercase tracking-wide cursor-pointer whitespace-nowrap ${activePeriod === p.key ? 'text-[var(--foreground)] bg-[var(--secondary)] rounded-t-lg' : 'text-[var(--card-muted)] hover:text-[var(--foreground)]'}`}
                    onClick={() => setActivePeriod(p.key)}>
                    {p.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sorted.length === 0 ? (
                <tr><td colSpan={PERIODS.length + 1} className="py-8 text-center text-sm text-[var(--card-muted)]">
                  {query ? `"${query}" için sonuç bulunamadı` : 'Veri yükleniyor…'}
                </td></tr>
              ) : sorted.map((i) => (
                <tr key={i.symbol} className="border-b border-[var(--border)]/60 hover:bg-[var(--secondary)]/50 transition-colors">
                  <td className="py-3 pr-3 sticky left-0 bg-[var(--card)] group/row relative hover:z-40 focus-within:z-40">
                    <Link href={`/performans/${i.symbol}/`}
                      className="flex items-center gap-2.5 font-black text-[var(--foreground)] hover:text-[var(--tab-active-bg)] transition-colors">
                      <span className="text-base">{i.symbol}</span>
                    </Link>
                    {/* Hover tooltip */}
                    <div className="pointer-events-none absolute left-0 top-full z-30 mt-1 hidden group-hover/row:block rounded-xl border border-[var(--border)] bg-white dark:bg-[#101827] p-3 shadow-xl w-64">
                      <div className="text-sm font-black text-[var(--foreground)] mb-1.5">{i.symbol} · {i.name}</div>
                      <div className="space-y-1 text-xs font-mono">
                        {PERIODS.map((p) => (
                          <div key={p.key} className="flex justify-between">
                            <span className="text-[var(--card-muted)]">{p.label}</span>
                            <span className={`font-bold ${heatText(i.returns[p.key as keyof typeof i.returns])}`}>
                              {fmtPct(i.returns[p.key as keyof typeof i.returns])}
                            </span>
                          </div>
                        ))}
                      </div>
                      <div className="mt-2 border-t border-[var(--border)] pt-2 text-[11px] text-[var(--tab-active-bg)] font-bold">
                        Detaylı ısı haritası → /performans/{i.symbol}/
                      </div>
                    </div>
                  </td>
                  {PERIODS.map((p) => {
                    const v = i.returns[p.key as keyof typeof i.returns];
                    return (
                      <td key={p.key} className={`px-3 py-3 text-right font-mono font-bold tabular-nums whitespace-nowrap ${activePeriod === p.key ? 'bg-[var(--secondary)]/40' : ''}`}>
                        <span className={`text-[15px] ${heatText(v)}`}>{fmtPct(v)}</span>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="text-xs text-[var(--card-muted)]">
          {sorted.length} varlık · Satıra hover ile tüm dönemler, sembole tıklayınca aylık ısı haritası açılır.
        </div>
      </div>

      {/* SSS */}
      <section className="cockpit-card p-5 space-y-3">
        <h2 className="text-lg sm:text-xl font-black text-[var(--foreground)] tracking-tight">Sık Sorulan Sorular</h2>
        {[
          {
            q: 'Kripto getiri performansı nasıl hesaplanır?',
            a: 'Her varlığın getirisi, Bybit vadenin günlük kapanış fiyatlarından hesaplanır: seçilen dönem başındaki fiyat ile bugünkü fiyat arasındaki yüzde değişim. Veriler gerçek borsa verisidir, model tahmini değildir.',
          },
          {
            q: 'Aylık getiri ısı haritası nedir?',
            a: 'Bir coinin yıl bazında her ay ne kadar kazandırdığını veya kaybettirdiğini gösteren renk kodlu tablodur. Yeşil hücreler pozitif, kırmızı hücreler negatif aylık getiri ifade eder. Coin sembolüne tıklayarak detay sayfasına ulaşabilirsiniz.',
          },
          {
            q: 'Mevsimsellik analizi ne anlama gelir?',
            a: 'Mevsimsellik, bir coinin tarihsel olarak belirli aylarda ortalama ne kadar getiri sağladığını gösterir. Örneğin Bitcoin için Kasım medyan getirisi tarihsel olarak negatifse bu, dönemsel zayıflığa işaret edebilir ancak gelecek getiri garantisi vermez.',
          },
          {
            q: 'Korku ve Açgözlülük Endeksi neyi ölçer?',
            a: 'Alternative.me tarafından hesaplanan bu endeks; volatilite, hacim, sosyal medya ve pazarlam verilerini birleştirerek piyasa duygusal durumunu 0-100 arasında gösterir. 0 aşırı korku, 100 aşırı açgözlülüktür.',
          },
        ].map((f) => (
          <details key={f.q} className="group border-b border-[var(--border)] pb-3">
            <summary className="cursor-pointer text-sm font-bold text-[var(--foreground)] group-open:text-[var(--tab-active-bg)]">
              {f.q}
            </summary>
            <p className="mt-2 text-sm text-[var(--card-muted)] leading-relaxed">{f.a}</p>
          </details>
        ))}
      </section>

      {/* Veri kaynağı */}
      <div className="cockpit-card p-4 space-y-1">
        <h2 className="text-sm font-black text-[var(--foreground)]">Veri Kaynağı</h2>
        <p className="text-xs text-[var(--card-muted)] leading-relaxed">
          Getiri verileri Bybit API'sinden gerçek zamanlı olarak alınmaktadır. Tüm dönemler USD bazında
          hesaplanır. Korku & Açgözlülük Endeksi alternative.me, ETF akışları SoSoValue, likidasyon verisi
          Kriptonik canlı toplama altyapısından gelir.
        </p>
        <p className="text-xs italic text-[var(--card-muted)]">Bilgilendirme amaçlıdır; yatırım tavsiyesi değildir.</p>
      </div>
    </div>
  );
}