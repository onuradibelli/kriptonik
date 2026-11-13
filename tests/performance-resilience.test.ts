import {test} from 'node:test';
import assert from 'node:assert/strict';
import worker from '../worker.ts';

test('monthly performance recovers from an upstream 503 and reuses a validated snapshot with its original timestamp',async()=>{
 const originalFetch=globalThis.fetch,originalCaches=(globalThis as any).caches;
 const saved=new Map<string,Response>();let calls=0;
 saved.set('https://kriptonik.com/api/performance-detail?symbol=ETHUSDT',Response.json({source:'old-version',monthlyReturns:[]},{headers:{'cache-control':'public, max-age=14400'}}));
 (globalThis as any).caches={default:{match:async(key:Request)=>saved.get(key.url)?.clone(),put:async(key:Request,value:Response)=>{saved.set(key.url,value.clone())}}};
 try{
  globalThis.fetch=async()=>{calls++;return calls===1?new Response('busy',{status:503}):Response.json({retCode:0,result:{list:[['1738368000000','100','125','90','120','1'],['1735689600000','100','115','90','110','1']]}})};
  const request=()=>new Request('https://kriptonik.com/api/performance-detail?symbol=ETHUSDT');
  const context={waitUntil:()=>{},passThroughOnException:()=>{}};
  const first=await worker.fetch(request(),{} as any,context as any);assert.equal(first.status,200);
  const body=await first.json() as any;assert.equal(body.monthlyReturns.length,2);assert.equal(body.monthlyReturns[0].month,0);assert.equal(body.yearlyReturns[0].return,32);assert.equal(calls,2);
  const second=await worker.fetch(request(),{} as any,context as any);assert.equal(second.status,200);
  assert.equal((await second.json() as any).updatedAt,body.updatedAt);assert.equal(calls,2);assert.equal(second.headers.get('cache-control'),'no-store');assert.equal(saved.get('https://kriptonik.com/__kriptonik-cache/performance-detail-v2?symbol=ETHUSDT')?.headers.get('cache-control'),'public, max-age=300');
 }finally{globalThis.fetch=originalFetch;if(originalCaches===undefined)delete (globalThis as any).caches;else (globalThis as any).caches=originalCaches;}
});


test('monthly performance does not retry a provider rate limit or cache an error as data',async()=>{
 const original=globalThis.fetch;let calls=0;
 try{
  globalThis.fetch=async()=>{calls++;return Response.json({retCode:10006,retMsg:'Too many visits'})};
  const response=await worker.fetch(new Request('https://kriptonik.com/api/performance-detail?symbol=BTCUSDT'),{} as any,{waitUntil:()=>{},passThroughOnException:()=>{}} as any);
  assert.equal(response.status,502);assert.equal(calls,1);assert.equal(response.headers.get('cache-control'),'no-store');assert.match((await response.json() as any).error,/10006/);
 }finally{globalThis.fetch=original;}
});
