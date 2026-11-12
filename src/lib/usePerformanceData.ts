'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { TrendingUp, TrendingDown, ExternalLink } from 'lucide-react';

interface PerformanceItem {
  id?: string;
  symbol: string;
  name: string;
  price: number;
  returns: {
    '1h'?: number | null;
    '24h'?: number | null;
    '7d'?: number | null;
    '14d'?: number | null;
    '30d'?: number | null;
    '60d'?: number | null;
    '90d'?: number | null;
    '200d'?: number | null;
    '1y'?: number | null;
  };
  athChangePct?: number;
  athDate?: string;
}

interface PerfState {
  items: PerformanceItem[];
  isLive: boolean;
  refresh?: () => void;
}

const cache=new Map<string,{data:PerfState;at:number}>();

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
export function usePerformanceData(symbols?: string, refreshMs = 300000): PerfState {
  const [state, setState] = useState<PerfState>(cache.get(symbols||'')?.data || { items: [], isLive: false });
  const symList = symbols || '';
  const [refreshKey,setRefreshKey]=useState(0);

  useEffect(() => {
    let active = true;
    const load = async () => {
      const cached=cache.get(symList);
      if(cached && Date.now()-cached.at<60000){if(active)setState(cached.data);return;}
      try {
        const res = await fetch(`/api/performance${symList ? `?symbols=${symList}` : ''}`, { cache: 'no-store', headers: { Accept: 'application/json' } });
        if (!res.ok) throw new Error('Performans kaynağı erişilemiyor');
        const json = await res.json();
        if (json.items && Array.isArray(json.items)) {
          const data: PerfState = { items: json.items, isLive: json.source === 'bybit-klines-live' };
          cache.set(symList,{data,at:Date.now()});
          if (active) setState(data);
        }
      } catch { if(active)setState({items:[],isLive:false}); }
    };
    load();
    const timer = setInterval(load, refreshMs);
    return () => { active = false; clearInterval(timer); };
  }, [symList, refreshMs,refreshKey]);

  return {
    ...state,
    refresh: () => { cache.delete(symList);setRefreshKey(n=>n+1); },
  };
}

/** Ana sayfa Getiri Performansı kartı — 5 varlık × 5 dönem matrisi */
