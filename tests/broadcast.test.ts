import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildDailyBriefPayload } from '../src/lib/broadcast.ts';

test('daily brief payload produces complete text and never includes undefined', async () => {
  const brief = await buildDailyBriefPayload('https://kriptonik.com');

  assert.ok(brief.dateStr);
  assert.ok(brief.telegramHtml);
  assert.ok(brief.twitterText);
  assert.ok(brief.plainText);

  // Metinlerde hiçbir koşulda literal "undefined" bulunmamalı
  assert.equal(brief.telegramHtml.includes('undefined'), false, 'telegramHtml contains undefined');
  assert.equal(brief.twitterText.includes('undefined'), false, 'twitterText contains undefined');
  assert.equal(brief.plainText.includes('undefined'), false, 'plainText contains undefined');

  // Bitcoin fiyatı ve değişimi doğrulanmış olmalı
  assert.ok(brief.data.btcPrice && brief.data.btcPrice > 0, 'btcPrice must be positive');
  assert.ok(typeof brief.data.btcChange === 'number', 'btcChange must be a number');
});
