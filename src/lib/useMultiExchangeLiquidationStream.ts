'use client';
import {bybitLiquidation,binanceLiquidation,okxUsdtContract} from './finance';
import {CONTRACT_ALIASES} from './market-sources';

import { useSyncExternalStore } from 'react';

export interface ExchangeLiqTotals {
  longUsd: number;
  shortUsd: number;
  connected: boolean;
}

export interface FeedLiqEvent {
  id: number;
  ts: number;
  usd: number;
  side: 'long' | 'short';
  symbol: string;
  exchange: 'binance' | 'bybit' | 'okx' | 'dydx';
}

export interface MultiExchangeLiquidationTotals {
  binance: ExchangeLiqTotals;
  bybit: ExchangeLiqTotals;
  okx: ExchangeLiqTotals;
  dydx: ExchangeLiqTotals;
  /** Toplam (tüm bağlı borsalar birleşik) */
  totalLongUsd: number;
  totalShortUsd: number;
  totalCount: number;
  /** Veri penceresi (dk) */
  windowMinutes: number;
  /** Canlı akış: büyüklük sıralı son olaylar (en fazla FEED_MAX) */
  recent: FeedLiqEvent[];
}

export const FEED_MAX = 30;

interface LiqEvent {
  ts: number;
  usd: number;
  side: 'long' | 'short';
  symbol: string;
  exchange: 'binance' | 'bybit' | 'okx' | 'dydx';
}

/** Takip edilecek Bybit sembolleri (top 20 likit) */
const BYBIT_SYMBOLS = [
  'BTCUSDT', 'ETHUSDT', 'SOLUSDT', 'XRPUSDT', 'DOGEUSDT', 'BNBUSDT', 'ADAUSDT',
  'LINKUSDT', 'LTCUSDT', 'AVAXUSDT', 'TRXUSDT', 'DOTUSDT', 'SUIUSDT',
  '1000PEPEUSDT', 'SHIB1000USDT', 'XLMUSDT', 'BCHUSDT', 'NEARUSDT', 'APTUSDT', 'TONUSDT',
];

/** dYdX v4 majör marketleri (v4_trades → type LIQUIDATION filtresi) */
const DYDX_MARKETS = ['BTC-USD', 'ETH-USD', 'SOL-USD', 'DOGE-USD', 'XRP-USD', 'AVAX-USD', 'LINK-USD', 'ADA-USD'];

/** Bybit tek mesajda en fazla 10 argümana izin verir — 10'lu batch şart */
function chunk<T>(arr: T[], n: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += n) out.push(arr.slice(i, i + n));
  return out;
}

const WINDOW_MIN = 30;

// ---------- Singleton Store: tüm bileşenler TEK soket setini paylaşır ----------
interface Snapshot {
  totals: Omit<MultiExchangeLiquidationTotals, 'recent'>;
  recent: FeedLiqEvent[];
}
const EMPTY_SNAPSHOT: Snapshot = {
  totals: {
    binance: { longUsd: 0, shortUsd: 0, connected: false },
    bybit: { longUsd: 0, shortUsd: 0, connected: false },
    okx: { longUsd: 0, shortUsd: 0, connected: false },
    dydx: { longUsd: 0, shortUsd: 0, connected: false },
    totalLongUsd: 0, totalShortUsd: 0, totalCount: 0, windowMinutes: WINDOW_MIN,
  },
  recent: [],
};

class LiquidationStreamStore {
  private events: LiqEvent[] = [];
  private listeners = new Set<() => void>();
  private snapshot: Snapshot = EMPTY_SNAPSHOT;
  private dirty = false;
  private started = false;
  private disposedHandles: Array<() => void> = [];

  subscribe = (fn: () => void) => {
    this.listeners.add(fn);
    this.start();
    return () => {
      this.listeners.delete(fn);
      this.maybeStop();
    };
  };

  getSnapshot = (): Snapshot => this.snapshot;

  private emit() {
    this.snapshot = this.build();
    for (const fn of this.listeners) fn();
  }

