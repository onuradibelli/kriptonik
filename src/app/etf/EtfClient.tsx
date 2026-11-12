'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import DataFreshness from '../../components/DataFreshness';
import { TrendingUp, TrendingDown, ExternalLink, RefreshCw, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { useEtfOverview } from '../../lib/useEtfOverview';
import { EtfOverviewItem } from '../../lib/useEtfOverview';

/* ---------- Türkçe kompakt sayı formatı ---------- */
const fmt = new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'USD', notation: 'compact', maximumFractionDigits: 1 });
const fmtFull = new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });

function fmtC(v: number): string {
  if (v == null || !Number.isFinite(v)) return '—';
  if(v===0)return '$0';
  return fmt.format(v);
}

function fmtSigned(v: number): string {
  if (v == null || !Number.isFinite(v)) return '—';
  if(v===0)return '$0';
  const sign = v >= 0 ? '+' : '−';
  return `${sign}${fmt.format(Math.abs(v))}`;
}

const ASSET_NAMES: Record<string, string> = {
  BTC: 'Bitcoin', ETH: 'Ethereum', XRP: 'XRP', SOL: 'Solana',
  LTC: 'Litecoin', HBAR: 'Hedera', DOGE: 'Dogecoin', LINK: 'Chainlink',
  AVAX: 'Avalanche', DOT: 'Polkadot',
};

const ASSET_TABS = ['TÜMÜ', 'BTC', 'ETH', 'SOL', 'XRP', 'LINK', 'DOT', 'AVAX', 'DOGE', 'LTC', 'HBAR'];

/* ---------- Skeleton ---------- */
function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`animate-pulse bg-[var(--card-subtle)] rounded-lg ${className}`} />;
}

/* ---------- Akış Grafiği: günlük çubuklar + sıfır çizgisi ---------- */
function FlowChart({ items }: { items: { symbol: string; date?:string|null; netInflow1d: number; netInflow30d: number }[] }) {
  // Tüm varlıkların 1d net akışını yatay çubuk grafiği olarak göster (pozitif üst, negatif alt)
  const maxAbs = Math.max(...items.map((i) => Math.abs(i.netInflow1d)), 1);
  const sorted = [...items].sort((a, b) => b.netInflow1d - a.netInflow1d);

  return (
    <div className="space-y-1.5">
      {sorted.map((item) => {
        const pct = (Math.abs(item.netInflow1d) / maxAbs) * 100;
        const isPos = item.netInflow1d >= 0;
        return (
          <div key={item.symbol} className="flex items-center gap-2 text-[11px] sm:text-xs">
            <span className="w-10 font-mono font-bold text-[var(--foreground)] shrink-0">{item.symbol}</span><span className="block text-[10px] text-[var(--card-muted)]">{item.date??'Rapor günü yok'}</span>
            <div className="flex-1 h-6 bg-[var(--background)] rounded-md overflow-hidden relative">
              <div
                className={`absolute top-0 h-full rounded-md transition-all duration-500 ${isPos
                  ? 'left-1/2 bg-gradient-to-r from-[#00C087]/50 to-[#00E699]'
                  : 'right-1/2 bg-gradient-to-l from-[#FF3B56]/50 to-[#FF3B56]'}`}
                style={{ width: `${pct / 2}%` }}
              />
              {/* sıfır çizgisi */}
              <div className="absolute left-1/2 top-0 bottom-0 w-px bg-[var(--border)]" />
            </div>
            <span className={`w-16 text-right font-mono font-bold shrink-0 ${isPos ? 'text-[#00E699]' : 'text-[#FF3B56]'}`}>
              {fmtSigned(item.netInflow1d)}
            </span>
          </div>
        );
      })}
    </div>
  );
}

