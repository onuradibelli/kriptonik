'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { RefreshCw, TrendingUp, TrendingDown, ArrowLeft } from 'lucide-react';

interface MonthlyReturn {
  year: number;
  month: number; // 0-11
  ret: number;
  open?: number;
  close?: number;
}

interface YearlyReturn {
  year: number;
  return: number;
}

interface Seasonality {
  month: number;
  median: number | null;
  avg: number | null;
  winRate: number | null;
  count: number;
}

const MONTH_NAMES = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];

function heatBg(ret: number | null | undefined): string {
  if (ret === null || ret === undefined) return 'bg-[var(--card-subtle)]';
  if (ret >= 20) return 'bg-[#00C087] text-white';
  if (ret >= 10) return 'bg-[#00C087]/80 text-white';
  if (ret >= 5) return 'bg-[#00C087]/60 text-white';
  if (ret >= 2) return 'bg-[#00C087]/40 text-[var(--foreground)]';
  if (ret >= 0) return 'bg-[#00C087]/20 text-[var(--foreground)]';
  if (ret >= -2) return 'bg-[#FF3B56]/20 text-[var(--foreground)]';
  if (ret >= -5) return 'bg-[#FF3B56]/40 text-white';
  if (ret >= -10) return 'bg-[#FF3B56]/60 text-white';
  if (ret >= -20) return 'bg-[#FF3B56]/80 text-white';
  return 'bg-[#FF3B56] text-white';
}

function formatPct(v: number | null | undefined): string {
  if (v === null || v === undefined) return '—';
  return `${v >= 0 ? '+' : ''}${v.toFixed(2)}%`;
}