  /** Render fırtınasını önle: pushları toplu işle (en fazla 1/sn yayınla) */
  private scheduleFlush() {
    if (this.dirty) return;
    this.dirty = true;
    setTimeout(() => {
      this.dirty = false;
      this.emit();
    }, 900);
  }

  private push(ev: LiqEvent) {
    const canonical=Object.keys(CONTRACT_ALIASES).find(s=>CONTRACT_ALIASES[s].includes(ev.symbol));if(canonical)ev={...ev,symbol:canonical};
    if(this.events.some(e=>e.exchange===ev.exchange&&e.ts===ev.ts&&e.symbol===ev.symbol&&e.side===ev.side&&e.usd===ev.usd))return;
    this.events.push(ev);
    if (this.events.length > 600) this.events = this.events.slice(-400);
    this.scheduleFlush();
  }

  private build(): Snapshot {
    const cutoff = Date.now() - WINDOW_MIN * 60_000;
    this.events = this.events.filter((e) => e.ts >= cutoff);
    const acc: Record<string, { long: number; short: number; n: number }> = {
      binance: { long: 0, short: 0, n: 0 },
      bybit: { long: 0, short: 0, n: 0 },
      okx: { long: 0, short: 0, n: 0 },
      dydx: { long: 0, short: 0, n: 0 },
    };
    for (const e of this.events) {
      const a = acc[e.exchange];
      if (!a) continue;
      if (e.side === 'long') a.long += e.usd; else a.short += e.usd;
      a.n++;
    }
    const open = (ex: string) => this.wsRefs[ex]?.readyState === 1;
    const totals = {
      binance: { longUsd: acc.binance.long, shortUsd: acc.binance.short, connected: open('binance') },
      bybit: { longUsd: acc.bybit.long, shortUsd: acc.bybit.short, connected: open('bybit') },
      okx: { longUsd: acc.okx.long, shortUsd: acc.okx.short, connected: open('okx') },
      dydx: { longUsd: acc.dydx.long, shortUsd: acc.dydx.short, connected: open('dydx') },
      totalLongUsd: acc.binance.long + acc.bybit.long + acc.okx.long + acc.dydx.long,
      totalShortUsd: acc.binance.short + acc.bybit.short + acc.okx.short + acc.dydx.short,
      totalCount: acc.binance.n + acc.bybit.n + acc.okx.n + acc.dydx.n,
      windowMinutes: WINDOW_MIN,
    };
    const recent = [...this.events]
      .sort((a, b) => b.usd - a.usd)
      .slice(0, FEED_MAX)
      .map((e, i) => ({ ...e, id: e.ts * 1000 + i }));
    return { totals, recent };
  }

  private wsRefs: Record<string, WebSocket | null> = {};

  private connect(
    name: string,
    url: string,
    opts: {
      onOpen?: (ws: WebSocket) => void;
      onMessage: (data: unknown, ws: WebSocket) => void;
      ping?: () => void; // 20 sn'de bir
    },
  ) {
    const openIt = () => {
      if (typeof window === 'undefined') return;
      try {
        const ws = new WebSocket(url);
        this.wsRefs[name] = ws;
        ws.onopen = () => {
          opts.onOpen?.(ws);
          if (opts.ping) {
            const p = setInterval(() => { if (ws.readyState === 1) opts.ping!(); }, 20000);
            this.disposedHandles.push(() => clearInterval(p));
          }
        };
        ws.onmessage = (event) => {
          try {if(event.data==='pong')return;const data=JSON.parse(event.data);if(data.event==='error'||data.success===false){ws.close();return;}opts.onMessage(data, ws); } catch { /* yoksay */ }
        };
        ws.onclose = () => {
          this.wsRefs[name] = null;
          if (!this.started) return;
          const t = setTimeout(openIt, 5000);
          this.disposedHandles.push(() => clearTimeout(t));
        };
        ws.onerror = () => { try { ws.close(); } catch { /* yoksay */ } };
      } catch {
        if (this.started) { const t = setTimeout(openIt, 5000); this.disposedHandles.push(() => clearTimeout(t)); }
      }
    };
    openIt();
  }

