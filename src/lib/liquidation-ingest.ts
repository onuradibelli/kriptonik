import {liquidationEvent,parseLiquidationMessage,recordLiquidationSource,storeLiquidationEvents} from './liquidation-events.ts';
import {loadInstruments,marketJson,positive} from './market-sources.ts';

// Only our collector may submit public exchange messages. Never trust a USD
// value supplied by the caller; calculate it from the exchange's raw payload.
export async function ingestServerLiquidations(request:Request,env:any):Promise<Response>{
 const reject=(status:number)=>Response.json({ok:false},{status,headers:{'Cache-Control':'no-store'}});
 if(request.method!=='POST')return reject(405);
 if(!env.LIQ_INGEST_SECRET)return reject(503);
 const actual=request.headers.get('Authorization')||'',expected='Bearer '+env.LIQ_INGEST_SECRET;
 const enc=new TextEncoder(),[a,b]=await Promise.all([crypto.subtle.digest('SHA-256',enc.encode(actual)),crypto.subtle.digest('SHA-256',enc.encode(expected))]);
 const aa=new Uint8Array(a),bb=new Uint8Array(b);let mismatch=0;for(let i=0;i<aa.length;i++)mismatch|=aa[i]^bb[i];if(mismatch!==0)return reject(401);
 const text=await request.text();if(text.length>(env.LIQ_LOCAL_TRUSTED?5000000:262144))return reject(413);let payload:any;try{payload=JSON.parse(text)}catch{return reject(400)}
 if(payload.op==='instruments'){try{if(env.LIQ_COLLECTOR){const stub=env.LIQ_COLLECTOR.get(env.LIQ_COLLECTOR.idFromName('global-v1'),{locationHint:'apac'});const r=await stub.fetch('https://collector/instruments');const j=await r.json();if(j.linear?.length&&j.inverse?.length)return Response.json(j,{headers:{'Cache-Control':'no-store'}})}const linear=await loadInstruments();const inverse:any[]=[];let cursor='';for(let page=0;page<5;page++){const j=await marketJson('https://api.bybit.com/v5/market/instruments-info?category=inverse&limit=1000'+(cursor?'&cursor='+encodeURIComponent(cursor):''));inverse.push(...(j.result?.list||[]));const next=j.result?.nextPageCursor;if(!next||next===cursor)break;cursor=next}const clean=(rows:any[])=>rows.filter(r=>r.status==='Trading'&&typeof r.symbol==='string').map(r=>({symbol:r.symbol,baseCoin:r.baseCoin}));return Response.json({ok:true,linear:clean(linear),inverse:clean(inverse)},{headers:{'Cache-Control':'no-store'}})}catch{return reject(502)}}
 if(!Array.isArray(payload.messages)||payload.messages.length>100)return reject(400);
 const allowed=['Binance','Aster','Bybit','Bitget','Gate','OKX','dYdX','Lighter','Hyperliquid','HTX','GMX'];
 const events=[];for(const entry of payload.messages){if(!allowed.includes(entry?.venue))return reject(400);const m=entry.message;if(!m||typeof m!=='object')continue;
  if(['Binance','Aster'].includes(entry.venue)){const r=m.o;if(m.e!=='forceOrder'||!r||typeof r.s!=='string'||!/^[A-Z0-9]{2,40}(USDT|USDC)$/.test(r.s))continue;if(entry.venue==='Binance'&&Number(m.st??r.st??1)!==1)continue;events.push(...parseLiquidationMessage(entry.venue,r.s.endsWith('USDC')?'USDC-M':'USDT-M',m));continue}
  if(entry.venue==='Hyperliquid'){const r=m.fill,user=String(m.user||'').toLowerCase(),position=Number(r?.startPosition),price=positive(r?.px),size=positive(r?.sz);if(!/^0x[0-9a-f]{40}$/.test(user)||String(r?.liquidation?.liquidatedUser||'').toLowerCase()!==user||!price||!size||!Number.isFinite(position)||position===0||typeof r.coin!=='string'||!r.tid)continue;const event=liquidationEvent('Hyperliquid','PERPETUAL',r.coin+'USDC',position>0?'long':'short',price*size,Number(r.time),String(r.tid),r.coin);if(event)events.push(event);continue}
  if(entry.venue==='HTX'){const r=m.order,usd=positive(r?.trade_turnover);if(!usd||!r?.contract_code||!r?.query_id)continue;const event=liquidationEvent('HTX','USDT',r.contract_code,r.direction==='sell'?'long':r.direction==='buy'?'short':'',usd,Number(r.created_at),String(r.query_id));if(event)events.push(event);continue}
  if(entry.venue==='GMX'){const r=m.trade,chain=String(m.chain||'').toLowerCase(),symbol=String(m.symbol||'');if(!['arbitrum','avalanche','megaeth'].includes(chain)||!symbol||r?.orderType!==7||r?.eventName!=='OrderExecuted'||typeof r.isLong!=='boolean'||!r.id)continue;const event=liquidationEvent('GMX',chain,symbol+'USDT',r.isLong?'long':'short',Number(r.sizeDeltaUsd)/1e30,Number(r.timestamp)*1000,String(r.id));if(event)events.push(event);continue}
  const product=String(entry.product||'').toUpperCase();if(entry.venue==='Bybit'&&!['LINEAR','INVERSE'].includes(product))continue;if(entry.venue==='Bitget'&&!['USDT-FUTURES','USDC-FUTURES'].includes(product))continue;if(entry.venue==='Gate'&&product!=='USDT')continue;if(entry.venue==='OKX'&&!['SWAP','FUTURES'].includes(product))continue;if(['dYdX','Lighter'].includes(entry.venue)&&product!=='PERPETUAL')continue;
  const entries=Object.entries(entry.contracts||{});if(entries.length>100)return reject(400);events.push(...parseLiquidationMessage(entry.venue,product,m,new Map(entries)));
 }
 await storeLiquidationEvents(env,events);
 for(const venue of allowed){const info=payload.sources?.[venue];if(info&&typeof info.connected==='boolean'){const delayed=['Hyperliquid','HTX','GMX'].includes(venue);await recordLiquidationSource(env,venue.toLowerCase()+'-linux',{venue,status:info.connected?(delayed?'available':'connected'):'disconnected',mode:delayed?'verified-delayed':'server-stream',detail:venue==='Hyperliquid'?'Ironflow ile bulunan ve Hyperliquid API ile doğrulanan kayıtlar; en az 60 saniye gecikmeli':delayed?'Linux sunucusundan dönemsel kayıtlar; kapsam sınırlı olabilir':'Linux sunucusundan halka açık akış; kapsam sınırlı olabilir'});}}
 return Response.json({ok:true,accepted:events.length},{headers:{'Cache-Control':'no-store'}});
}
