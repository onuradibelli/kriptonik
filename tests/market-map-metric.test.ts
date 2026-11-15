import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mapMetricValue,mapMetricDisplay} from '../src/lib/market-map-metric.ts';

test('metric selection uses the chosen value and preserves the direction of change',()=>{
 const coin={marketCapUsd:2500000000,volume24hUsd:3000000,effectiveChange:-4.25} as any;
 assert.equal(mapMetricValue(coin,'MARKET_CAP'),2500000000);
 assert.equal(mapMetricValue(coin,'VOLUME'),3000000);
 assert.equal(mapMetricValue(coin,'CHANGE'),4.25);
 assert.equal(mapMetricDisplay(coin,'CHANGE'),'-4.25%');
 assert.equal(mapMetricDisplay({...coin,volume24hUsd:NaN},'VOLUME'),'—');
});
