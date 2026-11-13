import {test} from 'node:test';
import assert from 'node:assert/strict';
import {liquidationMapItems,liquidationMapColor,groupLiquidationHistory} from '../src/lib/liquidation-treemap.ts';
import {computeSquarifiedTreemap} from '../src/lib/squarify.ts';
const balances={BTCUSDT:{longUsd:90,shortUsd:10,count:3},ETHUSDT:{longUsd:10,shortUsd:40,count:2},SOLUSDT:{longUsd:0,shortUsd:20,count:1},XRPUSDT:{longUsd:8,shortUsd:2,count:1}};
test('liquidation map groups small coins without dropping or double-counting their balances',()=>{
 const items=liquidationMapItems(balances,'total',3);assert.equal(items.length,3);assert.equal(items[0].symbol,'BTC');
 const other=items.find(i=>i.grouped)!;assert.equal(other.members,2);assert.equal(other.longUsd,8);assert.equal(other.shortUsd,22);assert.equal(other.count,2);
 assert.equal(items.reduce((s,r)=>s+r.weight,0),180);assert.equal(items.reduce((s,r)=>s+r.longUsd,0),108);assert.equal(items.reduce((s,r)=>s+r.shortUsd,0),72);
});
test('long/short map sizing changes the weights while preserving the original side balances',()=>{
 const long=liquidationMapItems(balances,'long'),short=liquidationMapItems(balances,'short');assert.equal(long.reduce((s,r)=>s+r.weight,0),108);assert.equal(short.reduce((s,r)=>s+r.weight,0),72);assert.ok(!long.some(r=>r.symbol==='SOL'));assert.equal(short[0].symbol,'ETH');assert.equal(short.find(r=>r.symbol==='BTC')!.longUsd,90);
});
test('missing, negative and invalid values never become invented map areas',()=>{
 const items=liquidationMapItems({empty:{longUsd:0,shortUsd:0},bad:{longUsd:NaN,shortUsd:1},negative:{longUsd:-2,shortUsd:3},missing:{longUsd:2} as any,valid:{longUsd:0,shortUsd:4}});assert.equal(items.length,1);assert.equal(items[0].weight,4);assert.equal(liquidationMapItems({}).length,0);
 assert.notEqual(liquidationMapColor(90,10),liquidationMapColor(10,90));assert.equal(liquidationMapColor(50,50),'#526174');
});
test('liquidation treemap fills mobile and desktop bounds without overlapping boxes or distorting weights',()=>{
 const rows=liquidationMapItems(Object.fromEntries(Array.from({length:80},(_,i)=>['C'+i+'USDT',{longUsd:1000/(i+1),shortUsd:i+1}])),'total',22);
 for(const [width,height] of [[390,440],[1200,620]]){
  const nodes=computeSquarifiedTreemap(rows,{x:0,y:0,width,height}),total=rows.reduce((s,r)=>s+r.weight,0);
  assert.ok(Math.abs(nodes.reduce((s,n)=>s+n.width*n.height,0)-width*height)<0.001);
  for(const n of nodes){assert.ok(n.x>=0&&n.y>=0&&n.x+n.width<=width+0.001&&n.y+n.height<=height+0.001);assert.ok(Math.abs(n.width*n.height/(width*height)-n.data.weight/total)<1e-9);}
  for(let i=0;i<nodes.length;i++)for(let j=i+1;j<nodes.length;j++){const a=nodes[i],b=nodes[j];const overlap=Math.max(0,Math.min(a.x+a.width,b.x+b.width)-Math.max(a.x,b.x))*Math.max(0,Math.min(a.y+a.height,b.y+b.height)-Math.max(a.y,b.y));assert.ok(overlap<0.001);}
 }
});

test('history bars fit narrow screens and preserve every observed dollar and order',()=>{
 const rows=Array.from({length:800},(_,i)=>({ts:i*300000,longUsd:i,shortUsd:i*2,count:1}));const grouped=groupLiquidationHistory(rows);
 assert.ok(grouped.length<=96);assert.equal(grouped[0].ts,0);assert.equal(grouped.at(-1)!.endTs,rows.at(-1)!.ts);assert.equal(grouped.reduce((s,r)=>s+r.longUsd,0),rows.reduce((s,r)=>s+r.longUsd,0));assert.equal(grouped.reduce((s,r)=>s+r.shortUsd,0),rows.reduce((s,r)=>s+r.shortUsd,0));assert.equal(grouped.reduce((s,r)=>s+r.count,0),800);
});
