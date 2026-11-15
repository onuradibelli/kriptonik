/**
 * Kriptonik Sosyal Medya ve Kanal Otomasyonu (Telegram & Twitter / X)
 * -------------------------------------------------------------------
 * Günlük piyasa bültenini ve mega balina transferlerini otomatik olarak
 * Telegram kanalına ve Twitter/X hesabına yayınlayan bağımsız motor.
 */

import { formatUsd, formatPercent, formatLargeUsd, formatMoney } from './format.ts';

export interface DailyBriefContent {
  dateStr: string;
  telegramHtml: string;
  twitterText: string;
  plainText: string;
  data: {
    btcPrice: number | null;
    btcChange: number | null;
    ethPrice: number | null;
    ethChange: number | null;
    solPrice: number | null;
    solChange: number | null;
    usdtTry: number | null;
    fngValue: number | null;
    fngLabel: string;
    liq24hTotal: number | null;
  };
}

/**
 * Güncel piyasa verilerini toplayıp Telegram ve Twitter için biçimlendirir
 */
export async function buildDailyBriefPayload(originUrl: string = 'https://kriptonik.com'): Promise<DailyBriefContent> {
  const dateStr = new Date().toLocaleString('tr-TR', {
    timeZone: 'Europe/Istanbul',
    dateStyle: 'long',
    timeStyle: 'short'
  });

  // 1. Bybit Spot Fiyatları (Cloud IP kısıtlaması yoktur, anlık ve güvenilir)
  let btcPrice: number | null = null;
  let btcChange: number | null = null;
  let ethPrice: number | null = null;
  let ethChange: number | null = null;
  let solPrice: number | null = null;
  let solChange: number | null = null;

  try {
    const res = await fetch('https://api.bybit.com/v5/market/tickers?category=spot', {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(5000)
    });
    if (res.ok) {
      const j = await res.json();
      const list = j.result?.list || [];
      for (const item of list) {
        const p = parseFloat(item.lastPrice);
        const c = parseFloat(item.price24hPcnt) * 100;
        if (item.symbol === 'BTCUSDT') { btcPrice = p; btcChange = c; }
        if (item.symbol === 'ETHUSDT') { ethPrice = p; ethChange = c; }
        if (item.symbol === 'SOLUSDT') { solPrice = p; solChange = c; }
      }
    }
  } catch {}

  // 2. USDT/TRY Kuru (Bybit TR)
  let usdtTry: number | null = null;
  try {
    const res = await fetch('https://api.bybit.tr/v5/market/tickers?category=spot&symbol=USDTTRY', {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(4000)
    });
    if (res.ok) {
      const j = await res.json();
      const row = j.result?.list?.[0];
      if (row?.lastPrice) usdtTry = parseFloat(row.lastPrice);
    }
  } catch {}

  // 3. Duyarlılık (Fear & Greed)
  let fngValue: number | null = null;
  let fngLabel: string = 'Nötr';
  try {
    const res = await fetch('https://api.alternative.me/fng/?limit=1', {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(4000)
    });
    if (res.ok) {
      const j = await res.json();
      const val = parseInt(j.data?.[0]?.value, 10);
      if (!isNaN(val)) {
        fngValue = val;
        fngLabel = val <= 25 ? 'Aşırı Korku' : val <= 45 ? 'Korku' : val <= 55 ? 'Nötr' : val <= 75 ? 'Açgözlülük' : 'Aşırı Açgözlülük';
      }
    }
  } catch {}

  // 4. 24s Tasfiyeler
  let liq24hTotal: number | null = null;
  try {
    const res = await fetch('https://72-14-191-48.sslip.io/snapshot?hours=24', {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(6000)
    });
    if (res.ok) {
      const j = await res.json();
      const payload = j.payload || j;
      if (payload.total?.longUsd != null && payload.total?.shortUsd != null) {
        liq24hTotal = payload.total.longUsd + payload.total.shortUsd;
      }
    }
  } catch {}

  // Format Helper
  const sign = (n: number | null) => (n != null && n >= 0 ? '+' : '');

  // A. Telegram HTML Mesajı
  const telegramHtml = [
    `📊 <b>KRİPTONİK GÜNLÜK PİYASA BÜLTENİ</b>`,
    `🗓 <i>${dateStr} (İstanbul)</i>`,
    `──────────────────────────`,
    `• <b>BTC:</b> ${formatUsd(btcPrice)} (<code>${sign(btcChange)}${btcChange?.toFixed(2)}%</code>)`,
    `• <b>ETH:</b> ${formatUsd(ethPrice)} (<code>${sign(ethChange)}${ethChange?.toFixed(2)}%</code>)`,
    `• <b>SOL:</b> ${formatUsd(solPrice)} (<code>${sign(solChange)}${solChange?.toFixed(2)}%</code>)`,
    `• <b>USDT/TRY:</b> ${usdtTry ? '₺' + usdtTry.toFixed(2) : '—'}`,
    `──────────────────────────`,
    `🧠 <b>Duyarlılık:</b> ${fngValue ?? '—'}/100 (${fngLabel})`,
    `⚡ <b>24s Tasfiye:</b> ${liq24hTotal ? formatLargeUsd(liq24hTotal) : '—'}`,
    `──────────────────────────`,
    `🔗 <b>Canlı Kokpit & Grafikler:</b>`,
    `<a href="https://kriptonik.com/bulten/">kriptonik.com/bulten</a>`
  ].join('\n');

  // B. Twitter / X (280 Karakter Optimize Metin)
  const twitterText = [
    `📊 Kriptonik Günlük Piyasa Bülteni`,
    ``,
    `• BTC: ${formatUsd(btcPrice)} (${sign(btcChange)}${btcChange?.toFixed(2)}%)`,
    `• ETH: ${formatUsd(ethPrice)} (${sign(ethChange)}${ethChange?.toFixed(2)}%)`,
    `• SOL: ${formatUsd(solPrice)} (${sign(solChange)}${solChange?.toFixed(2)}%)`,
    `• USDT/TRY: ${usdtTry ? '₺' + usdtTry.toFixed(2) : '—'}`,
    `• Duyarlılık: ${fngValue ?? '—'}/100 (${fngLabel})`,
    ``,
    `Detaylı analiz & canlı veri kokpiti:`,
    `👉 https://kriptonik.com/bulten/`,
    `#Bitcoin #Ethereum #Kripto`
  ].join('\n');

  // C. Düz Metin
  const plainText = [
    `KRİPTONİK PİYASA ÖZETİ · ${dateStr}`,
    `BTC: ${formatUsd(btcPrice)} · 24s ${sign(btcChange)}${btcChange?.toFixed(2)}%`,
    `ETH: ${formatUsd(ethPrice)} · 24s ${sign(ethChange)}${ethChange?.toFixed(2)}%`,
    `SOL: ${formatUsd(solPrice)} · 24s ${sign(solChange)}${solChange?.toFixed(2)}%`,
    `USDT/TRY: ${usdtTry ? '₺' + usdtTry.toFixed(2) : '—'}`,
    `Duyarlılık: ${fngValue ?? '—'}/100 (${fngLabel})`,
    `24s Tasfiyeler: ${liq24hTotal ? formatLargeUsd(liq24hTotal) : '—'}`,
    `Detay: https://kriptonik.com/bulten/`
  ].join('\n');

  return {
    dateStr,
    telegramHtml,
    twitterText,
    plainText,
    data: {
      btcPrice,
      btcChange,
      ethPrice,
      ethChange,
      solPrice,
      solChange,
      usdtTry,
      fngValue,
      fngLabel,
      liq24hTotal
    }
  };
}

