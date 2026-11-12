'use client';
import {useSharedResource} from './useSharedResource';
export interface EtfOverviewItem {
  symbol: string;
  etfCount: number | null;
  date: string | null;
  netInflow1d: number;
  netInflow30d: number;
  cumNetInflowUsd: number;
  netAssetsUsd: number;
  valueTradedUsd: number;
}

export interface EtfOverviewState {
  items: EtfOverviewItem[];
  isLive: boolean;
  updatedAt: string | null;
  error: string | null;
  loading: boolean;
}

const ASSET_NAMES: Record<string, string> = {
  BTC: 'Bitcoin', ETH: 'Ethereum', XRP: 'XRP', SOL: 'Solana',
  LTC: 'Litecoin', HBAR: 'Hedera', DOGE: 'Dogecoin', LINK: 'Chainlink',
  AVAX: 'Avalanche', DOT: 'Polkadot',
};

export function useEtfOverview(refreshMs=300000):EtfOverviewState {
 const {data,isFresh,error,loading}=useSharedResource<any>('/api/etf-overview',refreshMs);
 return {error,loading,items:isFresh?data?.items??[]:[],isLive:isFresh&&data?.source==='sosovalue-live',updatedAt:data?.updatedAt??null};
}
export {ASSET_NAMES};