export default function CoinPerformanceClient({ symbol: coinSymbol }: { symbol: string }) {
  const [data, setData] = useState<{
    monthlyReturns: MonthlyReturn[];
    yearlyReturns: YearlyReturn[];
    seasonality: Seasonality[];
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const res = await fetch(`/api/performance-detail?symbol=${coinSymbol}USDT`);
        if (!res.ok) throw new Error('API hatası');
        const json = await res.json();
        if (active) {
          setData({
            monthlyReturns: json.monthlyReturns || [],
            yearlyReturns: json.yearlyReturns || [],
            seasonality: json.seasonality || [],
          });
          setLoading(false);
        }
      } catch (e) {
        if (active) { setError(String(e).slice(0, 100)); setLoading(false); }
      }
    };
    load();
    return () => { active = false; };
  }, [coinSymbol]);

  // Matris oluştur: yıl × ay
  const matrix = useMemo(() => {
    if (!data?.monthlyReturns?.length) return { years: [], grid: new Map(), yearlyReturns: [], seasonality: [] };
    const years = [...new Set(data.monthlyReturns.map((m) => m.year))].sort((a, b) => b - a);
    const grid = new Map<string, MonthlyReturn>();
    data.monthlyReturns.forEach((m) => grid.set(`${m.year}-${m.month}`, m));
    return { years, grid, yearlyReturns: data.yearlyReturns, seasonality: data.seasonality };
  }, [data]);

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-2 text-xs text-[var(--card-muted)] font-mono">
          <Link href="/performans/" className="hover:text-[var(--foreground)]">← Performans</Link>
        </div>
        <div className="space-y-3">
          {[1, 2, 3].map((i) => <div key={i} className="h-12 bg-[var(--card-subtle)] rounded-lg animate-pulse" />)}
          <div className="grid grid-cols-12 gap-1">{Array.from({ length: 12 }).map((_, i) => <div key={i} className="h-10 bg-[var(--card-subtle)] rounded animate-pulse" />)}</div>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="space-y-4">
        <Link href="/performans/" className="text-xs text-[var(--card-muted)] font-mono hover:text-[var(--foreground)]">← Performans</Link>
        <div className="text-center py-16 text-sm text-[var(--card-muted)]">Veri yüklenemedi: {error}</div>
      </div>
    );
  }

  // Yıllık toplamları grid'e ekle
  const yearlyMap = new Map(data.yearlyReturns.map((y) => [y.year, y.return]));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="space-y-2">
        <nav className="flex items-center gap-2 text-xs text-[var(--card-muted)] font-mono">
          <Link href="/" className="hover:text-[var(--foreground)]">Kriptonik</Link>
          <span>/</span>
          <Link href="/performans/" className="hover:text-[var(--foreground)]">Performans</Link>
          <span>/</span>
          <span className="text-[var(--foreground)] font-semibold">{coinSymbol.toUpperCase()}</span>
        </nav>
        <h2 className="text-3xl sm:text-4xl font-black text-[var(--foreground)] tracking-tight">
          {coinSymbol.toUpperCase()} Aylık Getiri Isı Haritası
        </h2>
        <p className="text-base text-[var(--card-muted)] max-w-3xl leading-relaxed">
          Her hücre bir ayın getirisi (%). Yeşil = pozitif, kırmızı = negatif. Renk yoğunluğu = getiri büyüklüğü.
        </p>
      </div>

      {/* Isı Haritası Tablosu */}
      <div className="overflow-x-auto panel-card p-1.5 rounded-2xl">
        <table className="w-full text-xs font-mono border-collapse">
          <thead>
            <tr>
              <th scope="col" className="p-1 text-left text-[11px] font-bold text-[var(--card-muted)]">Yıl</th>
              {MONTH_NAMES.map((m) => (
                <th scope="col" key={m} className="p-1 text-center text-[11px] font-bold text-[var(--card-muted)]">{m}</th>
              ))}
              <th scope="col" className="p-1 text-center text-[11px] font-bold text-[var(--foreground)]">Yıl</th>
            </tr>
          </thead>
          <tbody>
            {matrix.years.map((year) => (
              <tr key={year}>
                <td className="p-1 text-center font-black text-[var(--foreground)] text-sm">{year}</td>
                {MONTH_NAMES.map((_, month) => {
                  const key = `${year}-${month}`;
                  const cell = matrix.grid.get(key);
                  const ret = cell ? cell.ret : null;
                  return (
                    <td key={month} className="p-1">
                      <div className="relative group/cell">
                        <div className={`rounded-lg text-center py-2.5 text-sm font-bold ${heatBg(ret)}`}>
                          {ret !== null ? formatPct(ret) : '—'}
                        </div>
                        {cell && (
                          <div className="pointer-events-none absolute bottom-full left-1/2 z-30 mb-1.5 -translate-x-1/2 hidden group-hover/cell:block whitespace-nowrap rounded-lg border border-[var(--border)] bg-[var(--popover)] px-3 py-2 shadow-xl text-left">
                            <div className="text-xs font-black text-[var(--foreground)]">{MONTH_NAMES[month]} {year}</div>
                            <div className={`text-sm font-black font-mono ${ret >= 0 ? 'text-[#00E699]' : 'text-[#FF3B56]'}`}>{formatPct(ret)}</div>
                            <div className="text-[11px] font-mono text-[var(--card-muted)] mt-1 space-y-0.5">
                              <div>Açılış: ${cell.open ? cell.open.toLocaleString('tr-TR', { maximumFractionDigits: 2 }) : '—'}</div>
                              <div>Kapanış: ${cell.close ? cell.close.toLocaleString('tr-TR', { maximumFractionDigits: 2 }) : '—'}</div>
                            </div>
                          </div>
                        )}
                      </div>
                    </td>
                  );
                })}
                <td className="p-0.5">
                  <div className={`rounded-lg text-center py-2.5 text-sm font-black ${heatBg(yearlyMap.get(year))}`}
                    title={`${year} toplam: ${formatPct(yearlyMap.get(year))}`}
                  >
                    {yearlyMap.get(year) !== undefined ? formatPct(yearlyMap.get(year)) : '—'}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Monthly Seasonality */}
      {data.seasonality && data.seasonality.some((s) => s.count > 0) && (
        <div className="cockpit-card p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-black text-[var(--foreground)] tracking-tight">Aylık Mevsimsellik</h2>
            <span className="text-[11px] font-mono text-[var(--card-muted)]">Medyan getirisi · Kazanma oranı</span>
          </div>
          <div className="flex items-end gap-1 h-32">
            {data.seasonality.map((s) => {
              if (s.median === null) return <div key={s.month} className="flex-1" />;
              const maxAbs = Math.max(...data.seasonality.map((x) => Math.abs(x.median || 0)), 1);
              const barH = (Math.abs(s.median) / maxAbs) * 80;
              const isPos = s.median >= 0;
              return (
                <div key={s.month} className="flex-1 flex flex-col items-center gap-0.5">
                  <span className={`text-[11px] font-mono font-bold ${isPos ? 'text-[#00E699]' : 'text-[#FF3B56]'}`}>
                    {s.median >= 0 ? '+' : ''}{s.median.toFixed(1)}
                  </span>
                  <div className="w-full flex items-end justify-center" style={{ height: '80px' }}>
                    <div className={`w-full rounded-t-md ${isPos ? 'bg-[#00E699]/70' : 'bg-[#FF3B56]/70'}`}
                      style={{ height: `${barH}px`, minHeight: '3px' }}
                    />
                  </div>
                  <span className="text-[11px] text-[var(--card-muted)]">{MONTH_NAMES[s.month]}</span>
                  <span className="text-[11px] font-mono text-[var(--card-muted)]">{s.winRate !== null ? `${s.winRate}%` : '—'}</span>
                </div>
              );
            })}
          </div>
          <div className="text-[11px] font-mono text-[var(--card-muted)]">
            Her çubuk: o ayın tarihsel medyan getirisi (%). Altındaki sayı: kazanma oranı (%).
          </div>
        </div>
      )}

      {/* Yıllık Getiri Kartları */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {data.yearlyReturns.map((y) => (
          <div key={y.year} className={`rounded-xl p-3 text-center ${y.return >= 0 ? 'bg-[#00E699]/10 border border-[#00E699]/20' : 'bg-[#FF3B56]/10 border border-[#FF3B56]/20'}`}>
            <div className="text-xl font-black text-[var(--foreground)]">{y.year}</div>
            <div className={`text-2xl font-black font-mono ${y.return >= 0 ? 'text-[#00E699]' : 'text-[#FF3B56]'}`}>
              {formatPct(y.return)}
            </div>
          </div>
        ))}
      </div>

      <Link href="/performans/" className="text-xs font-bold text-[var(--tab-active-bg)] hover:underline flex items-center gap-1">
        ← Tüm performans verilerine dön
      </Link>
    </div>
  );
}