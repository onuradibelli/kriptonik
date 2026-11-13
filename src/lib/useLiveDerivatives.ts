'use client';
import {useMemo} from 'react';
import {useSharedResource} from './useSharedResource';
import {useBinanceBrowserFunding} from './binance-browser-funding';
import {mergeBinanceFunding} from './binance-funding-merge';
export interface LiveDerivativeItem {
  funding: {
    binance: number | null;
    bybit: number | null;
    okx: number | null;
  };
  okxNextFundingTime?: number | null;
  okxFundingIntervalHours?: number | null;
  bybitFundingIntervalHours?: number | null;
  binanceFundingIntervalHours?: number | null;
  providerSymbols?: {binance:string|null;bybit:string|null};
  binanceTransport?: string|null;
  binanceDataUpdatedAt?:number|null;
  bybitNextFundingTime?: number | null;
  openInterestUsd: number | null;
  binanceMarkPrice: number | null;
  nextFundingTime: number | null;
}

export interface LiquidationBucket {
  longUsd: number;
  shortUsd: number;
  count: number;
  lastTs: number | null;
}

export interface LiveDerivativesState {
  data: Record<string, LiveDerivativeItem>;
  isLive: boolean;
  updatedAt: string | null;
  liquidations: Record<string, LiquidationBucket> | null;
  liquidationSource: string | null;
  error:string|null;
  loading:boolean;
  refresh:()=>Promise<void>;
  binanceBrowserLive:boolean;
}

export function useLiveDerivatives(refreshMs=30000, symbols=''):LiveDerivativesState {
 const {data,isFresh,error,loading,refresh}=useSharedResource<any>('/api/derivatives'+(symbols?'?symbols='+encodeURIComponent(symbols):''),refreshMs);
 // Funding intervals may be blocked from an edge IP while the public browser
 // endpoint works. One shared, five-minute metadata request serves all hooks.
 const metadata=useSharedResource<any[]>('https://fapi.binance.com/fapi/v1/fundingInfo',300000);
 const browserRows=useBinanceBrowserFunding(isFresh&&Object.values(data?.items??{}).some((row:any)=>row.funding?.binance==null));
 const items=useMemo(()=>{
  let source:Record<string,LiveDerivativeItem>=isFresh?data?.items??{}:{};
  if(browserRows.length)source=mergeBinanceFunding(source,browserRows);
  if(!metadata.isFresh||!Array.isArray(metadata.data))return source;
  const intervals=new Map(metadata.data.filter(r=>Number.isFinite(Number(r.fundingIntervalHours))&&Number(r.fundingIntervalHours)>0).map(r=>[r.symbol,Number(r.fundingIntervalHours)]));
  return Object.fromEntries(Object.entries(source).map(([symbol,row])=>[symbol,row.funding.binance!==null&&row.binanceFundingIntervalHours==null?{...row,binanceFundingIntervalHours:intervals.get(row.providerSymbols?.binance??symbol)??8}:row]));
 },[data,isFresh,metadata.data,metadata.isFresh,browserRows]);
 return {data:items,isLive:isFresh&&!!data?.ok&&Object.keys(items).length>0,updatedAt:data?.updatedAt??null,liquidations:null,liquidationSource:null,error,loading,refresh,binanceBrowserLive:Object.values(items).some(row=>row.binanceTransport==='browser-websocket')};
}
export function normalizePair(symbol:string){const s=(symbol||'').toUpperCase();return s.endsWith('USDT')?s:s+'USDT'}
