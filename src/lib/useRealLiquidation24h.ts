'use client';
import {useSharedResource} from './useSharedResource';
export interface RealLiq24h {
  updatedAt: string | null;
  symbols: Record<string, { longUsd: number; shortUsd: number; count: number; source?: string }>;
  total: { longUsd: number; shortUsd: number; count: number };
  hasData: boolean;
  isLive:boolean;
  loading:boolean;
  error:string|null;
}

export function useRealLiquidation24h(refreshMs=120000,hours=24):RealLiq24h {
 const {data:raw,isFresh,error,loading}=useSharedResource<any>(`/api/likidasyon-durumu?hours=${hours}`,refreshMs);
 const data=isFresh?raw:null;
 const isLive=!!data?.dataUpdatedAt&&Date.now()-Date.parse(data.dataUpdatedAt)<5*60000;
 return {isLive,loading,error,updatedAt:data?.dataUpdatedAt??null,symbols:data?.symbols??{},total:data?.total??{longUsd:0,shortUsd:0,count:0},hasData:!!data?.total?.count};
}
