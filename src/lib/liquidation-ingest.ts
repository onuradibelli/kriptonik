import {parseLiquidationMessage,recordLiquidationSource,storeLiquidationEvents} from './liquidation-events.ts';

// Only our collector may submit public exchange messages. Never trust a USD
// value supplied by the caller; calculate it from the exchange's raw payload.
export async function ingestServerLiquidations(request:Request,env:any):Promise<Response>{
 const reject=(status:number)=>Response.json({ok:false},{status,headers:{'Cache-Control':'no-store'}});
 if(request.method!=='POST')return reject(405);
 if(!env.LIQ_INGEST_SECRET)return reject(503);
 const actual=request.headers.get('Authorization')||'',expected='Bearer '+env.LIQ_INGEST_SECRET;
 const enc=new TextEncoder(),[a,b]=await Promise.all([crypto.subtle.digest('SHA-256',enc.encode(actual)),crypto.subtle.digest('SHA-256',enc.encode(expected))]);
 const aa=new Uint8Array(a),bb=new Uint8Array(b);let mismatch=0;for(let i=0;i<aa.length;i++)mismatch|=aa[i]^bb[i];if(mismatch!==0)return reject(401);
 const text=await request.text();if(text.length>262144)return reject(413);let payload:any;try{payload=JSON.parse(text)}catch{return reject(400)}
 if(!Array.isArray(payload.messages)||payload.messages.length>100)return reject(400);
 const events=[];for(const entry of payload.messages){if(!['Binance','Aster'].includes(entry?.venue))return reject(400);const m=entry.message,r=m?.o;if(m?.e!=='forceOrder'||!r||typeof r.s!=='string'||!/^[A-Z0-9]{2,40}USDT$/.test(r.s))continue;if(entry.venue==='Binance'&&Number(m.st??r.st??1)!==1)continue;events.push(...parseLiquidationMessage(entry.venue,'USDT-M',m));}
 await storeLiquidationEvents(env,events);
 for(const venue of ['Binance','Aster']){const info=payload.sources?.[venue];if(info&&typeof info.connected==='boolean')await recordLiquidationSource(env,venue.toLowerCase()+'-linux',{venue,status:info.connected?'connected':'disconnected',mode:'server-stream',detail:'Linux sunucusundan USDT vadeli akış; kapsam örneklenebilir'});}
 return Response.json({ok:true,accepted:events.length},{headers:{'Cache-Control':'no-store'}});
}
