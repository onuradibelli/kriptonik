'use client';

import React, { createContext, useContext, useState, useEffect, useRef, useCallback, ReactNode } from 'react';
import { TRACKED_BINANCE_SYMBOLS } from '../lib/symbols';
const TRACKED_PAIRS=new Set([...TRACKED_BINANCE_SYMBOLS.map(s=>s+'USDT'),'USDTTRY']);

export interface LiveTicker {
  price: number;
  change24h: number;
  high24h?: number;
  low24h?: number;
  volumeUsd?: number;
  flashDirection?: 'UP' | 'DOWN' | null;
  lastUpdated?: number;
  source?: string;
}

interface TickerContextValue {
  tickers: Record<string, LiveTicker>;
  isConnected: boolean;
  isWsActive: boolean;
  getTicker: (symbol: string) => LiveTicker | undefined;
}

const TickerContext = createContext<TickerContextValue>({
  tickers: {},
  isConnected: false,
  isWsActive: false,
  getTicker: () => undefined,
});

export function TickerProvider({ children }: { children: ReactNode }) {
  const [tickers, setTickers] = useState<Record<string, LiveTicker>>({});
  const [isConnected, setIsConnected] = useState(false);
  const [isWsActive, setIsWsActive] = useState(false);
  const [,refreshClock]=useState(0);
  
  const tickersRef = useRef<Record<string, LiveTicker>>({});
  const wsRef = useRef<WebSocket | null>(null);
  const pollTimerRef = useRef<NodeJS.Timeout | null>(null);
  const isTabVisibleRef = useRef<boolean>(true);
  const isWsActiveRef = useRef<boolean>(false);
  const lastMessageRef = useRef(0);
  const lastRestRef = useRef(0);
  const stoppedRef = useRef(false);
  const reconnectRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Fallback REST fetch: ONLY runs if WebSocket is disconnected AND tab is visible.
  // Requests only the tracked symbols (2 chunked calls) instead of the full 2MB+ market dump.
  const fetchRestTickers = useCallback(async () => {
    if (!isTabVisibleRef.current) return;

    try {
      const response=await fetch('/api/spot-tickers?symbols='+encodeURIComponent([...TRACKED_PAIRS].join(',')),{cache:'no-store',headers:{Accept:'application/json'},signal:AbortSignal.timeout(15000)});
      if(!response.ok)throw new Error('Spot API erişilemiyor');
      const json=await response.json();
      if(json.ok!==true || !Array.isArray(json.items) || !json.items.length)throw new Error('Spot şeması geçersiz');
      const data=json.items;
      lastRestRef.current=Date.now();
      const nextTickers: Record<string, LiveTicker> = { ...tickersRef.current };
      let changed = false;

      for (const item of data) {
        if (!item?.symbol?.endsWith('USDT') && item?.symbol !== 'USDTTRY') continue;
        const sym = item.symbol;
        const price = parseFloat(item.lastPrice);
        const change24h = parseFloat(item.priceChangePercent);
        if (!Number.isFinite(price) || price <= 0 || !TRACKED_PAIRS.has(sym)) continue;

        const prev = nextTickers[sym];
        if(item.source==='binance' && isWsActiveRef.current && Date.now()-lastMessageRef.current<20000 && prev?.source==='binance' && prev.lastUpdated && Date.now()-prev.lastUpdated<20000)continue;
        let flash: 'UP' | 'DOWN' | null = null;
        if (prev && prev.price !== price) {
          flash = price > prev.price ? 'UP' : 'DOWN';
          changed = true;
        }

        nextTickers[sym] = {
          price,
          change24h: isNaN(change24h) ? 0 : change24h,
          high24h: parseFloat(item.highPrice) || undefined,
          low24h: parseFloat(item.lowPrice) || undefined,
          volumeUsd: parseFloat(item.quoteVolume) || undefined,
          flashDirection: flash,
          lastUpdated: Math.min(Date.now(),Number(item.dataUpdatedAt)||Date.now()),
          source: item.source || 'binance',
        };
      }

      if (data.length > 0) {
        tickersRef.current = nextTickers;
        setTickers(nextTickers);
      }
      setIsConnected(true);
    } catch { setIsConnected(false); }
  }, []);

  useEffect(() => {
    stoppedRef.current = false;
    // 1. Initial REST fetch for instant paint
    fetchRestTickers();

    // 2. Tab visibility tracking
    const handleVisibilityChange = () => {
      isTabVisibleRef.current = !document.hidden;
      if (document.hidden) {
        // Close WS to save client bandwidth when tab is backgrounded
        if (wsRef.current) {
          wsRef.current.close();
          wsRef.current = null;
        }
        setIsWsActive(false);
          isWsActiveRef.current = false;
      } else {
        // Tab reopened, reconnect
        connectWebSocket();
        fetchRestTickers();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    // 3. Connect WebSocket (!miniTicker@arr streams real 1000ms market ticks)
    const connectWebSocket = () => {
      if (stoppedRef.current || typeof window === 'undefined' || !isTabVisibleRef.current) return;
      if (wsRef.current && (wsRef.current.readyState === WebSocket.OPEN || wsRef.current.readyState === WebSocket.CONNECTING)) {
        return;
      }

      try {
        const ws = new WebSocket('wss://stream.binance.com:9443/ws/!miniTicker@arr');
        wsRef.current = ws;

        ws.onopen = () => {
          setIsWsActive(true);
          isWsActiveRef.current = true;
          setIsConnected(true);
        };

        ws.onmessage = (event) => {
          try {
            const list = JSON.parse(event.data);
            if (!Array.isArray(list)) return;
            lastMessageRef.current = Date.now();

            const next: Record<string, LiveTicker> = { ...tickersRef.current };
            let hasSignificantUpdate = false;

            for (const item of list) {
              const sym = item.s;
              if (!sym?.endsWith('USDT') && sym !== 'USDTTRY') continue;

              const price = parseFloat(item.c);
              const open = parseFloat(item.o);
              if (!Number.isFinite(price) || price <= 0 || !TRACKED_PAIRS.has(sym)) continue;

              if(!Number.isFinite(open)||open<=0)continue;
              const change24h = ((price-open)/open)*100;
              const prev = next[sym];

              let flash: 'UP' | 'DOWN' | null = null;
              if (prev && prev.price !== price) {
                flash = price > prev.price ? 'UP' : 'DOWN';
                hasSignificantUpdate = true;
              }

              next[sym] = {
                price,
                change24h,
                high24h: parseFloat(item.h) || prev?.high24h,
                low24h: parseFloat(item.l) || prev?.low24h,
                volumeUsd: parseFloat(item.q) || prev?.volumeUsd,
                flashDirection: flash,
                lastUpdated: Date.now(),
                source: 'binance',
              };
            }

            if (list.length > 0) {
              tickersRef.current = next;
              setTickers(next);
            }
          } catch {
            // Ignore JSON parse errors
          }
        };

        ws.onerror = () => {
          setIsWsActive(false);
          isWsActiveRef.current = false;
        };

        ws.onclose = () => {
          setIsWsActive(false);
          isWsActiveRef.current = false;
          // Auto reconnect after 5s if tab is still visible
          if (!stoppedRef.current && isTabVisibleRef.current) {
            reconnectRef.current = setTimeout(connectWebSocket, 5000);
          }
        };
      } catch {
        setIsWsActive(false);
          isWsActiveRef.current = false;
      }
    };

    connectWebSocket();

    // 4. Fallback polling only when WS is inactive
    pollTimerRef.current = setInterval(() => {
      refreshClock((n)=>n+1);
      if ((!isWsActiveRef.current || Date.now()-lastMessageRef.current > 20000 || Date.now()-lastRestRef.current>30000) && isTabVisibleRef.current) {
        fetchRestTickers();
      }
    }, 12000);

    return () => {
      stoppedRef.current = true;
      if(reconnectRef.current) clearTimeout(reconnectRef.current);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (wsRef.current) {
        wsRef.current.close();
      }
      if (pollTimerRef.current) {
        clearInterval(pollTimerRef.current);
      }
    };
  }, [fetchRestTickers]);

  const getTicker = (symbol: string): LiveTicker | undefined => {
    const t=tickers[symbol] || tickers[`${symbol}USDT`];return t?.lastUpdated && Date.now()-t.lastUpdated<60000?t:undefined;
  };

  const freshTickers=Object.fromEntries(Object.entries(tickers).filter(([,t])=>t.lastUpdated && Date.now()-t.lastUpdated<60000));
  return (
    <TickerContext.Provider value={{ tickers: freshTickers, isConnected: isConnected && Object.keys(freshTickers).length > 0, isWsActive, getTicker }}>
      {children}
    </TickerContext.Provider>
  );
}

export function useTickers() {
  return useContext(TickerContext);
}
