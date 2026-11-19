import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildDailyBriefPayload,
  buildEtfBriefPayload,
  buildFundingBriefPayload,
  buildLiquidationBriefPayload,
  buildTopMoversBriefPayload,
  buildWhaleBriefPayload,
  getBroadcastPayload,
  type BroadcastJobKey
} from '../src/lib/broadcast.ts';

test('1. Morning Cockpit (09:00 TSİ) produces valid verified data and safe tweet length', async () => {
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

  // Twitter karakter sınırı kontrolü (Buffer / Twitter API 280 sınırı, hedef <= 265)
  assert.ok(brief.twitterText.length <= 265, `twitterText length (${brief.twitterText.length}) exceeds 265`);
  assert.ok(brief.twitterText.includes('https://kriptonik.com'), 'Must contain website URL');
});

test('2. ETF Flow Brief (11:00 TSİ) produces institutional data and safe tweet length', async () => {
  const brief = await buildEtfBriefPayload('https://kriptonik.com');

  assert.equal(brief.jobKey, 'etf_flow');
  assert.ok(brief.dateStr);
  assert.ok(brief.telegramHtml);
  assert.ok(brief.twitterText);

  assert.equal(brief.telegramHtml.includes('undefined'), false);
  assert.equal(brief.twitterText.includes('undefined'), false);
  assert.equal(brief.plainText.includes('undefined'), false);

  assert.ok(brief.twitterText.length <= 265, `twitterText length (${brief.twitterText.length}) exceeds 265`);
  assert.ok(brief.twitterText.includes('https://kriptonik.com/etf/'), 'Must link to ETF page');
  assert.ok(brief.telegramHtml.includes('kriptonik.com/etf/'), 'Telegram must link to ETF page');
});

test('3. Funding Radar Brief (14:00 TSİ) extracts derivative rates and safe tweet length', async () => {
  const brief = await buildFundingBriefPayload('https://kriptonik.com');

  assert.equal(brief.jobKey, 'funding_radar');
  assert.ok(brief.dateStr);
  assert.ok(brief.telegramHtml);
  assert.ok(brief.twitterText);

  assert.equal(brief.telegramHtml.includes('undefined'), false);
  assert.equal(brief.twitterText.includes('undefined'), false);

  assert.ok(brief.twitterText.length <= 265, `twitterText length (${brief.twitterText.length}) exceeds 265`);
  assert.ok(brief.twitterText.includes('https://kriptonik.com/fonlama-oranlari/'), 'Must link to funding rates');
});

test('4. Liquidation Pulse Brief (17:00 TSİ) compiles liquidations and safe tweet length', async () => {
  const brief = await buildLiquidationBriefPayload('https://kriptonik.com');

  assert.equal(brief.jobKey, 'liquidation_pulse');
  assert.ok(brief.dateStr);
  assert.ok(brief.telegramHtml);
  assert.ok(brief.twitterText);

  assert.equal(brief.telegramHtml.includes('undefined'), false);
  assert.equal(brief.twitterText.includes('undefined'), false);

  assert.ok(brief.twitterText.length <= 265, `twitterText length (${brief.twitterText.length}) exceeds 265`);
  assert.ok(brief.twitterText.includes('https://kriptonik.com/likidasyon/'), 'Must link to liquidation map');
});

test('5. Top Movers Brief (20:00 TSİ) compiles market movers and safe tweet length', async () => {
  const brief = await buildTopMoversBriefPayload('https://kriptonik.com');

  assert.equal(brief.jobKey, 'top_movers');
  assert.ok(brief.dateStr);
  assert.ok(brief.telegramHtml);
  assert.ok(brief.twitterText);

  assert.equal(brief.telegramHtml.includes('undefined'), false);
  assert.equal(brief.twitterText.includes('undefined'), false);

  assert.ok(brief.twitterText.length <= 265, `twitterText length (${brief.twitterText.length}) exceeds 265`);
  assert.ok(brief.twitterText.includes('https://kriptonik.com/market-isi-semasi/'), 'Must link to heatmap');
});

test('6. Whale Roundup Brief (22:00 TSİ) compiles EVM whale transfers and safe tweet length', async () => {
  const brief = await buildWhaleBriefPayload('https://kriptonik.com');

  assert.equal(brief.jobKey, 'whale_roundup');
  assert.ok(brief.dateStr);
  assert.ok(brief.telegramHtml);
  assert.ok(brief.twitterText);

  assert.equal(brief.telegramHtml.includes('undefined'), false);
  assert.equal(brief.twitterText.includes('undefined'), false);

  assert.ok(brief.twitterText.length <= 265, `twitterText length (${brief.twitterText.length}) exceeds 265`);
  assert.ok(brief.twitterText.includes('https://kriptonik.com/balina-takibi/'), 'Must link to whale tracker');
});

test('7. getBroadcastPayload router resolves all 6 job keys correctly', async () => {
  const jobs: BroadcastJobKey[] = [
    'morning_cockpit',
    'etf_flow',
    'funding_radar',
    'liquidation_pulse',
    'top_movers',
    'whale_roundup'
  ];

  for (const job of jobs) {
    const payload = await getBroadcastPayload(job, 'https://kriptonik.com');
    assert.ok(payload.telegramHtml, `Empty telegramHtml for ${job}`);
    assert.ok(payload.twitterText, `Empty twitterText for ${job}`);
    assert.ok(payload.twitterText.length <= 265, `Tweet too long for ${job}: ${payload.twitterText.length}`);
  }
});
