'use client';

import React, { useState } from 'react';
import { calculatePnl } from '../lib/calculators';
import { useLiveKurTr } from '../lib/useLiveKurTr';
import { useTickers } from '../context/TickerContext';
import { COINS_CLIENT_DATA as COINS } from '../lib/coins-client';
import { formatUsd, formatTry, formatPercent } from '../lib/format';
import { TrendingUp, TrendingDown, DollarSign, Zap, HelpCircle, ArrowRight, Sparkles, RefreshCw, Layers } from 'lucide-react';
import CoinIcon from './CoinIcon';

const POPULAR_COINS = [
  { symbol: 'BTC', name: 'Bitcoin', key: 'BTCUSDT', defaultPrice: 91400 },
  { symbol: 'ETH', name: 'Ethereum', key: 'ETHUSDT', defaultPrice: 3180 },
  { symbol: 'SOL', name: 'Solana', key: 'SOLUSDT', defaultPrice: 218 },
  { symbol: 'XRP', name: 'Ripple', key: 'XRPUSDT', defaultPrice: 1.15 },
  { symbol: 'BNB', name: 'BNB', key: 'BNBUSDT', defaultPrice: 640 },
  { symbol: 'AVAX', name: 'Avalanche', key: 'AVAXUSDT', defaultPrice: 35 },
  { symbol: 'DOGE', name: 'Dogecoin', key: 'DOGEUSDT', defaultPrice: 0.38 }
];

