'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { TrendingUp, TrendingDown, ExternalLink } from 'lucide-react';

interface PerformanceItem {
  symbol: string;
  name: string;
  price: number;
  returns: {
    '1h': number | null;
    '24h': number | null;
    '7d': number | null;
    '14d': number | null;
    '30d': number | null;
    '60d': number | null;
    '200d': number | null;
    '1y': number | null;
  };
  athChangePct: number;
  athDate: string;
}

interface PerfState {
  items: PerformanceItem[];
  isLive: boolean;
}

const cache: { data: PerfState | null; fetchedAt: number } = { data: null, fetchedAt: 0 };

const PERIODS = [
  { key: '1h', label: '1 Saat' },
  { key: '24h', label: '24 Saat' },
  { key: '7d', label: '7 Gün' },
  { key: '30d', label: '30 Gün' },
  { key: '1y', label: '1 Yıl' },
] as const;

function fmtPct(v: number | null): string {
  if (v === null || v === undefined) return '—';
  return `${v >= 0 ? '+' : ''}${v.toFixed(2)}%`;
}

/** CoinGecko çoklu dönem getiri performansı — ücretsiz API. */
export function usePerformanceData(symbols = 'bitcoin,ethereum,solana', refreshMs = 300000): PerfState {
  const [state, setState] = useState<PerfState>(cache.data || { items: [], isLive: false });

  useEffect(() => {
    let active = true;
    const load = async () => {
      if (Date.now() - cache.fetchedAt < 60000) return;
      cache.fetchedAt = Date.now();
      try {
        const res = await fetch(`/api/performance?symbols=${symbols}`, { headers: { Accept: 'application/json' } });
        if (!res.ok) return;
        const json = await res.json();
        if (json.items && Array.isArray(json.items)) {
          const data: PerfState = { items: json.items, isLive: json.source === 'coingecko-live' };
          cache.data = data;
          if (active) setState(data);
        }
      } catch { /* sessizce */ }
    };
    load();
    const timer = setInterval(load, refreshMs);
    return () => { active = false; clearInterval(timer); };
  }, [symbols, refreshMs]);

  return state;
}

/** Ana sayfa Getiri Performansı kartı — 5 varlık × 5 dönem matrisi */
export function PerformanceMatrix() {
  const perf = usePerformanceData();

  if (perf.items.length === 0) {
    return (
      <div className="cockpit-card p-4 space-y-3">
        <div className="text-[11px] font-bold text-[var(--card-muted)] uppercase tracking-wider">Getiri Performansı</div>
        <div className="space-y-2">
          {[1, 2, 3].map((i) => <div key={i} className="h-8 bg-[var(--card-subtle)] rounded-lg animate-pulse" />)}
        </div>
      </div>
    );
  }

  const top = perf.items.slice(0, 5);

  return (
    <div className="cockpit-card p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div className="text-[11px] font-bold text-[var(--card-muted)] uppercase tracking-wider">Getiri Performansı</div>
        <span className="rounded bg-[#00E699]/15 text-[#00E699] px-2 py-0.5 font-mono text-[10px] font-bold">
          CoinGecko
        </span>
      </div>

      {/* Tablo header */}
      <div className="grid grid-cols-6 gap-1 text-[10px] font-mono text-[var(--card-muted)] text-center border-b border-[var(--border)] pb-1">
        <span className="text-left">Varlık</span>
        {PERIODS.map((p) => <span key={p.key}>{p.label}</span>)}
      </div>

      {/* Satırlar */}
      <div className="space-y-1">
        {top.map((item) => (
          <div key={item.symbol} className="grid grid-cols-6 gap-1 text-[11px] font-mono items-center">
            <span className="text-left font-bold text-[var(--foreground)]">{item.symbol}</span>
            {PERIODS.map((p) => {
              const val = item.returns[p.key as keyof typeof item.returns];
              const color = val === null ? 'text-[var(--card-muted)]' : val >= 0 ? 'text-[#00E699]' : 'text-[#FF3B56]';
              return (
                <span key={p.key} className={`text-center ${color}`} style={{ fontVariantNumeric: 'tabular-nums' }}>
                  {fmtPct(val)}
                </span>
              );
            })}
          </div>
        ))}
      </div>

      <div className="flex items-center justify-between text-[10px] font-mono text-[var(--card-muted)]">
        <span>Kaynak: CoinGecko</span>
        <Link href="/etf/" className="text-[var(--tab-active-bg)] font-bold hover:underline flex items-center gap-0.5">
          ETF Detay <ExternalLink className="h-2.5 w-2.5" />
        </Link>
      </div>
    </div>
  );
}