'use client';
import {useSharedResource} from './useSharedResource';
import {useTickers} from '../context/TickerContext';
export interface KurTrState {
  usdtTry: number | null;
  usdTry: number | null;
  btcTry: number | null;
  ethTry: number | null;
  usdtTryChangePct: number | null;
  usdtPremiumPct: number | null;
  /** Binance !miniTicker@arr canlı USDT/TRY (varsa); yoksa null */
  binanceUsdtTry: number | null;
  /** Worker API (BtcTürk) değeri — Binance kapalıyken yedek */
  btcturkUsdtTry: number | null;
  /** Bybit TR USDT/TRY (api.bybit.tr — her zaman ayrı kaynak) */
  bybitTrUsdtTry: number | null;
  /** TCMB resmî USD/TRY orta kuru (today.xml — günlük bülten) */
  tcmbUsdTry: number | null;
  /** Yahoo Finance canlı USD/TRY (TRY=X, 1dk intervalli — birincil) */
  usdTryYahoo: number | null;
  /** 5 TR borsası USDT/TRY (worker /api/kur-tr üzerinden) */
  binanceTrUsdtTry: number | null;
  okxTrUsdtTry: number | null;
  paribuUsdtTry: number | null;
  updatedAt: string | null;
  isLive: boolean;
  usdtSource: string | null;
  usdSource: string | null;
  quotes: Record<string,{source:string;dataUpdatedAt:number|string|null;frequency:string}>;
}

export function useLiveKurTr(refreshMs=30000):KurTrState {
 const {data:raw,isFresh}=useSharedResource<any>('/api/kur-tr',refreshMs);
 const {data:trTicker,isFresh:trFresh}=useSharedResource<any>('https://api.binance.me/api/v3/ticker/price?symbol=USDTTRY',refreshMs);
 const trPrice=Number(trTicker?.data?.price ?? trTicker?.price);
 const binanceTrPrice=trFresh && trTicker && (trTicker.data?.symbol ?? trTicker.symbol)==='USDTTRY' && Number.isFinite(trPrice) && trPrice>0 ? trPrice : null;
 const j=isFresh?raw:null;
 const {tickers}=useTickers();const bn=tickers.USDTTRY;
 const binanceUsdtTry=bn?.lastUpdated && Date.now()-bn.lastUpdated<60000?bn.price:null;
 const yahooAt=Number(j?.quotes?.usdTryYahoo?.dataUpdatedAt)||0;const yahooFresh=yahooAt>0 && Date.now()-yahooAt<20*60000;
 const usdtTry=binanceUsdtTry??(isFresh?j?.usdtTry:null)??null;const usdTry=isFresh?(yahooFresh?j?.usdTryYahoo:j?.usdTry??j?.tcmbUsdTry)??null:null;
 return {usdtTry,usdTry,usdtSource:binanceUsdtTry!==null?'Binance spot':j?.quotes?.usdtTry?.source??null,usdSource:yahooFresh?'Yahoo (gösterge)':j?.quotes?.usdTry?.source??'TCMB',quotes:j?.quotes??{},btcTry:j?.btcTry??null,ethTry:j?.ethTry??null,usdtTryChangePct:j?.usdtTryChangePct??null,usdtPremiumPct:usdtTry&&usdTry?(usdtTry/usdTry-1)*100:null,binanceUsdtTry,btcturkUsdtTry:j?.usdtTry??null,bybitTrUsdtTry:j?.bybitTrUsdtTry??null,tcmbUsdTry:j?.tcmbUsdTry??null,usdTryYahoo:j?.usdTryYahoo??null,binanceTrUsdtTry:binanceTrPrice??j?.binanceTrUsdtTry??null,okxTrUsdtTry:j?.okxTrUsdtTry??null,paribuUsdtTry:j?.paribuUsdtTry??null,updatedAt:j?.updatedAt??null,isLive:isFresh && usdtTry!==null};
}
