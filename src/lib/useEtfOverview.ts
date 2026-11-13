'use client';
import {useSharedResource} from './useSharedResource';
import type {buildEtfOverview} from './etf-data';
export {ETF_NAMES as ASSET_NAMES} from './etf-data';
type Overview = ReturnType<typeof buildEtfOverview> & {source:string;updatedAt:string};
export type EtfOverviewItem = Overview['items'][number];
export function useEtfOverview(refreshMs=300000) {
 const {data,isFresh,error,loading,refresh}=useSharedResource<Overview>('/api/etf-overview',refreshMs);
 return {error,loading,refresh,items:isFresh?data?.items??[]:[],summary:isFresh?data?.summary??null:null,coverage:isFresh?data?.coverage??null:null,isLive:isFresh&&data?.source==='sosovalue-live',updatedAt:data?.updatedAt??null};
}
