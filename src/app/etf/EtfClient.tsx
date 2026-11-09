'use client';

import React from 'react';
import Link from 'next/link';
import { TrendingUp, TrendingDown, ExternalLink, BarChart3, Activity, CircleDollarSign, RefreshCw } from 'lucide-react';
import { useEtfOverview, ASSET_NAMES } from '../../lib/useEtfOverview';
import { EtfOverviewItem } from '../../lib/useEtfOverview';

function formatUsd(v: number, digits = 1): string {
  const abs = Math.abs(v);
  if (abs >= 1e12) return `${(v / 1e12).toFixed(2)}T`;
  if (abs >= 1e9) return `${(v / 1e9).toFixed(digits)}B`;
  if (abs >= 1e6) return `${(v / 1e6).toFixed(digits)}M`;
  if (abs >= 1e3) return `${(v / 1e3).toFixed(0)}K`;
  return v.toFixed(0);
}

function formatSigned(v: number): string {
  return v >= 0 ? `+${formatUsd(v)}` : `-${formatUsd(Math.abs(v))}`;
}

export default function EtfClient() {
  const { items, isLive, updatedAt } = useEtfOverview();

  // Toplamlar
  const totalNetAssets = items.reduce((s, i) => s + i.netAssetsUsd, 0);
  const totalNet1d = items.reduce((s, i) => s + i.netInflow1d, 0);
  const totalNet30d = items.reduce((s, i) => s + i.netInflow30d, 0);
  const positive1d = items.filter((i) => i.netInflow1d > 0).length;
  const negative1d = items.filter((i) => i.netInflow1d < 0).length;

  return (
    <div className="space-y-6">
      {/* Hero Header */}
      <div className="space-y-2">
        <nav className="flex items-center gap-2 text-xs text-[var(--card-muted)] font-mono">
          <Link href="/" className="hover:text-[var(--foreground)]">Kriptonik</Link>
          <span>/</span>
          <span className="text-[var(--foreground)] font-semibold">ETF</span>
        </nav>
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h1 className="text-2xl sm:text-3xl font-black text-[var(--foreground)] tracking-tight flex items-center gap-2">
            <BarChart3 className="h-7 w-7 text-[#2962FF]" />
            ABD Kripto Spot ETF Genel Görünümü
          </h1>
          <div className="flex items-center gap-2">
            {isLive ? (
              <span className="rounded-lg bg-[#00E699]/15 text-[#00E699] px-3 py-1.5 text-[11px] font-black flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-[#00E699] animate-pulse" />
                CANLI · GERÇEK VERİ
              </span>
            ) : (
              <span className="rounded-lg bg-amber-400/15 text-amber-500 px-3 py-1.5 text-[11px] font-bold">
                BAĞLANIYOR...
              </span>
            )}
            <button
              onClick={() => window.location.reload()}
              className="rounded-lg border border-[var(--border)] p-1.5 text-[var(--card-muted)] hover:text-[var(--foreground)] transition-colors"
              title="Yenile"
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
        <p className="text-sm text-[var(--card-muted)] max-w-3xl leading-relaxed">
          BlackRock, Fidelity ve Grayscale dahil kurumsal kripto spot ETF'lerin günlük net akışları, toplam
          varlık büyüklükleri ve ticaret hacimleri — SoSoValue gerçek verisiyle.
        </p>
      </div>

      {/* Summary Cockpit Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Net Assets */}
        <div className="cockpit-card p-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[var(--card-muted)]">Toplam Net Varlık</span>
            <CircleDollarSign className="h-4 w-4 text-[#2962FF]" />
          </div>
          <div className="text-xl sm:text-2xl font-black font-mono text-[var(--foreground)]">
            {formatUsd(totalNetAssets)}
          </div>
          <div className="text-[10px] font-mono text-[var(--card-muted)]">{items.length} varlık · tüm ETF'ler</div>
        </div>

        {/* 24h Net Inflow */}
        <div className="cockpit-card p-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[var(--card-muted)]">Günlük Net Akış</span>
            {totalNet1d >= 0
              ? <TrendingUp className="h-4 w-4 text-[#00E699]" />
              : <TrendingDown className="h-4 w-4 text-[#FF3B56]" />}
          </div>
          <div className={`text-xl sm:text-2xl font-black font-mono ${totalNet1d >= 0 ? 'text-[#00E699]' : 'text-[#FF3B56]'}`}>
            {formatSigned(totalNet1d)}
          </div>
          <div className="text-[10px] font-mono text-[var(--card-muted)]">
            {positive1d} giriş · {negative1d} çıkış
          </div>
        </div>

        {/* 30d Net Inflow */}
        <div className="cockpit-card p-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[var(--card-muted)]">30 Günlük Net Akış</span>
            {totalNet30d >= 0
              ? <TrendingUp className="h-4 w-4 text-[#00E699]" />
              : <TrendingDown className="h-4 w-4 text-[#FF3B56]" />}
          </div>
          <div className={`text-xl sm:text-2xl font-black font-mono ${totalNet30d >= 0 ? 'text-[#00E699]' : 'text-[#FF3B56]'}`}>
            {formatSigned(totalNet30d)}
          </div>
          <div className="text-[10px] font-mono text-[var(--card-muted)]">Toplam trend</div>
        </div>

        {/* Data Source */}
        <div className="cockpit-card p-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[var(--card-muted)]">Veri Kaynağı</span>
            <Activity className="h-4 w-4 text-[#00E699]" />
          </div>
          <div className="text-sm font-black text-[var(--foreground)]">SoSoValue</div>
          <div className="text-[10px] font-mono text-[var(--card-muted)]">
            {updatedAt ? `Güncellendi: ${new Date(updatedAt).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}` : 'Yükleniyor...'}
          </div>
        </div>
      </div>

      {/* Main Table */}
      <div className="space-y-3">
        <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
          <h2 className="text-lg font-black text-[var(--foreground)] tracking-tight">Varlık Bazlı ETF Akışları</h2>
          <span className="text-[10px] font-mono text-[var(--card-muted)] hidden sm:inline">
            SoSoValue API'den gerçek zamanlı günlük veri
          </span>
        </div>
        <div className="overflow-x-auto panel-card p-1.5 rounded-2xl">
          <table className="w-full text-xs sm:text-sm font-mono">
            <thead>
              <tr className="border-b border-[var(--border)]">
                <th className="py-3 px-3 text-left font-bold text-[var(--card-muted)] text-[11px]">#</th>
                <th className="py-3 px-3 text-left font-bold text-[var(--card-muted)] text-[11px]">Dijital Varlık</th>
                <th className="py-3 px-3 text-right font-bold text-[var(--card-muted)] text-[11px]">Net Giriş (1g)</th>
                <th className="py-3 px-3 text-right font-bold text-[var(--card-muted)] text-[11px] hidden sm:table-cell">Net Giriş (30g)</th>
                <th className="py-3 px-3 text-right font-bold text-[var(--card-muted)] text-[11px] hidden md:table-cell">Cum Net Girişi</th>
                <th className="py-3 px-3 text-right font-bold text-[var(--card-muted)] text-[11px]">Net Varlıklar</th>
                <th className="py-3 px-3 text-right font-bold text-[var(--card-muted)] text-[11px] hidden lg:table-cell">Ticaret Değeri</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {items.map((item, idx) => {
                const isPos = item.netInflow1d >= 0;
                return (
                  <tr key={item.symbol} className="hover:bg-[var(--card-hover)] transition-colors group">
                    <td className="py-2.5 px-3 text-[var(--card-muted)]">{idx + 1}</td>
                    <td className="py-2.5 px-3">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--card-subtle)] border border-[var(--border)]">
                          <span className="text-[9px] font-black text-[var(--foreground)]">{item.symbol.slice(0, 3)}</span>
                        </div>
                        <div>
                          <span className="font-bold text-[var(--foreground)] text-[13px]">{ASSET_NAMES[item.symbol] || item.symbol}</span>
                          <span className="ml-1.5 text-[11px] text-[var(--card-muted)] font-mono">{item.symbol}</span>
                        </div>
                      </div>
                    </td>
                    <td className={`py-2.5 px-3 text-right font-bold ${isPos ? 'text-[#00E699]' : 'text-[#FF3B56]'}`}>
                      <div className="flex items-center justify-end gap-1">
                        {isPos ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                        {formatSigned(item.netInflow1d)}
                      </div>
                    </td>
                    <td className={`py-2.5 px-3 text-right hidden sm:table-cell ${item.netInflow30d >= 0 ? 'text-[#00E699]' : 'text-[#FF3B56]'}`}>
                      {formatSigned(item.netInflow30d)}
                    </td>
                    <td className="py-2.5 px-3 text-right text-[var(--foreground)] hidden md:table-cell">
                      {formatUsd(item.cumNetInflowUsd)}
                    </td>
                    <td className="py-2.5 px-3 text-right text-[var(--foreground)] font-bold">
                      {formatUsd(item.netAssetsUsd)}
                    </td>
                    <td className="py-2.5 px-3 text-right text-[var(--card-muted)] hidden lg:table-cell">
                      {formatUsd(item.valueTradedUsd)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Source Footer */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5 space-y-2 text-[13px] leading-relaxed text-[var(--card-muted)]">
        <p className="font-bold text-[var(--foreground)] flex items-center gap-2">
          <Activity className="h-4 w-4 text-[#00E699]" />
          Veri Kaynağı
        </p>
        <p>Bu tablo, SoSoValue API'sinden gerçek zamanlı olarak alınan günlük ETF net akış verilerini göstermektedir. Veriler borsa ihraç bildirimlerinden derlenir ve her gün güncellenir.</p>
        <p className="text-[11px] italic">Bilgilendirme amaçlıdır; yatırım tavsiyesi değildir.</p>
      </div>

      {/* Quick Links */}
      <div className="flex flex-wrap gap-3">
        <Link href="/kripto/bitcoin/" className="text-xs font-bold text-[var(--tab-active-bg)] hover:underline flex items-center gap-1">
          BTC Canlı Terminal <ExternalLink className="h-3 w-3" />
        </Link>
        <Link href="/kripto/ethereum/" className="text-xs font-bold text-[var(--tab-active-bg)] hover:underline flex items-center gap-1">
          ETH Canlı Terminal <ExternalLink className="h-3 w-3" />
        </Link>
        <Link href="/rehber/" className="text-xs font-bold text-[var(--tab-active-bg)] hover:underline flex items-center gap-1">
          Rehberler
        </Link>
      </div>
    </div>
  );
}