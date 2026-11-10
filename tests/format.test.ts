import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatUsd, formatLargeUsd } from '../src/lib/format.ts';

test('formatUsd küçük fiyatlar 4 basamak', () => {
  const out = formatUsd(0.3197);
  assert.ok(out.includes('0,3197') || out.includes('0.3197'), `beklenmedik: ${out}`);
});

test('formatUsd binlik ayraç tr-TR', () => {
  const out = formatUsd(75976.36);
  assert.ok(out.includes('75.976') || out.includes('75,976'), `beklenmedik: ${out}`);
});

test('formatLargeUsd milyon/bilyon kısaltma', () => {
  const m = formatLargeUsd(1_500_000);
  assert.ok(/1,5/.test(m) || /1\.5/.test(m), `beklenmedik: ${m}`);
  assert.ok(m.toUpperCase().includes('M'));
});