  /** İlk abone geldiğinde soketleri başlat; abone kalmayınca kapat */
  private start() {
    if (this.started || typeof window === 'undefined') return;
    this.started = true;

    // OKX ctVal haritası (kontrat çarpanı) — bir kez çekilir
    const getCtValMap = async (): Promise<Map<string, number>> => {
      if (this.ctValMap) return this.ctValMap;
      if (!this.ctValPromise) {
        this.ctValPromise = fetch('https://www.okx.com/api/v5/public/instruments?instType=SWAP', { headers: { Accept: 'application/json' } })
          .then((r) => {if(!r.ok)throw new Error('OKX erişilemiyor');return r.json()})
          .then((j) => {
            if(j.code!=='0'||!Array.isArray(j.data))throw new Error('OKX şema hatası');
            const map = new Map<string, number>();
            (j?.data || []).forEach((row: { instFamily?: string; ctVal?: string; settleCcy?:string; ctValCcy?:string }) => {
              const cv = okxUsdtContract(row);
              if (row.instFamily && cv!==null) map.set(row.instFamily, cv);
            });
            this.ctValMap = map;
            return map;
          })
          .catch(() => {this.ctValPromise=null;return new Map<string, number>();});
      }
      return this.ctValPromise;
    };

    // ---- 1) Binance USDS-M !forceOrder@arr (Ekim 2026 /market/ yolu — tek soket tüm piyasa) ----
    this.connect('binance', 'wss://fstream.binance.com/market/ws/!forceOrder@arr', {
      onMessage: (data) => {
        const msg = data as { e?: string; o?: { s?: string; S?: string; q?: string; z?:string; p?: string; ap?: string; T?: number } };
        const o = msg?.o;
        if (!o?.s) return;
        const parsed=binanceLiquidation(o);if(!parsed)return;
        this.push({...parsed,ts:parsed.ts||Date.now(),exchange:'binance'});
      },
    });

    // ---- 2) Bybit V5 allLiquidation.{symbol} — 10'lu batch abonelik ----
    this.connect('bybit', 'wss://stream.bybit.com/v5/public/linear', {
      onOpen: (ws) => {
        fetch('/api/ws-symbols').then(r=>{if(!r.ok)throw new Error('Sembol listesi erişilemiyor');return r.json()}).then(j=>{if(!Array.isArray(j.symbols)||!j.symbols.length)throw new Error('Abonelik sembolleri yok');if(ws.readyState===1)for(const batch of chunk(j.symbols as string[],10))ws.send(JSON.stringify({op:'subscribe',args:batch.map(s=>`allLiquidation.${s}`)}));}).catch(()=>{if(ws.readyState===1)for(const batch of chunk(BYBIT_SYMBOLS,10))ws.send(JSON.stringify({op:'subscribe',args:batch.map(s=>`allLiquidation.${s}`)}))});
      },
      onMessage: (data) => {
        const msg = data as { data?: Array<{ s?: string; v?: string; p?: string; S?: string; T?: number }> };
        if (!msg?.data || !Array.isArray(msg.data)) return;
        for (const item of msg.data) {
          const sz = parseFloat(item.v || '');
          const px = parseFloat(item.p || '');
          if (!Number.isFinite(sz) || !Number.isFinite(px) || sz <= 0 || px <= 0) continue;
          // side: likidasyon emrinin yönü. "Sell" = long pozisyon likide oldu.
          const parsed=bybitLiquidation(item);if(!parsed)continue;
          const side=parsed.side;
          this.push({ ts: item.T || Date.now(), usd: sz * px, side, symbol: item.s || '?', exchange: 'bybit' });
        }
      },
      ping: () => this.wsRefs.bybit?.send(JSON.stringify({ op: 'ping' })),
    });

    // ---- 3) OKX V5 liquidation-orders / SWAP — tek mesaj tüm piyasa ----
    this.connect('okx', 'wss://ws.okx.com/ws/v5/public', {
      onOpen: (ws) => {
        ws.send(JSON.stringify({ op: 'subscribe', args: [{ channel: 'liquidation-orders', instType: 'SWAP' }] }));
        void getCtValMap();
      },
      onMessage: (data) => {
        const msg = data as {
          event?: string;
          data?: Array<{ instFamily?: string; instId?: string; details?: Array<{ bkPx?: string; sz?: string; posSide?: string; ts?: string }> }>;
        };
        if (!msg?.data || Array.isArray(msg)) return;
        const ctVal = this.ctValMap;
        if (!ctVal) return; // harita gelmeden olay USD'ye çevrilemez
        for (const entry of msg.data) {
          const instFamily = entry?.instFamily || '';
          const cv = ctVal.get(instFamily);
          if (!cv) continue;
          for (const det of entry.details || []) {
            const sz = parseFloat(det.sz || '');
            const px = parseFloat(det.bkPx || '');
            if (!Number.isFinite(sz) || !Number.isFinite(px) || sz <= 0 || px <= 0) continue;
            if(!['long','short'].includes(det.posSide||''))continue;
            const side: 'long' | 'short' = det.posSide === 'long' ? 'long' : 'short';
            this.push({
              ts: Number(det.ts) || Date.now(), usd: sz * cv * px, side,
              symbol: `${(instFamily.split('-')[0] || '?').toUpperCase()}USDT`, exchange: 'okx',
            });
          }
        }
      },
      ping: () => this.wsRefs.okx?.send('ping'), // OKX: düz metin "ping" → "pong"
    });

    // ---- 4) dYdX v4 v4_trades — type=LIQUIDATION filtresi (majör marketler) ----
    this.connect('dydx', 'wss://indexer.dydx.trade/v4/ws', {
      onOpen: (ws) => {
        for (const m of DYDX_MARKETS) {
          ws.send(JSON.stringify({ type: 'subscribe', channel: 'v4_trades', id: m }));
        }
      },
      onMessage: (data) => {
        const msg = data as {
          type?: string;
          channel?: string;
          id?: string;
          contents?: { trades?: Array<{ size?: string; price?: string; side?: string; type?: string; createdAt?: string }> };
        };
        if (msg?.channel !== 'v4_trades' || !msg.contents?.trades) return;
        for (const t of msg.contents.trades) {
          const ty = (t.type || '').toUpperCase();
          if (ty !== 'LIQUIDATION' && ty !== 'LIQUIDATED') continue;
          const sz = parseFloat(t.size || '');
          const px = parseFloat(t.price || '');
          if (!Number.isFinite(sz) || !Number.isFinite(px) || sz <= 0 || px <= 0) continue;
          const side: 'long' | 'short' = t.side === 'SELL' ? 'long' : 'short';
          const ts = t.createdAt ? new Date(t.createdAt).getTime() : Date.now();
          this.push({
            ts: Number.isFinite(ts) ? ts : Date.now(), usd: sz * px, side,
            symbol: `${(msg.id || '').replace('-USD', '')}USDT`, exchange: 'dydx',
          });
        }
      },
    });

    // periyodik tazeleme (bağlantı rozetleri + pencere budama)
    const pruneTimer=setInterval(() => this.emit(),30000);this.disposedHandles.push(()=>clearInterval(pruneTimer));
  }

  private ctValMap: Map<string, number> | null = null;
  private ctValPromise: Promise<Map<string, number>> | null = null;

  /** Son abone gittiğinde soketleri kapat (sekme arka planı / unmount) */
  private maybeStop() {
    if (this.listeners.size > 0 || !this.started) return;
    this.started = false;
    this.disposedHandles.forEach((h) => { try { (h as () => void)(); } catch { /* yoksay */ } });
    this.disposedHandles = [];
    for (const [k, ws] of Object.entries(this.wsRefs)) {
      try { ws?.close(); } catch { /* yoksay */ }
      this.wsRefs[k] = null;
    }
  }
}

const store = new LiquidationStreamStore();

export function useMultiExchangeLiquidationStream(): MultiExchangeLiquidationTotals {
  const snap = useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
    () => EMPTY_SNAPSHOT,
  );
  return { ...snap.totals, recent: snap.recent };
}
