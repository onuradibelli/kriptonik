import { test } from 'node:test';
import assert from 'node:assert/strict';

test('YouTube live stream detection resolves channel status and stream metadata', async () => {
  const channelId = 'UCeBN_lWxcKGYqACIKjpS0pA';

  const res = await fetch(`https://www.youtube.com/channel/${channelId}/live`, {
    headers: {
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
      'Accept-Language': 'tr,en;q=0.9'
    },
    signal: AbortSignal.timeout(6000)
  });

  assert.equal(res.ok, true, 'YouTube response should be ok');
  const html = await res.text();
  assert.ok(html.length > 500, 'HTML content should be non-empty');

  const isLive = html.includes('"isLive":true');
  const vMatch = html.match(/"videoId":"([a-zA-Z0-9_-]{11})"/);
  const tMatch = html.match(/<title>(.*?)<\/title>/);

  // Doğrulama: Kanal başlığı ve video ID bulunabilmeli
  assert.ok(tMatch, 'Should match channel or stream title');
  if (isLive) {
    assert.ok(vMatch, 'If live, should extract valid 11-char videoId');
    assert.equal(vMatch[1].length, 11, 'Video ID length must be 11');
  }
});
