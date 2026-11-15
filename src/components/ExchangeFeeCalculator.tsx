'use client';

import React, { useState } from 'react';
import { calculateRoundTrip } from '../lib/calculators';
import { formatMoney, formatPercent, formatTry } from '../lib/format';
import { ArrowRightLeft, DollarSign, Percent, ShieldCheck, Check, Sparkles, Building2 } from 'lucide-react';

interface ExchangePreset {
  name: string;
  makerFee: number;
  takerFee: number;
  defaultFee: number;
  note: string;
}

const EXCHANGE_PRESETS: ExchangePreset[] = [
  { name: 'Binance TR', makerFee: 0.08, takerFee: 0.08, defaultFee: 0.08, note: 'Standart spot komisyon oranı' },
  { name: 'BtcTürk Kripto', makerFee: 0.09, takerFee: 0.15, defaultFee: 0.15, note: 'Piyasa alıcı (taker) kademesi' },
  { name: 'Paribu', makerFee: 0.15, takerFee: 0.25, defaultFee: 0.25, note: 'Standart TRY işlem tarifesi' },
  { name: 'Binance Vadeli', makerFee: 0.02, takerFee: 0.05, defaultFee: 0.05, note: 'USDT Vadeli (Futures) taker' },
  { name: 'Bybit Vadeli', makerFee: 0.02, takerFee: 0.055, defaultFee: 0.055, note: 'USDT Vadeli taker oranı' }
];

