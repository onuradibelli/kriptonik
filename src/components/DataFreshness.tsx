'use client';

import React, { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';

interface DataFreshnessProps {
  updatedAt: string | null;   // ISO timestamp (API'den)
  isLive: boolean;
  label?: string;             // örn. "Bybit" — kaynak adı
  onRefresh?: () => void;
  staleAfterMs?: number;      // bu süreden eskiyse "gecikmeli" (default 5 dk)
}

/**
 * P2-6: Global güncellik rozeti — "Canlı · X sn önce" / "Gecikmeli · X dk" / "Çevrimdışı".
 * Her veri kartına eklenebilir; kullanıcıya verinin ne kadar taze olduğu dürüstçe gösterilir.
 */
export default function DataFreshness({ updatedAt, isLive, label, onRefresh, staleAfterMs = 5 * 60 * 1000 }: DataFreshnessProps) {
  const [ageMs, setAgeMs] = useState<number | null>(null);

  useEffect(() => {
    if (!updatedAt) { setAgeMs(null); return; }
    const calc = () => setAgeMs(Math.max(0, Date.now() - new Date(updatedAt).getTime()));
    calc();
    const t = setInterval(calc, 5000);
    return () => clearInterval(t);
  }, [updatedAt]);

  if (!updatedAt) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--secondary)] px-2.5 py-1 text-[11px] font-mono font-bold text-[var(--card-muted)]">
        {label ? `${label} · ` : ''}veri bekleniyor
      </span>
    );
  }

  const stale = ageMs !== null && ageMs > staleAfterMs;
  const ageText =
    ageMs === null ? '—'
    : ageMs < 60_000 ? `${Math.round(ageMs / 1000)} sn önce`
    : `${Math.round(ageMs / 60_000)} dk önce`;

  return (
    <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-mono font-bold"
      style={stale || !isLive
        ? { background: 'rgba(242,193,78,0.1)', color: '#F2C14E' }
        : { background: 'rgba(0,230,153,0.1)', color: '#00E699' }}
    >
      <span
        className="h-1.5 w-1.5 rounded-full"
        style={{ background: stale || !isLive ? '#F2C14E' : '#00E699' }}
      />
      {stale || !isLive ? `Gecikmeli · ${ageText}` : `Canlı · ${ageText}`}
      {label ? ` · ${label}` : ''}
      {onRefresh && (
        <button onClick={onRefresh} aria-label="Yenile" className="ml-0.5 hover:opacity-70">
          <RefreshCw className="h-3 w-3" />
        </button>
      )}
    </span>
  );
}
