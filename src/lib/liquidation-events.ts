import {canonicalContractSymbol,positive} from './market-sources.ts';
export type LiquidationEvent={id:string;venue:string;product:string;instrument:string;symbol:string;side:'long'|'short';usd:number;ts:number};
export function liquidationEvent(venue:string,product:string,instrument:string,side:string,usd:number,ts:number,providerId='',canonicalBase?:string):LiquidationEvent|null{
 if(!['long','short'].includes(side)||!Number.isFinite(usd)||usd<=0||!Number.isFinite(ts)||Date.now()-ts>49*3600000||ts>Date.now()+60000)return null;
 product=product.toUpperCase();
 let base=canonicalBase||instrument.replace(/[-_]/g,'').replace(/(USDT|USDC|USD)(SWAP|PERP|\d{6})?$/,'').replace(/PERP$/,'');
 const symbol=canonicalContractSymbol(base+'USDT');
 const id=[venue,product,instrument,ts,side,providerId||usd.toPrecision(14)].join(':')+(venue==='Bitget'?':bitget-quote-v1':'');
 return {id,venue,product,instrument,symbol,side:side as 'long'|'short',usd,ts};
}
export function parseLiquidationMessage(venue:string,product:string,msg:any,contracts:Map<string,any>=new Map()):LiquidationEvent[]{
 const out:LiquidationEvent[]=[];const add=(r:LiquidationEvent|null)=>{if(r)out.push(r)};
 if(['Binance','Aster'].includes(venue)&&msg.e==='forceOrder'&&msg.o){const r=msg.o,price=positive(r.ap)||positive(r.p),qty=positive(r.z),meta=contracts.get(r.s);const kind=venue==='Binance'&&Number(msg.st??r.st)===2?'COIN-M':venue==='Binance'&&Number(msg.st??r.st)===1?'USDT-M':product.toUpperCase();const usd=price&&qty?(kind==='COIN-M'?(positive(meta?.contractSize)?qty*Number(meta.contractSize):null):qty*price):null;if(usd)add(liquidationEvent(venue,kind,r.s,r.S==='SELL'?'long':r.S==='BUY'?'short':'',usd,Number(r.T)));}
 if(venue==='Bybit'&&msg.topic?.startsWith('allLiquidation.'))for(const r of msg.data||[]){const qty=positive(r.v),price=positive(r.p);if(qty&&price)add(liquidationEvent(venue,product,r.s,r.S==='Buy'?'long':r.S==='Sell'?'short':'',product.toLowerCase()==='inverse'?qty:qty*price,Number(r.T),'',contracts.get(r.s)?.baseCoin));}
 if(venue==='OKX'&&msg.arg?.channel==='liquidation-orders')for(const r of msg.data||[])for(const d of r.details||[]){const meta=contracts.get(r.instId),ct=positive(meta?.ctVal),qty=positive(d.sz),price=positive(d.bkPx);if(!ct||!qty||!price)continue;const usd=meta.ctValCcy==='USD'?qty*ct:meta.ctValCcy===r.instId.split('-')[0]?qty*ct*price:null;if(usd)add(liquidationEvent(venue,r.instType||product,r.instId,d.posSide==='long'||d.posSide==='short'?d.posSide:d.side==='sell'?'long':d.side==='buy'?'short':'',usd,Number(d.ts)));}
 if(venue==='Gate'&&msg.channel==='futures.public_liquidates'&&msg.event==='update')for(const r of msg.result||[]){const qty=Number(r.size),price=positive(r.price),ct=positive(contracts.get(r.contract)?.quanto_multiplier);if(price&&ct&&Number.isFinite(qty)&&qty!==0)add(liquidationEvent(venue,product,r.contract,qty<0?'long':'short',Math.abs(qty)*ct*price,Number(r.time)));}
 // Bitget's WebSocket amount is in the quote currency, unlike its REST history
 // endpoint, whose amount is in the base currency. Never multiply this by price.
 if(venue==='Bitget'&&msg.arg?.topic==='liquidation'&&['USDT-FUTURES','USDC-FUTURES'].includes(product))for(const r of msg.data||[]){const amount=positive(r.amount);if(amount)add(liquidationEvent(venue,product,r.symbol,r.side==='buy'?'long':r.side==='sell'?'short':'',amount,Number(r.ts)));}
 if(venue==='dYdX'&&msg.channel==='v4_trades'&&msg.type!=='subscribed')for(const r of msg.contents?.trades||[]){if(!['LIQUIDATION','LIQUIDATED'].includes(r.type))continue;const qty=positive(r.size),price=positive(r.price);if(qty&&price)add(liquidationEvent(venue,'perpetual',msg.id,r.side==='SELL'?'long':r.side==='BUY'?'short':'',qty*price,Date.parse(r.createdAt),r.id));}
 if(venue==='Lighter'&&String(msg.channel||'').startsWith('trade:'))for(const r of msg.liquidation_trades||[]){if(r.type!=='liquidation')continue;const usd=positive(r.usd_amount),position=Number(r.taker_position_size_before),meta=contracts.get('lighter:'+r.market_id),symbol=meta?.symbol;if(!usd||!Number.isFinite(position)||position===0||!symbol)continue;add(liquidationEvent(venue,'PERPETUAL',symbol+'USDC',position>0?'long':'short',usd,Number(r.timestamp),String(r.trade_id_str||r.trade_id),symbol));}
 return out;
}
let schemaReady:Promise<void>|null=null;
export async function ensureLiquidationEvents(env:any){
 if(!schemaReady)schemaReady=(async()=>{await env.LIQ_DB.prepare('CREATE TABLE IF NOT EXISTS liquidation_events_v2(id TEXT PRIMARY KEY,venue TEXT NOT NULL,product TEXT,instrument TEXT,symbol TEXT NOT NULL,side TEXT NOT NULL,usd REAL NOT NULL,ts INTEGER NOT NULL)').run();await env.LIQ_DB.prepare('CREATE INDEX IF NOT EXISTS idx_liquidation_v2_ts ON liquidation_events_v2(ts)').run();await env.LIQ_DB.prepare('CREATE TABLE IF NOT EXISTS liquidation_source_status(id TEXT PRIMARY KEY,payload TEXT,at INTEGER)').run()})().catch(e=>{schemaReady=null;throw e});await schemaReady;
}
export async function storeLiquidationEvents(env:any,events:LiquidationEvent[]){
 await ensureLiquidationEvents(env);const unique=[...new Map(events.map(r=>[r.id,r])).values()];for(let i=0;i<unique.length;i+=80)await env.LIQ_DB.batch(unique.slice(i,i+80).map(r=>env.LIQ_DB.prepare('INSERT OR IGNORE INTO liquidation_events_v2(id,venue,product,instrument,symbol,side,usd,ts) VALUES(?,?,?,?,?,?,?,?)').bind(r.id,r.venue,r.product,r.instrument,r.symbol,r.side,r.usd,r.ts)));return unique.length;
}
export async function recordLiquidationSource(env:any,id:string,payload:any){await ensureLiquidationEvents(env);await env.LIQ_DB.prepare('INSERT OR REPLACE INTO liquidation_source_status(id,payload,at) VALUES(?,?,?)').bind(id,JSON.stringify(payload),Date.now()).run();}
export async function observedLiquidations(env:any,hours=24){
 await ensureLiquidationEvents(env);const since=Date.now()-hours*3600000;
 const [rows,venues,statuses]=await Promise.all([
 env.LIQ_DB.prepare("SELECT symbol,MAX(ts) last_ts,SUM(CASE WHEN side='long' THEN usd ELSE 0 END) long_usd,SUM(CASE WHEN side='short' THEN usd ELSE 0 END) short_usd,COUNT(*) count FROM liquidation_events_v2 WHERE ts>=? AND (venue <> 'Bitget' OR id LIKE '%:bitget-quote-v1') GROUP BY symbol").bind(since).all(),
 env.LIQ_DB.prepare("SELECT venue,SUM(usd) usd,SUM(CASE WHEN side='long' THEN usd ELSE 0 END) longUsd,SUM(CASE WHEN side='short' THEN usd ELSE 0 END) shortUsd,COUNT(*) count,MAX(ts) last_ts,MIN(ts) first_ts FROM liquidation_events_v2 WHERE ts>=? AND (venue <> 'Bitget' OR id LIKE '%:bitget-quote-v1') GROUP BY venue").bind(since).all(),env.LIQ_DB.prepare('SELECT id,payload,at FROM liquidation_source_status').all()]);
 const symbols:any={};let longUsd=0,shortUsd=0,count=0,last=0;for(const r of rows.results||[]){symbols[r.symbol]={longUsd:r.long_usd,shortUsd:r.short_usd,count:r.count,source:'multi-venue-observed'};longUsd+=r.long_usd;shortUsd+=r.short_usd;count+=r.count;last=Math.max(last,r.last_ts)}
 return {source:'multi-venue-observed',hours,updatedAt:new Date().toISOString(),dataUpdatedAt:last?new Date(last).toISOString():null,symbols,total:{longUsd,shortUsd,count},venues:venues.results||[],sources:(statuses.results||[]).map((r:any)=>{const data=JSON.parse(r.payload);if(['server-stream','verified-delayed'].includes(data.mode)&&Date.now()-r.at>120000){data.status='disconnected';data.detail='Sunucudan güncel durum alınamıyor'}return{id:r.id,...data,checkedAt:r.at}}),coverage:'Kesintisiz bağlı kamu akışları ve tarihsel kayıtlar; sağlayıcı kısıtları ve bağlantı boşlukları olabilir. Tüm piyasanın eksiksiz toplamı değildir. Dönem olayın gerçekleşme zamanına göredir.'};
}
