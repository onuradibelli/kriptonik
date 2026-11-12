'use client';
import {useTickers} from '../context/TickerContext';
import {formatUsd,formatPercent} from '../lib/format';
export default function LiveCoinQuote({symbol}:{symbol:string}){const {getTicker,isConnected}=useTickers();const quote=getTicker(symbol);return <span className="inline-flex flex-wrap gap-2 font-mono"><span>Spot: {formatUsd(quote?.price)}</span><span>{formatPercent(quote?.change24h)}</span><span className="text-[var(--card-muted)] text-xs">{quote?.source?`${quote.source} · güncel`:isConnected?'Bu paritede veri yok':'Kaynak kontrol ediliyor'}</span></span>}
