import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ETF_API_SYMBOLS,buildEtfOverview,etfWindow,completeSum} from '../src/lib/etf-data.ts';
import {etfRows} from '../src/lib/market-sources.ts';
import {loadEtfReports,sosoApiKey} from '../src/lib/etf-source.ts';
import worker from '../worker.ts';
const row=(date:string,n:number|null)=>({date,netInflowUsd:n,netAssetsUsd:100,cumNetInflowUsd:10,valueTradedUsd:20});
test('ETF totals align every asset to the common day; newer XRP is not added to old BTC',()=>{
 const reports=ETF_API_SYMBOLS.map(symbol=>({symbol,items:[...(symbol==='XRP'?[row('2026-11-12',1000)]:[]),row('2026-11-11',2),row('2026-11-10',3)]}));
 const data=buildEtfOverview(reports);assert.equal(data.summary.date,'2026-11-11');assert.equal(data.summary.netInflow1d,20);assert.equal(data.items.find(i=>i.symbol==='XRP')!.netInflow1d,1000);
 assert.equal(data.summary.breakdown.length,10);assert.equal(data.summary.breakdown.find(r=>r.symbol==='XRP')!.netInflowUsd,2);assert.equal(data.summary.breakdown.reduce((sum,r)=>sum+r.netInflowUsd!,0),data.summary.netInflow1d);
 assert.equal(data.summary.netInflow30d,50);assert.equal(data.summary.windowStart,'2026-11-10');
});
test('HYPE/ZEC and other website-only assets are visible without fabricated numeric values',()=>{
 const data=buildEtfOverview([]);assert.equal(data.items.length,15);assert.deepEqual(data.coverage.unsupported,['ZEC','HYPE','BNB','NEAR','TRX']);
 for(const symbol of ['HYPE','ZEC']){const item=data.items.find(i=>i.symbol===symbol)!;assert.equal(item.status,'unsupported');assert.equal(item.netInflow1d,null);assert.equal(item.netAssetsUsd,null);assert.match(item.sourceUrl,new RegExp('/us-'+symbol.toLowerCase()+'-spot$'));}
 assert.equal(data.summary.date,null);assert.equal(data.summary.netInflow1d,null);
});
test('provider null flow remains on its actual date; zero and USD decimals are preserved',()=>{
 const items=etfRows({code:0,data:[{date:'2026-11-12',total_net_inflow:null,total_value_traded:123.45},{date:'2026-11-11',total_net_inflow:0,total_net_assets:93696850737.42168},{date:'2026-02-31',total_net_inflow:99},null]});
 assert.equal(items.length,2);assert.equal(items[0].date,'2026-11-12');assert.equal(items[0].netInflowUsd,null);assert.equal(items[0].valueTradedUsd,123.45);assert.equal(items[1].netInflowUsd,0);assert.equal(items[1].netAssetsUsd,93696850737.42168);
});
test('a missing API asset prevents a partial daily sum from being presented as the total',()=>{
 const data=buildEtfOverview(ETF_API_SYMBOLS.slice(1).map(symbol=>({symbol,items:[row('2026-11-11',0)]})));
 assert.equal(data.summary.netInflow1d,null);assert.deepEqual(data.coverage.unavailable,['BTC']);assert.equal(completeSum([0,0]),0);assert.equal(completeSum([0,null]),null);
});
test('ETF period exposes the real supplied start and never calls truncated history a full 30 days',()=>{
 const rows=[row('2026-11-11',5),row('2026-10-14',10),row('2026-10-12',100)];
 assert.deepEqual(etfWindow(rows,'2026-11-11'),{start:'2026-10-13',end:'2026-11-11',observations:2,netInflow:15});
 assert.equal(etfWindow(rows.slice(0,2),'2026-11-11').start,'2026-10-14');
 assert.equal(etfWindow([row('2026-11-11',null)],'2026-11-11').netInflow,null);
});
function fakeDb(locked=false){
 const rows=new Map<string,any>();
 return {prepare(sql:string){let a:any[]=[];return {bind(...values:any[]){a=values;return this},async first(){return rows.get(a[0])??null},async run(){
  if(sql.startsWith('INSERT')){if(!rows.has(a[0]))rows.set(a[0],{payload:null,fetched_at:0,lease_until:locked?Date.now()+60000:0});}
  if(sql.includes('SET lease_until')){const r=rows.get(a[1]);if(r.lease_until>a[2])return {meta:{changes:0}};r.lease_until=a[0];return {meta:{changes:1}};}
  if(sql.includes('SET payload'))Object.assign(rows.get(a[2]),{payload:a[0],fetched_at:a[1]});return {meta:{changes:1}};
 }}}};
}
test('overview/history share a single refresh and cache, retain fetch time, and transmit the key only in a header',async()=>{
 const original=globalThis.fetch;let calls=0;const env={SOSO_API_KEY:'unit-test-secret',LIQ_DB:fakeDb()};
 globalThis.fetch=async(input:any,init:any)=>{calls++;assert.equal(init.headers['x-soso-api-key'],env.SOSO_API_KEY);assert.ok(!String(input).includes(env.SOSO_API_KEY));assert.equal(init.cf,undefined);return Response.json({code:0,data:[{date:'2026-11-11',total_net_inflow:0}]})};
 try{const [a,b]=await Promise.all([loadEtfReports(env),loadEtfReports(env)]);assert.equal(calls,10);assert.deepEqual(a,b);assert.equal(a.reports.length,10);const c=await loadEtfReports(env);assert.equal(calls,10);assert.equal(c.updatedAt,a.updatedAt);assert.ok(!JSON.stringify(c).includes(env.SOSO_API_KEY));}finally{globalThis.fetch=original;}
});
test('cross-isolate refresh lease blocks a second upstream burst',async()=>{
 const original=globalThis.fetch;let calls=0;globalThis.fetch=async()=>{calls++;throw new Error('must not fetch')};
 try{await assert.rejects(loadEtfReports({SOSO_API_KEY:'other-test-secret',LIQ_DB:fakeDb(true)}),/yenileniyor/);assert.equal(calls,0);}finally{globalThis.fetch=original;}
});
test('unsupported ETF routes explain coverage without API requests or pretending to have data',async()=>{
 const ctx={waitUntil(){},passThroughOnException(){}};
 for(const symbol of ['HYPE','ZEC']){const r=await worker.fetch(new Request('https://example.com/api/etf-flows?symbol='+symbol),{} as any,ctx as any);const j:any=await r.json();assert.equal(r.status,200);assert.equal(j.status,'unsupported');assert.deepEqual(j.items,[]);assert.equal(j.supported,false);assert.equal(r.headers.get('Cache-Control'),'no-store');}
 const r=await worker.fetch(new Request('https://example.com/api/etf-flows?country=ZZ'),{} as any,ctx as any);assert.equal(r.status,400);
});
test('a temporary provider error is explicit and partial reports retry after one minute',async()=>{
 const original=globalThis.fetch;let calls=0;const env={SOSO_API_KEY:'partial-test-secret',LIQ_DB:fakeDb()};
 globalThis.fetch=async(input:any)=>{calls++;return String(input).includes('symbol=ETH&')?new Response('rate limited',{status:429}):Response.json({code:0,data:[{date:'2026-11-11',total_net_inflow:0}]})};
 try{const result=await loadEtfReports(env);assert.equal(calls,10);assert.equal(result.expiresAt-Date.parse(result.updatedAt),60000);assert.deepEqual(buildEtfOverview(result.reports).coverage.unavailable,['ETH']);assert.equal(buildEtfOverview(result.reports).summary.netInflow1d,null);await loadEtfReports(env);assert.equal(calls,10);}finally{globalThis.fetch=original;}
});

test('encrypted ETF binding takes precedence over the legacy variable',()=>{
 assert.equal(sosoApiKey({SOSO_ETF_API_KEY:'new-test-key',SOSO_API_KEY:'old-test-key'}),'new-test-key');
 assert.equal(sosoApiKey({SOSO_API_KEY:'old-test-key'}),'old-test-key');
 assert.equal(sosoApiKey({}),undefined);
});
