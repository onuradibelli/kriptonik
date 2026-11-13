import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {numeric,parseSymbolList,isUsdtSymbol,assertApiSuccess,spotRows,loadSpotTickers,loadInstruments,contractRow,bybitOi,etfRows,performanceFromCandles} from '../src/lib/market-sources.ts';
import {binanceLiquidation,okxUsdtContract} from '../src/lib/finance.ts';
import worker from '../worker.ts';
import {TRACKED_BINANCE_SYMBOLS} from '../src/lib/symbols.ts';
const ctx={waitUntil:()=>{},passThroughOnException:()=>{}};
const env={ASSETS:{fetch:async()=>new Response('asset')},LIQ_DB:{prepare:()=>({bind(){return this},run:async()=>({}),all:async()=>({results:[]}),first:async()=>null})}};
async function withFetch(fn:any,run:()=>Promise<void>){const original=globalThis.fetch;globalThis.fetch=fn;try{await run()}finally{globalThis.fetch=original}}
const json=(body:any,status=200)=>Response.json(body,{status});

test('provider application errors are failures even with HTTP 200; empty is not zero',()=>{
 assert.throws(()=>assertApiSuccess({retCode:10001,result:{list:[]}}));assert.throws(()=>assertApiSuccess({code:'50011',data:[]}));
 assert.equal(numeric(null),null);assert.equal(numeric(''),null);assert.equal(numeric('0'),0);assert.equal(numeric('garbage'),null);
});
test('Bybit spot change is converted to percent, volume and quote source retained',()=>{
 const rows=spotRows({retCode:0,time:100,result:{list:[{symbol:'BTCUSDT',lastPrice:'100',price24hPcnt:'0.02',highPrice24h:'110',lowPrice24h:'90',turnover24h:'10000'}]}},'bybit');
 assert.equal(rows[0].priceChangePercent,2);assert.equal(rows[0].quoteVolume,10000);assert.equal(rows[0].source,'bybit');
});
test('Binance outage uses Bybit spot fallback without a fabricated price',async()=>{
 await withFetch(async(url:string)=>url.includes('binance')?json({code:-1,msg:'blocked'},403):json({retCode:0,time:Date.now(),result:{list:[{symbol:'BTCUSDT',lastPrice:'101',price24hPcnt:'0'}]}}),async()=>{
  const result=await loadSpotTickers(['BTCUSDT']);assert.equal(result.items[0].lastPrice,101);assert.equal(result.sources.binance,'unavailable');assert.equal(result.items[0].source,'bybit');
 });
});
test('funding alias maps spot SHIB to a sized derivative without multiplying dollar OI again',()=>{
 const row={symbol:'1000SHIBUSDT',openInterestValue:'500000',openInterest:'100',markPrice:'9'};const map=new Map([[row.symbol,row]]);
 assert.equal(contractRow(map,'SHIBUSDT'),row);assert.equal(bybitOi(row),500000);assert.equal(bybitOi({openInterest:'100',markPrice:'9'}),900);assert.equal(bybitOi({openInterest:''}),null);
});
test('instrument pagination follows cursor and preserves different funding periods',async()=>{
 const calls:string[]=[];await withFetch(async(url:string)=>{calls.push(url);return json({retCode:0,result:{list:[{symbol:calls.length===1?'BTCUSDT':'ALTUSDT',fundingInterval:calls.length===1?480:60}],nextPageCursor:calls.length===1?'next/page':''}})},async()=>{
  const rows=await loadInstruments();assert.equal(rows.length,2);assert.match(calls[1],/cursor=next%2Fpage/);assert.equal(rows[1].fundingInterval,60);
 });
});
test('1h return uses hourly reference while 24h uses actual 24h ticker percentage',()=>{
 const result=performanceFromCandles({lastPrice:'110',prevPrice1h:'100',price24hPcnt:'0.25'},[],Date.now());
 assert.ok(Math.abs(result.returns['1h']!-10)<1e-9);assert.equal(result.returns['24h'],25);assert.equal(result.returns['1y'],null);
});
test('ETF reports sort by report date; real zero is retained and missing assets stay null',()=>{
 const rows=etfRows({code:0,data:[{date:'2026-11-10',total_net_inflow:'-5'},{date:'2026-11-11',total_net_inflow:'0'},{date:'2026-11-09',total_net_inflow:''}]});
 assert.equal(rows.length,3);assert.equal(rows[2].netInflowUsd,null);assert.equal(rows[0].date,'2026-11-11');assert.equal(rows[0].netInflowUsd,0);assert.equal(rows[0].netAssetsUsd,null);
 assert.throws(()=>etfRows({code:400101,message:'bad key'}));
});
test('liquidation sizing uses Binance filled quantity and excludes inverse OKX swaps',()=>{
 assert.equal(binanceLiquidation({s:'BTCUSDT',S:'SELL',q:'10',z:'2',ap:'100',p:'101'})?.usd,200);
 assert.equal(binanceLiquidation({s:'BTCUSDT',S:'???',q:'10',p:'100'}),null);
 assert.equal(okxUsdtContract({instFamily:'BTC-USD',settleCcy:'BTC',ctValCcy:'USD',ctVal:'100'}),null);
 assert.equal(okxUsdtContract({instFamily:'BTC-USDT',settleCcy:'USDT',ctValCcy:'BTC',ctVal:'0.01'}),0.01);
});
test('public endpoint validation rejects malformed input without calling any upstream',async()=>{
 await withFetch(async()=>{throw new Error('must not fetch')},async()=>{
  for(const route of ['/api/spot-tickers?symbols=bad!','/api/derivatives?symbols=bad!','/api/klines?symbol=bad!','/api/performance?symbols=bad!','/api/history?kind=bad','/api/performance-detail?symbol=bad!']){
   const response=await worker.fetch(new Request('https://example.com'+route),env as any,ctx as any);assert.equal(response.status,400,route);
  }
 });
});
test('daily sentiment endpoint preserves genuine zero and source date',async()=>{
 await withFetch(async()=>json({data:[{value:'0',timestamp:'1794484800',value_classification:'Extreme Fear'}]}),async()=>{
  const response=await worker.fetch(new Request('https://example.com/api/fng'),env as any,ctx as any);const body:any=await response.json();assert.equal(body.items[0].value,0);assert.equal(body.items[0].dataUpdatedAt,1794484800000);
 });
});
test('Bitcoin height endpoint fails over to independent Esplora provider',async()=>{
 const calls:string[]=[];await withFetch(async(url:string)=>{calls.push(url);return url.includes('mempool.space')?new Response('outage',{status:503}):new Response('975554')},async()=>{
  const response=await worker.fetch(new Request('https://example.com/api/mempool?kind=height'),env as any,ctx as any);const body:any=await response.json();assert.equal(body.height,975554);assert.equal(body.source,'blockstream.info');assert.equal(calls.length,2);
 });
});
test('ETF unavailable public page and missing API credentials fail explicitly instead of zero flows',async()=>{
 await withFetch(async()=>new Response('outage',{status:503}),async()=>{const response=await worker.fetch(new Request('https://example.com/api/etf-overview'),env as any,ctx as any);assert.equal(response.status,503);const body:any=await response.json();assert.ok(body.error);assert.equal(body.items,undefined);});
});

