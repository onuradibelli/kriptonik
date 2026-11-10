'use client';

import React, { useEffect, useState } from 'react';

/** Canlı OI + fonlama kartları — gerçek borsa API'leri (sentetik veri yok) */
export default function OpenInterestLive({ binanceSymbol, coinSymbol, volume24hUsd }: { binanceSymbol: string; coinSymbol: string; volume24hUsd: number }) {
  const [live, setLive] = useState<{ oi: number | null; funding: number | null } | null>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const res = await fetch(`/api/derivatives?symbols=${encodeURIComponent(binanceSymbol)}`);
        if (!res.ok) return;
        const json = await res.json();
        const d = json && json.items ? json.items[String(binanceSymbol).toUpperCase()] : null;
        if (d && active) {
          setLive({
            oi: d.openInterestUsd ?? null,
            funding: d.funding?.binance ?? null,
          });
        }
      } catch { /* sessiz */ }
    };
    load();
    const t = setInterval(load, 60000);
    return () => { active = false; clearInterval(t); };
  }, [binanceSymbol]);

  const fmtB = (v: number) => `$${(v / 1_000_000_000).toFixed(2)}B`;
  const fmtM = (v: number) => `$${(v / 1_000_000).toFixed(1)}M`;
  const fmtVol = volume24hUsd >= 1_000_000_000 ? fmtB(volume24hUsd) : fmtM(volume24hUsd);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <div className="panel-card p-4 space-y-1">
        <div className="text-xs text-[var(--card-muted)]">Toplam Açık Pozisyon (OI)</div>
        <div className="text-xl font-mono font-bold text-[var(--foreground)]">
          {live?.oi != null ? fmtB(live.oi) : '—'}
        </div>
        <div className="text-[12px] text-[var(--card-muted)]">Canlı · Binance/Bybit/OKX</div>
      </div>

      <div className="panel-card p-4 space-y-1">
        <div className="text-xs text-[var(--card-muted)]">Fonlama Oranı (Binance)</div>
        <div className={`text-xl font-mono font-bold ${live?.funding == null ? 'text-[var(--card-muted)]' : live.funding >= 0 ? 'text-[#00C087]' : 'text-[#F6465D]'}`}>
          {live?.funding != null ? `${live.funding >= 0 ? '+' : ''}${(live.funding * 100).toFixed(4)}%` : '—'}
        </div>
        <div className="text-[12px] text-[var(--card-muted)]">Periyot: 8 Saatlik · Canlı</div>
      </div>

      <div className="panel-card p-4 space-y-1">
        <div className="text-xs text-[var(--card-muted)]">24s Vadeli İşlem Hacmi</div>
        <div className="text-xl font-mono font-bold text-[var(--foreground)]">{fmtVol}</div>
        <div className="text-[12px] text-[var(--card-muted)]">CoinGecko · {coinSymbol}</div>
      </div>

      <div className="panel-card p-4 space-y-1">
        <div className="text-xs text-[var(--card-muted)]">Veri Notu</div>
        <div className="text-[12px] text-[var(--card-muted)] leading-relaxed">
          Tüm değerler gerçek borsa API'lerinden gelir; model tahmini kullanılmaz.
        </div>
      </div>
    </div>
  );
}
