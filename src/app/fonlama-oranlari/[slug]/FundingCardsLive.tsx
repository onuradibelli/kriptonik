'use client';

import React, { useEffect, useState } from 'react';

/** Canlı fonlama kartları — Binance/Bybit/OKX gerçek API (sentetik veri yok) */
export default function FundingCardsLive({ binanceSymbol }: { binanceSymbol: string }) {
  const [rates, setRates] = useState<{ binance: number | null; bybit: number | null; okx: number | null } | null>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const res = await fetch(`/api/derivatives?symbols=${encodeURIComponent(binanceSymbol)}`);
        if (!res.ok) return;
        const json = await res.json();
        const d = json && json.items ? json.items[String(binanceSymbol).toUpperCase()] : null;
        if (d && active) {
          setRates({
            binance: d.funding?.binance ?? null,
            bybit: d.funding?.bybit ?? null,
            okx: d.funding?.okx ?? null,
          });
        }
      } catch { /* sessiz */ }
    };
    load();
    const t = setInterval(load, 60000);
    return () => { active = false; clearInterval(t); };
  }, [binanceSymbol]);

  const cells: Array<[string, number | null]> = [
    ['Binance Futures', rates?.binance ?? null],
    ['Bybit Linear', rates?.bybit ?? null],
    ['OKX Swap', rates?.okx ?? null],
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
      {cells.map(([label, v]) => (
        <div key={label} className="panel-card p-4 space-y-1">
          <div className="text-xs text-[var(--card-muted)] font-mono">{label}</div>
          {v === null ? (
            <div className="text-xl font-mono font-bold text-[var(--card-muted)]">—</div>
          ) : (
            <div className={`text-xl font-mono font-bold ${v >= 0 ? 'text-[#00C087]' : 'text-[#F6465D]'}`}>
              {v >= 0 ? '+' : ''}{(v * 100).toFixed(4)}%
            </div>
          )}
          <div className="text-[12px] text-[var(--card-muted)]">Periyot: 8 Saatlik · Canlı</div>
        </div>
      ))}
    </div>
  );
}
