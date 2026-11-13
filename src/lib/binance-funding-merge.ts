import {contractRow,contractMultiplier,numeric,positive} from './market-sources.ts';
/** Fill only missing Binance observations; preserve each other venue and its periods. */
export function mergeBinanceFunding<T extends Record<string,any>>(source:T,rows:any[],now=Date.now()):T{
 const map=new Map(rows.filter(r=>numeric(r?.lastFundingRate)!==null&&positive(r?.markPrice)!==null&&positive(r?.time)!==null&&Math.abs(now-Number(r.time))<120000).map(row=>[row.symbol,row]));
 return Object.fromEntries(Object.entries(source).map(([symbol,row])=>{
  const b=row.funding.binance==null?contractRow(map,symbol):null;
  return [symbol,b?{...row,funding:{...row.funding,binance:Number(b.lastFundingRate)},providerSymbols:{binance:b.symbol,bybit:row.providerSymbols?.bybit??null},binanceMarkPrice:Number(b.markPrice)/contractMultiplier(symbol,b.symbol),nextFundingTime:b.nextFundingTime,binanceDataUpdatedAt:Number(b.time),binanceTransport:'browser-websocket'}:row];
 })) as T;
}