/* ---------- Ana ETF Sayfası Client ---------- */
export default function EtfClient() {
  const { items, isLive, updatedAt, error, loading } = useEtfOverview();
  const [activeTab, setActiveTab] = useState('TÜMÜ');
  const [showAll, setShowAll] = useState(false);

  const filtered = useMemo(() => {
    if (activeTab === 'TÜMÜ') return items;
    return items.filter((i) => i.symbol === activeTab);
  }, [items, activeTab]);

  const reportDates=[...new Set(items.map(i=>i.date).filter((d):d is string=>!!d))].sort();
  const reportDay=reportDates.length===1?reportDates[0]:null;
  const totalNetAssets = items.reduce((s, i) => s + i.netAssetsUsd, 0);
  const totalNet1d = items.reduce((s, i) => s + i.netInflow1d, 0);
  const totalNet30d = items.reduce((s, i) => s + i.netInflow30d, 0);
  const cumNetInflow = items.reduce((s, i) => s + i.cumNetInflowUsd, 0);
  const hasData = items.length > 0;

  // loading skeleton state
  const isLoading = loading;

  return (
    <div className="space-y-6">
      {error && <p role="status" className="rounded-xl border border-[var(--border)] p-4 text-sm">ETF raporuna erişilemedi. SoSoValue anahtarının sunucuda yapılandırılmış olması gerekir. Eksik veriler sıfır akış olarak gösterilmez.</p>}
      {/* Header */}
      <div className="space-y-2">
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-[var(--card-muted)] font-mono">
          <Link href="/" className="hover:text-[var(--foreground)]">Kriptonik</Link>
          <span aria-hidden="true">/</span>
          <span className="text-[var(--foreground)] font-semibold">ETF</span>
        </nav>
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h1 className="text-2xl sm:text-3xl font-black text-[var(--foreground)] tracking-tight flex items-center gap-2">
            <BarChart3Icon />
            ABD Kripto Spot ETF Genel Görünümü
          </h1>
          <button onClick={() => window.location.reload()}
            className="rounded-lg border border-[var(--border)] p-1.5 text-[var(--card-muted)] hover:text-[var(--foreground)] transition-colors" title="Yenile">
            <RefreshCw className="h-3.5 w-3.5" />
          </button>
        </div>
        <div className="flex justify-end">
          <DataFreshness updatedAt={updatedAt} isLive={isLive} label="SoSoValue" staleAfterMs={26 * 60 * 60 * 1000} />
        </div>
        {reportDates.length>0 && (
          <div className="flex items-center gap-2 text-[11px] font-mono text-[var(--card-muted)]">
            <span className="rounded-md bg-[var(--card-subtle)] px-2 py-0.5">
              Rapor günü: {reportDay?new Date(reportDay+'T12:00:00Z').toLocaleDateString('tr-TR',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}):'Varlıklara göre farklı; satırdaki tarihi kontrol edin'}
            </span>
          </div>
        )}
      </div>

      {/* Loading skeleton */}
      {isLoading && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-20" />)}
          <Skeleton className="h-64 col-span-2 lg:col-span-4" />
        </div>
      )}

      {!isLoading&&!hasData&&<p role="status" className="panel-card p-5 text-sm">{error?'ETF raporu alınamadı. Yenile düğmesiyle tekrar deneyebilirsiniz.':'Bu kapsamda rapor bulunamadı.'}</p>}
      {/* Main content (skeleton bittikten sonra) */}
      {!isLoading && hasData && (
        <>
          {/* KPI Şeridi */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="cockpit-card p-4 space-y-1.5">
              <div className="text-[11px] font-semibold text-[var(--card-muted)]">Toplam Net Varlık</div>
              <div className="text-xl sm:text-2xl font-black font-mono text-[var(--foreground)]" style={{ fontVariantNumeric: 'tabular-nums' }}>
                {hasData ? fmtC(totalNetAssets) : <Skeleton className="h-7 w-20" />}
              </div>
              <div className="text-[11px] font-mono text-[var(--card-muted)]">{items.length} varlık</div>
            </div>
            <div className="cockpit-card p-4 space-y-1.5">
              <div className="text-[11px] font-semibold text-[var(--card-muted)]">{reportDates.length>1?'Varlıkların son raporlarının net akışı':'Günlük Net Akış (rapor günü)'}</div>
              <div className={`text-xl sm:text-2xl font-black font-mono flex items-center gap-1 ${totalNet1d >= 0 ? 'text-[#00E699]' : 'text-[#FF3B56]'}`} style={{ fontVariantNumeric: 'tabular-nums' }}>
                {totalNet1d >= 0 ? <ArrowUpRight className="h-4 w-4" /> : <ArrowDownRight className="h-4 w-4" />}
                {fmtSigned(totalNet1d)}
              </div>
              <div className="text-[11px] font-mono text-[var(--card-muted)]">son kesinleşen gün</div>
            </div>
            <div className="cockpit-card p-4 space-y-1.5">
              <div className="text-[11px] font-semibold text-[var(--card-muted)]">Son rapora kadar 30 takvim günü net akış</div>
              <div className={`text-xl sm:text-2xl font-black font-mono ${totalNet30d >= 0 ? 'text-[#00E699]' : 'text-[#FF3B56]'}`} style={{ fontVariantNumeric: 'tabular-nums' }}>
                {fmtSigned(totalNet30d)}
              </div>
              <div className="text-[11px] font-mono text-[var(--card-muted)]">toplam trend</div>
            </div>
            <div className="cockpit-card p-4 space-y-1.5">
              <div className="text-[11px] font-semibold text-[var(--card-muted)]">Kümülatif Net Giriş</div>
              <div className="text-xl sm:text-2xl font-black font-mono text-[var(--foreground)]" style={{ fontVariantNumeric: 'tabular-nums' }}>
                {fmtC(cumNetInflow)}
              </div>
              <div className="text-[11px] font-mono text-[var(--card-muted)]">lansmandan bu yana</div>
            </div>
          </div>

          {/* Akış Grafiği */}
          <div className="panel-card p-5 space-y-3 rounded-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-black text-[var(--foreground)] tracking-tight">Günlük Net Akış (rapor günü) — Varlık Bazında</h2>
              {hasData && (
                <span className="rounded-md bg-[#00E699]/10 text-[#00E699] px-2 py-0.5 text-[11px] font-mono font-bold">
                  CANLI · SoSoValue
                </span>
              )}
            </div>
            <FlowChart items={items} />
            <p className="text-[11px] text-[var(--card-muted)] leading-relaxed">
              Her çubuk bir varlığın son kesinleşen günkü net giriş (yeşil) veya çıkış (kırmızı) miktarını gösterir. Sıfır çizgisi merkezdir.
            </p>
          </div>

          {/* Varlık Sekmeleri + Tablo */}
          <div className="space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h2 className="text-lg font-black text-[var(--foreground)] tracking-tight">Varlık Bazlı Detay</h2>
              <div className="flex items-center gap-1.5 flex-wrap">
                {ASSET_TABS.map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    aria-pressed={activeTab === tab}
                    className={`rounded-full px-3 py-1 text-[11px] font-bold transition-all cursor-pointer ${
                      activeTab === tab
                        ? 'bg-[var(--tab-active-bg)] text-white shadow-xs'
                        : 'border border-[var(--border)] text-[var(--card-muted)] hover:text-[var(--foreground)]'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
            </div>
            <div className="overflow-x-auto panel-card p-1.5 rounded-2xl">
              <table className="w-full text-xs sm:text-sm font-mono">
                <thead>
                  <tr className="border-b border-[var(--border)]">
                    <th scope="col" className="py-3 px-3 text-left font-bold text-[var(--card-muted)] text-[11px]">Varlık</th>
                    <th scope="col" className="py-3 px-3 text-right font-bold text-[var(--card-muted)] text-[11px]">Net Giriş (1g)</th>
                    <th scope="col" className="py-3 px-3 text-right font-bold text-[var(--card-muted)] text-[11px] hidden sm:table-cell">Net Giriş (30g)</th>
                    <th scope="col" className="py-3 px-3 text-right font-bold text-[var(--card-muted)] text-[11px] hidden md:table-cell">Cum Net Girişi</th>
                    <th scope="col" className="py-3 px-3 text-right font-bold text-[var(--card-muted)] text-[11px]">Net Varlıklar</th>
                    <th scope="col" className="py-3 px-3 text-right font-bold text-[var(--card-muted)] text-[11px] hidden lg:table-cell">Ticaret Değeri</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {(activeTab === 'TÜMÜ' ? items : items.filter((i) => i.symbol === activeTab)).map((item, idx) => {
                    const isPos = item.netInflow1d >= 0;
                    return (
                      <tr key={item.symbol} className="hover:bg-[var(--card-hover)] transition-colors">
                        <td className="py-2.5 px-3">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-[var(--foreground)] text-[13px]">{ASSET_NAMES[item.symbol] || item.symbol}</span>
                            <span className="text-[11px] text-[var(--card-muted)] font-mono">{item.symbol}</span><span className="block text-[10px] text-[var(--card-muted)]">{item.date??'Rapor günü yok'}</span>
                          </div>
                        </td>
                        <td className={`py-2.5 px-3 text-right font-bold ${isPos ? 'text-[#00E699]' : 'text-[#FF3B56]'}`} style={{ fontVariantNumeric: 'tabular-nums' }}>
                          {fmtSigned(item.netInflow1d)}
                        </td>
                        <td className={`py-2.5 px-3 text-right hidden sm:table-cell ${item.netInflow30d >= 0 ? 'text-[#00E699]' : 'text-[#FF3B56]'}`} style={{ fontVariantNumeric: 'tabular-nums' }}>
                          {fmtSigned(item.netInflow30d)}
                        </td>
                        <td className="py-2.5 px-3 text-right text-[var(--foreground)] hidden md:table-cell" style={{ fontVariantNumeric: 'tabular-nums' }}>
                          {fmtC(item.cumNetInflowUsd)}
                        </td>
                        <td className="py-2.5 px-3 text-right text-[var(--foreground)] font-bold" style={{ fontVariantNumeric: 'tabular-nums' }}>
                          {fmtC(item.netAssetsUsd)}
                        </td>
                        <td className="py-2.5 px-3 text-right text-[var(--card-muted)] hidden lg:table-cell" style={{ fontVariantNumeric: 'tabular-nums' }}>
                          {fmtC(item.valueTradedUsd)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Açıklama + Kaynak */}
          <details className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5 group">
            <summary className="text-sm font-bold text-[var(--foreground)] cursor-pointer flex items-center justify-between">
              <span>Nasıl okunur?</span>
              <span className="text-[11px] text-[var(--card-muted)] font-mono">Veri: SoSoValue</span>
            </summary>
            <div className="mt-3 space-y-2 text-[13px] leading-relaxed text-[var(--card-muted)]">
              <p><strong className="text-[var(--foreground)]">Net Giriş:</strong> O gün tüm ETF'lerden net {fmtC(Math.abs(totalNet1d))} {totalNet1d >= 0 ? 'giriş' : 'çıkış'} gerçekleşmiştir. Pozitif değer kurumsal alım, negatif değer kurumsal satış anlamına gelir.</p>
              <p><strong className="text-[var(--foreground)]">T+1:</strong> İşlem gününün verisi ertesi gün kesinleşir (T+1). Hafta sonu ve tatiller hariçtir.</p>
              <p className="text-[11px] italic">Bilgilendirme amaçlıdır; yatırım tavsiyesi değildir.</p>
            </div>
          </details>
        </>
      )}

      {/* Quick Links */}
      <div className="flex flex-wrap gap-3">
        <Link href="/kripto/bitcoin/" className="text-xs font-bold text-[var(--tab-active-bg)] hover:underline flex items-center gap-1">
          BTC Canlı Terminal <ExternalLink className="h-3 w-3" />
        </Link>
        <Link href="/kripto/ethereum/" className="text-xs font-bold text-[var(--tab-active-bg)] hover:underline flex items-center gap-1">
          ETH Canlı Terminal <ExternalLink className="h-3 w-3" />
        </Link>
      </div>
    </div>
  );
}

/* BarChart3 icon için basit SVG bileşen */
function BarChart3Icon() {
  return (
    <svg className="h-7 w-7 text-[#2962FF]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 3v18h18" /><path d="M18 17V9" /><path d="M13 17V5" /><path d="M8 17v-3" />
    </svg>
  );
}