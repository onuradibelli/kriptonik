import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mapMetricValue,mapMetricDisplay,isStablecoin} from '../src/lib/market-map-metric.ts';

test('metric selection uses the chosen value and preserves the direction of change',()=>{
 const coin={marketCapUsd:2500000000,volume24hUsd:3000000,effectiveChange:-4.25} as any;
 assert.equal(mapMetricValue(coin,'MARKET_CAP'),2500000000);
 assert.equal(mapMetricValue(coin,'VOLUME'),3000000);
 assert.equal(mapMetricValue(coin,'CHANGE'),4.25);
 assert.equal(mapMetricDisplay(coin,'CHANGE'),'-4.25%');
 assert.equal(mapMetricDisplay({...coin,volume24hUsd:NaN},'VOLUME'),'—');
});

test('stablecoins like USDC, USDS, USDT, DAI are filtered out while volatile crypto remains',()=>{
 for (const sym of ['USDC', 'USDS', 'USDT', 'DAI', 'USDE', 'FDUSD', 'PYUSD', 'RLUSD']) {
   assert.equal(isStablecoin({symbol: sym}), true, `Expected ${sym} to be identified as stablecoin`);
 }
 assert.equal(isStablecoin({symbol: 'FOO', category: 'Stabilcoin & Ödeme'}), true);
 for (const sym of ['BTC', 'ETH', 'SOL', 'AVAX', 'HYPE', 'DOGE', 'RENDER', 'NEAR']) {
   assert.equal(isStablecoin({symbol: sym, category: 'Katman 1'}), false, `Expected ${sym} not to be stablecoin`);
 }
});
