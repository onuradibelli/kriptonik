import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fundingComparison,normalizeFunding,annualizeFunding} from '../src/lib/funding.ts';
import {calculatePnl,calculateDca,isolatedLiquidation,calculateRoundTrip} from '../src/lib/calculators.ts';
import {formatMoney} from '../src/lib/format.ts';
import {fundingProjection} from '../src/lib/finance.ts';
const near=(actual:number,expected:number)=>assert.ok(Math.abs(actual-expected)<1e-8,`${actual} != ${expected}`);
test('two available exchanges compare even when Binance is unavailable; periods are aligned',()=>{
 const row={funding:{binance:null,bybit:0.0002,okx:0.0003},bybitFundingIntervalHours:4,okxFundingIntervalHours:8};
 const x=fundingComparison(row,8);assert.equal(x.pair?.long.venue,'okx');assert.equal(x.pair?.short.venue,'bybit');near(x.pair!.spread,0.0001);
 near(x.apr!,fundingComparison(row,1).apr!);near(fundingProjection(10000,x.pair!.spread,8)!,10000*x.apr!/100);
});
test('zero funding is valid, unknown period is excluded, one exchange cannot make a pair',()=>{
 const row={funding:{binance:null,bybit:0,okx:0.001},bybitFundingIntervalHours:8,okxFundingIntervalHours:null};
 const x=fundingComparison(row);assert.equal(x.quotes[1].rate,0);assert.equal(x.quotes[2].rate,null);assert.equal(x.pair,null);assert.equal(x.apr,null);
 assert.equal(normalizeFunding(undefined,8),null);assert.equal(normalizeFunding(0,Infinity),null);assert.equal(annualizeFunding(null,4),null);
});
test('four-hour funding annualizes with six payments a day, not three',()=>{near(annualizeFunding(0.00005,4)!,10.95);assert.equal(annualizeFunding(0,4),0)});
test('spot PnL charges entry and exit on their actual traded values',()=>{const r=calculatePnl({entry:100,exit:110,capital:1000,leverage:1,feePercent:0.05,direction:'LONG'})!;near(r.net,98.95);near(r.fees,1.05);near(r.quantity,10)});
test('invalid or overflowing financial input never produces a usable result',()=>{
 for(const entry of [0,-1,NaN,Infinity])assert.equal(calculatePnl({entry,exit:100,capital:1000,leverage:1,feePercent:0.05,direction:'LONG'}),null);
 assert.equal(calculatePnl({entry:1,exit:100,capital:1e308,leverage:100,feePercent:0.05,direction:'LONG'}),null);
 assert.equal(calculateDca([{amount:1,price:0}],100),null);assert.equal(calculateDca([{amount:-1,price:100}],100),null);
 assert.equal(isolatedLiquidation(100,10,'LONG',0.1),null);assert.equal(fundingProjection(100,0.1,Infinity),null);
});
test('DCA uses quantity-weighted cost and losses remain negative',()=>{const r=calculateDca([{amount:1,price:100},{amount:3,price:200}],150)!;near(r.average,175);near(r.profit,-100);near(r.quantity,4);assert.ok(formatMoney(r.profit).includes('-')||formatMoney(r.profit).includes('−'));assert.notEqual(formatMoney(0),'—')});
test('maintenance mark-value equality defines the isolated estimate in both directions',()=>{for(const direction of ['LONG','SHORT'] as const){const entry=100,L=10,mmr=0.005,liq=isolatedLiquidation(entry,L,direction,mmr)!;const quantity=1000*L/entry;const equity=1000+(liq-entry)*quantity*(direction==='LONG'?1:-1);near(equity,quantity*liq*mmr)}});
test('two-sided spot fee comparison includes fees taken from bought asset and sale proceeds',()=>{const r=calculateRoundTrip(1000,100,110,0.1,0.1)!;near(r.quantity,9.99);near(r.sellFee,1.0989);near(r.profit,97.8011);assert.equal(calculateRoundTrip(100,0,110,0.1,0.1),null)});
