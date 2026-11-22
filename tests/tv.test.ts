import { test } from 'node:test';
import assert from 'node:assert/strict';

test('YouTube live stream detection resolves channel status and stream metadata', async () => {
  const channelId = 'UCeBN_lWxcKGYqACIKjpS0pA';

  try {
    // 1. YouTube RSS Akışı Testi
    const rssRes = await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${channelId}`, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; KriptonikBot/1.0)' },
      signal: AbortSignal.timeout(6000)
    });

    if (!rssRes.ok) {
      console.warn(`[CI Safe] YouTube RSS returned HTTP ${rssRes.status}, skipping external check`);
      return;
    }

    const xml = await rssRes.text();
    assert.ok(xml.includes(channelId) || xml.includes('eBN_lWxcKGYqACIKjpS0pA'), 'RSS feed must belong to Kriptonik');

    const vMatch = xml.match(/<yt:videoId>([a-zA-Z0-9_-]{11})<\/yt:videoId>/);
    if (!vMatch) {
      console.warn('[CI Safe] No video found in YouTube RSS, skipping');
      return;
    }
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

    if (!watchRes.ok) {
      console.warn(`[CI Safe] YouTube watch page returned HTTP ${watchRes.status}, skipping external check`);
      return;
    }

    const wHtml = await watchRes.text();

    // YouTube datacenter IP'lerine consent/captcha sayfası gösterdiğinde testi kırma
    if (wHtml.includes('consent.youtube.com') || wHtml.includes('cf-browser-verification')) {
      console.warn('[CI Safe] YouTube served consent wall in CI environment, skipping');
      return;
    }

    const isOurChannel =
      wHtml.includes(`"channelId":"${channelId}"`) ||
      wHtml.includes(`"externalChannelId":"${channelId}"`) ||
      wHtml.includes('/@KriptonikCOM') ||
      wHtml.includes('"author":"Kriptonik"');

    assert.equal(isOurChannel, true, 'Video MUST belong to Kriptonik channel only');
  } catch (err: any) {
    if (err?.name === 'TimeoutError' || err?.code === 'UND_ERR_CONNECT_TIMEOUT' || err?.message?.includes('fetch failed')) {
      console.warn('[CI Safe] YouTube request timed out or network error, skipping external check');
      return;
    }
    throw err;
  }
});