export default function ExchangeFeeCalculator() {
  const [currency, setCurrency] = useState<'USD' | 'TRY'>('TRY');
  const [capital, setCapital] = useState<number>(50000);
  const [buy, setBuy] = useState<number>(100);
  const [sell, setSell] = useState<number>(115);

  const [presetA, setPresetA] = useState<string>('Binance TR');
  const [feeA, setFeeA] = useState<number>(0.08);

  const [presetB, setPresetB] = useState<string>('Paribu');
  const [feeB, setFeeB] = useState<number>(0.25);

  const handleSelectPresetA = (name: string) => {
    setPresetA(name);
    const found = EXCHANGE_PRESETS.find((p) => p.name === name);
    if (found) setFeeA(found.defaultFee);
  };

  const handleSelectPresetB = (name: string) => {
    setPresetB(name);
    const found = EXCHANGE_PRESETS.find((p) => p.name === name);
    if (found) setFeeB(found.defaultFee);
  };

  const rows = [
    { name: presetA, fee: feeA, result: calculateRoundTrip(capital, buy, sell, feeA, feeA) },
    { name: presetB, fee: feeB, result: calculateRoundTrip(capital, buy, sell, feeB, feeB) }
  ];

  const valid = rows.every((r) => r.result !== null);

  // Komisyon farkı hesaplama
  const feeDifference = valid
    ? Math.abs((rows[0].result!.buyFee + rows[0].result!.sellFee) - (rows[1].result!.buyFee + rows[1].result!.sellFee))
    : 0;

  const cheaperIndex = valid
    ? (rows[0].result!.buyFee + rows[0].result!.sellFee) < (rows[1].result!.buyFee + rows[1].result!.sellFee)
      ? 0
      : 1
    : 0;

  return (
    <section className="space-y-6">
      {/* 1. Üst Kontrol & Para Birimi */}
      <div className="panel-card p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Building2 className="h-5 w-5 text-[#2962FF]" />
          <div>
            <h3 className="font-extrabold text-sm text-[var(--foreground)]">Borsa Komisyon & Kâr Kıyaslama</h3>
            <p className="text-xs text-[var(--card-muted)]">Aynı işlem için iki borsa komisyon tarifesinin kâra olan net etkisini ölçün.</p>
          </div>
        </div>

        <div className="inline-flex p-1 rounded-xl bg-[var(--card-subtle)] border border-[var(--border)]">
          <button
            type="button"
            onClick={() => setCurrency('TRY')}
            className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              currency === 'TRY' ? 'bg-[#2962FF] text-white shadow-xs' : 'text-[var(--card-muted)] hover:text-[var(--foreground)]'
            }`}
          >
            Türk Lirası (₺ TRY)
          </button>
          <button
            type="button"
            onClick={() => setCurrency('USD')}
            className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              currency === 'USD' ? 'bg-[#2962FF] text-white shadow-xs' : 'text-[var(--card-muted)] hover:text-[var(--foreground)]'
            }`}
          >
            Dolar ($ USD)
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* 2. Girdiler (7 Kolon) */}
        <div className="lg:col-span-7 panel-card p-5 sm:p-6 space-y-5">
          {/* İşlem Tutarı & Fiyatlar */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-bold text-[var(--card-muted)] block">İşlem Sermayesi ({currency})</label>
              <input
                type="number"
                step="any"
                min="1"
                value={capital}
                onChange={(e) => setCapital(Number(e.target.value))}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 py-2 font-mono text-xs font-bold text-[var(--foreground)] focus:border-[#2962FF] focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-[var(--card-muted)] block">Alış Fiyatı ({currency})</label>
              <input
                type="number"
                step="any"
                min="0.00000001"
                value={buy}
                onChange={(e) => setBuy(Number(e.target.value))}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 py-2 font-mono text-xs font-bold text-[var(--foreground)] focus:border-[#2962FF] focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-[var(--card-muted)] block">Satış Fiyatı ({currency})</label>
              <input
                type="number"
                step="any"
                min="0.00000001"
                value={sell}
                onChange={(e) => setSell(Number(e.target.value))}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 py-2 font-mono text-xs font-bold text-[var(--foreground)] focus:border-[#00E699] focus:outline-none"
              />
            </div>
          </div>

          {/* Profil A ve Profil B Seçimi */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[var(--border)]">
            {/* Profil A */}
            <div className="p-4 rounded-2xl bg-[var(--background)] border border-[var(--border)] space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#2962FF] uppercase tracking-wider">1. Borsa / Tarife</span>
                <span className="font-mono text-xs font-bold">%{feeA}</span>
              </div>

              <select
                value={presetA}
                onChange={(e) => handleSelectPresetA(e.target.value)}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--card)] px-3 py-2 text-xs font-bold text-[var(--foreground)] focus:outline-none"
              >
                {EXCHANGE_PRESETS.map((p) => (
                  <option key={p.name} value={p.name}>{p.name} (%{p.defaultFee})</option>
                ))}
              </select>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-[var(--card-muted)]">Özel Komisyon Oranı (%)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  max="5"
                  value={feeA}
                  onChange={(e) => setFeeA(Number(e.target.value))}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--card)] px-3 py-1.5 font-mono text-xs font-bold text-[var(--foreground)] focus:outline-none"
                />
              </div>
            </div>

            {/* Profil B */}
            <div className="p-4 rounded-2xl bg-[var(--background)] border border-[var(--border)] space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#FF8A00] uppercase tracking-wider">2. Borsa / Tarife</span>
                <span className="font-mono text-xs font-bold">%{feeB}</span>
              </div>

              <select
                value={presetB}
                onChange={(e) => handleSelectPresetB(e.target.value)}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--card)] px-3 py-2 text-xs font-bold text-[var(--foreground)] focus:outline-none"
              >
                {EXCHANGE_PRESETS.map((p) => (
                  <option key={p.name} value={p.name}>{p.name} (%{p.defaultFee})</option>
                ))}
              </select>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-[var(--card-muted)]">Özel Komisyon Oranı (%)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  max="5"
                  value={feeB}
                  onChange={(e) => setFeeB(Number(e.target.value))}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--card)] px-3 py-1.5 font-mono text-xs font-bold text-[var(--foreground)] focus:outline-none"
                />
              </div>
            </div>
          </div>
        </div>

        {/* 3. Kıyaslama Tablosu ve Tasarruf Kokpiti (5 Kolon) */}
        <div className="lg:col-span-5 flex flex-col justify-between panel-card p-5 sm:p-6 space-y-5 bg-gradient-to-b from-[var(--card)] to-[var(--card-subtle)]">
          <div className="space-y-4">
            <h3 className="font-black text-base text-[var(--foreground)] flex items-center gap-2 pb-3 border-b border-[var(--border)]">
              <Sparkles className="h-4 w-4 text-[#00E699]" />
              Net Kazanç Kıyaslaması
            </h3>

            {!valid ? (
              <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-500 text-xs">
                Lütfen geçerli pozitif tutarlar ve oranlar giriniz.
              </div>
            ) : (
              <div className="space-y-4">
                {/* Tasarruf Vurgu Kartı */}
                <div className="p-4 rounded-2xl bg-[var(--background)] border border-[#00E699]/30 space-y-2">
                  <div className="flex items-center justify-between text-xs text-[var(--card-muted)]">
                    <span className="font-bold uppercase tracking-wider">Komisyon Tasarrufu</span>
                    <span className="px-2 py-0.5 rounded bg-[#00E699]/15 text-[#00E699] font-mono text-[11px] font-bold">
                      {rows[cheaperIndex].name} Daha Avantajlı
                    </span>
                  </div>

                  <div className="text-2xl font-black font-mono text-[#00E699]">
                    +{formatMoney(feeDifference, currency)}
                  </div>

                  <p className="text-[11px] text-[var(--card-muted)]">
                    Bu işlemde {rows[1 - cheaperIndex].name} yerine {rows[cheaperIndex].name} tercih edildiğinde cebinizde kalan net fark.
                  </p>
                </div>

                {/* Kıyaslama Listesi */}
                <div className="space-y-2.5 text-xs">
                  {rows.map((r, i) => {
                    const totalFees = r.result!.buyFee + r.result!.sellFee;

                    return (
                      <div
                        key={r.name}
                        className={`p-3 rounded-xl border ${
                          i === cheaperIndex
                            ? 'border-[#00E699]/40 bg-[#00E699]/5'
                            : 'border-[var(--border)] bg-[var(--background)]'
                        } space-y-1.5`}
                      >
                        <div className="flex items-center justify-between font-bold">
                          <span className="text-[var(--foreground)]">{r.name} (%{r.fee})</span>
                          <span className={`font-mono ${r.result!.profit >= 0 ? 'text-[#00E699]' : 'text-[#FF3B56]'}`}>
                            Net: {formatMoney(r.result!.profit, currency)} ({formatPercent(r.result!.roi)})
                          </span>
                        </div>

                        <div className="flex items-center justify-between text-[11px] text-[var(--card-muted)]">
                          <span>Toplam Komisyon: <strong>{formatMoney(totalFees, currency)}</strong></span>
                          <span>Geri Dönen: <strong>{formatMoney(r.result!.proceeds, currency)}</strong></span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <p className="text-[11px] text-[var(--card-muted)] leading-relaxed border-t border-[var(--border)] pt-3">
            💡 <strong>Not:</strong> Borsa hacim kademeleri (VIP seviyeleri), borsa token indirimleri (BNB vb.) ve transfer masrafları nihai kârı etkileyebilir.
          </p>
        </div>
      </div>
    </section>
  );
}
