import React from 'react';
import { Metadata } from 'next';
import Link from 'next/link';
import { TrendingUp, TrendingDown, ExternalLink } from 'lucide-react';
import { useEtfOverview, ASSET_NAMES } from '../../lib/useEtfOverview';
import { EtfOverviewItem } from '../../lib/useEtfOverview';

export const metadata: Metadata = {
  title: 'ABD Kripto Spot ETF Genel Görünümü',
  description: 'BlackRock, Fidelity ve Grayscale dahil kurumsal kripto ETF günlük net akışları ve AUM rezervleri.',
  alternates: { canonical: 'https://kriptonik.com/etf/' },
};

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

function EtfTable({ items, isLive }: { items: EtfOverviewItem[]; isLive: boolean }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-[var(--border)]">
      <table className="w-full text-xs sm:text-sm font-mono">
        <thead>
          <tr className="border-b border-[var(--border)] bg-[var(--card-subtle)]">
            <th className="py-3 px-3 text-left font-bold text-[var(--card-muted)]">#</th>
            <th className="py-3 px-3 text-left font-bold text-[var(--card-muted)]">Dijital Varlık</th>
            <th className="py-3 px-3 text-right font-bold text-[var(--card-muted)]">Net Giriş (1g)</th>
            <th className="py-3 px-3 text-right font-bold text-[var(--card-muted)] hidden sm:table-cell">Net Giriş (30g)</th>
            <th className="py-3 px-3 text-right font-bold text-[var(--card-muted)] hidden md:table-cell">Cum Net Girişi</th>
            <th className="py-3 px-3 text-right font-bold text-[var(--card-muted)]">Net Varlıklar</th>
            <th className="py-3 px-3 text-right font-bold text-[var(--card-muted)] hidden lg:table-cell">Ticaret Değeri</th>
            <th className="py-3 px-3 text-right font-bold text-[var(--card-muted)] hidden lg:table-cell">Durum</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--border)]">
          {items.map((item, idx) => (
            <tr key={item.symbol} className="hover:bg-[var(--card-hover)] transition-colors">
              <td className="py-2.5 px-3 text-[var(--card-muted)]">{idx + 1}</td>
              <td className="py-2.5 px-3">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-[var(--foreground)]">{item.symbol}</span>
                  <span className="text-[11px] text-[var(--card-muted)] hidden sm:inline">{ASSET_NAMES[item.symbol] || item.symbol}</span>
                </div>
              </td>
              <td className={`py-2.5 px-3 text-right font-bold ${item.netInflow1d >= 0 ? 'text-[#00E699]' : 'text-[#FF3B56]'}`}>
                {item.netInflow1d === 0 ? '$0.00' : formatSigned(item.netInflow1d)}
              </td>
              <td className={`py-2.5 px-3 text-right hidden sm:table-cell ${item.netInflow30d >= 0 ? 'text-[#00E699]' : 'text-[#FF3B56]'}`}>
                {formatSigned(item.netInflow30d)}
              </td>
              <td className="py-2.5 px-3 text-right text-[var(--foreground)] hidden md:table-cell">
                {formatUsd(item.cumNetInflowUsd)}
              </td>
              <td className="py-2.5 px-3 text-right text-[var(--foreground)]">
                {formatUsd(item.netAssetsUsd)}
              </td>
              <td className="py-2.5 px-3 text-right text-[var(--card-muted)] hidden lg:table-cell">
                {formatUsd(item.valueTradedUsd)}
              </td>
              <td className="py-2.5 px-3 text-right hidden lg:table-cell">
                <span className="text-[10px] font-mono text-amber-400">Beklemede</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function EtfPage() {
  const { items, isLive, updatedAt } = useEtfOverview();

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <nav className="flex items-center gap-2 text-xs text-[var(--card-muted)] font-mono">
          <Link href="/" className="hover:text-[var(--foreground)]">Kriptonik</Link>
          <span>/</span>
          <span className="text-[var(--foreground)] font-semibold">ETF</span>
        </nav>
        <h1 className="text-2xl sm:text-3xl font-black text-[var(--foreground)] tracking-tight">
          ABD Kripto Spot ETF Genel Görünümü
        </h1>
        <div className="flex items-center gap-3">
          {isLive ? (
            <span className="rounded bg-[#00E699]/15 text-[#00E699] px-2.5 py-1 text-[11px] font-bold">
              CANLI · GERÇEK VERİ
            </span>
          ) : (
            <span className="rounded bg-amber-400/15 text-amber-500 px-2.5 py-1 text-[11px] font-bold">
              BAĞLANIYOR...
            </span>
          )}
          {updatedAt && (
            <span className="text-[11px] text-[var(--card-muted)] font-mono">
              Güncellendi: {new Date(updatedAt).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}
            </span>
          )}
        </div>
      </div>

      {items.length > 0 ? (
        <EtfTable items={items} isLive={isLive} />
      ) : (
        <div className="text-center py-16 text-sm text-[var(--card-muted)]">
          SoSoValue verisi yükleniyor...
        </div>
      )}

      <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5 space-y-2 text-[13px] leading-relaxed text-[var(--card-muted)]">
        <p className="font-bold text-[var(--foreground)]">Veri Kaynağı</p>
        <p>Bu tablo, SoSoValue API'sinden gerçek zamanlı olarak alınan günlük ETF net akış verilerini göstermektedir. Veriler borsa ihraç bildirimlerinden derlenir ve her gün güncellenir.</p>
        <p className="text-[11px] italic">Bilgilendirme amaçlıdır; yatırım tavsiyesi değildir.</p>
      </div>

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
