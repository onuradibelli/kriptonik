'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useLiveKurTr } from '../../lib/useLiveKurTr';
import { TrMakasCard } from '../../components/TrMakasCard';
import { formatTry, formatPercent, formatUsd } from '../../lib/format';
import { ArrowRightLeft, Info, TrendingUp, TrendingDown, RefreshCw, ShieldCheck, ExternalLink } from 'lucide-react';

export default function MakasClient() {
  const kur = useLiveKurTr(15000);

  const exchanges = [
    { name: 'Binance TR', price: kur.binanceTrUsdtTry ?? kur.binanceUsdtTry, note: 'Canlı Binance TR / Spot' },
    { name: 'BtcTürk', price: kur.btcturkUsdtTry, note: 'BtcTürk Kripto USDT/TRY' },
    { name: 'Paribu', price: kur.paribuUsdtTry, note: 'Paribu USDT/TRY piyasası' },
    { name: 'Bybit TR', price: kur.bybitTrUsdtTry, note: 'Bybit TR Türk Lirası çifti' },
    { name: 'OKX TR', price: kur.okxTrUsdtTry, note: 'OKX TR spot tahtası' },
  ];

  const validExchanges = exchanges.filter((e) => e.price !== null && Number(e.price) > 0);
  const minPrice = validExchanges.length > 0 ? Math.min(...validExchanges.map((e) => Number(e.price))) : null;
  const maxPrice = validExchanges.length > 0 ? Math.max(...validExchanges.map((e) => Number(e.price))) : null;
  const arbSpread = minPrice && maxPrice && minPrice > 0 ? ((maxPrice - minPrice) / minPrice) * 100 : null;

  return (
    <div className="space-y-6">
      {/* Overview Metric Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="cockpit-card p-4 space-y-2">
          <div className="flex items-center justify-between text-xs text-[var(--card-muted)]">
            <span>Tether (USDT/TRY)</span>
            <span className="font-mono text-[11px] text-[#2962FF] font-bold">REFERANS</span>
          </div>
          <div className="text-2xl font-black font-mono text-[var(--foreground)]">
            {formatTry(kur.usdtTry)}
          </div>
          <p className="text-[11px] text-[var(--card-muted)]">
            Kaynak: <strong>{kur.usdtSource || 'Binance spot'}</strong>
          </p>
        </div>

        <div className="cockpit-card p-4 space-y-2">
          <div className="flex items-center justify-between text-xs text-[var(--card-muted)]">
            <span>Resmî Dolar (USD/TRY)</span>
            <span className="font-mono text-[11px] text-[#00E699] font-bold">TCMB / YAHOO</span>
          </div>
          <div className="text-2xl font-black font-mono text-[var(--foreground)]">
            {formatTry(kur.usdTry)}
          </div>
          <p className="text-[11px] text-[var(--card-muted)]">
            Kaynak: <strong>{kur.usdSource || 'TCMB'}</strong>
          </p>
        </div>

        <div className="cockpit-card p-4 space-y-2">
          <div className="flex items-center justify-between text-xs text-[var(--card-muted)]">
            <span>USDT Prim / İskonto</span>
            <span className="font-mono text-[11px] text-[#FF8A00] font-bold">MAKAS %</span>
          </div>
          <div className={`text-2xl font-black font-mono ${(kur.usdtPremiumPct ?? 0) >= 0 ? 'text-[#00E699]' : 'text-[#FF3B56]'}`}>
            {kur.usdtPremiumPct !== null ? `%${kur.usdtPremiumPct > 0 ? '+' : ''}${kur.usdtPremiumPct.toFixed(2)}` : '—'}
          </div>
          <p className="text-[11px] text-[var(--card-muted)]">
            Kripto Tether vs Bankalararası USD
          </p>
        </div>

        <div className="cockpit-card p-4 space-y-2">
          <div className="flex items-center justify-between text-xs text-[var(--card-muted)]">
            <span>Borsalar Arası Arbitraj</span>
            <span className="font-mono text-[11px] text-[#2962FF] font-bold">MAX - MIN</span>
          </div>
          <div className="text-2xl font-black font-mono text-[#2962FF]">
            {arbSpread !== null ? `%${arbSpread.toFixed(2)}` : '—'}
          </div>
          <p className="text-[11px] text-[var(--card-muted)]">
            TR borsaları arasındaki anlık fark
          </p>
        </div>
      </div>

      {/* TR Borsa Kuru Karşılaştırma Tablosu */}
      <div className="panel-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-extrabold text-[var(--foreground)] flex items-center gap-2">
              <ArrowRightLeft className="h-4 w-4 text-[#2962FF]" />
              Türkiye Kripto Borsaları USDT/TRY Fiyat Tablosu
            </h2>
            <p className="text-xs text-[var(--card-muted)] mt-1">
              Borsaların kendi USDT/TRY tahtalarındaki son gerçekleşen işlem fiyatları.
            </p>
          </div>
          <span className="text-xs font-mono text-[var(--card-muted)]">
            Otomatik 15 saniyede bir yenilenir
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[var(--border)] text-xs text-[var(--card-muted)]">
                <th className="p-3 text-left">Borsa</th>
                <th className="p-3 text-right">USDT/TRY Fiyatı</th>
                <th className="p-3 text-right">TCMB Dolar Farkı</th>
                <th className="p-3 text-left">Durum</th>
              </tr>
            </thead>
            <tbody>
              {exchanges.map((ex) => {
                const p = ex.price ? Number(ex.price) : null;
                const diff = p && kur.usdTry ? ((p - kur.usdTry) / kur.usdTry) * 100 : null;
                const isMin = p && minPrice && p === minPrice && validExchanges.length > 1;
                const isMax = p && maxPrice && p === maxPrice && validExchanges.length > 1;

                return (
                  <tr key={ex.name} className="border-b border-[var(--border)]/60 hover:bg-[var(--card-subtle)] transition-colors">
                    <td className="p-3 font-bold text-[var(--foreground)]">
                      {ex.name}
                      <span className="block text-[11px] font-normal text-[var(--card-muted)]">{ex.note}</span>
                    </td>
                    <td className="p-3 text-right font-mono font-bold text-[var(--foreground)]">
                      {formatTry(p)}
                    </td>
                    <td className="p-3 text-right font-mono text-xs">
                      {diff !== null ? (
                        <span className={diff >= 0 ? 'text-[#00E699]' : 'text-[#FF3B56]'}>
                          %{diff > 0 ? '+' : ''}{diff.toFixed(2)}
                        </span>
                      ) : '—'}
                    </td>
                    <td className="p-3 text-left text-xs">
                      {isMin && <span className="px-2 py-0.5 rounded bg-[#00E699]/15 text-[#00E699] font-bold text-[11px]">En Uygun Alış</span>}
                      {isMax && <span className="px-2 py-0.5 rounded bg-[#2962FF]/15 text-[#2962FF] font-bold text-[11px]">En Yüksek Satış</span>}
                      {!isMin && !isMax && p && <span className="text-[var(--card-muted)]">Dengeli</span>}
                      {!p && <span className="text-[var(--card-muted)]">Veri bekleniyor</span>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Coin-Level Implied Makas Card */}
      <TrMakasCard />

      {/* Info Notice */}
      <div className="panel-card p-4 text-xs text-[var(--card-muted)] leading-relaxed space-y-1">
        <div className="flex items-center gap-1.5 font-bold text-[var(--foreground)]">
          <Info className="h-4 w-4 text-[#2962FF]" />
          <span>Arbitraj ve Makas Hakkında Önemli Bilgilendirme:</span>
        </div>
        <p>
          Borsalar arasındaki anlık fiyat farkları transfer süreleri, çekim komisyonları ve emir defteri derinliğine bağlı olarak değişiklik gösterebilir. Arbitraj işlemleri yapmadan önce ilgili borsanın transfer ağ durumunu ve komisyon oranlarını kontrol ediniz.
        </p>
      </div>
    </div>
  );
}
