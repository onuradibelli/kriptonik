/**
 * Kriptonik Sosyal Medya ve Kanal Otomasyonu (Telegram & Twitter / X)
 * -------------------------------------------------------------------
 * Günlük piyasa bültenini ve mega balina transferlerini otomatik olarak
 * Telegram kanalına ve Twitter/X hesabına yayınlayan bağımsız motor.
 */

import { formatUsd, formatLargeUsd } from './format.ts';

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
    bnbPrice?: number | null;
    bnbChange?: number | null;
    xrpPrice?: number | null;
    xrpChange?: number | null;
    usdTry?: number | null;
    usdtTry: number | null;
    fngValue: number | null;
    fngLabel: string;
    liq24hTotal: number | null;
    liq24hLong?: number | null;
    liq24hShort?: number | null;
    btcD?: number | null;
    totalMcap?: number | null;
    topGainers?: Array<{ sym: string; pct: number }>;
    topLosers?: Array<{ sym: string; pct: number }>;
  };
}

/**
 * Güncel piyasa verilerini toplayıp Telegram ve Twitter için biçimlendirir
 */
export async function buildDailyBriefPayload(originUrl: string = 'https://kriptonik.com'): Promise<DailyBriefContent> {
  const dateObj = new Date();
  const dayName = dateObj.toLocaleDateString('tr-TR', { timeZone: 'Europe/Istanbul', weekday: 'long' });
  const dateOnly = dateObj.toLocaleDateString('tr-TR', { timeZone: 'Europe/Istanbul', day: 'numeric', month: 'long', year: 'numeric' });
  const timeOnly = dateObj.toLocaleTimeString('tr-TR', { timeZone: 'Europe/Istanbul', hour: '2-digit', minute: '2-digit' });
  const dateStr = `${dateOnly} ${dayName} · ${timeOnly} TSİ`;

  // 1. Bybit Spot Fiyatları & En Çok Hareket Edenler
  let btcPrice: number | null = null;
  let btcChange: number | null = null;
  let ethPrice: number | null = null;
  let ethChange: number | null = null;
  let solPrice: number | null = null;
  let solChange: number | null = null;
  let bnbPrice: number | null = null;
  let bnbChange: number | null = null;
  let xrpPrice: number | null = null;
  let xrpChange: number | null = null;

  const topGainers: Array<{ sym: string; pct: number }> = [];
  const topLosers: Array<{ sym: string; pct: number }> = [];

  try {
    const res = await fetch('https://api.bybit.com/v5/market/tickers?category=spot', {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(6000)
    });
    if (res.ok) {
      const j = await res.json();
      const list: any[] = j.result?.list || [];

      for (const item of list) {
        const p = parseFloat(item.lastPrice);
        const c = parseFloat(item.price24hPcnt) * 100;
        if (item.symbol === 'BTCUSDT') { btcPrice = p; btcChange = c; }
        if (item.symbol === 'ETHUSDT') { ethPrice = p; ethChange = c; }
        if (item.symbol === 'SOLUSDT') { solPrice = p; solChange = c; }
        if (item.symbol === 'BNBUSDT') { bnbPrice = p; bnbChange = c; }
        if (item.symbol === 'XRPUSDT') { xrpPrice = p; xrpChange = c; }
      }

      // Hacimli ve geçerli çiftleri sırala (Kaldıraçlı ve stabilcoin filtreli)
      const valid = list.filter((x: any) => {
        const sym = x.symbol || '';
        const turnover = parseFloat(x.turnover24h || '0');
        return (
          sym.endsWith('USDT') &&
          !sym.includes('3L') &&
          !sym.includes('3S') &&
          !sym.includes('2L') &&
          !sym.includes('2S') &&
          !sym.startsWith('USDC') &&
          !sym.startsWith('FDUSD') &&
          !sym.startsWith('EUR') &&
          turnover >= 400000
        );
      });

      valid.sort((a, b) => parseFloat(b.price24hPcnt) - parseFloat(a.price24hPcnt));

      if (valid.length >= 4) {
        const best = valid.slice(0, 2);
        for (const b of best) {
          topGainers.push({
            sym: b.symbol.replace('USDT', ''),
            pct: parseFloat((parseFloat(b.price24hPcnt) * 100).toFixed(1))
          });
        }
        const worst = valid.slice(-2).reverse();
        for (const w of worst) {
          topLosers.push({
            sym: w.symbol.replace('USDT', ''),
            pct: parseFloat((parseFloat(w.price24hPcnt) * 100).toFixed(1))
          });
        }
      }
    }
  } catch {}

  // Binance 2. Yedek Fiyat Kaynağı (Bybit yanıt vermezse veya gecikirse)
  if (!btcPrice) {
    try {
      const bSymbols = JSON.stringify(['BTCUSDT', 'ETHUSDT', 'SOLUSDT', 'BNBUSDT', 'XRPUSDT']);
      const bRes = await fetch(`https://data-api.binance.vision/api/v3/ticker/24hr?symbols=${encodeURIComponent(bSymbols)}`, {
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(4000)
      });
      if (bRes.ok) {
        const bList: any[] = await bRes.json();
        for (const item of bList) {
          const p = parseFloat(item.lastPrice);
          const c = parseFloat(item.priceChangePercent);
          if (item.symbol === 'BTCUSDT' && !isNaN(p)) { btcPrice = p; btcChange = c; }
          if (item.symbol === 'ETHUSDT' && !isNaN(p)) { ethPrice = p; ethChange = c; }
          if (item.symbol === 'SOLUSDT' && !isNaN(p)) { solPrice = p; solChange = c; }
          if (item.symbol === 'BNBUSDT' && !isNaN(p)) { bnbPrice = p; bnbChange = c; }
          if (item.symbol === 'XRPUSDT' && !isNaN(p)) { xrpPrice = p; xrpChange = c; }
        }
      }
    } catch {}
  }

  // CoinLore 3. Yedek Fiyat Kaynağı (Bybit ve Binance yanıt vermezse)
  if (!btcPrice) {
    try {
      const cRes = await fetch('https://api.coinlore.net/api/tickers/?limit=25', {
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(4000)
      });
      if (cRes.ok) {
        const cJson = await cRes.json();
        const cList: any[] = cJson.data || [];
        for (const item of cList) {
          const p = parseFloat(item.price_usd);
          const c = parseFloat(item.percent_change_24h);
          if (item.symbol === 'BTC' && !isNaN(p)) { btcPrice = p; btcChange = c; }
          if (item.symbol === 'ETH' && !isNaN(p)) { ethPrice = p; ethChange = c; }
          if (item.symbol === 'SOL' && !isNaN(p)) { solPrice = p; solChange = c; }
          if (item.symbol === 'BNB' && !isNaN(p)) { bnbPrice = p; bnbChange = c; }
          if (item.symbol === 'XRP' && !isNaN(p)) { xrpPrice = p; xrpChange = c; }
        }
      }
    } catch {}
  }

  // 2. Kurlar: Resmî Dolar (USD/TRY) & Kripto Dolar (USDT/TRY)
  let usdtTry: number | null = null;
  let usdTry: number | null = null;

  try {
    const kurRes = await fetch('https://kriptonik.com/api/kur-tr', {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(4000)
    });
    if (kurRes.ok) {
      const kurJson = await kurRes.json();
      if (kurJson.usdTry) usdTry = parseFloat(kurJson.usdTry);
      if (kurJson.usdtTry) usdtTry = parseFloat(kurJson.usdtTry);
    }
  } catch {}

  // Bybit TR yedeği
  if (!usdtTry) {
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
  }

  // 3. Global Veriler (Piyasa Değeri & BTC Dominansı)
  let totalMcap: number | null = null;
  let btcD: number | null = null;
  try {
    const gRes = await fetch('https://api.coinlore.net/api/global/', {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(4000)
    });
    if (gRes.ok) {
      const gJson = await gRes.json();
      if (Array.isArray(gJson) && gJson[0]) {
        if (gJson[0].total_mcap) totalMcap = parseFloat(gJson[0].total_mcap);
        if (gJson[0].btc_d) btcD = parseFloat(gJson[0].btc_d);
      }
    }
  } catch {}

  // 4. Duyarlılık (Fear & Greed)
  let fngValue: number | null = null;
  let fngLabel: string = 'Nötr';
  let fngEmoji = '⚪';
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
        if (val <= 25) {
          fngLabel = 'Aşırı Korku';
          fngEmoji = '🔴';
        } else if (val <= 45) {
          fngLabel = 'Korku';
          fngEmoji = '🟠';
        } else if (val <= 55) {
          fngLabel = 'Nötr';
          fngEmoji = '🟡';
        } else if (val <= 75) {
          fngLabel = 'Açgözlülük';
          fngEmoji = '🟢';
        } else {
          fngLabel = 'Aşırı Açgözlülük';
          fngEmoji = '🔥';
        }
      }
    }
  } catch {}

  // 5. 24s Tasfiyeler & Long/Short Dağılımı
  let liq24hTotal: number | null = null;
  let liq24hLong: number | null = null;
  let liq24hShort: number | null = null;
  let longPct: number = 50;
  let shortPct: number = 50;

  try {
    const res = await fetch('https://141-147-19-24.sslip.io/snapshot?hours=24', {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(6000)
    });
    if (res.ok) {
      const j = await res.json();
      const payload = j.payload || j;
      if (payload.total?.longUsd != null && payload.total?.shortUsd != null) {
        liq24hLong = payload.total.longUsd;
        liq24hShort = payload.total.shortUsd;
        liq24hTotal = payload.total.longUsd + payload.total.shortUsd;
        if (liq24hTotal > 0) {
          longPct = Math.round((liq24hLong / liq24hTotal) * 100);
          shortPct = 100 - longPct;
        }
      }
    }
  } catch {}

  // Format Yardımcıları
  const sign = (n: number | null | undefined) => (n != null && n >= 0 ? '+' : '');
  const dirEmoji = (n: number | null | undefined) => (n == null ? '⚪' : n >= 0 ? '🟢' : '🔴');
  const fmtPct = (n: number | null | undefined) => (n != null && Number.isFinite(n) ? `${sign(n)}${n.toFixed(2)}%` : '—');
  const fmtPctShort = (n: number | null | undefined) => (n != null && Number.isFinite(n) ? `${sign(n)}${n.toFixed(1)}%` : '—');

  // Akıllı 30 Saniyelik Editoryal Yorum
  let summaryEditorial = '';
  if (fngValue != null && fngValue <= 25) {
    if (liq24hLong && liq24hShort && liq24hLong > liq24hShort * 1.3) {
      summaryEditorial = 'Piyasada aşırı korku baskısı sürerken tasfiyelerin ağırlıklı olarak long yönlü pozisyonlarda toplandığı görülüyor. BTC kritik destek hatlarında tutunma çabasında.';
    } else {
      summaryEditorial = 'Aşırı korku bölgesinde yatay konsolidasyon sürüyor. Yatırımcılar makro gelişmeler öncesi risk iştahını düşük tutarak temkinli bekleyişini koruyor.';
    }
  } else if (fngValue != null && fngValue >= 70) {
    summaryEditorial = 'Piyasa açgözlülük bölgesinde güçlü alıcı iştahını koruyor. Yüksek kaldıraçlı işlemlerde olası ani volatilite fitillerine karşı dikkatli olunmalıdır.';
  } else if (btcChange != null && btcChange >= 2) {
    summaryEditorial = 'Bitcoin öncülüğünde spot piyasada yukarı yönlü ivme güçleniyor. Altcoinlerde seçici hacim artışları dikkat çekiyor.';
  } else if (btcChange != null && btcChange <= -2) {
    summaryEditorial = 'Satıcıların baskısıyla majör varlıklarda geri çekilme gözleniyor. Türev piyasada kısa vadeli kaldıraç temizliği yaşanıyor.';
  } else {
    summaryEditorial = 'Piyasa genelinde dengeli bir akış hakim. Majör kripto varlıklarda yatay bant hareketleri ve seçici altcoin rotasyonları öne çıkıyor.';
  }

  // A. Telegram Zengin HTML Mesajı (Göz Alıcı & Yüksek Değerli)
  const telegramLines: string[] = [
    `⚡️ <b>KRİPTONİK GÜNLÜK PİYASA KOKPİTİ</b>`,
    `🗓 <i>${dateStr}</i>`,
    `━━━━━━━━━━━━━━━━━━━━`,
    ``,
    `👑 <b>SPOT PİYASA &amp; KURLAR</b>`,
    `• <b>Bitcoin (BTC):</b> <code>${formatUsd(btcPrice)}</code> ${dirEmoji(btcChange)} <code>${fmtPct(btcChange)}</code>`,
    `• <b>Ethereum (ETH):</b> <code>${formatUsd(ethPrice)}</code> ${dirEmoji(ethChange)} <code>${fmtPct(ethChange)}</code>`,
    `• <b>Solana (SOL):</b> <code>${formatUsd(solPrice)}</code> ${dirEmoji(solChange)} <code>${fmtPct(solChange)}</code>`,
    ...(bnbPrice != null
      ? [`• <b>BNB:</b> <code>${formatUsd(bnbPrice)}</code> ${dirEmoji(bnbChange)} <code>${fmtPct(bnbChange)}</code>`]
      : []),
    `• <b>Resmî Dolar (USD/TL):</b> <code>${usdTry ? '₺' + usdTry.toFixed(2) : '—'}</code>`,
    `• <b>Kripto Dolar (USDT/TL):</b> <code>${usdtTry ? '₺' + usdtTry.toFixed(2) : '—'}</code>`,
    ``,
    `🌐 <b>GLOBAL GÖSTERGELER</b>`,
    `• <b>Kripto Piyasa Değeri:</b> <code>${totalMcap ? '$' + (totalMcap / 1e12).toFixed(2) + ' Trilyon' : '—'}</code>`,
    `• <b>Bitcoin Hakimiyeti (BTC.D):</b> <code>${btcD ? '%' + btcD.toFixed(1) : '—'}</code>`,
    `• <b>Duyarlılık (F&amp;G):</b> <code>${fngValue ?? '—'}/100</code> ${fngEmoji} <b>${fngLabel}</b>`,
    ``,
    `⚡ <b>24s LİKİDASYON &amp; TÜREV TABLOSU</b>`,
    `• <b>Toplam Likidasyon:</b> <code>${liq24hTotal ? formatLargeUsd(liq24hTotal) : '—'}</code>`,
    `  ├ 🟢 <b>Long Likidasyonları:</b> <code>${liq24hLong ? formatLargeUsd(liq24hLong) : '—'} (%${longPct})</code>`,
    `  └ 🔴 <b>Short Likidasyonları:</b> <code>${liq24hShort ? formatLargeUsd(liq24hShort) : '—'} (%${shortPct})</code>`
  ];

  if (topGainers.length > 0 || topLosers.length > 0) {
    telegramLines.push(``, `🚀 <b>GÜNÜN ÖNE ÇIKANLARI (24s)</b>`);
    if (topGainers.length > 0) {
      telegramLines.push(`  ├ 🔥 <b>Yükselenler:</b> ${topGainers.map((g) => `${g.sym} <code>+${g.pct}%</code>`).join(' · ')}`);
    }
    if (topLosers.length > 0) {
      telegramLines.push(`  └ 🧊 <b>Düşenler:</b> ${topLosers.map((l) => `${l.sym} <code>${l.pct}%</code>`).join(' · ')}`);
    }
  }

  telegramLines.push(
    ``,
    `💡 <b>30 SANİYELİK PİYASA NOTU</b>`,
    `${summaryEditorial}`,
    ``,
    `━━━━━━━━━━━━━━━━━━━━`,
    `🔗 <b>Canlı Analizler &amp; Veri Kokpiti:</b>`,
    `👉 <a href="https://kriptonik.com">kriptonik.com (Canlı Veri Takibi)</a>`,
    `👉 <a href="https://kriptonik.com/bulten/">Günlük Bülten</a> | <a href="https://kriptonik.com/likidasyon/">Likidasyon Haritası</a>`
  );

  const telegramHtml = telegramLines.join('\n');

  // B. Twitter / X (Sosyal Medyaya Özel, Göz Alıcı & 280 Karakter Sınırına Tam Uyumlu)
  const shortDate = dateObj.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
  const fmtP = (p: number | null) => (p ? '$' + Math.round(p).toLocaleString('tr-TR') : '—');
  const fmtSol = (p: number | null) => (p ? '$' + p.toLocaleString('tr-TR', { maximumFractionDigits: 1 }) : '—');

  const twitterText = [
    `⚡️ KRİPTONİK PİYASA BÜLTENİ · ${shortDate}`,
    ``,
    `${dirEmoji(btcChange)} BTC: ${fmtP(btcPrice)} (${fmtPctShort(btcChange)})`,
    `${dirEmoji(ethChange)} ETH: ${fmtP(ethPrice)} (${fmtPctShort(ethChange)})`,
    `${dirEmoji(solChange)} SOL: ${fmtSol(solPrice)} (${fmtPctShort(solChange)})`,
    `🇹🇷 Dolar: ${usdTry ? '₺' + usdTry.toFixed(2) : '—'} · USDT: ${usdtTry ? '₺' + usdtTry.toFixed(2) : '—'}`,
    ``,
    `🧠 Duyarlılık: ${fngValue ?? '—'}/100 (${fngLabel})`,
    `💥 24s Likidasyon: ${liq24hTotal ? formatLargeUsd(liq24hTotal) : '—'}`,
    ``,
    `Canlı veri & grafikler:`,
    `👉 https://kriptonik.com`,
    `#Bitcoin #Kripto`
  ].join('\n');

  // C. Düz Metin
  const plainText = [
    `KRİPTONİK PİYASA ÖZETİ · ${dateStr}`,
    `BTC: ${formatUsd(btcPrice)} (${fmtPct(btcChange)})`,
    `ETH: ${formatUsd(ethPrice)} (${fmtPct(ethChange)})`,
    `SOL: ${formatUsd(solPrice)} (${fmtPct(solChange)})`,
    `Dolar/TL: ${usdTry ? '₺' + usdTry.toFixed(2) : '—'}`,
    `USDT/TL: ${usdtTry ? '₺' + usdtTry.toFixed(2) : '—'}`,
    `Piyasa Değeri: ${totalMcap ? '$' + (totalMcap / 1e12).toFixed(2) + 'T' : '—'}`,
    `BTC.D: ${btcD ? '%' + btcD.toFixed(1) : '—'}`,
    `Duyarlılık: ${fngValue ?? '—'}/100 (${fngLabel})`,
    `24s Toplam Likidasyon: ${liq24hTotal ? formatLargeUsd(liq24hTotal) : '—'} (Long %${longPct} / Short %${shortPct})`,
    `Detay: https://kriptonik.com`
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
      bnbPrice,
      bnbChange,
      xrpPrice,
      xrpChange,
      usdTry,
      usdtTry,
      fngValue,
      fngLabel,
      liq24hTotal,
      liq24hLong,
      liq24hShort,
      btcD,
      totalMcap,
      topGainers,
      topLosers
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
 * Buffer GraphQL API üzerinden Twitter'a (X) tamamen ücretsiz ve kredisiz tweet gönderir
 */
export async function sendBufferPost(
  token: string,
  channelId: string,
  text: string
): Promise<{ ok: boolean; postId?: string; error?: string }> {
  try {
    const res = await fetch('https://api.buffer.com', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        query: `mutation CreatePost($input: CreatePostInput!) {
          createPost(input: $input) {
            ... on PostActionSuccess {
              post { id status }
            }
            ... on LimitReachedError { message }
            ... on InvalidInputError { message }
          }
        }`,
        variables: {
          input: {
            channelId,
            text,
            mode: 'shareNow',
            schedulingType: 'automatic',
            needsApproval: false,
            assets: []
          }
        }
      })
    });

    const data = await res.json();
    const payload = data?.data?.createPost;
    if (payload?.post?.id) {
      return { ok: true, postId: payload.post.id };
    }
    const err = payload?.message || data?.errors?.[0]?.message || 'Buffer paylaşım hatası';
    return { ok: false, error: err };
  } catch (e: any) {
    return { ok: false, error: e?.message || 'Buffer bağlantı hatası' };
  }
}

/**
 * IFTTT Webhook üzerinden Twitter'a (veya diğer servislere) otomatik mesaj iletir
 */
export async function sendIftttWebhook(
  key: string,
  eventName: string = 'kriptonik_tweet',
  value1: string
): Promise<{ ok: boolean; error?: string }> {
  try {
    const url = `https://maker.ifttt.com/trigger/${encodeURIComponent(eventName)}/with/key/${encodeURIComponent(key)}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ value1 })
    });
    if (!res.ok) {
      const txt = await res.text();
      return { ok: false, error: txt || `HTTP ${res.status}` };
    }
    return { ok: true };
  } catch (e: any) {
    return { ok: false, error: e?.message || 'IFTTT bağlantı hatası' };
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
