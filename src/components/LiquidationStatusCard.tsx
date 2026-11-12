'use client';

import React, { useEffect, useRef, useState } from 'react';
import { formatLargeUsd } from '../lib/format';
import type { LiquidationUnified } from '../lib/useLiquidationUnified';

interface Props {
  data: LiquidationUnified;
}

/**
 * Anasayfa "Likidasyon Durumu" kartı — /likidasyon/ ile TEK KAYNAK.
 * Toplam değiştiğinde yeşil/kırmızı yanma efekti (diğer kartlarla aynı davranış).
 */
export default function LiquidationStatusCard({ data }: Props) {
  const d = data.display;
  const [flash, setFlash] = useState<'UP' | 'DOWN' | null>(null);
  const prevTotal = useRef<number | null>(null);

  useEffect(() => {
    const cur = d.totalUsd;
    if (cur !== null && prevTotal.current !== null && cur !== prevTotal.current) {
      setFlash(cur > prevTotal.current ? 'UP' : 'DOWN');
      const t = setTimeout(() => setFlash(null), 700);
      prevTotal.current = cur;
      return () => clearTimeout(t);
    }
    if (cur !== null) prevTotal.current = cur;
  }, [d.totalUsd]);

  const hasAny = d.mode !== 'none';
  const longPct = d.longPct;
  const shortPct = longPct !== null ? 100 - longPct : null;

  return (
    <div className="cockpit-card p-4 space-y-3">
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold text-[var(--card-muted)]">Likidasyon Durumu</span>
        <span className={`font-mono text-[11px] font-bold ${
          d.mode === 'real24' ? 'text-[#00E699]' : d.mode === 'live' ? 'text-[#00E699]' : 'text-amber-400'
        }`}>
          {d.mode === 'real24' ? (data.real24.isLive?'GÜNCEL · GERÇEK 24s':'SON KAYIT · 24s') : d.mode === 'live' ? 'CANLI AKIŞ' : 'BAĞLANIYOR'}
        </span>
      </div>
      <div>
        <div className={`text-2xl font-black font-mono px-1 rounded inline-block transition-colors ${
          flash === 'UP' ? 'tick-flash-up text-[#00E699]' : flash === 'DOWN' ? 'tick-flash-down text-[#FF3B56]' : 'text-[var(--foreground)]'
        }`}>
          {d.totalUsd !== null ? formatLargeUsd(d.totalUsd) : '—'}
        </div>
        <div className={`mt-1 text-[11px] font-mono px-1.5 py-0.5 rounded border w-fit ${
          hasAny
            ? 'text-[#00E699] bg-[#00E699]/5 border-[#00E699]/30'
            : 'text-[var(--card-muted)] bg-[var(--background)] border-[var(--border)]'
        }`}>
          {d.mode === 'real24'
            ? `${data.real24.isLive?'CANLI':'SON KAYIT (GECİKMİŞ)'} · Gerçek 24s — ${d.count ?? 0} emir (izlenen kayıtlar; sınırlı kapsam)`
            : d.mode === 'live'
              ? `CANLI — Son ${data.live.windowMinutes} dk gerçek WS akışı`
              : 'Canlı akış bağlanıyor…'}
        </div>
      </div>

      {/* Visual Duel Bar (Long vs Short) */}
      <div className="space-y-1">
        <div className="h-2.5 w-full rounded-full bg-[var(--border)] overflow-hidden flex">
          <div
            style={{ width: `${longPct ?? 50}%` }}
            className="bg-[#00C087] h-full transition-all duration-300"
            title={d.longUsd !== null ? `Gerçek Long Tasfiye: ${formatLargeUsd(d.longUsd)}` : 'Veri bekleniyor'}
          />
          <div
            style={{ width: `${shortPct ?? 50}%` }}
            className="bg-[#FF3B56] h-full transition-all duration-300"
            title={d.shortUsd !== null ? `Gerçek Short Tasfiye: ${formatLargeUsd(d.shortUsd)}` : 'Veri bekleniyor'}
          />
        </div>
        <div className="flex justify-between text-[11px] font-mono">
          <span className="text-[#00A86B] dark:text-[#00E699] font-bold">
            %{longPct?.toFixed(1) ?? '—'} Long ({d.longUsd !== null ? formatLargeUsd(d.longUsd) : '—'})
          </span>
          <span className="text-[#FF3B56] font-bold">
            %{shortPct?.toFixed(1) ?? '—'} Short ({d.shortUsd !== null ? formatLargeUsd(d.shortUsd) : '—'})
          </span>
        </div>
      </div>
    </div>
  );
}
