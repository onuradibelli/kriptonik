import {test} from 'node:test';
import assert from 'node:assert/strict';
import {coinMatches} from '../src/lib/coin-search.ts';
import {evaluatePriceAlarms} from '../src/lib/price-alarms.ts';
import {binanceMarkRows,binanceFundingSnapshot,loadBinanceFunding} from '../src/lib/binance-funding.ts';
import {playAlarmAudio} from '../src/lib/alarm-audio.ts';
test('coin autocomplete ranks exact symbols, matches accents and excludes existing comparison choices',()=>{
 const coins=[{slug:'bitcoin',name:'Bitcoin',symbol:'BTC'},{slug:'bitcoin-cash',name:'Bitcoin Cash',symbol:'BCH'},{slug:'ethereum',name:'Ethereum',symbol:'ETH'},{slug:'test',name:'İstanbul',symbol:'IST'}];
 assert.equal(coinMatches(coins,'btc')[0].slug,'bitcoin');assert.equal(coinMatches(coins,'bit').length,2);assert.equal(coinMatches(coins,'istanbul')[0].symbol,'IST');assert.deepEqual(coinMatches(coins,'btc',['bitcoin']),[]);assert.equal(coinMatches(coins,'zzz').length,0);
});
test('above and below alarms fire at inclusive boundaries without requiring notification permission',()=>{
 const alarms=[{id:'a',symbol:'BTC',targetUsd:100,direction:'above' as const},{id:'b',symbol:'ETH',targetUsd:200,direction:'below' as const}];
 const result=evaluatePriceAlarms(alarms,s=>s==='BTC'?100:200,1234);assert.equal(result.fired.length,2);assert.ok(result.alarms.every(a=>a.triggeredAt===1234));assert.equal(evaluatePriceAlarms(result.alarms,()=>100,1235).fired.length,0);assert.ok(alarms.every(a=>!('triggered' in a)));
});
test('alarms ignore unavailable, invalid and zero prices; rearming permits one new trigger',()=>{
 const a={id:'a',symbol:'BTC',targetUsd:100,direction:'above' as const};
 for(const p of [null,undefined,0,NaN,Infinity])assert.equal(evaluatePriceAlarms([a],()=>p).fired.length,0);
 assert.equal(evaluatePriceAlarms([{...a,triggered:true}],()=>101).fired.length,0);assert.equal(evaluatePriceAlarms([{...a,triggered:false}],()=>101).fired.length,1);assert.equal(evaluatePriceAlarms([a],()=>99).fired.length,0);
});
test('audio cannot claim to play before a browser gesture enables its context',async()=>{assert.equal(await playAlarmAudio(),false)});
test('Binance mark-price adapter preserves zero rates and rejects stale, invalid and coin-margined rows',()=>{
 const now=Date.now(),valid={e:'markPriceUpdate',s:'BTCUSDT',r:'0',p:'100',E:now,T:now+10000,st:1};
 assert.equal(binanceMarkRows([valid],now)[0].lastFundingRate,0);assert.equal(binanceMarkRows([{...valid,r:''},{...valid,st:2},{...valid,E:now-180000},{...valid,p:'NaN'}],now).length,0);assert.equal(binanceMarkRows({data:[valid]},now).length,1);
});
test('REST 403 falls back to the official WebSocket and shares one validated snapshot',async()=>{
 const originalFetch=globalThis.fetch,originalWs=globalThis.WebSocket;let calls=0,sockets=0;
 class Socket extends EventTarget{constructor(url:string){super();sockets++;assert.equal(url,'wss://fstream.binance.com/market/ws/!markPrice@arr');setTimeout(()=>this.dispatchEvent(new MessageEvent('message',{data:JSON.stringify([{e:'markPriceUpdate',s:'BTCUSDT',r:'0.0001',p:'100',E:Date.now(),T:Date.now()+10000,st:1}])})),0)}close(){}}
 globalThis.fetch=async()=>{calls++;return new Response('blocked',{status:403})};globalThis.WebSocket=Socket as any;
 try{const [a,b]=await Promise.all([loadBinanceFunding(),loadBinanceFunding()]);assert.equal(a.transport,'websocket');assert.equal(a.items[0].lastFundingRate,0.0001);assert.deepEqual(a,b);assert.equal(calls,1);assert.equal(sockets,1);await loadBinanceFunding();assert.equal(calls,1);}finally{globalThis.fetch=originalFetch;globalThis.WebSocket=originalWs;}
});
test('an unresponsive Binance stream fails explicitly instead of returning empty rates as live',async()=>{
 const original=globalThis.WebSocket;class Socket extends EventTarget{close(){}};globalThis.WebSocket=Socket as any;
 try{await assert.rejects(binanceFundingSnapshot(5),/alınamadı/);}finally{globalThis.WebSocket=original;}
});
test('Cloudflare Upgrade transport accepts the socket before consuming a funding snapshot',async()=>{
 const originalFetch=globalThis.fetch,originalPair=(globalThis as any).WebSocketPair;let accepted=false;
 class Socket extends EventTarget{accept(){accepted=true;setTimeout(()=>this.dispatchEvent(new MessageEvent('message',{data:JSON.stringify([{e:'markPriceUpdate',s:'BTCUSDT',r:'-0.001',p:'2000',E:Date.now(),T:Date.now()+10000,st:1}])})),0)}close(){}}
 (globalThis as any).WebSocketPair=class {};
 globalThis.fetch=async(input:any,init:any)=>{assert.equal(String(input),'https://fstream.binance.com/market/ws/!markPrice@arr');assert.equal(init.headers.Upgrade,'websocket');return {webSocket:new Socket()} as any;};
 try{const rows=await binanceFundingSnapshot();assert.equal(accepted,true);assert.equal(rows[0].lastFundingRate,-0.001);}finally{globalThis.fetch=originalFetch;if(originalPair===undefined)delete (globalThis as any).WebSocketPair;else (globalThis as any).WebSocketPair=originalPair;}
});


