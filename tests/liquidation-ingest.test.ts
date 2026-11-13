import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {ingestServerLiquidations} from '../src/lib/liquidation-ingest.ts';
import {observedLiquidations} from '../src/lib/liquidation-events.ts';

test('authenticated relay stores verified USDT executions once and rejects invalid access or inverse data',async()=>{
 const db=new DatabaseSync(':memory:');const env={LIQ_INGEST_SECRET:'test-secret',LIQ_DB:{prepare(query:string){let args:any[]=[];return{bind(...v:any[]){args=v;return this},async run(){return db.prepare(query).run(...args)},async all(){return{results:db.prepare(query).all(...args)}}}},async batch(rows:any[]){return Promise.all(rows.map(x=>x.run()))}}};
 const msg={e:'forceOrder',o:{s:'BTCUSDT',S:'SELL',z:'0.5',ap:'70000',T:Date.now(),st:1}};
 const request=(auth:string,body:any)=>new Request('https://example.test/api/internal/liquidation-ingest',{method:'POST',headers:{Authorization:auth},body:JSON.stringify(body)});
 assert.equal((await ingestServerLiquidations(request('Bearer wrong',{messages:[]}),env)).status,401);
 const body={messages:[{venue:'Binance',message:msg},{venue:'Binance',message:msg},{venue:'Binance',message:{...msg,o:{...msg.o,st:2}}}],sources:{Binance:{connected:true}}};
 const response=await ingestServerLiquidations(request('Bearer test-secret',body),env);assert.equal(response.status,200);
 const summary=await observedLiquidations(env,24);assert.equal(summary.total.count,1);assert.equal(summary.total.longUsd,35000);assert.equal(summary.sources.find((x:any)=>x.id==='binance-linux').status,'connected');db.close();
});
