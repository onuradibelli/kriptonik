import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {parseSpotBook,pickSpotQuotes} from '../src/lib/spot-book.ts';
import {parseEtfWeb} from '../src/lib/etf-web.ts';
import {ETF_ASSETS} from '../src/lib/etf-data.ts';
import {liquidationEvent,parseLiquidationMessage,storeLiquidationEvents,observedLiquidations} from '../src/lib/liquidation-events.ts';
const now=Date.now();
test('spot adapters retain direct TRY quotes and distinguish MEXC ratios from Binance percentages',()=>{
 const raw=[{symbol:'BTCUSDT',lastPrice:'100',priceChangePercent:'0.02',closeTime:now}];assert.equal(parseSpotBook('mexc','MEXC',raw)[0].change24h,2);assert.equal(parseSpotBook('binance','Binance',raw)[0].change24h,0.02);
 const tr=parseSpotBook('paribu','Paribu',[{market:'btc_tl',last:'3000000',percentage:'0'}]);assert.equal(tr[0].quote,'TRY');assert.equal(tr[0].price,3000000);assert.equal(tr[0].change24h,0);
 assert.equal(pickSpotQuotes([...tr,...parseSpotBook('okx','OKX',{code:'0',data:[{instId:'BTC-USDT',last:'100',ts:now}]})],'BTC').length,2);
 assert.equal(parseSpotBook('binance','Binance',[{symbol:'BTCUSDT',lastPrice:'100',closeTime:now-600000}]).length,0);
});
test('public ETF snapshot includes all 15 assets, pending statuses and genuine zeros on one report day',()=>{
 const date=new Date().toISOString().slice(0,10),rows=ETF_ASSETS.map(([symbol])=>({symbol,dataDate:date,oneDayNetInflow:symbol==='BTC'?-47:0,thirtyDayNetInflow:1,cumNetInflow:2,netAssets:3,valueTraded:4,etfCount:1,updateStatus:symbol==='BTC'?1:2}));
 const html='<script id="__NEXT_DATA__" type="application/json">'+JSON.stringify({props:{pageProps:{summaryRows:rows}}})+'</script>';
 const j=parseEtfWeb(html);assert.equal(j.items.length,15);assert.equal(j.summary.netInflow1d,-47);assert.equal(j.summary.date,date);assert.equal(j.items.find(r=>r.symbol==='HYPE')?.netInflow1d,0);assert.equal(j.items[0].status,'pending');assert.throws(()=>parseEtfWeb(html.replace('oneDayNetInflow','otherField')),/eksik/);assert.throws(()=>parseEtfWeb('<html>challenge</html>'));
});
test('liquidation adapters use actual contract units and the liquidated position side',()=>{
 const linear=parseLiquidationMessage('Bybit','linear',{topic:'allLiquidation.BTCUSDT',data:[{s:'BTCUSDT',S:'Buy',v:'2',p:'100',T:now}]});assert.equal(linear[0].usd,200);assert.equal(linear[0].side,'long');
 const inverse=parseLiquidationMessage('Bybit','inverse',{topic:'allLiquidation.BTCUSD',data:[{s:'BTCUSD',S:'Sell',v:'200',p:'70000',T:now}]});assert.equal(inverse[0].usd,200);assert.equal(inverse[0].symbol,'BTCUSDT');
 const gate=parseLiquidationMessage('Gate','USDT',{channel:'futures.public_liquidates',event:'update',result:[{contract:'BTC_USDT',size:-10,price:'100',time:now}]},new Map([['BTC_USDT',{quanto_multiplier:'0.01'}]]));assert.equal(gate[0].usd,10);assert.equal(gate[0].side,'long');
 const bitget=parseLiquidationMessage('Bitget','USDT-FUTURES',{arg:{topic:'liquidation'},data:[{symbol:'BTCUSDT',side:'buy',amount:'37.722858',price:'89000',ts:now}]});assert.equal(bitget[0].usd,37.722858);assert.equal(bitget[0].side,'long');assert.match(bitget[0].id,/:bitget-quote-v1$/);
 const lighter=parseLiquidationMessage('Lighter','PERPETUAL',{channel:'trade:1',liquidation_trades:[{type:'liquidation',market_id:1,usd_amount:'72.249555',timestamp:now,trade_id_str:'40068615476',taker_position_size_before:'-0.00105'},{type:'deleverage',market_id:1,usd_amount:'5',timestamp:now,taker_position_size_before:'1'}]},new Map([['lighter:1',{symbol:'BTC'}]]));assert.equal(lighter.length,1);assert.equal(lighter[0].usd,72.249555);assert.equal(lighter[0].side,'short');assert.equal(lighter[0].symbol,'BTCUSDT');
 const cm=parseLiquidationMessage('Binance','COIN-M',{e:'forceOrder',o:{s:'BTCUSD_PERP',S:'SELL',z:'3',ap:'70000',T:now}},new Map([['BTCUSD_PERP',{contractSize:100}]]));assert.equal(cm[0].usd,300);assert.equal(cm[0].symbol,'BTCUSDT');
 const merged=parseLiquidationMessage('Binance','USDT-M',{e:'forceOrder',st:2,o:{s:'BTCUSD_PERP',S:'SELL',z:'3',ap:'70000',T:now}},new Map([['BTCUSD_PERP',{contractSize:100}]]));assert.equal(merged[0].usd,300);assert.equal(merged[0].id,cm[0].id);assert.equal(parseLiquidationMessage('Binance','USDT-M',{e:'forceOrder',st:2,o:{s:'BTCUSD_PERP',S:'SELL',z:'3',ap:'70000',T:now}}).length,0);assert.equal(parseLiquidationMessage('Binance','USDT-M',{e:'forceOrder',o:{s:'BTCUSDT',S:'SELL',z:'0',q:'3',ap:'70000',T:now}}).length,0);
 const okx=parseLiquidationMessage('OKX','SWAP',{arg:{channel:'liquidation-orders'},data:[{instId:'BTC-USDT-SWAP',details:[{sz:'2',bkPx:'100',posSide:'long',ts:now}]}]},new Map([['BTC-USDT-SWAP',{ctVal:'0.01',ctValCcy:'BTC'}]]));assert.equal(okx[0].usd,2);
 assert.equal(liquidationEvent('A','P','BTCUSDT','long',Infinity,now),null);assert.equal(liquidationEvent('A','P','BTCUSDT','long',10,now-50*3600000),null);
});
test('one canonical event ledger deduplicates WS/history and sums only the selected event-time window',async()=>{
 const sql=new DatabaseSync(':memory:');
 const env={LIQ_DB:{prepare(query:string){let args:any[]=[];return{bind(...values:any[]){args=values;return this},async run(){return sql.prepare(query).run(...args)},async all(){return{results:sql.prepare(query).all(...args)}},async first(){return sql.prepare(query).get(...args)??null}}},async batch(rows:any[]){return Promise.all(rows.map(s=>s.run()))}}};
 const old=liquidationEvent('Bybit','LINEAR','BTCUSDT','long',100,now-2*3600000)!;
 const recent=liquidationEvent('Bitget','usdt-futures','ETHUSDT','short',50,now-1000)!;
 const replay=liquidationEvent('Bitget','USDT-FUTURES','ETHUSDT','short',50,now-1000)!;
 assert.equal(recent.id,replay.id);await storeLiquidationEvents(env,[old,recent,replay]);await storeLiquidationEvents(env,[recent]);
 sql.prepare("INSERT INTO liquidation_events_v2 VALUES(?,?,?,?,?,?,?,?)").run('Bitget:old','Bitget','USDT-FUTURES','BTCUSDT','BTCUSDT','long',1000000000,now);
 const day=await observedLiquidations(env,24),hour=await observedLiquidations(env,1);assert.equal(day.total.count,2);assert.equal(day.total.longUsd,100);assert.equal(day.total.shortUsd,50);assert.equal(hour.total.count,1);assert.equal(hour.total.longUsd,0);assert.equal(hour.venues[0].venue,'Bitget');assert.equal(hour.venues[0].longUsd,0);assert.equal(hour.venues[0].shortUsd,50);sql.close();
});