test('different SHIB derivative naming resolves per venue and candle price stays per coin',async()=>{
 const {contractMultiplier,canonicalContractSymbol,loadKlines}=await import('../src/lib/market-sources.ts');
 const bybit=new Map([['SHIB1000USDT',{symbol:'SHIB1000USDT'}]]);assert.equal(contractRow(bybit,'SHIBUSDT').symbol,'SHIB1000USDT');
 assert.equal(canonicalContractSymbol('SHIB1000USDT'),'SHIBUSDT');assert.equal(contractMultiplier('SHIBUSDT','SHIB1000USDT'),1000);
 await withFetch(async(url:string)=>{assert.match(url,/symbol=SHIB1000USDT/);return json({retCode:0,result:{list:[['1000','0.004','0.005','0.003','0.0045','10']]}})},async()=>{const rows=await loadKlines('SHIBUSDT','D',2);assert.ok(Math.abs(rows[0].close-0.0000045)<1e-12)});
});

test('global market data switches provider when CoinGecko blocks edge requests',async()=>{
 const {loadGlobalMarket}=await import('../src/lib/market-sources.ts');
 await withFetch(async(url:string)=>url.includes('coingecko')?new Response('blocked',{status:403}):json({market_cap_usd:2000000,bitcoin_dominance_percentage:55,volume_24h_usd:40000,last_updated:Math.floor(Date.now()/1000)}),async()=>{
  const result=await loadGlobalMarket();assert.equal(result.source,'coinpaprika');assert.equal(result.btcDominancePct,55);assert.deepEqual(result.unavailable,['coingecko']);
 });
});


test('the entire published spot inventory accepts single-letter and Unicode exchange symbols',()=>{
 const pairs=[...TRACKED_BINANCE_SYMBOLS.map(s=>s+'USDT'),'USDTTRY'];
 assert.deepEqual(parseSymbolList(pairs.join(',')),pairs);
 for(const symbol of ['SUSDT','UUSDT','币安人生USDT','1000PEPEUSDT'])assert.equal(isUsdtSymbol(symbol),true);
 for(const symbol of ['BTC/USDT','../USDT','BTC USDT','USDT','<svg>USDT'])assert.equal(isUsdtSymbol(symbol),false);
 assert.throws(()=>parseSymbolList('BTCUSDT,../USDT'));
});