test('browser Binance fallback preserves venue data, exact zero rates and contract aliases',async()=>{
 const {mergeBinanceFunding}=await import('../src/lib/binance-funding-merge.ts');
 const now=Date.now();
 const source={BTCUSDT:{funding:{binance:0.0001,bybit:-0.0002},binanceFundingIntervalHours:8},SHIBUSDT:{funding:{binance:null,bybit:0.0003},binanceFundingIntervalHours:null,providerSymbols:{binance:null,bybit:'SHIB1000USDT'}}};
 const result=mergeBinanceFunding(source,[{symbol:'BTCUSDT',lastFundingRate:0.2,markPrice:70000,time:now},{symbol:'1000SHIBUSDT',lastFundingRate:0,markPrice:0.004,time:now,nextFundingTime:now+3600000}]);
 assert.equal(result.BTCUSDT,source.BTCUSDT);
 assert.equal(result.SHIBUSDT.funding.binance,0);
 assert.equal(result.SHIBUSDT.funding.bybit,0.0003);
 assert.equal((result.SHIBUSDT as any).binanceMarkPrice,0.000004);
 assert.equal(result.SHIBUSDT.binanceFundingIntervalHours,null);
 assert.equal(result.SHIBUSDT.providerSymbols.binance,'1000SHIBUSDT');
 assert.equal(source.SHIBUSDT.funding.binance,null);
 const stale=mergeBinanceFunding(source,[{symbol:'1000SHIBUSDT',lastFundingRate:0.1,markPrice:0.004,time:now-120001}],now);
 assert.equal(stale.SHIBUSDT.funding.binance,null);
});


test('Binance snapshot waits for crypto after a separate TradFi message',async()=>{
 const original=globalThis.WebSocket;
 class Socket extends EventTarget{constructor(){super();setTimeout(()=>this.dispatchEvent(new MessageEvent('message',{data:JSON.stringify([{e:'markPriceUpdate',s:'XAUUSDT',r:'0.0001',p:'4000',E:Date.now()}])})),0);setTimeout(()=>this.dispatchEvent(new MessageEvent('message',{data:JSON.stringify([{e:'markPriceUpdate',s:'BTCUSDT',r:'0.0002',p:'70000',E:Date.now()}])})),5)}close(){}}
 globalThis.WebSocket=Socket as any;
 try{const rows=await binanceFundingSnapshot(1000);assert.equal(rows.some(r=>r.symbol==='BTCUSDT'),true);assert.equal(rows.some(r=>r.symbol==='XAUUSDT'),true);}finally{globalThis.WebSocket=original;}
});
