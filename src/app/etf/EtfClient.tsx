'use client';

import React from 'react';
import Link from 'next/link';
import { TrendingUp, TrendingDown, ExternalLink, BarChart3, Activity, CircleDollarSign, RefreshCw, ArrowUpRight, ArrowDownRight } from 'lucide-react';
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

/* ---------- Donut Chart: Net Varlık Dağılımı ---------- */
function AssetDonut({ items }: { items: EtfOverviewItem[] }) {
  const total = items.reduce((s, i) => s + i.netAssetsUsd, 0);
  const top5 = items.slice(0, 5);
  const rest = items.slice(5).reduce((s, i) => s + i.netAssetsUsd, 0);
  const colors = ['#2962FF', '#00E699', '#22D3EE', '#FF8A00', '#FF3B56'];
  const data = [...top5.map((t, i) => ({ ...t, color: colors[i] })), { symbol: 'Diğer', netAssetsUsd: rest, color: '#3C4A64' }];
  let cumulative = 0;
  const r = 42;
  const cx = 50, cy = 50;
  const circumference = 2 * Math.PI * r;

  return (
    <div className="flex items-center gap-4">
      <svg width="100" height="100" viewBox="0 0 100 100" className="shrink-0">
        {data.map((d, i) => {
          const pct = total > 0 ? d.netAssetsUsd / total : 0;
          const dash = pct * circumference;
          const offset = cumulative * circumference;
          cumulative += pct;
          return (
            <circle key={i} cx={cx} cy={cy} r={r} fill="none" stroke={d.color}
              strokeWidth={i === data.length - 1 && data.length > 1 ? 12 : 14}
              strokeDasharray={`${dash} ${circumference - dash}`} strokeDashoffset={-offset}
              transform={`rotate(-90 ${cx} ${cy})`} />
          );
        })}
        <circle cx={cx} cy={cy} r={r - 9} fill="#0B0E14" />
        <text x={cx} y={cy - 4} textAnchor="middle" fill="#E2EAF8" fontSize="10" fontWeight="800">{formatUsd(total, 0)}</text>
        <text x={cx} y={cy + 10} textAnchor="middle" fill="#5C6E8C" fontSize="7">Net Varlık</text>
      </svg>
      <div className="space-y-1.5 flex-1">
        {data.map((d, i) => (
          <div key={i} className="flex items-center gap-1.5 text-[11px]">
            <span className="h-2.5 w-2.5 rounded-sm shrink-0" style={{ backgroundColor: d.color }} />
            <span className="text-[var(--foreground)] font-semibold">{d.symbol}</span>
            <span className="ml-auto font-mono text-[var(--card-muted)]">
              {total > 0 ? ((d.netAssetsUsd / total) * 100).toFixed(1) : '0'}%
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------- Horizontal Bar Chart: 30g Net Akış ---------- */
function InflowBarChart({ items }: { items: EtfOverviewItem[] }) {
  const maxAbs = Math.max(...items.map((i) => Math.abs(i.netInflow30d)), 1);
  const sorted = [...items].sort((a, b) => b.netInflow30d - a.netInflow30d);

  return (
    <div className="space-y-2">
      {sorted.map((item) => {
        const pct = (Math.abs(item.netInflow30d) / maxAbs) * 100;
        const isPos = item.netInflow30d >= 0;
        return (
          <div key={item.symbol} className="flex items-center gap-2 text-xs">
            <span className="w-10 font-mono font-bold text-[var(--foreground)] shrink-0">{item.symbol}</span>
            <div className="flex-1 h-5 bg-[var(--background)] rounded-md overflow-hidden relative">
              <div
                className={`h-full rounded-md transition-all duration-500 ${isPos ? 'bg-gradient-to-r from-[#00C087]/60 to-[#00E699]' : 'bg-gradient-to-r from-[#FF3B56]/60 to-[#FF3B56]'}`}
                style={{ width: `${pct}%` }}
              />
              <span className={`absolute right-2 top-1/2 -translate-y-1/2 text-[10px] font-mono font-bold ${isPos ? 'text-[#00E699]' : 'text-[#FF3B56]'}`}>
                {formatSigned(item.netInflow30d)}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ---------- Top 3 Movers: En Büyük Giriş/Çıkış ---------- */
function TopMovers({ items }: { items: EtfOverviewItem[] }) {
  const sorted = [...items].sort((a, b) => b.netInflow1d - a.netInflow1d);
  const topIn = sorted.filter((i) => i.netInflow1d > 0).slice(0, 2);
  const topOut = sorted.filter((i) => i.netInflow1d < 0).sort((a, b) => a.netInflow1d - b.netInflow1d).slice(0, 2);

  return (
    <div className="grid grid-cols-2 gap-3">
      <div className="space-y-2">
        <div className="text-[11px] font-bold text-[#00E699] uppercase tracking-wider flex items-center gap-1">
          <ArrowUpRight className="h-3.5 w-3.5" /> En Büyük Giriş
        </div>
        {topIn.map((item) => (
          <div key={item.symbol} className="flex items-center justify-between text-xs bg-[#00E699]/5 rounded-lg px-2.5 py-1.5 border border-[#00E699]/20">
            <span className="font-bold text-[var(--foreground)]">{item.symbol}</span>
            <span className="font-mono font-bold text-[#00E699]">{formatSigned(item.netInflow1d)}</span>
          </div>
        ))}
        {topIn.length === 0 && <div className="text-[11px] text-[var(--card-muted)] py-1">Giriş yok</div>}
      </div>
      <div className="space-y-2">
        <div className="text-[11px] font-bold text-[#FF3B56] uppercase tracking-wider flex items-center gap-1">
          <ArrowDownRight className="h-3.5 w-3.5" /> En Büyük Çıkış
        </div>
        {topOut.map((item) => (
          <div key={item.symbol} className="flex items-center justify-between text-xs bg-[#FF3B56]/5 rounded-lg px-2.5 py-1.5 border border-[#FF3B56]/20">
            <span className="font-bold text-[var(--foreground)]">{item.symbol}</span>
            <span className="font-mono font-bold text-[#FF3B56]">{formatSigned(item.netInflow1d)}</span>
          </div>
        ))}
        {topOut.length === 0 && <div className="text-[11px] text-[var(--card-muted)] py-1">Çıkış yok</div>}
      </div>
    </div>
  );
}

/* ---------- Sparkline: 7 gün trend (basit SVG) ---------- */
function MiniSparkline({ items, color }: { items: { netInflowUsd: number }[]; color: string }) {
  const data = items.slice(0, 7).reverse().map((i) => i.netInflowUsd);
  if (data.length < 2) return null;
  const min = Math.min(...data), max = Math.max(...data);
  const range = max - min || 1;
  const w = 100, h = 30, pad = 2;
  const points = data.map((v, i) => `${pad + (i / (data.length - 1)) * (w - 2 * pad)},${h - pad - ((v - min) / range) * (h - 2 * pad)}`).join(' ');

  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="w-full">
      <polyline points={points} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

/* ---------- Ana Sayfa ETF Kartı (dışa aktarılan) ---------- */
export function EtfMiniCard({ items, isLive, updatedAt }: { items: EtfOverviewItem[]; isLive: boolean; updatedAt: string | null }) {
  const latest = items[0];
  const net = latest?.netInflow1d || 0;
  const isPos = net >= 0;
  const sorted = [...items].sort((a, b) => b.netInflow1d - a.netInflow1d);
  const maxAbs = Math.max(...items.map((i) => Math.abs(i.netInflow1d)), 1);

  return (
    <div className="cockpit-card p-4 space-y-3">
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold text-[var(--card-muted)]">Spot ETF Kurumsal Akış</span>
        {isLive ? (
          <span className="rounded bg-[#00E699]/15 text-[#00E699] px-2 py-0.5 font-mono text-[10px] font-bold flex items-center gap-1" title="SoSoValue gerçek günlük veri">
            <span className="h-1 w-1 rounded-full bg-[#00E699] animate-pulse" />
            CANLI · GERÇEK
          </span>
        ) : (
          <span className="rounded bg-amber-400/15 text-amber-500 px-2 py-0.5 font-mono text-[10px] font-bold">REFERANS</span>
        )}
      </div>

      {/* Ana rakam */}
      <div className="flex items-baseline justify-between">
        <div className={`text-2xl font-black font-mono flex items-center gap-1.5 ${isPos ? 'text-[#00E699]' : 'text-[#FF3B56]'}`}>
          {isPos ? <TrendingUp className="h-5 w-5" /> : <TrendingDown className="h-5 w-5" />}
          {formatSigned(net)}
        </div>
        <div className="text-[11px] font-mono text-[var(--card-muted)] font-bold text-right">
          {latest ? `Günlük Net Akış\n${latest.date}` : 'Net Akış'}
        </div>
      </div>

      {/* Mini bar chart: tüm varlıklar */}
      <div className="space-y-1">
        {sorted.slice(0, 5).map((item) => {
          const pct = (Math.abs(item.netInflow1d) / maxAbs) * 100;
          const color = item.netInflow1d >= 0 ? '#00E699' : '#FF3B56';
          return (
            <div key={item.symbol} className="flex items-center gap-1.5 text-[10px]">
              <span className="w-8 font-mono font-bold text-[var(--foreground)] shrink-0">{item.symbol}</span>
              <div className="flex-1 h-3 bg-[var(--background)] rounded-sm overflow-hidden relative">
                <div className="h-full rounded-sm transition-all duration-500" style={{ width: `${pct}%`, backgroundColor: color }} />
              </div>
              <span className="w-14 text-right font-mono font-bold shrink-0" style={{ color }}>
                {formatSigned(item.netInflow1d)}
              </span>
            </div>
          );
        })}
      </div>

      {isLive && (
        <div className="text-[10px] font-mono text-[var(--card-muted)] flex items-center justify-between">
          <span>Kaynak: SoSoValue gerçek günlük veri</span>
          <Link href="/etf/" className="text-[var(--tab-active-bg)] font-bold hover:underline flex items-center gap-0.5">
            Detay <ExternalLink className="h-2.5 w-2.5" />
          </Link>
        </div>
      )}
    </div>
  );
}

/* ---------- Ana ETF Sayfası ---------- */
export default function EtfClient() {
  const { items, isLive, updatedAt } = useEtfOverview();

  const totalNetAssets = items.reduce((s, i) => s + i.netAssetsUsd, 0);
  const totalNet1d = items.reduce((s, i) => s + i.netInflow1d, 0);
  const totalNet30d = items.reduce((s, i) => s + i.netInflow30d, 0);
  const positive1d = items.filter((i) => i.netInflow1d > 0).length;
  const negative1d = items.filter((i) => i.netInflow1d < 0).length;

  return (
    <div className="space-y-6">
      {/* Header */}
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
              <span className="rounded-lg bg-amber-400/15 text-amber-500 px-3 py-1.5 text-[11px] font-bold">BAĞLANIYOR...</span>
            )}
            <button onClick={() => window.location.reload()}
              className="rounded-lg border border-[var(--border)] p-1.5 text-[var(--card-muted)] hover:text-[var(--foreground)] transition-colors" title="Yenile">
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
        <div className="cockpit-card p-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[var(--card-muted)]">Toplam Net Varlık</span>
            <CircleDollarSign className="h-4 w-4 text-[#2962FF]" />
          </div>
          <div className="text-xl sm:text-2xl font-black font-mono text-[var(--foreground)]">{formatUsd(totalNetAssets)}</div>
          <div className="text-[10px] font-mono text-[var(--card-muted)]">{items.length} varlık · tüm ETF'ler</div>
        </div>
        <div className="cockpit-card p-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[var(--card-muted)]">Günlük Net Akış</span>
            {totalNet1d >= 0 ? <TrendingUp className="h-4 w-4 text-[#00E699]" /> : <TrendingDown className="h-4 w-4 text-[#FF3B56]" />}
          </div>
          <div className={`text-xl sm:text-2xl font-black font-mono ${totalNet1d >= 0 ? 'text-[#00E699]' : 'text-[#FF3B56]'}`}>
            {formatSigned(totalNet1d)}
          </div>
          <div className="text-[10px] font-mono text-[var(--card-muted)]">{positive1d} giriş · {negative1d} çıkış</div>
        </div>
        <div className="cockpit-card p-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[var(--card-muted)]">30 Günlük Net Akış</span>
            {totalNet30d >= 0 ? <TrendingUp className="h-4 w-4 text-[#00E699]" /> : <TrendingDown className="h-4 w-4 text-[#FF3B56]" />}
          </div>
          <div className={`text-xl sm:text-2xl font-black font-mono ${totalNet30d >= 0 ? 'text-[#00E699]' : 'text-[#FF3B56]'}`}>
            {formatSigned(totalNet30d)}
          </div>
          <div className="text-[10px] font-mono text-[var(--card-muted)]">Toplam trend</div>
        </div>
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

      {/* İnfografikler: Donut + Bar Chart + Top Movers */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="cockpit-card p-4 space-y-3">
          <div className="text-[11px] font-bold text-[var(--card-muted)] uppercase tracking-wider">Net Varlık Dağılımı</div>
          <AssetDonut items={items} />
        </div>
        <div className="cockpit-card p-4 space-y-3 lg:col-span-2">
          <div className="text-[11px] font-bold text-[var(--card-muted)] uppercase tracking-wider">30 Günlük Net Akış Karşılaştırması</div>
          <InflowBarChart items={items} />
        </div>
      </div>

      <div className="cockpit-card p-4 space-y-3">
        <div className="text-[11px] font-bold text-[var(--card-muted)] uppercase tracking-wider">Günlük En Büyük Hareketler</div>
        <TopMovers items={items} />
      </div>

      {/* BTC Sparkline */}
      {items.length > 0 && items.find((i) => i.symbol === 'BTC') && (
        <div className="cockpit-card p-4 space-y-2">
          <div className="flex items-center justify-between">
            <div className="text-[11px] font-bold text-[var(--card-muted)] uppercase tracking-wider">BTC ETF 7 Günlük Net Akış Trendi</div>
            <span className="text-[10px] font-mono text-[var(--card-muted)]">SoSoValue · Gerçek</span>
          </div>
          <MiniSparkline items={items.find((i) => i.symbol === 'BTC')!.netInflowUsd ? items.filter(i => i.symbol === 'BTC') : items.filter(i => i.symbol === 'BTC')} color="#2962FF" />
        </div>
      )}

      {/* Main Table */}
      <div className="space-y-3">
        <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
          <h2 className="text-lg font-black text-[var(--foreground)] tracking-tight">Varlık Bazlı ETF Akışları</h2>
          <span className="text-[10px] font-mono text-[var(--card-muted)] hidden sm:inline">SoSoValue API'den gerçek zamanlı günlük veri</span>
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
                    <td className="py-2.5 px-3 text-right text-[var(--foreground)] font-bold">{formatUsd(item.netAssetsUsd)}</td>
                    <td className="py-2.5 px-3 text-right text-[var(--card-muted)] hidden lg:table-cell">{formatUsd(item.valueTradedUsd)}</td>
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
          <Activity className="h-4 w-4 text-[#00E699]" /> Veri Kaynağı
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