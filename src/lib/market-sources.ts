import {loadSpotBook} from './spot-book.ts';
/** Public market-data adapters. No authenticated trading endpoints. */
export function numeric(value: unknown): number | null {
  if (value === null || value === undefined || (typeof value==='string' && value.trim()==='') || typeof value === 'boolean') return null;
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) ? n : null;
}
export function positive(value: unknown): number | null { const n = numeric(value); return n !== null && n > 0 ? n : null; }
export function assertApiSuccess(data: any): void {
  if (!data || typeof data !== 'object') throw new Error('API JSON gövdesi geçersiz');
  if (data.retCode !== undefined && Number(data.retCode) !== 0) throw new Error('Bybit API hata kodu: ' + data.retCode);
  if (data.code !== undefined && Number(data.code) !== 0) throw new Error('Sağlayıcı API hata kodu: ' + data.code);
  if (data.success === false || data.result === 'error' || data.error) throw new Error('Sağlayıcı başarısız yanıt verdi');
}
export async function sourceFetch(url: string, init: RequestInit = {}): Promise<Response> {
  const response = await fetch(url, { ...init, signal: init.signal || AbortSignal.timeout(10000) });
  if (!response.ok) throw new Error(`${new URL(url).hostname}: HTTP ${response.status}`);
  return response;
}
export async function marketJson(url: string, init: RequestInit = {}): Promise<any> {
  const response = await sourceFetch(url, { ...init, headers: { Accept: 'application/json', ...init.headers } });
  const data = await response.json(); assertApiSuccess(data); return data;
}
export function parseSymbolList(value: string | null, max = 1000): string[] | null {
  if (!value) return null;
  const symbols = [...new Set(value.split(',').map((s) => s.trim().toUpperCase()).filter(Boolean))];
  if (!symbols.length || symbols.length > max || symbols.some((s) => !isUsdtSymbol(s) && s !== 'USDTTRY')) throw new Error('Geçersiz sembol listesi');
  return symbols;
}
export function isUsdtSymbol(symbol: string) {
  return typeof symbol === 'string' && /^[\p{L}\p{N}]{1,24}USDT$/u.test(symbol);
}
export function spotRows(data: any, source: 'binance' | 'bybit'): any[] {
  assertApiSuccess(data);
  const list = source === 'binance' ? data : data.result?.list;
  if (!Array.isArray(list)) throw new Error('Ticker dizisi yok');
  return list.filter((r) => typeof r.symbol === 'string' && (r.symbol.endsWith('USDT') || r.symbol === 'USDTTRY') && positive(r.lastPrice) !== null && numeric(source==='bybit'?r.price24hPcnt:r.priceChangePercent)!==null).map((r) => ({
    symbol: r.symbol, lastPrice: positive(r.lastPrice), priceChangePercent: source === 'bybit' ? (numeric(r.price24hPcnt) === null ? null : numeric(r.price24hPcnt)! * 100) : numeric(r.priceChangePercent),
    highPrice: positive(r.highPrice24h ?? r.highPrice), lowPrice: positive(r.lowPrice24h ?? r.lowPrice), quoteVolume: numeric(r.turnover24h ?? r.quoteVolume),
    source, dataUpdatedAt: numeric(source === 'bybit' ? data.time : r.closeTime),
  }));
}
async function fetchSpotTickers(symbols:string[]|null=null){
 const book=await loadSpotBook(),map=new Map<string,any>();
 for(const venue of ['Binance','Bybit','OKX','Gate','KuCoin','Bitget','MEXC'])for(const r of book.items)if(r.venue===venue&&r.quote==='USDT'&&r.change24h!==null&&!map.has(r.symbol+'USDT'))map.set(r.symbol+'USDT',{symbol:r.symbol+'USDT',lastPrice:r.price,priceChangePercent:r.change24h,highPrice:r.high,lowPrice:r.low,quoteVolume:r.volume,source:venue.toLowerCase(),dataUpdatedAt:r.dataUpdatedAt??r.observedAt});
 const tr=book.items.find(r=>r.symbol==='USDT'&&r.quote==='TRY');if(tr)map.set('USDTTRY',{symbol:'USDTTRY',lastPrice:tr.price,priceChangePercent:tr.change24h??0,highPrice:tr.high,lowPrice:tr.low,quoteVolume:tr.volume,source:tr.venue.toLowerCase(),dataUpdatedAt:tr.dataUpdatedAt??tr.observedAt});
 const items=symbols?symbols.map(s=>map.get(s)).filter(Boolean):[...map.values()];if(!items.length)throw new Error('Spot fiyat kaynakları veri döndürmedi');return {ok:true,updatedAt:book.updatedAt,items,sources:{...book.sources,binance:book.sources.Binance?.status??'unavailable',bybit:book.sources.Bybit?.status??'unavailable'}};
}
export async function loadKlines(symbol: string, interval = 'D', limit = 370, category: 'spot' | 'linear' = 'linear') {
  if (!isUsdtSymbol(symbol)) throw new Error('Geçersiz sembol');
  const providerSymbol=category==='linear'?(BYBIT_SYMBOL_ALIASES[symbol]||symbol):symbol;
  const multiplier=contractMultiplier(symbol,providerSymbol);
  const j = await marketJson(`https://api.bybit.com/v5/market/kline?category=${category}&symbol=${providerSymbol}&interval=${interval}&limit=${limit}`);
  if (!Array.isArray(j.result?.list) || !j.result.list.length) throw new Error('Mum verisi yok');
  const rows = j.result.list.map((r: any[]) => ({ ts: numeric(r[0]), open: positive(r[1]), high: positive(r[2]), low: positive(r[3]), close: positive(r[4]), volume: numeric(r[5]) })).filter((r: any) => r.ts !== null && r.open !== null && r.high !== null && r.low !== null && r.close !== null).sort((a: any, b: any) => a.ts - b.ts);
  if (!rows.length) throw new Error('Geçerli mum verisi yok');
  return rows.map((row:any)=>({...row,open:row.open/multiplier,high:row.high/multiplier,low:row.low/multiplier,close:row.close/multiplier}));
}
export function trailingReturn(rows: Array<{ ts: number; close: number }>, current: number, now: number, hours: number): number | null {
  const target = now - hours * 3600_000;
  const row = [...rows].reverse().find((r) => r.ts <= target);
  // A historical gap must not masquerade as the requested lookback.
  if (!row || target - row.ts > 3600_000 || !positive(row.close) || !positive(current)) return null;
  return (current / row.close - 1) * 100;
}
export function etfRows(data: any): any[] {
  assertApiSuccess(data);
  if (!Array.isArray(data.data)) throw new Error('ETF veri dizisi yok');
  const rows = data.data.filter((r: any) => r && typeof r === 'object').map((r: any) => ({ date: String(r.date || '').slice(0, 10), netInflowUsd: numeric(r.total_net_inflow), valueTradedUsd: numeric(r.total_value_traded), netAssetsUsd: numeric(r.total_net_assets), cumNetInflowUsd: numeric(r.cum_net_inflow) })).filter((r: any) => /^\d{4}-\d{2}-\d{2}$/.test(r.date) && Number.isFinite(Date.parse(r.date + 'T00:00:00Z')) && new Date(r.date + 'T00:00:00Z').toISOString().slice(0,10) === r.date).sort((a: any, b: any) => b.date.localeCompare(a.date));
  return rows.filter((r: any, index: number) => !index || rows[index - 1].date !== r.date);
}
export function bybitOi(row: any): number | null {
  const reported = numeric(row?.openInterestValue);
  if (reported !== null && reported >= 0) return reported;
  const quantity = numeric(row?.openInterest), price = positive(row?.markPrice);
  return quantity !== null && quantity >= 0 && price !== null ? quantity * price : null;
}
export const CONTRACT_ALIASES: Record<string, string[]> = {
  SHIBUSDT: ['1000SHIBUSDT','SHIB1000USDT'], PEPEUSDT: ['1000PEPEUSDT'], BONKUSDT: ['1000BONKUSDT'], FLOKIUSDT: ['1000FLOKIUSDT'], LUNCUSDT: ['1000LUNCUSDT'], XECUSDT: ['1000XECUSDT'], BTTUSDT: ['1000BTTUSDT'], MOGUSDT: ['1000000MOGUSDT'], BABYDOGEUSDT: ['1000000BABYDOGEUSDT'], SATSUSDT: ['10000SATSUSDT'],
};
export function contractRow(map: Map<string, any>, symbol: string) { return map.get(symbol) || (CONTRACT_ALIASES[symbol] || []).map((s) => map.get(s)).find(Boolean); }
export async function loadInstruments(): Promise<any[]> {
  const rows: any[] = []; let cursor = '';
  for (let page = 0; page < 6; page++) {
    const j = await marketJson('https://api.bybit.com/v5/market/instruments-info?category=linear&limit=1000' + (cursor ? '&cursor=' + encodeURIComponent(cursor) : ''));
    if (!Array.isArray(j.result?.list)) throw new Error('Enstrüman listesi yok');
    rows.push(...j.result.list); const next = j.result.nextPageCursor || ''; if (!next || next === cursor) break; cursor = next;
  }
  return rows;
}
export function performanceFromCandles(ticker: any, daily: any[], now = Date.now()) {
  const price = positive(ticker?.lastPrice);
  if (price === null) throw new Error('Geçerli son fiyat yok');
  const fromPrice = (reference: number | null) => reference ? (price / reference - 1) * 100 : null;
  const returns: Record<string, number | null> = { '1h': fromPrice(positive(ticker.prevPrice1h)), '24h': numeric(ticker.price24hPcnt) === null ? null : numeric(ticker.price24hPcnt)! * 100 };
  const referenceTimes: Record<string, number | null> = {};
  for (const [label, days] of Object.entries({ '7d': 7, '14d': 14, '30d': 30, '60d': 60, '90d': 90, '200d': 200, '1y': 365 })) {
    const target = now - days * 86400000;
    const row = [...daily].reverse().find((r: any) => r.ts + 86400000 <= target);
    const end = row ? row.ts + 86400000 : null;
    returns[label] = row && target - end! < 86400000 ? fromPrice(row.close) : null;
    referenceTimes[label] = end;
  }
  return { price, returns, referenceTimes, high370: daily.length ? Math.max(...daily.map((r: any) => r.high)) : null, low370: daily.length ? Math.min(...daily.map((r: any) => r.low)) : null };
}
export const BYBIT_SYMBOL_ALIASES: Record<string,string>={SHIBUSDT:'SHIB1000USDT',PEPEUSDT:'1000PEPEUSDT',BONKUSDT:'1000BONKUSDT',FLOKIUSDT:'1000FLOKIUSDT',LUNCUSDT:'1000LUNCUSDT',XECUSDT:'1000XECUSDT',BTTUSDT:'1000BTTUSDT',MOGUSDT:'1000000MOGUSDT',BABYDOGEUSDT:'1000000BABYDOGEUSDT',SATSUSDT:'10000SATSUSDT'};
export function canonicalContractSymbol(symbol:string){return Object.keys(CONTRACT_ALIASES).find(key=>CONTRACT_ALIASES[key].includes(symbol))||symbol;}
export function contractMultiplier(requested:string,providerSymbol:string){
 if(requested===providerSymbol)return 1;
 if(!(CONTRACT_ALIASES[requested]||[]).includes(providerSymbol))return 1;
 if(providerSymbol.startsWith('1000000'))return 1000000;
 if(providerSymbol.startsWith('10000'))return 10000;
 return 1000;
}

