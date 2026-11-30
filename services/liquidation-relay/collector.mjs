import {DatabaseSync} from 'node:sqlite';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {startLocalServer} from './server.mjs';
import {startWhaleCollector} from './whales.mjs';

// A durable outgoing queue: only public, exchange-origin USDT-M liquidations
// are relayed. Coin-M requires verified contract metadata and is excluded.
const endpoint=process.env.LIQ_INGEST_URL||'https://kriptonik.com/api/internal/liquidation-ingest';
const secret=readFileSync(process.env.LIQ_SECRET_FILE||'/etc/kriptonik-liquidation/token','utf8').trim();
if(!secret||!endpoint.startsWith('https://'))throw new Error('Collector requires a token and HTTPS endpoint');
const db=new DatabaseSync(process.env.LIQ_DATABASE||'/var/lib/kriptonik-liquidation/events.sqlite');
db.exec('PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS queue(id TEXT PRIMARY KEY,venue TEXT NOT NULL,payload TEXT NOT NULL,created INTEGER NOT NULL,sent INTEGER NOT NULL DEFAULT 0); CREATE INDEX IF NOT EXISTS queue_pending ON queue(sent,created); CREATE TABLE IF NOT EXISTS hl_candidates(id TEXT PRIMARY KEY,address TEXT NOT NULL,ts INTEGER NOT NULL,hash TEXT NOT NULL,checked INTEGER NOT NULL DEFAULT 0); CREATE INDEX IF NOT EXISTS hl_pending ON hl_candidates(checked,ts);');
const insert=db.prepare('INSERT OR IGNORE INTO queue(id,venue,payload,created) VALUES(?,?,?,?)');
const pending=db.prepare('SELECT id,venue,payload FROM queue WHERE sent=0 ORDER BY created LIMIT 20');
const mark=db.prepare('UPDATE queue SET sent=1 WHERE id=?');
const states={Binance:{connected:false},Aster:{connected:false},BybitLinear:{connected:false},BybitInverse:{connected:false},Bitget:{connected:false},Gate:{connected:false},OKX:{connected:false},dYdX:{connected:false},Lighter:{connected:false},Hyperliquid:{connected:false},HTX:{connected:false},GMX:{connected:false}};
const streams={Binance:'wss://fstream.binance.com/market/ws/!forceOrder@arr',Aster:'wss://fstream.asterdex.com/ws/!forceOrder@arr',BybitLinear:'wss://stream.bybit.com/v5/public/linear',BybitInverse:'wss://stream.bybit.com/v5/public/inverse',Bitget:'wss://ws.bitget.com/v3/ws/public',Gate:'wss://fx-ws.gateio.ws/v4/ws/usdt',OKX:'wss://ws.okx.com:8443/ws/v5/public',dYdX:'wss://indexer.dydx.trade/v4/ws',Lighter:'wss://kriptonik.com/api/internal/lighter-proxy'};
const metadata={Gate:new Map(),OKX:new Map(),Bybit:new Map(),Lighter:new Map()},subscriptions={Bitget:[{op:'subscribe',args:[{instType:'usdt-futures',topic:'liquidation'},{instType:'usdc-futures',topic:'liquidation'}]}],OKX:[{op:'subscribe',args:[{channel:'liquidation-orders',instType:'SWAP'},{channel:'liquidation-orders',instType:'FUTURES'}]}]};
function enqueue(entry){const body=JSON.stringify(entry),id=createHash('sha256').update(body).digest('hex');insert.run(id,entry.venue,JSON.stringify({_relay:entry}),Date.now())}
async function prepare(){
 const get=async u=>{const r=await fetch(u,{signal:AbortSignal.timeout(12000)});if(!r.ok)throw new Error('HTTP '+r.status);return r.json()};
 try{const rows=await get('https://api.gateio.ws/api/v4/futures/usdt/contracts');const symbols=[];for(const r of rows){if(!r.in_delisting){metadata.Gate.set(r.name,{quanto_multiplier:r.quanto_multiplier});symbols.push(r.name)}}subscriptions.Gate=[];for(let i=0;i<symbols.length;i+=50)subscriptions.Gate.push({time:Math.floor(Date.now()/1000),channel:'futures.public_liquidates',event:'subscribe',payload:symbols.slice(i,i+50)})}catch(e){console.error('Gate instruments',String(e))}
 try{for(const t of ['SWAP','FUTURES']){const j=await get('https://www.okx.com/api/v5/public/instruments?instType='+t);if(j.code!=='0')throw new Error('invalid instruments');for(const r of j.data)metadata.OKX.set(r.instId,{ctVal:r.ctVal,ctValCcy:r.ctValCcy})}}catch(e){console.error('OKX instruments',String(e))}
 try{const j=await get('https://indexer.dydx.trade/v4/perpetualMarkets');subscriptions.dYdX=Object.keys(j.markets||{}).map(id=>({type:'subscribe',channel:'v4_trades',id}))}catch(e){console.error('dYdX instruments',String(e))}
 try{const j=await get('https://mainnet.zklighter.elliot.ai/api/v1/orderBooks'),rows=(j.order_books||[]).filter(r=>r.market_type==='perp'&&r.status==='active'&&Number.isInteger(r.market_id)&&r.symbol);if(!rows.length)throw new Error('empty instruments');for(const r of rows)metadata.Lighter.set('lighter:'+r.market_id,{symbol:r.symbol});subscriptions.Lighter=rows.map(r=>({type:'subscribe',channel:'trade/'+r.market_id}))}catch(e){console.error('Lighter instruments',String(e))}
 try{let j;try{const r=await fetch(endpoint,{method:'POST',headers:{Authorization:'Bearer '+secret,'Content-Type':'application/json'},body:JSON.stringify({op:'instruments'}),signal:AbortSignal.timeout(20000)});if(!r.ok)throw new Error('HTTP '+r.status);j=await r.json();if(!j.linear?.length||!j.inverse?.length)throw new Error('empty instruments')}catch{j=JSON.parse(readFileSync('/opt/kriptonik-liquidation/bybit-instruments.json','utf8'))}for(const [key,rows] of [['BybitLinear',j.linear],['BybitInverse',j.inverse]]){if(!Array.isArray(rows)||!rows.length)throw new Error('empty instruments');subscriptions[key]=[];for(const item of rows)metadata.Bybit.set(item.symbol,{baseCoin:item.baseCoin});for(let i=0;i<rows.length;i+=10)subscriptions[key].push({op:'subscribe',args:rows.slice(i,i+10).map(x=>'allLiquidation.'+x.symbol)})}}catch(e){console.error('Bybit instruments',String(e))}
}
const lastRefresh={};
async function refreshVenueInstruments(venue){
 const now=Date.now();
 if(now-(lastRefresh[venue]||0)<300000)return;
 lastRefresh[venue]=now;
 await prepare();
}
function connect(venue){
 if(venue.startsWith('Bybit')&&!subscriptions[venue]?.length){setTimeout(async()=>{await prepare();connect(venue)},60000);return}
 const state=states[venue];let socket;try{socket=new WebSocket(streams[venue])}catch{setTimeout(()=>connect(venue),30000);return}
 let retried=false;const retry=()=>{state.connected=false;if(!retried){retried=true;setTimeout(()=>connect(venue),30000)}};
 let heartbeat;const subscribe=()=>{let i=0;const messages=subscriptions[venue]||[];const send=()=>{if(socket.readyState!==1||i>=messages.length)return;socket.send(JSON.stringify(messages[i++]));setTimeout(send,venue==='Lighter'?350:150)};send()};socket.addEventListener('open',()=>{if(venue==='Lighter'){socket.send(JSON.stringify({type:'auth',token:secret}));return}state.connected=true;console.log(venue+' stream connected');subscribe();if(['Bitget','Gate','OKX','BybitLinear','BybitInverse'].includes(venue))heartbeat=setInterval(()=>{if(socket.readyState!==1)return;if(venue==='Bitget'||venue==='OKX')socket.send('ping');else if(venue.startsWith('Bybit'))socket.send(JSON.stringify({op:'ping'}));else socket.send(JSON.stringify({time:Math.floor(Date.now()/1000),channel:'futures.ping'}))},20000)});
 socket.addEventListener('close',()=>{clearInterval(heartbeat);retry()});socket.addEventListener('error',()=>{clearInterval(heartbeat);retry()});
 socket.addEventListener('message',({data})=>{try{if(String(data)==='pong')return;const message=JSON.parse(String(data)),o=message?.o;if(venue==='Lighter'&&message.type==='proxy-authenticated'){state.connected=true;console.log('Lighter stream connected');subscribe();return}if(venue==='Lighter'&&message.type==='ping'){socket.send(JSON.stringify({type:'pong'}));return}if(message.event==='error'||message.success===false||message.error){console.error('subscription error',venue,JSON.stringify(message).slice(0,180));if(venue==='Gate'&&message.payload?.length){console.log('Refreshing Gate contracts after subscription error');}refreshVenueInstruments(venue).catch(()=>{});socket.close();return}let entry;
  if(['Binance','Aster'].includes(venue)){if(message.e!=='forceOrder'||!o||!/^[A-Z0-9]{2,40}(USDT|USDC)$/.test(o.s)||Number(o.z)<=0||(venue==='Binance'&&Number(message.st??o.st??1)!==1))return;entry={venue,message}}
  else if(venue.startsWith('Bybit')){if(!String(message.topic||'').startsWith('allLiquidation.')||!message.data?.length)return;const contracts={};for(const r of message.data){const m=metadata.Bybit.get(r.s);if(m)contracts[r.s]=m}entry={venue:'Bybit',product:venue==='BybitLinear'?'LINEAR':'INVERSE',message,contracts}}
  else if(venue==='Bitget'){if(message.arg?.topic!=='liquidation'||!Array.isArray(message.data)||!message.data.length)return;entry={venue,product:String(message.arg.instType).toUpperCase(),message}}
  else if(venue==='Gate'){if(message.channel!=='futures.public_liquidates'||message.event!=='update'||!message.result?.length)return;const contracts={};for(const r of message.result){const m=metadata.Gate.get(r.contract);if(m)contracts[r.contract]=m}entry={venue,product:'USDT',message,contracts}}
  else if(venue==='OKX'){if(message.arg?.channel!=='liquidation-orders'||!message.data?.length)return;const contracts={};for(const r of message.data){const m=metadata.OKX.get(r.instId);if(m)contracts[r.instId]=m}entry={venue,product:message.data[0].instType||'SWAP',message,contracts}}
  else if(venue==='dYdX'){if(message.channel!=='v4_trades'||!message.contents?.trades?.some(r=>['LIQUIDATION','LIQUIDATED'].includes(r.type)))return;entry={venue,product:'PERPETUAL',message}}
  else if(venue==='Lighter'){if(!String(message.channel||'').startsWith('trade:')||!message.liquidation_trades?.length)return;const contracts={};for(const r of message.liquidation_trades){const id='lighter:'+r.market_id,m=metadata.Lighter.get(id);if(m)contracts[id]=m}entry={venue,product:'PERPETUAL',message,contracts}}
  if(!entry)return;enqueue(entry)
 }catch(e){console.error('stream message',venue,String(e))}});
}
let sending=false,lastHeartbeat=0;
async function flush(){if(sending)return;sending=true;let more=false;try{const rows=pending.all(),heartbeat=Date.now()-lastHeartbeat>=60000;if(!rows.length&&!heartbeat)return;const messages=rows.map(r=>{const value=JSON.parse(r.payload);return value._relay||{venue:r.venue,message:value}}),sources=heartbeat?{...states,Bybit:{connected:states.BybitLinear.connected&&states.BybitInverse.connected}}:undefined;const response=await fetch(endpoint,{method:'POST',headers:{'Authorization':'Bearer '+secret,'Content-Type':'application/json'},body:JSON.stringify({messages,sources}),signal:AbortSignal.timeout(15000)});if(!response.ok)throw new Error('ingest HTTP '+response.status);const result=await response.json();if(!result.ok)throw new Error('ingest rejected');db.exec('BEGIN');try{for(const row of rows)mark.run(row.id);db.exec('COMMIT')}catch(e){db.exec('ROLLBACK');throw e}if(heartbeat)lastHeartbeat=Date.now();more=rows.length===20;if(rows.length)console.log('relayed',rows.length,'accepted',result.accepted)}catch(e){console.error('relay error',String(e))}finally{sending=false;if(more)setTimeout(flush,100)}}
const addCandidate=db.prepare('INSERT OR IGNORE INTO hl_candidates(id,address,ts,hash) VALUES(?,?,?,?)'),nextCandidate=db.prepare('SELECT * FROM hl_candidates WHERE checked=0 AND ts>? ORDER BY ts DESC LIMIT 1'),markCandidate=db.prepare('UPDATE hl_candidates SET checked=1 WHERE id=?'),markAddressWindow=db.prepare('UPDATE hl_candidates SET checked=1 WHERE address=? AND ts BETWEEN ? AND ?');
let ironflowKey='';
try{ironflowKey=(process.env.IRONFLOW_API_KEY||readFileSync(process.env.IRONFLOW_KEY_FILE||'/etc/kriptonik-liquidation/ironflow-key','utf8')).trim()}catch{}
const ironflowHeaders=()=>ironflowKey?{Authorization:'Bearer '+ironflowKey}:{};
let scanning=false,verifying=false,initialScan=true,lastHlTs=0,hlNextAllowedAt=0,hlVerifyPauseUntil=0;
function ingestHlCandidateRow(row){
 const a=String(row?.address||'').toLowerCase(),h=String(row?.hash||'').toLowerCase(),t=Number(row?.timestamp);
 if(!/^0x[0-9a-f]{40}$/.test(a)||!/^0x[0-9a-f]{64}$/.test(h)||!Number.isFinite(t))return 0;
 const id=createHash('sha256').update([a,t,h].join(':')).digest('hex');
 addCandidate.run(id,a,t,h);
 return t;
}
// Ironflow is only a discovery index (1 credit per REST read vs 1/min for stream).
// Polling every 18m (~80 reads/day = ~2400/month) fits within the 3,000/month free key tier.
async function scanHyperliquid(){
 if(scanning||Date.now()<hlNextAllowedAt)return;
 scanning=true;
 try{
  // Fetch the latest 25m first (or 3h on startup) so live/recent feeds stay current without burning monthly credits.
  let cursor='',from=initialScan?Date.now()-3*3600000:lastHlTs?Math.max(Date.now()-35*60000,lastHlTs-30000):Date.now()-25*60000;
  const maxPages=initialScan?6:4;
  let maxTs=lastHlTs;
  for(let p=0;p<maxPages;p++){
   const url='https://api.ironflow.sh/v1/liquidations?from='+from+'&limit=1000'+(cursor?'&cursor='+encodeURIComponent(cursor):'');
   const r=await fetch(url,{headers:ironflowHeaders(),signal:AbortSignal.timeout(12000)});
   if(r.status===402||r.status===429){const ra=Number(r.headers.get('retry-after')||3600);hlNextAllowedAt=Date.now()+Math.max(900,ra)*1000;throw new Error('index HTTP '+r.status+' (backoff '+Math.round((hlNextAllowedAt-Date.now())/60000)+'m)')}
   if(!r.ok)throw new Error('index HTTP '+r.status);
   const j=await r.json();if(!Array.isArray(j.data))throw new Error('index schema');
   for(const row of j.data){const ts=ingestHlCandidateRow(row);if(ts>maxTs)maxTs=ts}
   if(!j.pagination?.has_more||!j.pagination?.next_cursor)break;
   cursor=j.pagination.next_cursor;
  }
  if(maxTs>lastHlTs)lastHlTs=maxTs;
  initialScan=false;states.Hyperliquid.connected=true;
 }catch(e){states.Hyperliquid.connected=false;console.error('Hyperliquid index',String(e))}finally{scanning=false}
}
async function verifyHyperliquid(){
 if(verifying||Date.now()<hlVerifyPauseUntil)return;
 const c=nextCandidate.get(Date.now()-49*3600000);if(!c)return;
 verifying=true;
 try{
  const winStart=c.ts-5000,winEnd=c.ts+5000;
  const r=await fetch('https://api.hyperliquid.xyz/info',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({type:'userFillsByTime',user:c.address,startTime:winStart,endTime:winEnd}),signal:AbortSignal.timeout(12000)});
  if(r.status===429){hlVerifyPauseUntil=Date.now()+10000;throw new Error('official HTTP 429')}
  if(!r.ok)throw new Error('official HTTP '+r.status);
  const fills=await r.json();if(!Array.isArray(fills))throw new Error('official schema');
  for(const f of fills){
   if(String(f.liquidation?.liquidatedUser||'').toLowerCase()!==c.address||!f.tid)continue;
   const entry={venue:'Hyperliquid',product:'PERPETUAL',message:{user:c.address,fill:f}},body=JSON.stringify(entry),id=createHash('sha256').update(body).digest('hex');
   insert.run(id,'Hyperliquid',JSON.stringify({_relay:entry}),Date.now());
  }
  markAddressWindow.run(c.address,winStart,winEnd);
  markCandidate.run(c.id);
 }catch(e){console.error('Hyperliquid verification',String(e))}finally{verifying=false}
}
let pollingHistory=false;
async function pollHistory(){if(pollingHistory)return;pollingHistory=true;const get=async u=>{const r=await fetch(u,{signal:AbortSignal.timeout(12000)});if(!r.ok)throw new Error('HTTP '+r.status);return r.json()};
 try{const meta=await get('https://api.hbdm.com/linear-swap-api/v1/swap_contract_info'),contracts=(meta.data||[]).filter(r=>r.contract_status===1).map(r=>r.contract_code);if(!contracts.length)throw new Error('empty instruments');const batchSize=24,offset=(Math.floor(Date.now()/120000)*batchSize)%contracts.length;const batch=[];for(let i=0;i<Math.min(batchSize,contracts.length);i++)batch.push(contracts[(offset+i)%contracts.length]);for(let b=0;b<batch.length;b+=6){await Promise.all(batch.slice(b,b+6).map(async name=>{const j=await get('https://api.hbdm.com/linear-swap-api/v3/swap_liquidation_orders?contract='+encodeURIComponent(name)+'&trade_type=0&limit=100');if(j.code===200&&Array.isArray(j.data))for(const order of j.data)enqueue({venue:'HTX',message:{order}})}))}states.HTX.connected=true}catch(e){states.HTX.connected=false;console.error('HTX history',String(e))}
 try{const okxUlys=['BTC-USDT','ETH-USDT','SOL-USDT','XRP-USDT','DOGE-USDT','SUI-USDT','PEPE-USDT','ADA-USDT','AVAX-USDT','LINK-USDT','BNB-USDT','LTC-USDT','HYPE-USDT','TRUMP-USDT','TON-USDT','ARB-USDT','OP-USDT','APT-USDT','NEAR-USDT','BCH-USDT'];const okxOffset=(Math.floor(Date.now()/120000)*10)%okxUlys.length;const okxBatch=[];for(let i=0;i<10;i++)okxBatch.push(okxUlys[(okxOffset+i)%okxUlys.length]);await Promise.all(okxBatch.map(async uly=>{try{const j=await get('https://www.okx.com/api/v5/public/liquidation-orders?instType=SWAP&state=filled&uly='+encodeURIComponent(uly));if(j.code!=='0'||!Array.isArray(j.data)||!j.data.length)return;const contracts={};for(const r of j.data){const m=metadata.OKX.get(r.instId);if(m)contracts[r.instId]=m}enqueue({venue:'OKX',product:'SWAP',message:{arg:{channel:'liquidation-orders'},data:j.data},contracts})}catch{}}))}catch(e){console.error('OKX history',String(e))}
 let gmxOk=0;for(const chain of ['arbitrum','avalanche','megaeth'])try{const tokens=await get(`https://${chain}-api.gmxinfra.io/tokens`),tokenMap=new Map((tokens.tokens||[]).map(r=>[r.address.toLowerCase(),r.symbol]));for(let page=0;page<2;page++){const query=`{ tradeActions(where:{orderType_eq:7,eventName_eq:"OrderExecuted",timestamp_gte:${Math.floor((Date.now()-25*3600000)/1000)}},orderBy:timestamp_DESC,limit:500,offset:${page*500}){id orderType eventName sizeDeltaUsd isLong timestamp marketAddress} marketInfos(limit:1000){id indexTokenAddress} }`;const r=await fetch(`https://gmx.squids.live/gmx-synthetics-${chain}:prod/api/graphql`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({query}),signal:AbortSignal.timeout(15000)});if(!r.ok)throw new Error('index HTTP '+r.status);const j=await r.json();if(j.errors||!j.data)throw new Error('index schema');const markets=new Map(j.data.marketInfos.map(x=>[x.id.toLowerCase(),tokenMap.get(x.indexTokenAddress.toLowerCase())]));for(const trade of j.data.tradeActions){const symbol=markets.get(trade.marketAddress?.toLowerCase());if(symbol)enqueue({venue:'GMX',message:{chain,symbol,trade}})}if(j.data.tradeActions.length<500)break}gmxOk++}catch(e){console.error('GMX '+chain,String(e))}states.GMX.connected=gmxOk>0;pollingHistory=false;
}
const whaleCollector=startWhaleCollector(db);
startLocalServer(db,states,secret,8791,whaleCollector);
await prepare();for(const venue of Object.keys(streams))connect(venue);
setInterval(scanHyperliquid,1080000);setInterval(verifyHyperliquid,250);setInterval(pollHistory,120000);setInterval(prepare,6*3600000);setInterval(()=>{try{const lp=db.prepare('SELECT last_row FROM local_progress WHERE id=1').get()?.last_row||0;db.prepare('DELETE FROM queue WHERE sent=1 AND rowid<=? AND created<?').run(lp,Date.now()-3600000);db.prepare('DELETE FROM hl_candidates WHERE ts<?').run(Date.now()-49*3600000);db.exec('PRAGMA wal_checkpoint(TRUNCATE);')}catch(e){console.error('retention',String(e))}},3600000);scanHyperliquid();pollHistory();
process.on('SIGTERM',()=>{db.close();process.exit(0)});