export default function CryptoProfitCalculator() {
  const { getTicker } = useTickers();
  const { usdtTry } = useLiveKurTr();

  const [selectedCoin, setSelectedCoin] = useState('BTC');
  const [entry, setEntry] = useState<number>(91400);
  const [exit, setExit] = useState<number>(100000);
  const [capital, setCapital] = useState<number>(2500);
  const [leverage, setLeverage] = useState<number>(1);
  const [fee, setFee] = useState<number>(0.05);
  const [direction, setDirection] = useState<'LONG' | 'SHORT'>('LONG');

  const result = calculatePnl({ entry, exit, capital, leverage, feePercent: fee, direction });

  const handleSelectCoin = (c: typeof POPULAR_COINS[0]) => {
    setSelectedCoin(c.symbol);
    const liveTicker = getTicker(c.key);
    const price = liveTicker?.price && liveTicker.price > 0 ? liveTicker.price : c.defaultPrice;
    setEntry(price);
    // Varsayılan +%10 hedef fiyat
    setExit(Number((price * (direction === 'LONG' ? 1.10 : 0.90)).toFixed(price < 1 ? 4 : 2)));
  };

  const handleApplyTargetPercent = (pct: number) => {
    if (!entry || entry <= 0) return;
    const factor = 1 + (direction === 'LONG' ? pct : -pct) / 100;
    const nextExit = entry * factor;
    setExit(Number(nextExit.toFixed(entry < 1 ? 4 : 2)));
  };

  const isProfitable = result && result.net > 0;
  const isLoss = result && result.net < 0;

  return (
    <section className="space-y-6">
      {/* 1. Coin Hızlı Seçim Şeridi (Live Price Pull) */}
      <div className="panel-card p-4 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-[var(--card-muted)] uppercase tracking-wider flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-[#2962FF]" />
            Canlı Fiyatı Girişe Doldur:
          </span>
          <span className="text-[11px] font-mono text-[var(--card-muted)]">
            Binance Canlı WebSocket Beslemesi
          </span>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {POPULAR_COINS.map((c) => {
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
        {/* 2. Girdi Parametreleri Paneli (7 Kolon) */}
        <div className="lg:col-span-7 panel-card p-5 sm:p-6 space-y-5">
          {/* Pozisyon Yönü: Long / Short Switcher */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[var(--card-muted)] uppercase tracking-wider">İşlem Yönü</label>
            <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[var(--background)] border border-[var(--border)]">
              <button
                type="button"
                onClick={() => {
                  setDirection('LONG');
                  if (exit < entry) setExit(Number((entry * 1.1).toFixed(2)));
                }}
                className={`flex items-center justify-center gap-2 py-2.5 rounded-lg text-xs font-extrabold transition-all cursor-pointer ${
                  direction === 'LONG'
                    ? 'bg-[#00E699] text-black shadow-md'
                    : 'text-[var(--card-muted)] hover:text-[var(--foreground)]'
                }`}
              >
                <TrendingUp className="h-4 w-4" />
                <span>LONG / Alış (Yükseliş)</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setDirection('SHORT');
                  if (exit > entry) setExit(Number((entry * 0.9).toFixed(2)));
                }}
                className={`flex items-center justify-center gap-2 py-2.5 rounded-lg text-xs font-extrabold transition-all cursor-pointer ${
                  direction === 'SHORT'
                    ? 'bg-[#FF3B56] text-white shadow-md'
                    : 'text-[var(--card-muted)] hover:text-[var(--foreground)]'
                }`}
              >
                <TrendingDown className="h-4 w-4" />
                <span>SHORT / Satış (Düşüş)</span>
              </button>
            </div>
          </div>

          {/* Fiyatlar ve Sermaye Input Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Giriş Fiyatı */}
            <div className="space-y-1">
              <label className="text-xs font-bold text-[var(--card-muted)] flex items-center justify-between">
                <span>Alış (Giriş) Fiyatı ($)</span>
                <span className="font-mono text-[11px] text-[#2962FF]">USD</span>
              </label>
              <div className="relative">
                <input
                  type="number"
                  step="any"
                  min="0.00000001"
                  value={entry}
                  onChange={(e) => setEntry(Number(e.target.value))}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3.5 py-2.5 font-mono text-sm font-bold text-[var(--foreground)] focus:border-[#2962FF] focus:outline-none"
                />
              </div>
            </div>

            {/* Hedef Çıkış Fiyatı */}
            <div className="space-y-1">
              <label className="text-xs font-bold text-[var(--card-muted)] flex items-center justify-between">
                <span>Hedef Çıkış Fiyatı ($)</span>
                <span className="font-mono text-[11px] text-[#00E699]">HEDEF</span>
              </label>
              <div className="relative">
                <input
                  type="number"
                  step="any"
                  min="0.00000001"
                  value={exit}
                  onChange={(e) => setExit(Number(e.target.value))}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3.5 py-2.5 font-mono text-sm font-bold text-[var(--foreground)] focus:border-[#00E699] focus:outline-none"
                />
              </div>
            </div>

            {/* Yatırılan Sermaye */}
            <div className="space-y-1">
              <label className="text-xs font-bold text-[var(--card-muted)] flex items-center justify-between">
                <span>Yatırılan Teminat / Sermaye ($)</span>
                <span className="font-mono text-[11px] text-[var(--card-muted)]">Ana Para</span>
              </label>
              <input
                type="number"
                step="any"
                min="1"
                value={capital}
                onChange={(e) => setCapital(Number(e.target.value))}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3.5 py-2.5 font-mono text-sm font-bold text-[var(--foreground)] focus:border-[#2962FF] focus:outline-none"
              />
            </div>

            {/* Komisyon Oranı */}
            <div className="space-y-1">
              <label className="text-xs font-bold text-[var(--card-muted)] flex items-center justify-between">
                <span>Borsa Komisyonu (%)</span>
                <span className="font-mono text-[11px] text-[var(--card-muted)]">Taker Varsayılan</span>
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                max="5"
                value={fee}
                onChange={(e) => setFee(Number(e.target.value))}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3.5 py-2.5 font-mono text-sm font-bold text-[var(--foreground)] focus:border-[#2962FF] focus:outline-none"
              />
            </div>
          </div>

          {/* Hızlı Hedef Fiyat Kısayolları */}
          <div className="space-y-1.5 pt-1">
            <span className="text-[11px] font-bold text-[var(--card-muted)] uppercase tracking-wider">Hızlı Hedef Seçiciler:</span>
            <div className="flex flex-wrap gap-1.5">
              {[5, 10, 20, 50, 100, 200].map((pct) => (
                <button
                  key={pct}
                  type="button"
                  onClick={() => handleApplyTargetPercent(pct)}
                  className="px-2.5 py-1 rounded-lg text-xs font-mono font-bold bg-[var(--card-subtle)] hover:bg-[var(--border)] text-[var(--foreground)] border border-[var(--border)] transition-all cursor-pointer"
                >
                  {direction === 'LONG' ? '+' : '-'}{pct}%
                </button>
              ))}
            </div>
          </div>

          {/* Kaldıraç Seçici (Pills & Slider) */}
          <div className="space-y-2 pt-2 border-t border-[var(--border)]">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-[var(--card-muted)] uppercase tracking-wider">Kaldıraç Katsayısı:</span>
              <span className="font-mono font-black text-sm text-[#2962FF]">{leverage}x {leverage === 1 ? '(Spot)' : '(Vadeli)'}</span>
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {[1, 2, 5, 10, 20, 50, 100].map((lev) => (
                <button
                  key={lev}
                  type="button"
                  onClick={() => setLeverage(lev)}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer border ${
                    leverage === lev
                      ? 'bg-[#2962FF] text-white border-[#2962FF] shadow-xs'
                      : 'bg-[var(--background)] text-[var(--card-muted)] border-[var(--border)] hover:text-[var(--foreground)]'
                  }`}
                >
                  {lev}x
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* 3. Sonuç ve Simülasyon Kokpiti (5 Kolon) */}
        <div className="lg:col-span-5 flex flex-col justify-between panel-card p-5 sm:p-6 space-y-5 bg-gradient-to-b from-[var(--card)] to-[var(--card-subtle)]">
          <div className="space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--border)]">
              <h3 className="font-black text-base text-[var(--foreground)] flex items-center gap-2">
                <Zap className="h-4 w-4 text-[#00E699]" />
                Simülasyon Sonucu
              </h3>
              <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-[var(--card-subtle)] text-[var(--card-muted)]">
                Net Tutar
              </span>
            </div>

            {!result ? (
              <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-500 text-xs font-medium">
                Lütfen geçerli pozitif sayılar giriniz. Kaldıraç 1–100, komisyon %0–10 arasında olmalıdır.
              </div>
            ) : result.exhausted ? (
              <div className="p-4 rounded-xl bg-red-500/15 border border-red-500/40 text-red-400 space-y-2">
                <div className="font-extrabold text-sm flex items-center gap-1.5">
                  <TrendingDown className="h-4 w-4" />
                  ⚠️ Teminat Tükendi (Likidasyon)
                </div>
                <p className="text-xs leading-relaxed">
                  Bu fiyat hareketi yatırılan teminatı tamamen siler. Pozisyonunuz hedefe ulaşamadan borsa tarafından tasfiye edilecektir.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Büyük Net Kâr / Zarar Göstergesi */}
                <div className="p-4 rounded-2xl bg-[var(--background)] border border-[var(--border)] space-y-2">
                  <span className="text-xs font-bold text-[var(--card-muted)] uppercase tracking-wider">
                    Tahmini Net Kâr / Zarar
                  </span>
                  <div className="flex items-baseline justify-between flex-wrap gap-2">
                    <div className={`text-3xl font-black font-mono ${isProfitable ? 'text-[#00E699]' : isLoss ? 'text-[#FF3B56]' : 'text-[var(--foreground)]'}`}>
                      {result.net >= 0 ? '+' : '−'}{formatUsd(Math.abs(result.net))}
                    </div>
                    <div className={`px-2.5 py-1 rounded-xl text-xs font-black font-mono ${isProfitable ? 'bg-[#00E699]/15 text-[#00E699]' : isLoss ? 'bg-[#FF3B56]/15 text-[#FF3B56]' : 'bg-slate-700/20 text-slate-400'}`}>
                      ROI: {formatPercent(result.roi)}
                    </div>
                  </div>

                  {/* Türk Lirası Karşılığı */}
                  <div className="text-xs text-[var(--card-muted)] pt-1 border-t border-[var(--border)]/50 flex items-center justify-between">
                    <span>Türk Lirası Karşılığı:</span>
                    <strong className="font-mono text-[var(--foreground)]">
                      {usdtTry ? `${result.net < 0 ? '−' : '+'}${formatTry(Math.abs(result.net) * usdtTry)}` : '—'}
                    </strong>
                  </div>
                </div>

                {/* Ayrıntı Metrikleri Listesi */}
                <div className="space-y-2 text-xs">
                  <div className="flex items-center justify-between py-1.5 border-b border-[var(--border)]/60">
                    <span className="text-[var(--card-muted)]">Toplam Pozisyon Hacmi:</span>
                    <strong className="font-mono text-[var(--foreground)]">{formatUsd(result.notional)} ({leverage}x)</strong>
                  </div>

                  <div className="flex items-center justify-between py-1.5 border-b border-[var(--border)]/60">
                    <span className="text-[var(--card-muted)]">Alınan Varlık Miktarı:</span>
                    <strong className="font-mono text-[var(--foreground)]">{result.quantity.toLocaleString('tr-TR', { maximumFractionDigits: 6 })} {selectedCoin}</strong>
                  </div>

                  <div className="flex items-center justify-between py-1.5 border-b border-[var(--border)]/60">
                    <span className="text-[var(--card-muted)]">Toplam Borsa Komisyonu:</span>
                    <span className="font-mono text-amber-400 font-bold">−{formatUsd(result.fees)}</span>
                  </div>

                  <div className="flex items-center justify-between py-1.5">
                    <span className="text-[var(--card-muted)]">İşlem Sonu Toplam Bakiye:</span>
                    <strong className="font-mono text-[var(--foreground)]">{formatUsd(result.balance)}</strong>
                  </div>
                </div>
              </div>
            )}
          </div>

          <p className="text-[11px] text-[var(--card-muted)] leading-relaxed border-t border-[var(--border)] pt-3">
            💡 <strong>Bilgilendirme:</strong> Giriş ve çıkış komisyonları borsa emir defteri taker oranlarına göre düşülmüştür. Finansman (fonlama) ücreti pozisyonun açık kalma süresine göre değişebilir.
          </p>
        </div>
      </div>
    </section>
  );
}
