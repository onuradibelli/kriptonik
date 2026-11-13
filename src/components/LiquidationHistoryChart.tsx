'use client';

import { useEffect, useState } from 'react';
import { Activity, RefreshCw } from 'lucide-react';
import { formatLargeUsd } from '../lib/format';
import {groupLiquidationHistory} from '../lib/liquidation-treemap';

/**
 * P3-3: 48 saatlik likidasyon zaman serisi — D1'de biriken OKX gerçek verisi (liq_ticks).
 * 5 dakikalık kovalar, long/short ayrı alanlar. Veri yoksa "Veri alınamadı" gösterilir.
 */

interface Bucket {
  ts: number;
  longUsd: number;
  shortUsd: number;
  count: number;
}

const fmtTime = (ts: number) => new Date(ts).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });

export default function LiquidationHistoryChart() {
  const [items, setItems] = useState<Bucket[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);

  const load = async () => {
    try {
      const res = await fetch('/api/likidasyon-gecmis', { headers: { Accept: 'application/json' } });
      if (!res.ok) throw new Error('x');
      const j = await res.json();
      setItems(j.items || []);
      setUpdatedAt(j.updatedAt || null);
      setError(null);
    } catch {
      setError('Veri alınamadı — yeniden dene');
    }
  };

  useEffect(() => {
    load();
    const iv = setInterval(load, 120000);
    return () => clearInterval(iv);
  }, []);

  if (error && (!items || items.length === 0)) {
    return (
      <div className="panel-card p-5">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-black text-[var(--foreground)] flex items-center gap-2">
            <Activity className="h-4 w-4 text-[#2962FF]" /> 48 Saatlik Likidasyon Zaman Serisi
          </h3>
          <button onClick={load} className="p-1 rounded hover:bg-[var(--card-subtle)] text-[var(--card-muted)]"><RefreshCw className="h-3.5 w-3.5" /></button>
        </div>
        <div className="text-xs text-[var(--card-muted)] py-6 border border-dashed border-[var(--border)] rounded-lg text-center mt-3">{error}</div>
      </div>
    );
  }

  if (!items || items.length === 0) {
    return (
      <div className="panel-card p-5">
        <h3 className="text-sm font-black text-[var(--foreground)] flex items-center gap-2">
          <Activity className="h-4 w-4 text-[#2962FF]" /> 48 Saatlik Likidasyon Zaman Serisi
        </h3>
        <div className="text-xs text-[var(--card-muted)] py-6 border border-dashed border-[var(--border)] rounded-lg text-center mt-3 animate-pulse">
          Yükleniyor…
        </div>
      </div>
    );
  }

  const shown = groupLiquidationHistory(items);
  const max = Math.max(...shown.map((b) => b.longUsd + b.shortUsd), 1);
  const totalLong = items.reduce((s, b) => s + b.longUsd, 0);
  const totalShort = items.reduce((s, b) => s + b.shortUsd, 0);

  return (
    <div className="panel-card p-5 space-y-3">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h3 className="text-sm font-black text-[var(--foreground)] flex items-center gap-2">
          <Activity className="h-4 w-4 text-[#2962FF]" /> 48 Saatlik Likidasyon Zaman Serisi
        </h3>
        <div className="flex items-center gap-3 text-[11px] font-mono text-[var(--card-muted)]">
          <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-[#00C087]" />Long {formatLargeUsd(totalLong)}</span>
          <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-[#F6465D]" />Short {formatLargeUsd(totalShort)}</span>
          <button onClick={load} aria-label="Yenile" className="p-1 rounded hover:bg-[var(--card-subtle)]"><RefreshCw className="h-3.5 w-3.5" /></button>
        </div>
      </div>

      {/* Dikey çubuk grafiği (CSS, kütüphanesiz) */}
      <div className="flex items-end gap-[2px] h-32 w-full" role="img" aria-label={`48 saatlik likidasyon grafiği, ${items.length} veri noktası, toplam long ${formatLargeUsd(totalLong)}, short ${formatLargeUsd(totalShort)}`}>
        {shown.map((b) => {
          const total = b.longUsd + b.shortUsd;
          const h = (total / max) * 100;
          const longShare = total > 0 ? (b.longUsd / total) * 100 : 50;
          return (
            <div
              key={b.ts}
              title={`${fmtTime(b.ts)}–${fmtTime(b.endTs)} · Long ${formatLargeUsd(b.longUsd)} · Short ${formatLargeUsd(b.shortUsd)}`}
              className="flex-1 min-w-0 flex flex-col justify-end rounded-t-sm overflow-hidden bg-transparent"
              style={{ height: `${Math.max(h, 1)}%` }}
            >
              <div className="w-full bg-[#00C087]" style={{ height: `${longShare}%` }} />
              <div className="w-full bg-[#F6465D]" style={{ height: `${100 - longShare}%` }} />
            </div>
          );
        })}
      </div>

      <div className="flex items-center justify-between text-[10px] font-mono text-[var(--card-muted)]">
        <span>{fmtTime(shown[0]?.ts || items[0].ts)}</span>
        <span>{fmtTime(shown[shown.length - 1]?.ts || items[items.length - 1].ts)}</span>
      </div>
      <p className="text-[11px] text-[var(--card-muted)]">
        Kaynak: çoklu borsa tasfiye kayıtları · 5 dakikalık veriler ekrana sığması için en fazla 96 çubukta birleştirilir; toplam tutarlar korunur. Son güncelleme: {updatedAt ? new Date(updatedAt).toLocaleTimeString('tr-TR') : '—'}. Güncel dönem toplamı için toplu haritaya bakın.
      </p>
    </div>
  );
}