/**
 * Telegram Bot API üzerinden bir kanala veya gruba mesaj gönderir
 */
export async function sendTelegramMessage(
  botToken: string,
  chatId: string,
  text: string,
  parseMode: 'HTML' | 'MarkdownV2' | 'None' = 'HTML'
): Promise<{ ok: boolean; error?: string; messageId?: number }> {
  try {
    const url = `https://api.telegram.org/bot${botToken}/sendMessage`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        parse_mode: parseMode === 'None' ? undefined : parseMode,
        disable_web_page_preview: false
      })
    });

    const data = await res.json();
    if (!res.ok || !data.ok) {
      return { ok: false, error: data.description || `HTTP ${res.status}` };
    }
    return { ok: true, messageId: data.result?.message_id };
  } catch (e: any) {
    return { ok: false, error: e?.message || 'Telegram bağlantı hatası' };
  }
}

/**
 * Twitter API v2 (OAuth 1.0a HMAC-SHA1) üzerinden doğrudan tweet gönderir
 */
export async function sendTweet(
  creds: {
    apiKey: string;
    apiSecret: string;
    accessToken: string;
    accessSecret: string;
  },
  text: string
): Promise<{ ok: boolean; error?: string; tweetId?: string }> {
  try {
    const endpoint = 'https://api.twitter.com/2/tweets';
    const method = 'POST';
    const oauthTimestamp = Math.floor(Date.now() / 1000).toString();
    const oauthNonce = crypto.randomUUID().replace(/-/g, '');

    const oauthParams: Record<string, string> = {
      oauth_consumer_key: creds.apiKey,
      oauth_nonce: oauthNonce,
      oauth_signature_method: 'HMAC-SHA1',
      oauth_timestamp: oauthTimestamp,
      oauth_token: creds.accessToken,
      oauth_version: '1.0'
    };

    // Parametreleri sırala ve normalize et
    const paramString = Object.keys(oauthParams)
      .sort()
      .map((k) => `${encodeURIComponent(k)}=${encodeURIComponent(oauthParams[k])}`)
      .join('&');

    const baseString = [
      method,
      encodeURIComponent(endpoint),
      encodeURIComponent(paramString)
    ].join('&');

    const signingKey = `${encodeURIComponent(creds.apiSecret)}&${encodeURIComponent(creds.accessSecret)}`;

    // HMAC-SHA1 İmza Hesaplama (Web Crypto API)
    const encoder = new TextEncoder();
    const cryptoKey = await crypto.subtle.importKey(
      'raw',
      encoder.encode(signingKey),
      { name: 'HMAC', hash: 'SHA-1' },
      false,
      ['sign']
    );

    const signatureBytes = await crypto.subtle.sign('HMAC', cryptoKey, encoder.encode(baseString));
    const oauthSignature = btoa(String.fromCharCode(...new Uint8Array(signatureBytes)));

    oauthParams['oauth_signature'] = oauthSignature;

    const authHeader =
      'OAuth ' +
      Object.keys(oauthParams)
        .sort()
        .map((k) => `${encodeURIComponent(k)}="${encodeURIComponent(oauthParams[k])}"`)
        .join(', ');

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: authHeader,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ text })
    });

    const data = await res.json();
    if (!res.ok || data.errors) {
      return { ok: false, error: JSON.stringify(data.errors || data) };
    }
    return { ok: true, tweetId: data.data?.id };
  } catch (e: any) {
    return { ok: false, error: e?.message || 'Twitter API hatası' };
  }
}
