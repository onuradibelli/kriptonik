import { test } from 'node:test';
import assert from 'node:assert/strict';

test('YouTube live stream detection resolves channel status and stream metadata', async () => {
  const channelId = 'UCeBN_lWxcKGYqACIKjpS0pA';

  // 1. YouTube RSS Akışı Testi
  const rssRes = await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${channelId}`, {
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; KriptonikBot/1.0)' },
    signal: AbortSignal.timeout(6000)
  });

  assert.equal(rssRes.ok, true, 'YouTube RSS response should be ok');
  const xml = await rssRes.text();
  assert.ok(xml.includes(channelId) || xml.includes('eBN_lWxcKGYqACIKjpS0pA'), 'RSS feed must belong to Kriptonik');

  const vMatch = xml.match(/<yt:videoId>([a-zA-Z0-9_-]{11})<\/yt:videoId>/);
  assert.ok(vMatch, 'Should find candidate videoId in RSS feed');
  const videoId = vMatch[1];

  // 2. Canlı Video Sayfası ve Kanal Aidiyet Doğrulaması
  const watchRes = await fetch(`https://www.youtube.com/watch?v=${videoId}`, {
    headers: {
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
      'Accept-Language': 'tr,en;q=0.9'
    },
    signal: AbortSignal.timeout(6000)
  });

  assert.equal(watchRes.ok, true, 'Watch page response should be ok');
  const wHtml = await watchRes.text();

  const isOurChannel =
    wHtml.includes(`"channelId":"${channelId}"`) ||
    wHtml.includes(`"externalChannelId":"${channelId}"`) ||
    wHtml.includes('/@KriptonikCOM') ||
    wHtml.includes('"author":"Kriptonik"');

  assert.equal(isOurChannel, true, 'Video MUST belong to Kriptonik channel only');
});
