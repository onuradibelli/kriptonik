export type SpotQuote={venue:string;symbol:string;quote:string;pair:string;price:number;bid:number|null;ask:number|null;change24h:number|null;high:number|null;low:number|null;volume:number|null;dataUpdatedAt:number|null;observedAt:number};
const num=(v:any)=>v!==null&&v!==undefined&&v!==''&&Number.isFinite(Number(v))?Number(v):null;
const pos=(v:any)=>{const n=num(v);return n!==null&&n>0?n:null};
export const SPOT_SOURCES=[
 ['binance','Binance','https://data-api.binance.vision/api/v3/ticker/24hr'],['bybit','Bybit','https://api.bybit.com/v5/market/tickers?category=spot'],['okx','OKX','https://www.okx.com/api/v5/market/tickers?instType=SPOT'],['gate','Gate','https://api.gateio.ws/api/v4/spot/tickers'],['kucoin','KuCoin','https://api.kucoin.com/api/v1/market/allTickers'],['bitget','Bitget','https://api.bitget.com/api/v2/spot/market/tickers'],['mexc','MEXC','https://api.mexc.com/api/v3/ticker/24hr'],['binance-tr','Binance TR','https://api.binance.me/api/v3/ticker/24hr'],['bybit-tr','Bybit TR','https://api.bybit.tr/v5/market/tickers?category=spot'],['okx-tr','OKX TR','https://tr.okx.com/api/v5/market/tickers?instType=SPOT'],['btcturk','BtcTürk','https://api.btcturk.com/api/v2/ticker'],['paribu','Paribu','https://api.paribu.com/market/ticker']
] as const;
export function parseSpotBook(id:string,venue:string,j:any,now=Date.now()):SpotQuote[]{
 if(j?.retCode!==undefined&&Number(j.retCode)!==0||j?.success===false||j?.code!==undefined&&!['0','00000','200000'].includes(String(j.code)))throw new Error('Sağlayıcı hata yanıtı');
 const list=Array.isArray(j)?j:j.result?.list??j.data?.ticker??j.data;
 if(!Array.isArray(list))throw new Error('Spot ticker dizisi yok');
 return list.flatMap(r=>{const raw=String(r.instId??r.currency_pair??r.pair??r.market??r.symbol??'').toUpperCase().replace(/[_-]/g,'');const match=raw.match(/^(.+?)(USDT|USDC|TRY|TL|USD)$/);if(!match)return[];const symbol=match[1],quote=match[2]==='TL'?'TRY':match[2];
  if(['binance-tr','bybit-tr','okx-tr','btcturk','paribu'].includes(id)&&quote!=='TRY')return[];
  const price=pos(r.lastPrice??r.lastPr??r.last),open=pos(r.open24h??r.prevPrice24h??r.open??r.first);
  if(price===null)return[];
  const ratio=num(r.price24hPcnt??r.changeRate??r.change24h);
  const change=id==='mexc'&&num(r.priceChangePercent)!==null?Number(r.priceChangePercent)*100:ratio!==null?ratio*100:num(r.dailyPercent??r.percentage??r.change_percentage??r.priceChangePercent)??(open?(price/open-1)*100:null);
  const stamp=pos(r.ts??r.timestamp??r.closeTime??j.time??j.requestTime??j.data?.time);
  if(stamp&&Math.abs(now-stamp)>300000)return[];
  return [{venue,symbol,quote,pair:symbol+'/'+quote,price,bid:pos(r.bid1Price??r.bidPx??r.bidPr??r.buy??r.highest_bid??r.bidPrice??r.bid),ask:pos(r.ask1Price??r.askPx??r.askPr??r.sell??r.lowest_ask??r.askPrice??r.ask),change24h:change,high:pos(r.highPrice24h??r.highPrice??r.high24h??r.high_24h??r.high),low:pos(r.lowPrice24h??r.lowPrice??r.low24h??r.low_24h??r.low),volume:pos(r.turnover24h??r.quoteVolume??r.volCcy24h??r.quote_volume??r.volValue??r.usdtVolume),dataUpdatedAt:stamp,observedAt:now}];
 });
}
let snapshot:{items:SpotQuote[];sources:any;updatedAt:string}|null=null,at=0,pending:Promise<NonNullable<typeof snapshot>>|null=null;
export async function loadSpotBook(){
 if(snapshot&&Date.now()-at<30000)return snapshot;if(pending)return pending;
 pending=(async()=>{const sources:any={},items:SpotQuote[]=[];await Promise.all(SPOT_SOURCES.map(async([id,venue,url])=>{try{const r=await fetch(url,{headers:{Accept:'application/json'},signal:AbortSignal.timeout(6500),cf:{cacheTtl:30,cacheEverything:true}} as any);if(!r.ok)throw new Error('HTTP '+r.status);const rows=parseSpotBook(id,venue,await r.json());if(!rows.length)throw new Error('Geçerli spot paritesi yok');items.push(...rows);sources[venue]={status:'available',pairs:rows.length}}catch(e){sources[venue]={status:'unavailable',detail:e instanceof Error?e.message:'Kaynak alınamadı'}}}));if(!items.length)throw new Error('Spot kaynaklarına erişilemedi');at=Date.now();return snapshot={items,sources,updatedAt:new Date(at).toISOString()}})();try{return await pending}finally{pending=null}
}
export function pickSpotQuotes(items:SpotQuote[],symbol:string){
 const rows=items.filter(r=>r.symbol===symbol),venues=[...new Set(rows.map(r=>r.venue))];
 return venues.sort((a,b)=>SPOT_SOURCES.findIndex(s=>s[1]===a)-SPOT_SOURCES.findIndex(s=>s[1]===b)).map(v=>{const priority=v.includes('TR')||['BtcTürk','Paribu'].includes(v)?['TRY','USDT','USDC','USD']:['USDT','USDC','USD','TRY'];return rows.filter(r=>r.venue===v).sort((a,b)=>priority.indexOf(a.quote)-priority.indexOf(b.quote))[0]});
}
