'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { TrendingUp, TrendingDown, ArrowUpRight, ArrowDownRight, RefreshCw, ExternalLink, Activity } from 'lucide-react';
import { usePerformanceData } from '../../lib/usePerformanceData';

const PERIODS = [
  { key: '1h', label: '1 Saat' },
  { key: '24h', label: '24 Saat' },
  { key: '7d', label: '7 Gün' },
  { key: '14d', label: '14 Gün' },
  { key: '30d', label: '30 Gün' },
  { key: '60d', label: '60 Gün' },
  { key: '200d', label: '200 Gün' },
  { key: '1y', label: '1 Yıl' },
] as const;

type PeriodKey = typeof PERIODS[number]['key'];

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

function fmtSigned(v: number | null | undefined): string {
  if (v === null || v === undefined) return '—';
  return `${v >= 0 ? '+' : '−'}${Math.abs(v).toFixed(2)}%`;
}

export default function PerformanceClient() {
  const { items, isLive } = usePerformanceData('bitcoin,ethereum,solana,ripple,cardano,chainlink,avalanche,polkadot,litecoin,bitcoin-cash,tron,dogecoin,shiba-inu,uniswap,stellar,near,the-graph,internet-computer,hedera-hashgraph,filecoin');
  const [activePeriod, setActivePeriod] = useState<PeriodKey>('30d');

  // Toplamlar
  const totalMCap = items.reduce((s, i) => s + (i as any).marketCap || 0, 0);

  // Top movers: aktif döneme göre
  const movers = useMemo(() => {
    const key = activePeriod as keyof (typeof items)[0]['returns'];
    return [...items].sort((a, b) => (b.returns[key] || 0) - (a.returns[key] || 0));
  }, [items, activePeriod]);
  const topGainers = movers.filter((i) => (i.returns[activePeriod as keyof typeof i.returns] || 0) > 0).slice(0, 3);
  const topLosers = movers.filter((i) => (i.returns[activePeriod as keyof typeof i.returns] || 0) < 0).reverse().slice(0, 3);

  // Heat map renk fonksiyonu
  const heatColor = (v: number | null | undefined) => {
    if (v === null || v === undefined) return 'text-[var(--card-muted)]';
    if (v >= 0) return 'text-[#00E699]';
    return 'text-[#FF3B56]';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="space-y-2">
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-[var(--card-muted)] font-mono">
          <Link href="/" className="hover:text-[var(--foreground)]">Kriptonik</Link>
          <span aria-hidden="true">/</span>
          <span className="text-[var(--foreground)] font-semibold">Performans</span>
        </nav>
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h1 className="text-2xl sm:text-3xl font-black text-[var(--foreground)] tracking-tight flex items-center gap-2">
            <Activity className="h-7 w-7 text-[#2962FF]" />
            Getiri Performansı
          </h1>
          <div className="flex items-center gap-2">
            {isLive ? (
              <span className="rounded-lg bg-[#00E699]/15 text-[#00E699] px-3 py-1.5 text-[11px] font-black flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-[#00E699] animate-pulse" />
                CANLI · GERÇEK VERİ
              </span>
            ) : (
              <span className="rounded-lg bg-amber-400/15 text-amber-500 px-3 py-1.5 text-[11px] font-bold">BAĞLANIYOR...</span>
            )}
            <button onClick={() => window.location.reload()}
              className="rounded-lg border border-[var(--border)] p-1.5 text-[var(--card-muted)] hover:text-[var(--foreground)] transition-colors" title="Yenile">
              <RefreshCw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
        <p className="text-sm text-[var(--card-muted)] max-w-3xl leading-relaxed">
          Kripto varlıklarının 1 saat, 24 saat, 7 gün, 14 gün, 30 gün, 60 gün, 200 gün ve 1 yıllık
          getiri performansları — CoinGecko gerçek verisiyle.
        </p>
      </div>

      {/* Dönem Seçici */}
      <div className="flex items-center gap-1.5 flex-wrap">
        {PERIODS.map((p) => (
          <button
            key={p.key}
            onClick={() => setActivePeriod(p.key)}
            aria-pressed={activePeriod === p.key}
            className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition-all cursor-pointer ${
              activePeriod === p.key
                ? 'bg-[var(--tab-active-bg)] text-white shadow-xs'
                : 'border border-[var(--border)] text-[var(--card-muted)] hover:text-[var(--foreground)]'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* Top Movers: Gainers + Losers */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="cockpit-card p-4 space-y-2">
          <div className="text-[11px] font-bold text-[#00E699] uppercase tracking-wider flex items-center gap-1.5">
            <ArrowUpRight className="h-4 w-4" /> En Çok Kazandıranlar ({PERIODS.find(p => p.key === activePeriod)?.label})
          </div>
          {topGainers.map((item) => {
            const val = item.returns[activePeriod as keyof typeof item.returns];
            return (
              <div key={item.symbol} className="flex items-center justify-between bg-[#00E699]/5 rounded-xl px-3 py-2 border border-[#00E699]/15">
                <Link href={`/kripto/${item.id}/`} className="flex items-center gap-2 font-bold text-[var(--foreground)] hover:text-[var(--tab-active-bg)] transition-colors text-sm">
                  {item.name} <span className="text-[11px] text-[var(--card-muted)]">{item.symbol}</span>
                </Link>
                <span className="font-mono font-bold text-[#00E699] flex items-center gap-1" style={{ fontVariantNumeric: 'tabular-nums' }}>
                  <ArrowUpRight className="h-3.5 w-3.5" /> {fmtPct(val)}
                </span>
              </div>
            );
          })}
          {topGainers.length === 0 && <div className="text-[12px] text-[var(--card-muted)] py-2">Pozitif getiri yok</div>}
        </div>
        <div className="cockpit-card p-4 space-y-2">
          <div className="text-[11px] font-bold text-[#FF3B56] uppercase tracking-wider flex items-center gap-1.5">
            <ArrowDownRight className="h-4 w-4" /> En Çok Kaybettirenler ({PERIODS.find(p => p.key === activePeriod)?.label})
          </div>
          {topLosers.map((item) => {
            const val = item.returns[activePeriod as keyof typeof item.returns];
            return (
              <div key={item.symbol} className="flex items-center justify-between bg-[#FF3B56]/5 rounded-xl px-3 py-2 border border-[#FF3B56]/15">
                <Link href={`/kripto/${item.id}/`} className="flex items-center gap-2 font-bold text-[var(--foreground)] hover:text-[var(--tab-active-bg)] transition-colors text-sm">
                  {item.name} <span className="text-[11px] text-[var(--card-muted)]">{item.symbol}</span>
                </Link>
                <span className="font-mono font-bold text-[#FF3B56] flex items-center gap-1" style={{ fontVariantNumeric: 'tabular-nums' }}>
                  <ArrowDownRight className="h-3.5 w-3.5" /> {fmtPct(val)}
                </span>
              </div>
            );
          })}
          {topLosers.length === 0 && <div className="text-[12px] text-[var(--card-muted)] py-2">Negatif getiri yok</div>}
        </div>
      </div>

      {/* Multi-Period Matrix Table */}
      <div className="panel-card p-4 rounded-2xl overflow-x-auto">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-black text-[var(--foreground)] tracking-tight">Çoklu Dönem Getiri Matrisi</h2>
          <span className="text-[10px] font-mono text-[var(--card-muted)]">CoinGecko gerçek veri</span>
        </div>
        <table className="w-full text-xs sm:text-sm font-mono">
          <thead>
            <tr className="border-b border-[var(--border)]">
              <th className="py-2.5 px-2 text-left font-bold text-[var(--card-muted)] text-[11px]">Varlık</th>
              {PERIODS.map((p) => (
                <th key={p.key} className={`py-2.5 px-2 text-center font-bold text-[11px] cursor-pointer transition-colors ${activePeriod === p.key ? 'text-[var(--foreground)] bg-[var(--card-subtle)] rounded-t-lg' : 'text-[var(--card-muted)]'}`}
                  onClick={() => setActivePeriod(p.key)}
                >
                  {p.label}
                </th>
              ))}
              <th className="py-2.5 px-2 text-right font-bold text-[var(--card-muted)] text-[11px]">ATH</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)]">
            {items.map((item) => (
              <tr key={item.symbol} className="hover:bg-[var(--card-hover)] transition-colors">
                <td className="py-2 px-2">
                  <Link href={`/kripto/${item.id}/`} className="flex items-center gap-1.5 font-bold text-[var(--foreground)] hover:text-[var(--tab-active-bg)] transition-colors text-[13px]">
                    {item.symbol}
                  </Link>
                </td>
                {PERIODS.map((p) => {
                  const val = item.returns[p.key as keyof typeof item.returns];
                  const color = heatColor(val);
                  return (
                    <td key={p.key} className={`py-2 px-2 text-center font-mono ${color} ${activePeriod === p.key ? 'bg-[var(--card-subtle)]' : ''}`}
                      style={{ fontVariantNumeric: 'tabular-nums' }}>
                      {fmtPct(val)}
                    </td>
                  );
                })}
                <td className={`py-2 px-2 text-right font-mono ${heatColor(item.athChangePct)}`}>
                  {fmtPct(item.athChangePct)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Veri kaynağı */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5 space-y-2 text-[13px] leading-relaxed text-[var(--card-muted)]">
        <p className="font-bold text-[var(--foreground)] flex items-center gap-2">
          <Activity className="h-4 w-4 text-[#00E699]" /> Veri Kaynağı
        </p>
        <p>Getiri verileri CoinGecko API'sinden gerçek zamanlı olarak alınmaktadır. Tüm dönemler USD bazında hesaplanır.</p>
        <p className="text-[11px] italic">Bilgilendirme amaçlıdır; yatırım tavsiyesi değildir.</p>
      </div>

      {/* Quick Links */}
      <div className="flex flex-wrap gap-3">
        <Link href="/etf/" className="text-xs font-bold text-[var(--tab-active-bg)] hover:underline flex items-center gap-1">
          ETF Genel Görünüm <ExternalLink className="h-3 w-3" />
        </Link>
        <Link href="/kripto/bitcoin/" className="text-xs font-bold text-[var(--tab-active-bg)] hover:underline flex items-center gap-1">
          BTC Terminal <ExternalLink className="h-3 w-3" />
        </Link>
        <Link href="/rehber/" className="text-xs font-bold text-[var(--tab-active-bg)] hover:underline flex items-center gap-1">
          Rehberler
        </Link>
      </div>
    </div>
  );
}