let spotSnapshot:any=null,spotSnapshotAt=0,spotPending:Promise<any>|null=null;
export async function loadSpotTickers(symbols:string[]|null=null){
 if(!spotSnapshot||Date.now()-spotSnapshotAt>10000){if(!spotPending)spotPending=fetchSpotTickers().then(payload=>{spotSnapshot=payload;spotSnapshotAt=Date.now();return payload}).finally(()=>{spotPending=null});await spotPending;}
 const items=symbols?symbols.map(s=>spotSnapshot.items.find(r=>r.symbol===s)).filter(Boolean):spotSnapshot.items;
 if(!items.length)throw new Error('İstenen spot sembollerde veri yok');return{...spotSnapshot,items};
}
export interface GlobalMarket {source:string;totalMarketCapUsd:number;btcDominancePct:number;volume24hUsd:number|null;dataUpdatedAt:number|null;fetchedAt:number;unavailable:string[];providerErrors:Record<string,string>;stale:boolean}
let globalSnapshot:GlobalMarket|null=null,globalPending:Promise<GlobalMarket>|null=null;
export async function loadGlobalMarket({force=false}={}):Promise<GlobalMarket>{
 if(!force&&globalSnapshot&&!globalSnapshot.stale&&Date.now()-globalSnapshot.fetchedAt<180000)return globalSnapshot;
 if(!force&&globalPending)return globalPending;
 const run=async()=>{
  const unavailable:string[]=[],providerErrors:Record<string,string>={};
  const providers=[['coingecko','https://api.coingecko.com/api/v3/global'],['coinpaprika','https://api.coinpaprika.com/v1/global'],['coinlore','https://api.coinlore.net/api/global/']];
  for(const [source,url] of providers){try{
   const raw=await marketJson(url,{signal:AbortSignal.timeout(5000)});
   const j=source==='coingecko'?raw.data:source==='coinlore'?raw[0]:raw;
   const cap=positive(source==='coingecko'?j?.total_market_cap?.usd:source==='coinlore'?j?.total_mcap:j?.market_cap_usd);
   const dom=numeric(source==='coingecko'?j?.market_cap_percentage?.btc:source==='coinlore'?j?.btc_d:j?.bitcoin_dominance_percentage);
   if(cap===null||dom===null||dom<=0||dom>100)throw new Error('Geçersiz global piyasa şeması');
   const stamp=positive(source==='coingecko'?j.updated_at:source==='coinpaprika'?j.last_updated:null);
   if(stamp&&(Date.now()-stamp*1000>6*3600000||stamp*1000>Date.now()+60000))throw new Error('Sağlayıcı verisi güncel değil');
   const value:GlobalMarket={source,totalMarketCapUsd:cap,btcDominancePct:dom,volume24hUsd:positive(source==='coingecko'?j.total_volume?.usd:source==='coinlore'?j.total_volume:j.volume_24h_usd),dataUpdatedAt:stamp?stamp*1000:null,fetchedAt:Date.now(),unavailable,providerErrors,stale:false};
   globalSnapshot=value;return value;
  }catch(error){unavailable.push(source);providerErrors[source]=error instanceof Error?error.message:'Erişilemedi';}}
  if(globalSnapshot&&Date.now()-globalSnapshot.fetchedAt<6*3600000)return {...globalSnapshot,stale:true,unavailable,providerErrors};
  throw new Error('Global piyasa kaynakları erişilemiyor: '+Object.entries(providerErrors).map(([s,e])=>`${s}: ${e}`).join('; '));
 };
 const pending=run();if(!force)globalPending=pending;
 try{return await pending}finally{if(globalPending===pending)globalPending=null;}
}
