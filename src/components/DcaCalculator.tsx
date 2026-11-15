'use client';

import React, { useState } from 'react';
import CoinSearch from './CoinSearch';
import { COINS_CLIENT_DATA as COINS } from '../lib/coins-client';
import { useTickers } from '../context/TickerContext';
import { useLiveKurTr } from '../lib/useLiveKurTr';
import { calculateDca } from '../lib/calculators';
import { formatMoney, formatUsd, formatTry, formatPercent } from '../lib/format';
import { Plus, Trash2, Sparkles, TrendingUp, Layers, CheckCircle2, DollarSign } from 'lucide-react';
import CoinIcon from './CoinIcon';

const POPULAR_DCA_COINS = [
  { symbol: 'BTC', name: 'Bitcoin', slug: 'bitcoin', key: 'BTCUSDT' },
  { symbol: 'ETH', name: 'Ethereum', slug: 'ethereum', key: 'ETHUSDT' },
  { symbol: 'SOL', name: 'Solana', slug: 'solana', key: 'SOLUSDT' },
  { symbol: 'XRP', name: 'Ripple', slug: 'ripple', key: 'XRPUSDT' },
  { symbol: 'BNB', name: 'BNB', slug: 'binancecoin', key: 'BNBUSDT' }
];

export default function DcaCalculator() {
  const [slug, setSlug] = useState('bitcoin');
  const [buys, setBuys] = useState([
    { id: 1, amount: 0.1, price: 92000 },
    { id: 2, amount: 0.15, price: 86000 },
    { id: 3, amount: 0.2, price: 81000 }
  ]);
  const [target, setTarget] = useState<number>(100000);

  const { getTicker } = useTickers();
  const { usdtTry } = useLiveKurTr();

  const coin = COINS.find((c) => c.slug === slug) || COINS[0];
  const ticker = getTicker(coin.binanceSymbol);
  const result = calculateDca(buys, target);

  const update = (id: number, key: 'amount' | 'price', n: number) => {
    setBuys((rows) => rows.map((r) => (r.id === id ? { ...r, [key]: n } : r)));
  };

  const addBuy = () => {
    const nextId = buys.length > 0 ? Math.max(...buys.map((r) => r.id)) + 1 : 1;
    const currentPrice = ticker?.price && ticker.price > 0 ? ticker.price : coin.price;
    setBuys((rows) => [...rows, { id: nextId, amount: 0.1, price: currentPrice }]);
  };

  const removeBuy = (id: number) => {
    if (buys.length <= 1) return;
    setBuys((rows) => rows.filter((b) => b.id !== id));
  };

  const handleSelectPreset = (c: typeof POPULAR_DCA_COINS[0]) => {
    setSlug(c.slug);
    const tick = getTicker(c.key);
    const currentPrice = tick?.price && tick.price > 0 ? tick.price : 100;
    setBuys([
      { id: 1, amount: 1, price: currentPrice * 1.05 },
      { id: 2, amount: 1.5, price: currentPrice },
      { id: 3, amount: 2, price: currentPrice * 0.92 }
    ]);
    setTarget(Number((currentPrice * 1.25).toFixed(currentPrice < 1 ? 4 : 2)));
  };

  const fillLivePrices = () => {
    if (!ticker?.price) return;
    setBuys((rows) => rows.map((r) => ({ ...r, price: r.price > 0 ? r.price : ticker.price })));
    if (!target || target <= 0) {
      setTarget(Number((ticker.price * 1.2).toFixed(2)));
    }
  };

  return (
    <section className="space-y-6">
      {/* 1. Canlı Coin Seçim & Fiyat Çubuğu */}
      <div className="panel-card p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CoinIcon symbol={coin.symbol} size={24} />
            <span className="font-extrabold text-sm text-[var(--foreground)]">{coin.name} ({coin.symbol})</span>
            <span className="text-xs font-mono font-bold text-[#00E699] bg-[#00E699]/15 px-2.5 py-0.5 rounded-full">
              Canlı: {formatUsd(ticker?.price ?? coin.price)}
            </span>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {POPULAR_DCA_COINS.map((c) => (
              <button
                key={c.symbol}
                type="button"
                onClick={() => handleSelectPreset(c)}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer border ${
                  slug === c.slug
                    ? 'bg-[#2962FF] text-white border-[#2962FF]'
                    : 'bg-[var(--background)] text-[var(--card-muted)] border-[var(--border)] hover:text-[var(--foreground)]'
                }`}
              >
                {c.symbol}
              </button>
            ))}
          </div>
        </div>

        <div className="max-w-md pt-1">
          <CoinSearch value={slug} onChange={setSlug} label="Farklı Bir Coin Arayın" />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* 2. Kademeli Alım Girişleri (7 Kolon) */}
        <div className="lg:col-span-7 panel-card p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-black text-sm text-[var(--foreground)] uppercase tracking-wider flex items-center gap-2">
                <Layers className="h-4 w-4 text-[#2962FF]" />
                Kademeli Alım İşlemleri (DCA Kademeleri)
              </h3>
              <p className="text-xs text-[var(--card-muted)] mt-0.5">Her alımdaki coin adedini ve gerçekleşen alış fiyatını girin.</p>
            </div>
            <button
              type="button"
              onClick={fillLivePrices}
              className="text-xs text-[#2962FF] hover:underline font-bold font-mono cursor-pointer"
            >
              Fiyatları Canlı Eşitle
            </button>
          </div>

          {/* Kademeler Listesi */}
          <div className="space-y-2.5">
            {buys.map((row, i) => {
              const rowCost = row.amount * row.price;

              return (
                <div
                  key={row.id}
                  className="grid grid-cols-1 sm:grid-cols-12 items-center gap-3 p-3.5 rounded-2xl bg-[var(--background)] border border-[var(--border)] hover:border-[#2962FF]/40 transition-all"
                >
                  <div className="sm:col-span-1 flex items-center justify-center">
                    <span className="w-7 h-7 rounded-full bg-[#2962FF]/10 text-[#2962FF] font-black text-xs flex items-center justify-center font-mono">
                      {i + 1}
                    </span>
                  </div>

                  <div className="sm:col-span-4 space-y-1">
                    <label className="text-[11px] font-bold text-[var(--card-muted)] block">
                      Alım Miktarı ({coin.symbol})
                    </label>
                    <input
                      type="number"
                      step="any"
                      min="0.00000001"
                      value={row.amount}
                      onChange={(e) => update(row.id, 'amount', Number(e.target.value))}
                      className="w-full rounded-xl border border-[var(--border)] bg-[var(--card)] px-3 py-1.5 font-mono text-xs font-bold text-[var(--foreground)] focus:outline-none focus:border-[#2962FF]"
                    />
                  </div>

                  <div className="sm:col-span-4 space-y-1">
                    <label className="text-[11px] font-bold text-[var(--card-muted)] block">
                      Alış Fiyatı (USD)
                    </label>
                    <input
                      type="number"
                      step="any"
                      min="0.00000001"
                      value={row.price}
                      onChange={(e) => update(row.id, 'price', Number(e.target.value))}
                      className="w-full rounded-xl border border-[var(--border)] bg-[var(--card)] px-3 py-1.5 font-mono text-xs font-bold text-[var(--foreground)] focus:outline-none focus:border-[#2962FF]"
                    />
                  </div>

                  <div className="sm:col-span-2 text-right">
                    <span className="text-[11px] font-bold text-[var(--card-muted)] block">Tutar</span>
                    <span className="font-mono text-xs font-black text-[var(--foreground)]">
                      {formatUsd(rowCost)}
                    </span>
                  </div>

                  <div className="sm:col-span-1 flex justify-end">
                    <button
                      type="button"
                      disabled={buys.length === 1}
                      onClick={() => removeBuy(row.id)}
                      className="p-1.5 rounded-lg text-red-400 hover:bg-red-500/10 disabled:opacity-30 cursor-pointer"
                      title="Bu kademeyi sil"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Kademe Ekle Butonu */}
          <div className="flex items-center gap-3 pt-2">
            <button
              type="button"
              onClick={addBuy}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#2962FF]/10 hover:bg-[#2962FF]/20 text-[#2962FF] font-bold text-xs transition-all cursor-pointer border border-[#2962FF]/30"
            >
              <Plus className="h-4 w-4" />
              <span>Yeni Alım Kademesi Ekle</span>
            </button>
          </div>

          {/* Hedef Satış Fiyatı */}
          <div className="pt-3 border-t border-[var(--border)] space-y-1.5">
            <label className="text-xs font-bold text-[var(--card-muted)] uppercase tracking-wider flex items-center justify-between">
              <span>Hedef Satış (Çıkış) Fiyatı ($)</span>
              <span className="font-mono text-[11px] text-[#00E699]">KÂR HEDEFİ</span>
            </label>
            <input
              type="number"
              step="any"
              min="0.00000001"
              value={target}
              onChange={(e) => setTarget(Number(e.target.value))}
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3.5 py-2.5 font-mono text-sm font-bold text-[var(--foreground)] focus:border-[#00E699] focus:outline-none"
            />
          </div>
        </div>

        {/* 3. Ağırlıklı Ortalama ve Kâr Kokpiti (5 Kolon) */}
        <div className="lg:col-span-5 flex flex-col justify-between panel-card p-5 sm:p-6 space-y-5 bg-gradient-to-b from-[var(--card)] to-[var(--card-subtle)]">
          <div className="space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--border)]">
              <h3 className="font-black text-base text-[var(--foreground)] flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-[#00E699]" />
                DCA Portföy Özeti
              </h3>
              <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-[var(--card-subtle)] text-[var(--card-muted)]">
                {buys.length} Kademe
              </span>
            </div>

            {!result ? (
              <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-500 text-xs">
                Lütfen geçerli miktarlar ve sıfırdan büyük fiyatlar giriniz.
              </div>
            ) : (
              <div className="space-y-4">
                {/* Ağırlıklı Ortalama Maliyet Kartı */}
                <div className="p-4 rounded-2xl bg-[var(--background)] border border-[#2962FF]/30 space-y-2 shadow-xs">
                  <span className="text-xs font-bold text-[var(--card-muted)] uppercase tracking-wider block">
                    Ağırlıklı Ortalama Maliyet (Başabaş)
                  </span>
                  <div className="text-3xl font-black font-mono text-[#2962FF]">
                    {formatUsd(result.average)}
                  </div>
                  <p className="text-[11px] text-[var(--card-muted)]">
                    Mevcut spot fiyatın %{(((result.average - (ticker?.price ?? coin.price)) / (ticker?.price ?? coin.price)) * 100).toFixed(1)} {result.average > (ticker?.price ?? coin.price) ? 'üstünde' : 'altında'}.
                  </p>
                </div>

                {/* Hedef Kâr / Zarar */}
                <div className="p-4 rounded-2xl bg-[var(--background)] border border-[var(--border)] space-y-2">
                  <span className="text-xs font-bold text-[var(--card-muted)] uppercase tracking-wider block">
                    Hedef Fiyattaki Net Kâr / Zarar
                  </span>
                  <div className="flex items-baseline justify-between flex-wrap gap-2">
                    <div className={`text-2xl font-black font-mono ${result.profit >= 0 ? 'text-[#00E699]' : 'text-[#FF3B56]'}`}>
                      {result.profit >= 0 ? '+' : '−'}{formatMoney(Math.abs(result.profit))}
                    </div>
                    <div className={`px-2 py-0.5 rounded-lg text-xs font-black font-mono ${result.profit >= 0 ? 'bg-[#00E699]/15 text-[#00E699]' : 'bg-[#FF3B56]/15 text-[#FF3B56]'}`}>
                      ROI: {formatPercent(result.roi)}
                    </div>
                  </div>

                  {/* TRY karşılığı */}
                  {usdtTry && (
                    <div className="text-xs text-[var(--card-muted)] pt-1 border-t border-[var(--border)]/50 flex items-center justify-between">
                      <span>TL Karşılığı:</span>
                      <strong className="font-mono text-[var(--foreground)]">
                        {result.profit < 0 ? '−' : '+'}{formatTry(Math.abs(result.profit) * usdtTry)}
                      </strong>
                    </div>
                  )}
                </div>

                {/* Detay Metrikleri */}
                <div className="space-y-2 text-xs">
                  <div className="flex items-center justify-between py-1.5 border-b border-[var(--border)]/60">
                    <span className="text-[var(--card-muted)]">Toplam Yatırılan Tutar:</span>
                    <strong className="font-mono text-[var(--foreground)]">{formatMoney(result.cost)}</strong>
                  </div>

                  <div className="flex items-center justify-between py-1.5 border-b border-[var(--border)]/60">
                    <span className="text-[var(--card-muted)]">Toplam Biriken Varlık:</span>
                    <strong className="font-mono text-[var(--foreground)]">
                      {result.quantity.toLocaleString('tr-TR', { maximumFractionDigits: 6 })} {coin.symbol}
                    </strong>
                  </div>
                </div>
              </div>
            )}
          </div>

          <p className="text-[11px] text-[var(--card-muted)] leading-relaxed border-t border-[var(--border)] pt-3">
            💡 <strong>DCA Stratejisi:</strong> Düşüşlerde kademeli alım yapmak birim maliyeti aşağı çeker; ancak sermaye yönetimini ve stop-loss disiplinini ihmal etmeyiniz.
          </p>
        </div>
      </div>
    </section>
  );
}