test('durable collector accepts public WebSocket frames and explicitly reports an upgrade failure',async()=>{
 const {LiquidationCollector}=await import('../src/lib/liquidation-collector.ts');const original=globalThis.fetch;const statuses:any[]=[];
 class Socket extends EventTarget{readyState=1;send(){}close(){this.readyState=3}accept(){this.dispatchEvent(new MessageEvent('message',{data:JSON.stringify({topic:'allLiquidation.BTCUSDT',data:[{s:'BTCUSDT',S:'Buy',v:'2',p:'100',T:Date.now()}]})}))}}
 const collector=new LiquidationCollector({waitUntil(){}},{});collector.status=async(id:string,state:any)=>{statuses.push({id,...state})};
 try{globalThis.fetch=async()=>({webSocket:new Socket()} as any);await collector.open({id:'bybit',venue:'Bybit',product:'linear',url:'wss://stream.bybit.com/v5/public/linear'});assert.equal(collector.queue.length,1);assert.equal(collector.queue[0].usd,200);assert.equal(statuses.at(-1).status,'connected');globalThis.fetch=async()=>new Response('blocked',{status:403});await collector.open({id:'binance',venue:'Binance',product:'USDT-M',url:'wss://fstream.binance.com/market/ws/!forceOrder@arr'});assert.equal(statuses.at(-1).status,'unavailable');assert.match(statuses.at(-1).detail,/403/);}finally{globalThis.fetch=original}
});


test('repeated visitor requests do not postpone the collector flush and heartbeat alarm',async()=>{
 const {LiquidationCollector}=await import('../src/lib/liquidation-collector.ts');let scheduled=0;
 const collector=new LiquidationCollector({storage:{async setAlarm(){scheduled++}}},{});collector.running=true;await collector.start();await collector.start();assert.equal(scheduled,0);
 const rows=parseLiquidationMessage('Bybit','linear',{topic:'allLiquidation.BTCPERP',data:[{s:'BTCPERP',S:'Buy',v:'1',p:'100',T:Date.now()}]},new Map([['BTCPERP',{baseCoin:'BTC'}]]));assert.equal(rows[0].symbol,'BTCUSDT');
});

test('collector cancels the connection timeout after a successful WebSocket handshake',async()=>{
 const {LiquidationCollector}=await import('../src/lib/liquidation-collector.ts');
 const oldFetch=globalThis.fetch,oldSet=globalThis.setTimeout,oldClear=globalThis.clearTimeout;let timer:any,cleared=false;
 const socket={readyState:1,addEventListener(){},accept(){},send(){}};
 try{
  globalThis.setTimeout=((callback:any)=>{timer=callback;return 123 as any}) as any;
  globalThis.clearTimeout=((id:any)=>{if(id===123)cleared=true}) as any;
  globalThis.fetch=(async()=>({webSocket:socket} as any)) as any;
  const collector=new LiquidationCollector({waitUntil(){}},{});collector.status=async()=>{};
  await collector.open({id:'test',venue:'Test',url:'wss://example.com/ws'});
  assert.equal(typeof timer,'function');assert.equal(cleared,true);
 }finally{globalThis.fetch=oldFetch;globalThis.setTimeout=oldSet;globalThis.clearTimeout=oldClear}
});
