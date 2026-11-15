'use client';

import React, { useState } from 'react';
import { calculatePnl, isolatedLiquidation } from '../lib/calculators';
import { useTickers } from '../context/TickerContext';
import { formatUsd, formatMoney, formatPercent } from '../lib/format';
import { Zap, AlertTriangle, ShieldCheck, TrendingUp, TrendingDown, Sparkles, HelpCircle } from 'lucide-react';
import CoinIcon from './CoinIcon';

const PRESET_COINS = [
  { symbol: 'BTC', name: 'Bitcoin', key: 'BTCUSDT', defaultPrice: 91400 },
  { symbol: 'ETH', name: 'Ethereum', key: 'ETHUSDT', defaultPrice: 3180 },
  { symbol: 'SOL', name: 'Solana', key: 'SOLUSDT', defaultPrice: 218 },
  { symbol: 'XRP', name: 'Ripple', key: 'XRPUSDT', defaultPrice: 1.15 },
  { symbol: 'BNB', name: 'BNB', key: 'BNBUSDT', defaultPrice: 640 }
];

export default function LeverageCalculator() {
  const { getTicker } = useTickers();

  const [selectedCoin, setSelectedCoin] = useState('BTC');
  const [entry, setEntry] = useState<number>(91400);
  const [exit, setExit] = useState<number>(98000);
  const [margin, setMargin] = useState<number>(1000);
  const [leverage, setLeverage] = useState<number>(10);
  const [maintenance, setMaintenance] = useState<number>(0.5);
  const [direction, setDirection] = useState<'LONG' | 'SHORT'>('LONG');

  const handleSelectCoin = (c: typeof PRESET_COINS[0]) => {
    setSelectedCoin(c.symbol);
    const ticker = getTicker(c.key);
    const price = ticker?.price && ticker.price > 0 ? ticker.price : c.defaultPrice;
    setEntry(price);
    setExit(Number((price * (direction === 'LONG' ? 1.08 : 0.92)).toFixed(price < 1 ? 4 : 2)));
  };

  const result = calculatePnl({ entry, exit, capital: margin, leverage, feePercent: 0.05, direction });
  const liq = isolatedLiquidation(entry, leverage, direction, maintenance / 100);

  const valid = result !== null && liq !== null;
  const crossed = valid && (direction === 'LONG' ? exit <= liq : exit >= liq);

  // Likidasyona uzaklık yüzdesi
  const liqDistancePct = liq ? Math.abs((entry - liq) / entry) * 100 : null;

  // Risk derecelendirmesi
  const riskLevel = leverage >= 50 ? 'AŞIRI YÜKSEK' : leverage >= 20 ? 'YÜKSEK' : leverage >= 10 ? 'ORTA' : 'DÜŞÜK';
  const riskColor = leverage >= 50 ? 'text-[#FF3B56] bg-[#FF3B56]/15' : leverage >= 20 ? 'text-[#FF8A00] bg-[#FF8A00]/15' : leverage >= 10 ? 'text-amber-400 bg-amber-400/15' : 'text-[#00E699] bg-[#00E699]/15';

  return (
    <section className="space-y-6">
      {/* 1. Canlı Coin Hızlı Seçici */}
      <div className="panel-card p-4 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-[var(--card-muted)] uppercase tracking-wider flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-[#2962FF]" />
            Vadeli Piyasa Giriş Fiyatını Doldur:
          </span>
          <span className="text-[11px] font-mono text-[var(--card-muted)]">
            Canlı Binance Vadeli Tahtası
          </span>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {PRESET_COINS.map((c) => {
            const ticker = getTicker(c.key);
            const price = ticker?.price ?? c.defaultPrice;
            const isSelected = selectedCoin === c.symbol;

            return (
              <button
                key={c.symbol}
                type="button"
                onClick={() => handleSelectCoin(c)}
                className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap border shrink-0 ${
                  isSelected
                    ? 'border-[#2962FF] bg-[#2962FF]/15 text-[var(--foreground)] shadow-xs'
                    : 'border-[var(--border)] bg-[var(--background)] text-[var(--card-muted)] hover:text-[var(--foreground)] hover:border-[#2962FF]/40'
                }`}
              >
                <CoinIcon symbol={c.symbol} size={18} />
                <span>{c.symbol}</span>
                <span className="font-mono text-[11px] text-[var(--foreground)] font-extrabold">
                  {formatUsd(price)}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* 2. Parametre Girişi (7 Kolon) */}
        <div className="lg:col-span-7 panel-card p-5 sm:p-6 space-y-5">
          {/* Pozisyon Yönü */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[var(--card-muted)] uppercase tracking-wider">Pozisyon Yönü</label>
            <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[var(--background)] border border-[var(--border)]">
              <button
                type="button"
                onClick={() => {
                  setDirection('LONG');
                  if (exit < entry) setExit(Number((entry * 1.08).toFixed(2)));
                }}
                className={`flex items-center justify-center gap-2 py-2.5 rounded-lg text-xs font-extrabold transition-all cursor-pointer ${
                  direction === 'LONG'
                    ? 'bg-[#00E699] text-black shadow-md'
                    : 'text-[var(--card-muted)] hover:text-[var(--foreground)]'
                }`}
              >
                <TrendingUp className="h-4 w-4" />
                <span>LONG (Yükseliş Beklentisi)</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setDirection('SHORT');
                  if (exit > entry) setExit(Number((entry * 0.92).toFixed(2)));
                }}
                className={`flex items-center justify-center gap-2 py-2.5 rounded-lg text-xs font-extrabold transition-all cursor-pointer ${
                  direction === 'SHORT'
                    ? 'bg-[#FF3B56] text-white shadow-md'
                    : 'text-[var(--card-muted)] hover:text-[var(--foreground)]'
                }`}
              >
                <TrendingDown className="h-4 w-4" />
                <span>SHORT (Düşüş Beklentisi)</span>
              </button>
            </div>
          </div>

          {/* Inputlar */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-bold text-[var(--card-muted)] flex items-center justify-between">
                <span>Giriş Fiyatı ($)</span>
                <span className="font-mono text-[11px] text-[#2962FF]">GİRİŞ</span>
              </label>
              <input
                type="number"
                step="any"
                min="0.00000001"
                value={entry}
                onChange={(e) => setEntry(Number(e.target.value))}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3.5 py-2.5 font-mono text-sm font-bold text-[var(--foreground)] focus:border-[#2962FF] focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-[var(--card-muted)] flex items-center justify-between">
                <span>Hedef Çıkış Fiyatı ($)</span>
                <span className="font-mono text-[11px] text-[#00E699]">KÂR HEDEFİ</span>
              </label>
              <input
                type="number"
                step="any"
                min="0.00000001"
                value={exit}
                onChange={(e) => setExit(Number(e.target.value))}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3.5 py-2.5 font-mono text-sm font-bold text-[var(--foreground)] focus:border-[#00E699] focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-[var(--card-muted)] flex items-center justify-between">
                <span>İzole Teminat ($)</span>
                <span className="font-mono text-[11px] text-[var(--card-muted)]">Margin</span>
              </label>
              <input
                type="number"
                step="any"
                min="1"
                value={margin}
                onChange={(e) => setMargin(Number(e.target.value))}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3.5 py-2.5 font-mono text-sm font-bold text-[var(--foreground)] focus:border-[#2962FF] focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-[var(--card-muted)] flex items-center justify-between">
                <span>Bakım Marjı (MMR %)</span>
                <span className="font-mono text-[11px] text-[var(--card-muted)]">Standart: %0.5</span>
              </label>
              <input
                type="number"
                step="0.1"
                min="0"
                max="90"
                value={maintenance}
                onChange={(e) => setMaintenance(Number(e.target.value))}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3.5 py-2.5 font-mono text-sm font-bold text-[var(--foreground)] focus:border-[#2962FF] focus:outline-none"
              />
            </div>
          </div>

          {/* Kaldıraç Butonları */}
          <div className="space-y-2 pt-2 border-t border-[var(--border)]">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-[var(--card-muted)] uppercase tracking-wider">Kaldıraç:</span>
              <span className="font-mono font-black text-sm text-[#FF8A00]">{leverage}x Kaldıraç</span>
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {[2, 5, 10, 20, 25, 50, 75, 100].map((lev) => (
                <button
                  key={lev}
                  type="button"
                  onClick={() => setLeverage(lev)}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer border ${
                    leverage === lev
                      ? 'bg-[#FF8A00] text-black border-[#FF8A00] shadow-xs'
                      : 'bg-[var(--background)] text-[var(--card-muted)] border-[var(--border)] hover:text-[var(--foreground)]'
                  }`}
                >
                  {lev}x
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* 3. Likidasyon Radarı ve Sonuç Paneli (5 Kolon) */}
        <div className="lg:col-span-5 flex flex-col justify-between panel-card p-5 sm:p-6 space-y-5 bg-gradient-to-b from-[var(--card)] to-[var(--card-subtle)]">
          <div className="space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--border)]">
              <h3 className="font-black text-base text-[var(--foreground)] flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-[#FF3B56]" />
                Likidasyon & Risk Analizi
              </h3>
              <span className={`text-[11px] font-black font-mono px-2 py-0.5 rounded-md ${riskColor}`}>
                {riskLevel} RİSK
              </span>
            </div>

            {!valid ? (
              <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-500 text-xs">
                Fiyat ve teminat pozitif, kaldıraç 1–100 olmalıdır.
              </div>
            ) : (
              <div className="space-y-4">
                {/* Likidasyon Fiyatı Büyük Kartı */}
                <div className="p-4 rounded-2xl bg-[var(--background)] border border-[#FF3B56]/30 shadow-[0_0_15px_rgba(255,59,86,0.08)] space-y-2">
                  <div className="flex items-center justify-between text-xs text-[var(--card-muted)]">
                    <span className="font-bold uppercase tracking-wider">Tahmini Likidasyon Fiyatı</span>
                    <span className="font-mono text-[11px] text-[#FF3B56] font-bold">ZORUNLU TASFİYE</span>
                  </div>

                  <div className="text-3xl font-black font-mono text-[#FF3B56]">
                    {formatMoney(liq)}
                  </div>

                  {/* Likidasyona Uzaklık Barı */}
                  <div className="space-y-1.5 pt-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[var(--card-muted)]">Giriş Fiyatına Uzaklık:</span>
                      <strong className="font-mono text-amber-400">%{liqDistancePct?.toFixed(2)}</strong>
                    </div>

                    <div className="h-2 w-full rounded-full bg-[var(--border)] overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-[#00E699] via-amber-400 to-[#FF3B56]"
                        style={{ width: `${Math.min(100, Math.max(5, (liqDistancePct ?? 10) * 2))}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Hedef Kâr & Sonuç */}
                {crossed ? (
                  <div className="p-3.5 rounded-xl bg-red-500/15 border border-red-500/40 text-red-400 text-xs leading-relaxed space-y-1">
                    <strong className="block font-bold">⚠️ Hedef Fiyat Likidasyonun Ötesinde!</strong>
                    <span>Piyasa hedefinize ulaşmadan önce likidasyon seviyesini tetikleyecektir. Pozisyon o fiyata kadar açık kalamaz.</span>
                  </div>
                ) : (
                  <div className="p-3.5 rounded-xl bg-[var(--background)] border border-[var(--border)] space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-[var(--card-muted)]">Hedef Kâr / Zarar:</span>
                      <strong className={`font-mono text-sm font-bold ${result.net >= 0 ? 'text-[#00E699]' : 'text-[#FF3B56]'}`}>
                        {result.net >= 0 ? '+' : '−'}{formatUsd(Math.abs(result.net))}
                      </strong>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-[var(--card-muted)]">Teminat Getirisi (ROI):</span>
                      <strong className="font-mono text-[#00E699] font-bold">
                        {formatPercent(result.roi)}
                      </strong>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-[var(--card-muted)]">Toplam Pozisyon Büyüklüğü:</span>
                      <strong className="font-mono text-[var(--foreground)]">
                        {formatUsd(result.notional)}
                      </strong>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          <p className="text-[11px] text-[var(--card-muted)] leading-relaxed border-t border-[var(--border)] pt-3">
            ⚠️ <strong>Uyarı:</strong> Bu hesaplama doğrusal USDT marjinli izole pozisyonlar için teorik matematiksel eşiktir. Borsa kademe marjları, finansman (fonlama) ücreti ve likidasyon komisyonu gerçek fiyatı etkileyebilir.
          </p>
        </div>
      </div>
    </section>
  );
}
