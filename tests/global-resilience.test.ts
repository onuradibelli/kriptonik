import {test} from 'node:test';import assert from 'node:assert/strict';import {loadGlobalMarket} from '../src/lib/market-sources.ts';
test('independent CoinLore provider and honest last-good cache survive both primary failures',async()=>{
 const original=globalThis.fetch;
 try{globalThis.fetch=async (url:any)=>String(url).includes('coinlore')?Response.json([{total_mcap:2e12,btc_d:'60',total_volume:4e10}]):new Response('blocked',{status:403});
 const good=await loadGlobalMarket({force:true});assert.equal(good.source,'coinlore');assert.equal(good.dataUpdatedAt,null);assert.equal(good.stale,false);assert.equal(good.btcDominancePct,60);
 globalThis.fetch=async()=>new Response('unavailable',{status:503});const cached=await loadGlobalMarket({force:true});assert.equal(cached.stale,true);assert.equal(cached.fetchedAt,good.fetchedAt);assert.equal(cached.totalMarketCapUsd,good.totalMarketCapUsd);assert.ok(cached.providerErrors.coinlore);
 }finally{globalThis.fetch=original}
});
