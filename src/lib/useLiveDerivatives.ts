'use client';
import {useSharedResource} from './useSharedResource';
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
}

export function useLiveDerivatives(refreshMs=120000, symbols=''):LiveDerivativesState {
 const {data,isFresh,error,loading,refresh}=useSharedResource<any>('/api/derivatives'+(symbols?'?symbols='+encodeURIComponent(symbols):''),refreshMs);
 return {data:isFresh?data?.items??{}:{},isLive:isFresh&&!!data?.ok&&Object.keys(data?.items??{}).length>0,updatedAt:data?.updatedAt??null,liquidations:null,liquidationSource:null,error,loading,refresh};
}
export function normalizePair(symbol:string){const s=(symbol||'').toUpperCase();return s.endsWith('USDT')?s:s+'USDT'}
