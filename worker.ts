/**
 * Kriptonik Canlı Türev Veri Worker — TypeScript
 * ----------------------------------------------
 * (P3 sonrası kod kalitesi: env + D1 tipleri tanımlı; iş mantığı birebir korundu)
 */
import type { D1Database, Fetcher, ExportedHandler } from '@cloudflare/workers-types';

export interface Env {
  LIQ_DB: D1Database;
  ASSETS: Fetcher;
  CMS_GITHUB_SECRET?: string;
  SOSO_API_KEY?: string;
  TURNSTILE_SECRET_KEY?: string;
}

interface ScheduledEvent {
  cron: string;
  scheduledTime: number;
}

interface ExecutionContext {
  waitUntil(promise: Promise<unknown>): void;
  passThroughOnException(): void;
}

export type KriptonikWorker = ExportedHandler<Env>;

/*
 * /api/derivatives?symbols=BTCUSDT,ETHUSDT  (opsiyonel; yoksa Bybit top-150)
 *
 * Gerçek veri kaynakları (sunucu tarafında çekilir, CORS/engel sorunları yok):
 *  - Binance Futures premiumIndex  -> gerçek 8s fonlama oranı + next funding time
 *  - Bybit v5 linear tickers       -> gerçek fonlama + açık pozisyon (OI) + mark fiyat
 *  - OKX v5 funding-rate           -> tek sembol isteklerinde üçüncü borsa
 *
 * Yanıt 120 sn edge cache'lenir (Cache API) — upstream rate limit'ine karşı koruma.
 * Statik olmayan her şey (sayfalar vb.) ASSETS binding'e delege edilir (404 sayfası dahil).
 */

const BINANCE_FAPI = 'https://fapi.binance.com/fapi/v1/premiumIndex';
const BYBIT_LINEAR = 'https://api.bybit.com/v5/market/tickers?category=linear';
const OKX_FUNDING = 'https://www.okx.com/api/v5/public/funding-rate';
const OKX_INSTRUMENTS = 'https://www.okx.com/api/v5/public/instruments?instType=SWAP';
const OKX_LIQUIDATION = 'https://www.okx.com/api/v5/public/liquidation-orders?instType=SWAP&state=filled';
const CACHE_TTL = 120;


// ---------- CMS OAuth Gateway (Sveltia/Decap CMS → GitHub) ----------
// Client ID public bilgidir; client SECRET Cloudflare dashboard'dan
// "CMS_GITHUB_SECRET" ismiyle secret variable olarak eklenmelidir (koda gömülmez).
const CMS_CLIENT_ID = 'Ov23li2qccOvFiMF6hzW';

async function handleCmsAuth(env) {
  if (!env.CMS_GITHUB_SECRET) {
    return new Response(JSON.stringify({ error: 'CMS_GITHUB_SECRET tanımlı değil. Cloudflare dashboard → Workers → kriptonik → Settings → Variables & Secrets bölümünden ekleyin.' }), { status: 500, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
  }
  const state = crypto.randomUUID();
  const params = new URLSearchParams({
    client_id: CMS_CLIENT_ID,
    redirect_uri: 'https://kriptonik.com/api/cms/callback',
    scope: 'public_repo',
    state,
  });
  return new Response(null, {
    status: 302,
    headers: {
      Location: `https://github.com/login/oauth/authorize?${params}`,
      'Set-Cookie': `cms_state=${state}; HttpOnly; Secure; Path=/api/cms/callback; Max-Age=600; SameSite=Lax`,
      'Cache-Control': 'no-store, no-cache, must-revalidate',
    },
  });
}

async function handleCmsCallback(request, env) {
  const url = new URL(request.url);
  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  const cookieState = (request.headers.get('Cookie') || '').match(/cms_state=([^;]+)/)?.[1];

  if (!code || !state || state !== cookieState) {
    return new Response('CSRF doğrulaması başarısız — giriş sayfasından tekrar deneyin.', { status: 400, headers: { 'Cache-Control': 'no-store' } });
  }
  const tokenRes = await fetch('https://github.com/login/oauth/access_token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      client_id: CMS_CLIENT_ID,
      client_secret: env.CMS_GITHUB_SECRET,
      code,
      redirect_uri: 'https://kriptonik.com/api/cms/callback',
    }),
  });
  const tokenJson = await tokenRes.json();
  const accessToken = tokenJson.access_token;

  if (!accessToken) {
    return new Response('Token alınamadı: ' + (tokenJson.error_description || tokenJson.error || 'bilinmeyen hata'), { status: 401 });
  }

  // Sveltia protokolü: callback sayfası, CMS penceresine postMessage ile
  // `authorization:github:success:{...}` string'i gönderir (BroadcastChannel + opener).
  const pageOrigin = 'https://kriptonik.com';
  const html = `<!DOCTYPE html>
<html lang="tr"><head><meta charset="utf-8"><title>Kriptonik CMS — Giriş</title>
<style>body{font-family:system-ui,sans-serif;background:#0B0E14;color:#E2EAF8;display:flex;align-items:center;justify-content:center;height:100vh;margin:0}p{font-size:14px}</style></head>
<body><p>✅ Giriş tamamlandı — bu pencere birkaç saniye içinde kapanacak...</p>
<script>
  const token = ${JSON.stringify(accessToken)};
  const provider = 'github';
  const msg = 'authorization:github:success:' + JSON.stringify({ provider, token });

  const send = () => {
    if (window.opener) {
      try { window.opener.postMessage(msg, '${pageOrigin}'); } catch (e) {}
      try { window.opener.postMessage('authorizing:github', '${pageOrigin}'); } catch (e) {}
    }
  };
  send();
  setTimeout(send, 300);
  setTimeout(send, 1200);
  setTimeout(() => { try { window.close(); } catch (e) {} }, 2500);
</script></body></html>`;

  return new Response(html, {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store, no-cache, must-revalidate',
      'Set-Cookie': 'cms_state=; HttpOnly; Secure; Path=/api/cms/callback; Max-Age=0; SameSite=Lax',
    },
  });
}

const JSON_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Access-Control-Allow-Origin': '*',
  'Cache-Control': `public, max-age=${CACHE_TTL}`,
};

async function fetchJson(url) {
  const res = await (fetch as unknown as (u: string, o?: RequestInit & { cf?: Record<string, unknown> }) => Promise<Response>)(url, {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(8000),
    cf: { cacheTtl: 60, cacheEverything: true },
  });
  if (!res.ok) throw new Error(`${url} -> HTTP ${res.status}`);
  return (res.json() as unknown as Promise<any>);
}

function toNum(v) {
  const n = parseFloat(v);
  return Number.isFinite(n) ? n : null;
}

/**
 * OKX gerçek likidasyon verisi: enstrüman sözleşme değerleri (ctVal) + likidasyon geçmişi.
 * Sadece istenen semboller için çağrılır (N adet REST isteği, 120 sn edge cache ile).
 */
async function collectOkxLiquidations(symbols) {
  // 1) ctVal haritası: tek bulk çağrı (tüm SWAP enstrümanları)
  let ctValMap = new Map();
  try {
    const inst = await fetchJson(OKX_INSTRUMENTS);
    (inst?.data || []).forEach((row) => {
      if (row.instFamily) {
        const ctVal = parseFloat(row.ctVal);
        if (Number.isFinite(ctVal)) ctValMap.set(row.instFamily, ctVal);
      }
    });
  } catch {
    // instruments alınamazsa USD hesaplanamaz — boş dön
    return null;
  }

  // 2) sembol bazlı likidasyon geçmişi (paralel)
  const results = {};
  await Promise.all(
    symbols.slice(0, 24).map(async (symbol) => {
      const instFamily = symbol.endsWith('USDT') ? `${symbol.slice(0, -4)}-USDT` : null;
      if (!instFamily || !ctValMap.has(instFamily)) return;
      try {
        const data = await fetchJson(`${OKX_LIQUIDATION}&uly=${encodeURIComponent(instFamily)}`);
        let longUsd = 0;
        let shortUsd = 0;
        let count = 0;
        let lastTs = null;
        (data?.data || []).forEach((row) => {
          (row.details || []).forEach((det) => {
            const sz = parseFloat(det.sz);
            const px = parseFloat(det.bkPx);
            const ctVal = ctValMap.get(instFamily);
            if (!Number.isFinite(sz) || !Number.isFinite(px)) return;
            const usd = sz * ctVal * px;
            if (det.posSide === 'long') longUsd += usd;
            else if (det.posSide === 'short') shortUsd += usd;
            count += 1;
            const ts = parseFloat(det.ts);
            if (Number.isFinite(ts) && (!lastTs || ts > lastTs)) lastTs = ts;
          });
        });
        if (count > 0) {
          results[symbol] = { longUsd: Math.round(longUsd), shortUsd: Math.round(shortUsd), count, lastTs };
        }
      } catch {
        // tek sembol başarısız — sessizce atla
      }
    })
  );
  return results;
}

// ---------- Gerçek 24s Likidasyon Toplayıcı (Cron + D1) ----------
// Her 2 dakikada OKX'in gerçek tasfiye kayıtlarını çeker (wrangler.json crons: */2); pencere tekrarlarını
// dedupe ederek D1'e yazar. /api/likidasyon-durumu 24 saatlik gerçek toplamı döner.
const CRON_SYMBOLS = [
  'BTCUSDT', 'ETHUSDT', 'SOLUSDT', 'XRPUSDT', 'DOGEUSDT', 'BNBUSDT', 'ADAUSDT',
  'LINKUSDT', 'LTCUSDT', 'AVAXUSDT', 'TRXUSDT', 'DOTUSDT', 'TONUSDT', 'SUIUSDT',
  'PEPEUSDT', 'SHIBUSDT', 'XLMUSDT', 'BCHUSDT', 'NEARUSDT', 'APTUSDT',
  'OPUSDT', 'ARBUSDT', 'INJUSDT', 'SEIUSDT', 'TIAUSDT', 'WLDUSDT', 'ORDIUSDT',
  'FILUSDT', 'ATOMUSDT', 'ETCUSDT', 'UNIUSDT', 'AAVEUSDT', 'CRVUSDT', 'GALAUSDT',
  'AXSUSDT', 'SANDUSDT', 'MANAUSDT', 'EGLDUSDT', 'FTMUSDT', 'HBARUSDT', 'KASUSDT',
  'RNDRUSDT', 'ICPUSDT', 'ALGOUSDT', 'EOSUSDT', 'THETAUSDT', 'RUNEUSDT',
  'GMXUSDT', 'SNXUSDT', 'COMPUSDT', 'MKRUSDT', 'LDOUSDT', 'DYDXUSDT',
];

// Rapor (kod kalitesi): ensureSchema her istekte 4 CREATE çalışır — izolat başına bir kez çalışacak şekilde
// promise ile önbelleğe alınır. Kalıcı migration için `wrangler d1 migrations` önerilir.
let schemaPromise = null;
async function ensureSchema(env) {
  if (!schemaPromise) {
    schemaPromise = (async () => {
      await env.LIQ_DB.prepare(
        'CREATE TABLE IF NOT EXISTS liq_ticks (ts INTEGER NOT NULL, symbol TEXT NOT NULL, long_usd INTEGER, short_usd INTEGER, count INTEGER)'
      ).run();
      await env.LIQ_DB.prepare(
        'CREATE INDEX IF NOT EXISTS idx_liq_ticks_ts_symbol ON liq_ticks (ts, symbol)'
      ).run();
      await env.LIQ_DB.prepare(
        'CREATE TABLE IF NOT EXISTS liq_state (symbol TEXT PRIMARY KEY, last_ts INTEGER)'
      ).run();
      await env.LIQ_DB.prepare(
        'CREATE TABLE IF NOT EXISTS liq_client_events (ts INTEGER NOT NULL, symbol TEXT NOT NULL, side TEXT NOT NULL, usd INTEGER)'
      ).run();
      await env.LIQ_DB.prepare(
        'CREATE TABLE IF NOT EXISTS auto_news (id INTEGER PRIMARY KEY AUTOINCREMENT, tag TEXT, title TEXT, date TEXT, link TEXT, auto INTEGER DEFAULT 1)'
      ).run();
      await env.LIQ_DB.prepare(
        'CREATE TABLE IF NOT EXISTS contact_messages (id INTEGER PRIMARY KEY AUTOINCREMENT, created_at INTEGER NOT NULL, name TEXT, email TEXT, subject TEXT, message TEXT, ip TEXT)'
      ).run();
    })().catch((err) => {
      schemaPromise = null;
      throw err;
    });
  }
  return schemaPromise;
}


// ---------- Otomatik Haber Üretimi (gerçek piyasa verilerinden) ----------
interface AutoNewsItem { tag: string; title: string; date: string; link: string; }
interface AutoNewsResult { debug: { btcFetch: boolean; ethFetch: boolean; solFetch: boolean; fngFetch: boolean; bybitFetch: boolean; newsCount: number }; items: AutoNewsItem[]; }
async function generateAutoNews(env): Promise<AutoNewsResult> {
  const news = [];
  const now = Date.now();
  let prices = [null, null, null];
  let fng = null;
  let bybit = null;
  try {
    // 1) BTC/ETH/SOL fiyat hareketleri (Bybit — Worker'dan erişilebilir)
    const bybitTickers = await fetchJson('https://api.bybit.com/v5/market/tickers?category=linear').catch(() => null);
    const tickers = (bybitTickers?.result?.list || []);
    const findTicker = (sym) => tickers.find((t) => t.symbol === sym) || null;
    prices = [
      findTicker('BTCUSDT'),
      findTicker('ETHUSDT'),
      findTicker('SOLUSDT'),
    ];
    const assets = ['BTC', 'ETH', 'SOL'];
    const slugs = ['/kripto/bitcoin/', '/kripto/ethereum/', '/kripto/solana/'];
    prices.forEach((p, i) => {
      if (!p) return;
      const chg = parseFloat(p.price24hPcnt) * 100;
      const px = parseFloat(p.lastPrice);
      const dir = chg >= 0 ? 'yükseliş' : 'düşüş';
      news.push({
        tag: 'PİYASA',
        title: assets[i] + ' son 24 saatte yüzde ' + Math.abs(chg).toFixed(2) + ' ' + dir + ' ile ' + Math.round(px).toLocaleString('tr-TR') + ' dolar seviyesinde işlem görüyor.',
        date: new Date().toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' }),
        link: slugs[i],
      });
    });

    // 2) Korku & Açgözlülük
    fng = await fetchJson('https://api.alternative.me/fng/?limit=1').catch(() => null);
    if (fng && fng.data && fng.data[0]) {
      const val = parseInt(fng.data[0].value);
      const label = fng.data[0].value_classification;
      news.push({
        tag: 'DUYARLILIK',
        title: 'Kripto Korku ve Açgözlülük Endeksi ' + val + ' — ' + label + ' bölgesinde.',
        date: new Date().toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' }),
        link: '/bulten/',
      });
    }

    // 3) Bybit OI + fonlama
    bybit = await fetchJson('https://api.bybit.com/v5/market/tickers?category=linear&symbol=BTCUSDT').catch(() => null);
    if (bybit && bybit.result && bybit.result.list && bybit.result.list[0]) {
      const t = bybit.result.list[0];
      const oi = parseFloat(t.openInterest) || 0;
      const fr = parseFloat(t.fundingRate) || 0;
      const frDir = fr >= 0 ? 'pozitif' : 'negatif';
      news.push({
        tag: 'TÜREV',
        title: 'BTC açık pozisyon ' + oi.toLocaleString('tr-TR') + ' kontrat, fonlama oranı yüzde ' + (fr * 100).toFixed(4) + ' (' + frDir + ').',
        date: new Date().toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' }),
        link: '/fonlama-oranlari/',
      });
    }

    // 4) Toplam likidasyon (D1)
    try {
      await ensureSchema(env);
      const since = now - 24 * 3600000;
      const liqRow = await env.LIQ_DB.prepare(
        'SELECT SUM(long_usd) AS long_usd, SUM(short_usd) AS short_usd FROM liq_ticks WHERE ts >= ?'
      ).bind(since).first();
      if (liqRow && (liqRow.long_usd || liqRow.short_usd)) {
        const longM = Math.round((liqRow.long_usd || 0) / 1000000);
        const shortM = Math.round((liqRow.short_usd || 0) / 1000000);
        news.push({
          tag: 'LİKİDASYON',
          title: 'Son 24 saatte kripto piyasasında ' + longM + ' milyon dolar long, ' + shortM + ' milyon dolar short likidasyon gerçekleşti.',
          date: new Date().toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' }),
          link: '/likidasyon/',
        });
      }
    } catch (e) { /* D1 hatası */ }
  } catch (e) { /* genel hata */ }
  const debug = {
    btcFetch: !!prices[0],
    ethFetch: !!prices[1],
    solFetch: !!prices[2],
    fngFetch: !!fng,
    bybitFetch: !!bybit,
    newsCount: news.length,
  };
  return { debug, items: news.slice(0, 5) } as AutoNewsResult;
}

async function storeAutoNews(env) {
  // DÜZELTME (TS dönüşümü yakaladı): generateAutoNews { debug, items } döndürüyor — orijinal kodda
  // news.length undefined olduğu için her cron'da TypeError atılıyordu.
  const news: AutoNewsItem[] = (await generateAutoNews(env)).items;
  if (news.length === 0) return;
  await ensureSchema(env);
  // Rapor (kod kalitesi): DELETE + döngü INSERT atomik değil — tek batch ile yap
  const stmts = [
    env.LIQ_DB.prepare('DELETE FROM auto_news WHERE auto = 1'),
    ...news.map((n) => env.LIQ_DB.prepare(
      'INSERT INTO auto_news (tag, title, date, link, auto) VALUES (?, ?, ?, ?, 1)'
    ).bind(n.tag, n.title, n.date, n.link)),
  ];
  await env.LIQ_DB.batch(stmts);
}

async function getAutoNews(env) {
  try {
    await ensureSchema(env);
    const rows = await env.LIQ_DB.prepare(
      'SELECT tag, title, date, link FROM auto_news WHERE auto = 1 ORDER BY rowid LIMIT 5'
    ).all();
    return (rows.results || []).map((r, i) => ({
      id: i + 1, tag: r.tag, title: r.title, date: r.date, link: r.link,
    }));
  } catch { return []; }
}

async function runCollector(env) {
  await ensureSchema(env);
  const stateRows = await env.LIQ_DB.prepare('SELECT symbol, last_ts FROM liq_state').all();
  const lastTsMap = new Map((stateRows.results || []).map((r) => [r.symbol, r.last_ts]));

  const ctValMap = new Map();
  try {
    const inst = await fetchJson(OKX_INSTRUMENTS);
    (inst?.data || []).forEach((row) => {
      const ctVal = parseFloat(row.ctVal);
      if (row.instFamily && Number.isFinite(ctVal)) ctValMap.set(row.instFamily, ctVal);
    });
  } catch {
    return; // enstrümanlar alınamazsa bu tur atlanır
  }

  const now = Date.now();
  const statements = [];

  await Promise.all(
    CRON_SYMBOLS.map(async (symbol) => {
      const instFamily = `${symbol.slice(0, -4)}-USDT`;
      const ctVal = ctValMap.get(instFamily);
      if (!ctVal) return;
      try {
        const data = await fetchJson(`${OKX_LIQUIDATION}&uly=${encodeURIComponent(instFamily)}&limit=100`);
        let longUsd = 0;
        let shortUsd = 0;
        let count = 0;
        let maxTs = 0;
        (data?.data || []).forEach((row) => {
          (row.details || []).forEach((det) => {
            const ts = parseFloat(det.ts);
            if (ts <= ((lastTsMap.get(symbol) as number) || 0)) return; // zaten işlendi
            const sz = parseFloat(det.sz);
            const px = parseFloat(det.bkPx);
            if (!Number.isFinite(sz) || !Number.isFinite(px)) return;
            const usd = sz * ctVal * px;
            if (det.posSide === 'long') longUsd += usd;
            else if (det.posSide === 'short') shortUsd += usd;
            count += 1;
            if (ts > maxTs) maxTs = ts;
          });
        });
        if (count > 0) {
          statements.push(
            env.LIQ_DB.prepare(
              'INSERT INTO liq_ticks (ts, symbol, long_usd, short_usd, count) VALUES (?, ?, ?, ?, ?)'
            ).bind(now, symbol, Math.round(longUsd), Math.round(shortUsd), count)
          );
          statements.push(
            env.LIQ_DB.prepare(
              'INSERT INTO liq_state (symbol, last_ts) VALUES (?, ?) ON CONFLICT(symbol) DO UPDATE SET last_ts = excluded.last_ts'
            ).bind(symbol, maxTs)
          );
        }
      } catch {
        // tek sembol hatası — atla
      }
    })
  );

  for (let i = 0; i < statements.length; i += 80) {
    await env.LIQ_DB.batch(statements.slice(i, i + 80));
  }
  try {
    await env.LIQ_DB.prepare('DELETE FROM liq_ticks WHERE ts < ?').bind(now - 48 * 3600_000).run();
  } catch { /* yoksay */ }
}

async function getRealLiquidation24h(env) {
  await ensureSchema(env);
  const since = Date.now() - 24 * 3600_000;
  // OKX cron verisi
  const rows = await env.LIQ_DB.prepare(
    'SELECT symbol, SUM(long_usd) AS long_usd, SUM(short_usd) AS short_usd, SUM(count) AS count FROM liq_ticks WHERE ts >= ? GROUP BY symbol'
  ).bind(since).all();
  // Crowdsourced Binance verisi (tarayıcılardan gelen)
  const clientRows = await env.LIQ_DB.prepare(
    "SELECT symbol, SUM(CASE WHEN side = 'long' THEN usd ELSE 0 END) AS long_usd, SUM(CASE WHEN side = 'short' THEN usd ELSE 0 END) AS short_usd, COUNT(*) AS count FROM liq_client_events WHERE ts >= ? GROUP BY symbol"
  ).bind(since).all();
  const symbols = {};
  let totalLong = 0;
  let totalShort = 0;
  let totalCount = 0;
  (rows.results || []).forEach((r) => {
    symbols[r.symbol] = { longUsd: r.long_usd || 0, shortUsd: r.short_usd || 0, count: r.count || 0, source: 'okx' };
    totalLong += r.long_usd || 0;
    totalShort += r.short_usd || 0;
    totalCount += r.count || 0;
  });
  (clientRows.results || []).forEach((r) => {
    if (symbols[r.symbol]) {
      symbols[r.symbol].longUsd += r.long_usd || 0;
      symbols[r.symbol].shortUsd += r.short_usd || 0;
      symbols[r.symbol].count += r.count || 0;
      symbols[r.symbol].source = 'okx+binance';
    } else {
      symbols[r.symbol] = { longUsd: r.long_usd || 0, shortUsd: r.short_usd || 0, count: r.count || 0, source: 'binance-crowd' };
    }
    totalLong += r.long_usd || 0;
    totalShort += r.short_usd || 0;
    totalCount += r.count || 0;
  });
  return {
    updatedAt: new Date().toISOString(),
    source: 'okx-real-24h',
    symbols,
    total: { longUsd: totalLong, shortUsd: totalShort, count: totalCount },
  };
}



// ---------- SoSoValue ETF Canlı Veri ----------
async function handleEtfFlows(env, url) {
  const symbol = (url.searchParams.get('symbol') || 'BTC').toUpperCase();
  const country = (url.searchParams.get('country') || 'US').toUpperCase();

  if (!env.SOSO_API_KEY) {
    return new Response(JSON.stringify({ error: 'SOSO_API_KEY tanımlı değil.' }), { status: 500, headers: JSON_HEADERS });
  }

  const api_url = `${'https://openapi.sosovalue.com/openapi/v1'}/etfs/summary-history?symbol=${encodeURIComponent(symbol)}&country_code=${encodeURIComponent(country)}&limit=7`;

  try {
    const res = await fetch(api_url, {
      headers: {
        'x-soso-api-key': env.SOSO_API_KEY,
        'Accept': 'application/json',
      },
      signal: AbortSignal.timeout(8000),
      cf: { cacheTtl: 300, cacheEverything: true },
    } as RequestInit & { cf: Record<string, unknown> });
    if (!res.ok) throw new Error(`SoSoValue HTTP ${res.status}`);
    const json = await res.json();

    if (json.code !== 0) throw new Error(json.message || 'SoSoValue error');

    const data = (json.data || []).map((row) => ({
      date: row.date,
      netInflowUsd: parseFloat(row.total_net_inflow) || 0,
      valueTradedUsd: parseFloat(row.total_value_traded) || 0,
      netAssetsUsd: parseFloat(row.total_net_assets) || 0,
      cumNetInflowUsd: parseFloat(row.cum_net_inflow) || 0,
    }));

    // Toplamlar
    let totalNet = 0, totalTraded = 0;
    data.forEach((d) => { totalNet += d.netInflowUsd; totalTraded += d.valueTradedUsd; });

    return new Response(JSON.stringify({
      source: 'sosovalue-live',
      symbol,
      country,
      updatedAt: new Date().toISOString(),
      total: { netInflow: Math.round(totalNet), valueTraded: Math.round(totalTraded) },
      items: data,
    }), { headers: { ...JSON_HEADERS, 'Cache-Control': 'no-store' } });
  } catch (e) {
    return new Response(JSON.stringify({ error: String(e?.message || e).slice(0, 200), source: 'unavailable', stack: String(e?.stack || '').slice(0, 200) }), {
      status: 502, headers: { ...JSON_HEADERS, 'Cache-Control': 'no-store' }
    });
  }
}


// ---------- SoSoValue ETF Genel Görünüm (tüm semboller) ----------
async function handleEtfOverview(env) {
  if (!env.SOSO_API_KEY) {
    return new Response(JSON.stringify({ error: 'SOSO_API_KEY tanımlı değil.' }), { status: 500, headers: JSON_HEADERS });
  }

  const SYMBOLS = ['BTC', 'ETH', 'XRP', 'SOL', 'LTC', 'HBAR', 'DOGE', 'LINK', 'AVAX', 'DOT'];
  const now = Date.now();

  // Paralel tüm sembolleri çek (30 kayıt = 30 gün)
  const results = await Promise.all(
    SYMBOLS.map(async (symbol) => {
      try {
        const res = await fetch(
          `${'https://openapi.sosovalue.com/openapi/v1'}/etfs/summary-history?symbol=${symbol}&country_code=US&limit=30`,
          { headers: { 'x-soso-api-key': env.SOSO_API_KEY, Accept: 'application/json' },
            signal: AbortSignal.timeout(10000),
            cf: { cacheTtl: 300, cacheEverything: true } } as RequestInit & { cf: Record<string, unknown> }
        );
        if (!res.ok) return { symbol, items: [] };
        const json = await res.json();
        const items = (json.data || []).map((row) => ({
          date: row.date,
          netInflowUsd: parseFloat(row.total_net_inflow) || 0,
          valueTradedUsd: parseFloat(row.total_value_traded) || 0,
          netAssetsUsd: parseFloat(row.total_net_assets) || 0,
          cumNetInflowUsd: parseFloat(row.cum_net_inflow) || 0,
        }));
        return { symbol, items };
      } catch {
        return { symbol, items: [] };
      }
    })
  );

  // Her sembol için 1s, 30s, cum, netAssets hesapla
  const overview = results.map(({ symbol, items }) => {
    const latest = items[0] || {};
    // 30 gün net toplam
    let net30d = 0;
    items.forEach((row) => { net30d += row.netInflowUsd; });
    return {
      symbol,
      etfCount: 0, // /etfs list endpoint'ten alınabilir
      date: latest.date || null,
      netInflow1d: Math.round(latest.netInflowUsd || 0),
      netInflow30d: Math.round(net30d),
      cumNetInflowUsd: Math.round(latest.cumNetInflowUsd || 0),
      netAssetsUsd: Math.round(latest.netAssetsUsd || 0),
      valueTradedUsd: Math.round(latest.valueTradedUsd || 0),
    };
  });

  // Sıralama: netAssets'e göre büyükten küçüğe
  overview.sort((a, b) => b.netAssetsUsd - a.netAssetsUsd);

  return new Response(JSON.stringify({
    source: 'sosovalue-live',
    updatedAt: new Date().toISOString(),
    items: overview,
  }), { headers: { ...JSON_HEADERS, 'Cache-Control': 'no-store' } });
}


// ---------- Crowdsourced Liquidation Data (tarayıcıdan gelen Binance WS verisi) ----------
// ---------- Deploy Durum Takibi (GitHub Actions → D1) ----------
async function handleDeployDone(request, env, url) {
  const params = new URLSearchParams(url.search);
  // Bearer token zorunlu — key asla URL/query string'de taşınmaz (log güvenliği).
  const auth = request.headers.get('Authorization') || '';
  const expected = env.CMS_GITHUB_SECRET;
  if (!expected || auth !== `Bearer ${expected}`) {
    return new Response(JSON.stringify({ error: 'unauthorized' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
    });
  }
  await ensureSchema(env);
  await env.LIQ_DB.prepare(
    'CREATE TABLE IF NOT EXISTS deploy_status (ts INTEGER PRIMARY KEY, status TEXT, message TEXT)'
  ).run();
  await env.LIQ_DB.prepare(
    'INSERT OR REPLACE INTO deploy_status (ts, status, message) VALUES (?, ?, ?)'
  ).bind(Date.now(), params.get('status') || 'unknown', params.get('message') || '').run();
  return new Response('ok');
}

async function getDeployStatus(env) {
  try {
    await ensureSchema(env);
    const row = await env.LIQ_DB.prepare('SELECT ts, status, message FROM deploy_status ORDER BY ts DESC LIMIT 1').first();
    return new Response(
      JSON.stringify({
        ts: row?.ts || null,
        status: row?.status || 'bilinmiyor',
        message: row?.message || '',
        ageMinutes: row?.ts ? Math.round((Date.now() - row.ts) / 60000) : null,
      }),
      { headers: { ...JSON_HEADERS, 'Cache-Control': 'no-store' } }
    );
  } catch (e) {
    return new Response(JSON.stringify({ status: 'bilinmiyor' }), { headers: JSON_HEADERS });
  }
}

// ---------- Binance + Bybit WS Snapshot (cron içinde 5-10 sn toplanır) ----------
// Cloudflare Worker cron handler içinde WebSocket bağlantısı açıp kısa süre
// event toplayabilir. Her 2 dakikada bir Binance + Bybit gerçek likidasyon
// eventleri D1'e yazılır. Bu, Coinglass'ın 7/24 WS toplama yaklaşımının
// cron-tabanlı versiyonudur.

function openWsAndCollect(url, subscribeMsg, durationMs) {
  return new Promise((resolve) => {
    const events = [];
    let connected = false;
    try {
      const ws = new WebSocket(url);
      const timer = setTimeout(() => {
        try { ws.close(); } catch (e) {}
        resolve(events);
      }, durationMs);
      ws.addEventListener('open', () => {
        connected = true;
        if (subscribeMsg) ws.send(JSON.stringify(subscribeMsg));
      });
      ws.addEventListener('message', (ev) => {
        try {
          const msg = JSON.parse(ev.data);
          if (Array.isArray(msg)) {
            for (const item of msg) {
              if (item.e === 'forceOrder' && item.o) {
                const qty = parseFloat(item.o.q);
                const px = parseFloat(item.o.p);
                if (Number.isFinite(qty) && Number.isFinite(px)) {
                  events.push({
                    ts: item.o.T || Date.now(),
                    symbol: item.o.s,
                    side: item.o.S === 'SELL' ? 'long' : 'short',
                    usd: Math.round(qty * px),
                  });
                }
              }
            }
          } else if (msg.topic && msg.data) {
            // Bybit allLiquidation format
            for (const item of (msg.data || [])) {
              const sz = parseFloat(item.v);
              const px = parseFloat(item.p);
              if (Number.isFinite(sz) && Number.isFinite(px)) {
                events.push({
                  ts: item.T || Date.now(),
                  symbol: item.symbol,
                  side: item.side === 'Sell' ? 'long' : 'short',
                  usd: Math.round(sz * px),
                });
              }
            }
          }
        } catch { /* parse hatası yoksay */ }
        ws.addEventListener('close', () => { clearTimeout(timer); resolve(events); });
      });
      ws.addEventListener('error', () => {
        clearTimeout(timer);
        resolve(events);
      });
    } catch {
      resolve(events);
    }
  });
}

async function collectWsSnapshot(env) {
  // 1) Binance !forceOrder@arr snapshot (5 sn)
  const binancePromise = openWsAndCollect(
    'wss://fstream.binance.com/ws/!forceOrder@arr',
    null,  // !forceOrder@arr subscribe gerektirmez
    5000
  );

  // 2) Bybit allLiquidation snapshot (top 20 sembol, 5 sn)
  const bybitArgs = CRON_SYMBOLS.slice(0, 20).map((s) => 'allLiquidation.' + s);
  const bybitPromise = openWsAndCollect(
    'wss://stream.bybit.com/v5/public/linear',
    { op: 'subscribe', args: bybitArgs },
    5000
  );

  const [binanceEvents, bybitEvents] = await Promise.all([binancePromise, bybitPromise]);
  return { binanceEvents, bybitEvents };
}

async function storeWsSnapshot(env, binanceEvents, bybitEvents) {
  await ensureSchema(env);
  const now = Date.now();
  const statements = [];
  for (const ev of [...binanceEvents, ...bybitEvents]) {
    statements.push(
      env.LIQ_DB.prepare(
        'INSERT INTO liq_client_events (ts, symbol, side, usd) VALUES (?, ?, ?, ?)'
      ).bind(ev.ts, ev.symbol, ev.side, ev.usd)
    );
  }
  if (statements.length > 0) {
    for (let i = 0; i < statements.length; i += 80) {
      await env.LIQ_DB.batch(statements.slice(i, i + 80));
    }
  }
  return statements.length;
}
export default {
  async scheduled(event, env, ctx) {
    ctx.waitUntil(runCollector(env));
    // Binance + Bybit WS snapshot topla (her cron çalışmasında)
    ctx.waitUntil(
      (async () => {
        try {
          const { binanceEvents, bybitEvents } = await collectWsSnapshot(env);
          const stored = await storeWsSnapshot(env, binanceEvents, bybitEvents);
          console.log('WS snapshot stored:', stored, 'events');
        } catch (e) {
          console.error('WS snapshot error:', String(e).slice(0, 100));
        }
      })()
    );
  },
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    if (url.pathname === '/api/derivatives') {
      return handleDerivatives(request, url, ctx);
    }

    if (url.pathname === '/api/deploy-done') return handleDeployDone(request, env, url);

    // P3-11: iletişim formu (Turnstile korumalı)
    if (url.pathname === '/api/contact') {
      if (request.method === 'GET') return getContactMessages(env, request);
      return handleContact(request, env);
    }
    if (url.pathname === '/api/deploy-status') return getDeployStatus(env);
    if (url.pathname === '/api/cms/login' || url.pathname === '/api/cms/auth') return handleCmsAuth(env);
    if (url.pathname === '/api/cms/callback') return handleCmsCallback(request, env);

    if (url.pathname === '/api/likidasyon-durumu') {
      const data = await getRealLiquidation24h(env);
      return new Response(JSON.stringify(data), { headers: { ...JSON_HEADERS, 'Cache-Control': 'no-store' } });
    }

    // P3-3: Likidasyon zaman serisi — liq_ticks 5 dakikalık kovalara toplar (48 saat)
    if (url.pathname === '/api/likidasyon-gecmis') {
      try {
        const now = Date.now();
        const bucketMs = 5 * 60 * 1000;
        const rows = await env.LIQ_DB.prepare(
          'SELECT (ts / ?) * ? AS bucket, SUM(long_usd) AS longUsd, SUM(short_usd) AS shortUsd, SUM(count) AS cnt FROM liq_ticks WHERE ts >= ? GROUP BY bucket ORDER BY bucket ASC'
        ).bind(bucketMs, bucketMs, now - 48 * 3600_000).all();
        const items = (rows.results || []).map((r: Record<string, unknown>) => ({
          ts: Number(r.bucket),
          longUsd: Math.round(Number(r.longUsd) || 0),
          shortUsd: Math.round(Number(r.shortUsd) || 0),
          count: Number(r.cnt) || 0,
        }));
        return new Response(JSON.stringify({ source: 'okx-real', bucketMinutes: 5, items, updatedAt: new Date().toISOString() }), { headers: { ...JSON_HEADERS, 'Cache-Control': 'no-store' } });
      } catch {
        return new Response(JSON.stringify({ source: 'okx-real', items: [], error: 'Veri alınamadı' }), { status: 200, headers: { ...JSON_HEADERS, 'Cache-Control': 'no-store' } });
      }
    }

    if (url.pathname === '/api/etf-flows') return handleEtfFlows(env, url);
    if (url.pathname === '/api/etf-overview') return handleEtfOverview(env);


    if (url.pathname === '/api/announcements-live') {
      const result = await generateAutoNews(env);
      return new Response(JSON.stringify({ items: result.items, debug: result.debug, source: 'auto-generated-live' }), { headers: { ...JSON_HEADERS, 'Cache-Control': 'no-store' } });
    }

    if (url.pathname === '/api/performance') return handlePerformance(env, url);


// ---------- Coin Detay Performans (aylık ısı haritası) ----------
async function handlePerformanceDetail(env, url) {
  const symbol = (url.searchParams.get('symbol') || 'BTCUSDT').toUpperCase();
  try {
    const res = await fetch(
      `https://api.bybit.com/v5/market/kline?category=linear&symbol=${encodeURIComponent(symbol)}&interval=M&limit=200`,
      { headers: { Accept: 'application/json' } }
    );
    if (!res.ok) throw new Error(`Bybit HTTP ${res.status}`);
    const json = await res.json();
    const klines = json && json.result && json.result.list ? json.result.list : [];
    if (klines.length < 2) throw new Error('klines yetersiz');

    const monthlyReturns = klines.map((k) => {
      const ts = parseInt(k[0]);
      const open = parseFloat(k[1]);
      const close = parseFloat(k[4]);
      const year = new Date(ts).getFullYear();
      const month = new Date(ts).getMonth();
      const ret = open > 0 ? ((close - open) / open) * 100 : 0;
      return { year, month, ret: Math.round(ret * 100) / 100, open, close };
    });

    const yearMap = new Map();
    monthlyReturns.forEach((m) => {
      if (!yearMap.has(m.year)) yearMap.set(m.year, []);
      yearMap.get(m.year).push(m.ret);
    });
    const yearlyReturns = Array.from(yearMap.entries()).map(function (e) {
      const cumulative = e[1].reduce(function (acc, r) { return acc * (1 + r / 100); }, 1);
      return { year: e[0], return: Math.round((cumulative - 1) * 10000) / 100 };
    }).sort(function (a, b) { return b.year - a.year; });

    const seasonality = Array.from({ length: 12 }, function (_, month) {
      const monthRet = monthlyReturns.filter(function (m) { return m.month === month; }).map(function (m) { return m.ret; });
      if (monthRet.length === 0) return { month: month, median: null, avg: null, winRate: null, count: 0 };
      const sorted = monthRet.slice().sort(function (a, b) { return a - b; });
      const mid = Math.floor(sorted.length / 2);
      const median = sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
      const avg = monthRet.reduce(function (s, r) { return s + r; }, 0) / monthRet.length;
      const wins = monthRet.filter(function (r) { return r > 0; }).length;
      return {
        month: month,
        median: Math.round(median * 100) / 100,
        avg: Math.round(avg * 100) / 100,
        winRate: Math.round((wins / monthRet.length) * 100),
        count: monthRet.length,
      };
    });

    return new Response(JSON.stringify({
      source: 'bybit-klines-live',
      symbol: symbol,
      updatedAt: new Date().toISOString(),
      monthlyReturns: monthlyReturns.reverse(),
      yearlyReturns: yearlyReturns,
      seasonality: seasonality,
    }), { headers: { ...JSON_HEADERS, 'Cache-Control': 'no-store' } });
  } catch (e) {
    return new Response(JSON.stringify({ error: String(e && e.message ? e.message : e).slice(0, 200), source: 'unavailable' }), {
      status: 502, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
    });
  }
}


// ---------- Performans Özet (FNG + ATH + ETF + Likidasyon) ----------
async function handlePerformanceSummary(env, url?) {
  const out: Record<string, unknown> = { source: 'live', updatedAt: new Date().toISOString() };
  const jobs = [];

  jobs.push((async () => {
    try {
      const r = await fetch('https://api.alternative.me/fng/?limit=1', { headers: { Accept: 'application/json' } });
      const j = await r.json();
      const d = j && j.data && j.data[0];
      out.fng = d ? { value: parseInt(d.value), label: d.value_classification } : null;
    } catch { out.fng = null; }
  })());

  jobs.push((async () => {
    try {
      const r = await fetch('https://api.bybit.com/v5/market/kline?category=linear&symbol=BTCUSDT&interval=D&limit=370', { headers: { Accept: 'application/json' } });
      const j = await r.json();
      const kl = j && j.result && j.result.list ? j.result.list : [];
      if (kl.length > 1) {
        const price = parseFloat(kl[0][4]);
        const ath = Math.max(...kl.map(k => parseFloat(k[2])));
        out.btc = { price, ath, athDist: Math.round(((price - ath) / ath) * 10000) / 100 };
      }
    } catch { out.btc = null; }
  })());

  jobs.push((async () => {
    try {
      const key = env && env.SOSO_API_KEY;
      if (!key) { out.etf = null; return; }
      const r = await fetch('https://openapi.sosovalue.com/openapi/v1/etfs/summary-history?symbol=BTC&country_code=US&limit=2', { headers: { 'x-soso-api-key': key, Accept: 'application/json' } });
      const j = await r.json();
      const arr = j && j.data ? j.data : [];
      if (arr.length > 0) out.etf = { date: arr[0].date, netInflow: arr[0].total_net_inflow };
    } catch { out.etf = null; }
  })());

  jobs.push((async () => {
    try {
      if (!env || !env.LIQ_DB) { out.liq24h = null; return; }
      const row = await env.LIQ_DB.prepare('SELECT SUM(long_usd + short_usd) AS total, COUNT(*) AS n FROM liq_ticks WHERE ts > ?').bind(Date.now() - 24 * 3600 * 1000).first();
      out.liq24h = row && row.total ? { usd: Math.round(row.total), events: row.n } : { usd: 0, events: 0 };
    } catch { out.liq24h = null; }
  })());

  await Promise.all(jobs);
  return new Response(JSON.stringify(out), { headers: { ...JSON_HEADERS, 'Cache-Control': 'public, max-age=120' } });
}


// ---------- Türkiye Kurları (BtcTürk gerçek + er-api USD/TRY) ----------
async function handleKurTr(env, url?) {
  const out: Record<string, unknown> = { source: 'btcturk+er-api', updatedAt: new Date().toISOString() };
  const jobs = [];
  const fetchTicker = async (pair) => {
    try {
      const r = await fetch(`https://api.btcturk.com/api/v2/ticker?pairSymbol=${pair}`, { headers: { Accept: 'application/json' } });
      const j = await r.json();
      const t = j && j.data && j.data[0];
      return t ? { last: t.last, dailyPercent: t.dailyPercent } : null;
    } catch { return null; }
  };
  jobs.push((async () => {
    const [usdt, btc, eth] = await Promise.all([fetchTicker('USDTTRY'), fetchTicker('BTCTRY'), fetchTicker('ETHTRY')]);
    out.usdtTry = usdt ? Math.round(usdt.last * 100) / 100 : null;
    out.usdtTryChangePct = usdt ? usdt.dailyPercent : null;
    out.btcTry = btc ? Math.round(btc.last) : null;
    out.btcTryChangePct = btc ? btc.dailyPercent : null;
    out.ethTry = eth ? Math.round(eth.last) : null;
    out.ethTryChangePct = eth ? eth.dailyPercent : null;
  })());
  jobs.push((async () => {
    try {
      const r = await fetch('https://open.er-api.com/v6/latest/USD', { headers: { Accept: 'application/json' } });
      const j = await r.json();
      out.usdTry = j && j.rates && j.rates.TRY ? Math.round(j.rates.TRY * 100) / 100 : null;
    } catch { out.usdTry = null; }
  })());
  await Promise.all(jobs);
  // USDT primi: USDT/TRY ile USD/TRY farkı
  const usdtTryVal = out.usdtTry as number | undefined;
  const usdTryVal = out.usdTry as number | undefined;
  if (usdtTryVal && usdTryVal) {
    out.usdtPremiumPct = Math.round(((usdtTryVal - usdTryVal) / usdTryVal) * 10000) / 100;
  }
  return new Response(JSON.stringify(out), { headers: { ...JSON_HEADERS, 'Cache-Control': 'public, max-age=60' } });
}

    if (url.pathname === '/api/kur-tr') return handleKurTr(env, url);
    if (url.pathname === '/api/tr-makas') return handleTrMakas(env);

// ---------- CSP ihbar toplama ----------
async function handleCspReport(request, env) {
  try {
    const body = await request.text();
    if (body.length > 4000) return new Response('ok');
    const j = JSON.parse(body);
    const doc = j && j['csp-report'] ? j['csp-report'] : j;
    const line = `${doc['violated-directive'] || ''} | ${doc['blocked-uri'] || ''} | ${(doc['source-file'] || '').slice(0, 80)}`;
    await env.LIQ_DB.prepare('INSERT INTO auto_news (tag, title, date, link, auto) VALUES (?, ?, ?, ?, ?)')
      .bind('CSP', line.slice(0, 300), new Date().toISOString(), '', 1).run();
    await env.LIQ_DB.prepare("DELETE FROM auto_news WHERE tag = 'CSP' AND id NOT IN (SELECT id FROM auto_news WHERE tag = 'CSP' ORDER BY id DESC LIMIT 50)").run();
  } catch { /* sessiz */ }
  return new Response('ok');
}

    if (url.pathname === '/api/csp-report') return handleCspReport(request, env);

    // P3-7: Gömülebilir widget'lar (iframe için minimal HTML + "Kriptonik ile güçlendirilmiştir" geri bağlantısı)
    if (url.pathname.startsWith('/embed/')) return handleEmbed(request, env, url);
    if (url.pathname === '/api/performance-summary') return handlePerformanceSummary(env, url);
    if (url.pathname === '/api/performance-detail') return handlePerformanceDetail(env, url);

    if (url.pathname === '/api/health') {
      return new Response(JSON.stringify({ ok: true, ts: Date.now() }), { headers: JSON_HEADERS });
    }

    // Statik asset'ler ve 404 sayfası ASSETS binding'e delege edilir
    return env.ASSETS.fetch(request);
  },
};

async function handleDerivatives(request, url, ctx) {
  const cache = (caches as unknown as { default: Cache }).default;
  const cacheKey = new Request(url.toString(), { method: 'GET' });

  const cached = await cache.match(cacheKey);
  if (cached) return cached;

  const symbolsParam = url.searchParams.get('symbols') || '';
  const requested = symbolsParam
    ? symbolsParam.split(',').map((s) => s.trim().toUpperCase()).filter(Boolean).slice(0, 250)
    : null;

  // 1) Tüm piyasa verilerini paralel çek (tek istek = tüm semboller)
  const [binanceRes, bybitRes] = await Promise.allSettled([fetchJson(BINANCE_FAPI), fetchJson(BYBIT_LINEAR)]);

  const binanceList = binanceRes.status === 'fulfilled' && Array.isArray(binanceRes.value) ? binanceRes.value : [];
  const bybitList =
    bybitRes.status === 'fulfilled' && bybitRes.value?.result?.list ? bybitRes.value.result.list : [];

  const binanceMap = new Map(binanceList.map((i: any) => [i.symbol, i]));
  const bybitMap = new Map(bybitList.map((i: any) => [i.symbol, i]));

  // Hedef sembol kümesi: istek varsa o, yoksa Bybit turnover'a göre top-150
  let target;
  if (requested) {
    target = requested;
  } else {
    target = [...bybitList]
      .sort((a, b) => (parseFloat(b.turnover24h) || 0) - (parseFloat(a.turnover24h) || 0))
      .slice(0, 150)
      .map((i) => i.symbol);
  }

  // 2) OKX sadece istek küçükse (<=3 sembol) tekil çekilir
  const okxFundingMap = new Map();
  if (requested && requested.length <= 3) {
    const okxResults = await Promise.allSettled(
      requested.map(async (sym) => {
        const instId = sym.endsWith('USDT') ? `${sym.slice(0, -4)}-USDT-SWAP` : null;
        if (!instId) return null;
        const data = await fetchJson(`${OKX_FUNDING}?instId=${encodeURIComponent(instId)}`);
        const row = data?.data?.[0];
        return row ? [sym, toNum(row.fundingRate)] : null;
      })
    );
    for (const r of okxResults) {
      if (r.status === 'fulfilled' && r.value) okxFundingMap.set(r.value[0], r.value[1]);
    }
  }

  // 3) Birleştir
  const items = {};
  for (const symbol of target) {
    const b = binanceMap.get(symbol) as any | undefined;
    const by = bybitMap.get(symbol) as any | undefined;
    if (!b && !by) continue;

    const funding = {
      binance: b ? toNum(b.lastFundingRate) : null,
      bybit: by ? toNum(by.fundingRate) : null,
      okx: okxFundingMap.get(symbol) ?? null,
    };
    const nextFundingTime = b ? toNum(b.nextFundingTime) : null;

    // Bybit OI base cinsindendir; USD'ye çevirmek için mark fiyat kullanılır
    let openInterestUsd = null;
    if (by && by.openInterest != null) {
      const oi = toNum(by.openInterest);
      const mark = toNum(by.markPrice);
      if (oi != null && mark != null) openInterestUsd = oi * mark;
    }

    items[symbol] = {
      funding,
      openInterestUsd,
      binanceMarkPrice: b ? toNum(b.markPrice) : null,
      nextFundingTime,
    };
  }

  // Gerçek likidasyon verisi (OKX): tekil sembol isteklerinde veya top-20 sette
  let liquidations = null;
  let liquidationSource = 'skipped';
  const liqTargets = requested ? requested.filter((s) => s.endsWith('USDT')).slice(0, 24) : target.filter((s) => s.endsWith('USDT')).slice(0, 20);
  try {
    const okxLiq = await collectOkxLiquidations(liqTargets);
    if (okxLiq && Object.keys(okxLiq).length > 0) {
      liquidations = okxLiq;
      liquidationSource = 'okx-live';
    }
  } catch {
    liquidationSource = 'unavailable';
  }

  const payload = {
    ok: binanceList.length > 0 || bybitList.length > 0,
    updatedAt: new Date().toISOString(),
    sources: {
      binance: binanceRes.status === 'fulfilled' ? 'live' : 'unavailable',
      bybit: bybitRes.status === 'fulfilled' ? 'live' : 'unavailable',
      okx: okxFundingMap.size > 0 ? 'live' : (requested && requested.length > 3 ? 'skipped' : 'unavailable'),
    },
    count: Object.keys(items).length,
    items,
    liquidations,
    liquidationSource,
  };

  const response = new Response(JSON.stringify(payload), { headers: JSON_HEADERS });
  ctx.waitUntil(cache.put(cacheKey, response.clone()));
  return response;
}async function handlePerformance(env, url) {
  const DEFAULT_COINS = 'BTCUSDT,ETHUSDT,SOLUSDT,XRPUSDT,DOGEUSDT,BNBUSDT,ADAUSDT,LINKUSDT,LTCUSDT,AVAXUSDT,TRXUSDT,DOTUSDT,BCHUSDT,NEARUSDT,APTUSDT,ARBUSDT,OPUSDT,SUIUSDT,TONUSDT,SHIB1000USDT,UNIUSDT,XLMUSDT,HBARUSDT,FILUSDT,ATOMUSDT,ETCUSDT,INJUSDT,SEIUSDT,RUNEUSDT,AAVEUSDT,TIAUSDT,ICPUSDT,GRTUSDT,ALGOUSDT,VETUSDT,SANDUSDT,MANAUSDT,AXSUSDT,GALAUSDT,CRVUSDT,LDOUSDT,MKRUSDT,DYDXUSDT,WIFUSDT,JUPUSDT,STXUSDT,KASUSDT,PEPEUSDT,ORDIUSDT,FLOWUSDT';
  const symbols = url.searchParams.get('symbols') || DEFAULT_COINS;
  const symbolList = symbols.split(',').map(s => s.trim().toUpperCase()).slice(0, 60);

  // 5 dk in-memory cache (worker isolate)
  const cacheKey = 'perf:' + symbolList.join(',');
  if (!globalThis.__perfCache) globalThis.__perfCache = new Map();
  const cached = globalThis.__perfCache.get(cacheKey);
  if (cached && Date.now() - cached.t < 5 * 60 * 1000) {
    return new Response(JSON.stringify(cached.data), { headers: { ...JSON_HEADERS, 'Cache-Control': 'public, max-age=120' } });
  }

  const results = await Promise.all(
    symbolList.map(async (symbol) => {
      try {
        // Bybit klines: D interval, 370 gün (1 yıl +)
        const res = await fetch(
          `https://api.bybit.com/v5/market/kline?category=linear&symbol=${encodeURIComponent(symbol)}&interval=D&limit=370`,
          { headers: { Accept: 'application/json' } }
        );
        if (!res.ok) return null;
        const json = await res.json();
        const klines = json?.result?.list || [];
        if (klines.length < 2) return null;

        // klines: [{start, open, high, low, close, volume, turnover}] — en yeni önce
        const closes = klines.map((k) => parseFloat(k[4])).filter(Number.isFinite).reverse();
        if (closes.length < 2) return null;

        const latest = closes[closes.length - 1];
        const calcReturn = (daysBack) => {
          const idx = closes.length - 1 - daysBack;
          if (idx < 0 || !closes[idx]) return null;
          return ((latest - closes[idx]) / closes[idx]) * 100;
        };

        return {
          symbol: symbol.replace('USDT', ''),
          name: symbol.replace('USDT', ''),
          price: latest,
          returns: {
            '1h': calcReturn(1) !== null ? calcReturn(1) : null,
            '24h': calcReturn(1) !== null ? calcReturn(1) : null,
            '7d': calcReturn(7) !== null ? calcReturn(7) : null,
            '14d': calcReturn(14) !== null ? calcReturn(14) : null,
            '30d': calcReturn(30) !== null ? calcReturn(30) : null,
            '60d': calcReturn(60) !== null ? calcReturn(60) : null,
            '90d': calcReturn(90) !== null ? calcReturn(90) : null,
            '200d': calcReturn(200) !== null ? calcReturn(200) : null,
            '1y': calcReturn(365) !== null ? calcReturn(365) : null,
          },
          high370: Math.max(...closes),
          low370: Math.min(...closes),
        };
      } catch {
        return null;
      }
    })
  );

  const items = results.filter(Boolean);

  const payload = {
    source: 'bybit-klines-live',
    updatedAt: new Date().toISOString(),
    items,
  };
  globalThis.__perfCache.set(cacheKey, { t: Date.now(), data: payload });

  return new Response(JSON.stringify(payload), { headers: { ...JSON_HEADERS, 'Cache-Control': 'public, max-age=120' } });
}

// ---------- P3-1: TR borsa makası (BtcTürk gerçek TRY fiyatı vs Binance global × USDT/TRY) ----------
const TR_MAKAS_PAIRS = [
  { global: 'BTCUSDT', btcturk: 'BTCTRY', symbol: 'BTC', name: 'Bitcoin' },
  { global: 'ETHUSDT', btcturk: 'ETHTRY', symbol: 'ETH', name: 'Ethereum' },
  { global: 'SOLUSDT', btcturk: 'SOLTRY', symbol: 'SOL', name: 'Solana' },
  { global: 'XRPUSDT', btcturk: 'XRPTRY', symbol: 'XRP', name: 'Ripple' },
  { global: 'DOGEUSDT', btcturk: 'DOGETRY', symbol: 'DOGE', name: 'Dogecoin' },
];

async function handleTrMakas(env) {
  const out: Record<string, unknown> = { source: 'btcturk+bybit', updatedAt: new Date().toISOString(), items: [] };
  try {
    const usdtRes = await fetch('https://api.btcturk.com/api/v2/ticker?pairSymbol=USDTTRY', { headers: { Accept: 'application/json' } });
    const usdtJson = await usdtRes.json();
    const usdtLast = usdtJson?.data?.[0]?.last;
    if (!usdtLast) throw new Error('USDT/TRY yok');
    out.usdtTry = Math.round(usdtLast * 100) / 100;

    const items = await Promise.all(TR_MAKAS_PAIRS.map(async (p) => {
      const [bin, tr] = await Promise.all([
        (async () => {
          try {
            const r = await fetch(`https://api.bybit.com/v5/market/tickers?category=linear&symbol=${p.global}`, { headers: { Accept: 'application/json' } });
            const j = await r.json();
            const last = j?.result?.list?.[0]?.lastPrice;
            return last ? parseFloat(last) : null;
          } catch { return null; }
        })(),
        (async () => {
          try {
            const r = await fetch(`https://api.btcturk.com/api/v2/ticker?pairSymbol=${p.btcturk}`, { headers: { Accept: 'application/json' } });
            const j = await r.json();
            return j?.data?.[0]?.last || null;
          } catch { return null; }
        })(),
      ]);
      if (!bin || !tr) return { symbol: p.symbol, name: p.name, globalUsd: bin, btcturkTry: tr, impliedTry: null, spreadPct: null };
      const impliedTry = bin * usdtLast;
      const spreadPct = impliedTry > 0 ? Math.round(((tr - impliedTry) / impliedTry) * 10000) / 100 : null;
      return { symbol: p.symbol, name: p.name, globalUsd: bin, btcturkTry: tr, impliedTry: Math.round(impliedTry), spreadPct };
    }));
    out.items = items;
    out.globalSource = 'bybit';
  } catch (e) {
    out.error = 'Veri alınamadı: ' + String(e).slice(0, 120);
  }
  return new Response(JSON.stringify(out), { headers: { ...JSON_HEADERS, 'Cache-Control': 'public, max-age=60' } });
}

// ---------- P3-7: Gömülebilir widget'lar ----------
// /embed/fng — Korku & Açgözlülük Endeksi (alternative.me gerçek verisi)
// /embed/usdt-try — BtcTürk canlı USDT/TRY + primi
// /embed/funding?symbol=BTCUSDT — Binance+Bybit 8h fonlama
// Her response kendi frame-ancestors başlığıyla gelir (sitede CSP kısıtı engellememesi için).
const EMBED_CSS = `
*{margin:0;padding:0;box-sizing:border-box}
body{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;background:#0B0E14;color:#E8ECF4;display:flex;flex-direction:column;justify-content:center;padding:14px 16px;gap:8px}
.row{display:flex;align-items:center;justify-content:space-between;gap:8px}
.label{font-size:11px;color:#7A8598;letter-spacing:.5px;text-transform:uppercase}
.value{font-size:26px;font-weight:800}
.sub{font-size:11px;color:#7A8598}
.brand{font-size:10px;color:#7A8598;margin-top:4px}
.brand a{color:#2962FF;text-decoration:none;font-weight:700}
.g-pos{color:#00C087}.g-neg{color:#FF3B56}.g-neu{color:#F0B90B}`;

const EMBED_FOOTER = `<div class="brand">⚡ <a href="https://kriptonik.com/" target="_blank" rel="noopener">Kriptonik ile güçlendirilmiştir</a></div>`;

const EMBED_HEADERS = (): Record<string, string> => ({
  'Content-Type': 'text/html; charset=utf-8',
  'Cache-Control': 'public, max-age=60',
  // Gömülebilecek herhangi bir sayfa; CSP zorlamaya geçildiğinde ana site kuralı bunları engellemesin:
  'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors *; form-action 'none'",
  'X-Content-Type-Options': 'nosniff',
});

function embedPage(body: string, fng: string): string {
  return `<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>${EMBED_CSS}</style>${fng}</head><body>${body}${EMBED_FOOTER}</body></html>`;
}

async function handleEmbed(request: Request, env: Env, url: URL): Promise<Response> {
  const kind = url.pathname.slice('/embed/'.length).toLowerCase();

  if (kind === 'fng') {
    let value: number | null = null;
    let label = '';
    try {
      const r = await fetch('https://api.alternative.me/fng/?limit=1', { headers: { Accept: 'application/json' } });
      const j: any = await r.json();
      const d = j?.data?.[0];
      if (d) { value = parseInt(d.value); label = d.value_classification || ''; }
    } catch { /* '—' gösterilir */ }
    const cls = value === null ? 'g-neu' : value >= 55 ? 'g-pos' : value <= 45 ? 'g-neg' : 'g-neu';
    const body = `<div class="row"><span class="label">Korku & Açgözlülük</span><span class="sub">${label}</span></div>
<div class="row"><span class="value ${cls}">${value ?? '—'}</span><span class="sub">${new Date().toLocaleDateString('tr-TR')}</span></div>`;
    return new Response(embedPage(body, ''), { headers: EMBED_HEADERS() });
  }

  if (kind === 'usdt-try') {
    let usdtTry: number | null = null;
    let usdtPct: number | null = null;
    let usdTry: number | null = null;
    let premium: number | null = null;
    try {
      const r = await fetch('https://api.btcturk.com/api/v2/ticker?pairSymbol=USDTTRY', { headers: { Accept: 'application/json' } });
      const j: any = await r.json();
      const t = j?.data?.[0];
      if (t) { usdtTry = t.last; usdtPct = t.dailyPercent; }
    } catch { /* — */ }
    try {
      const r = await fetch('https://open.er-api.com/v6/latest/USD', { headers: { Accept: 'application/json' } });
      const j: any = await r.json();
      usdTry = j?.rates?.TRY || null;
    } catch { /* — */ }
    if (usdtTry && usdTry) premium = Math.round(((usdtTry - usdTry) / usdTry) * 10000) / 100;
    const pctCls = usdtPct === null ? 'g-neu' : usdtPct >= 0 ? 'g-pos' : 'g-neg';
    const body = `<div class="row"><span class="label">USDT / TRY (BtcTürk)</span><span class="sub">USD/TRY: ${usdTry ?? '—'}</span></div>
<div class="row"><span class="value">${usdtTry ?? '—'}</span><span class="sub ${pctCls}">${usdtPct === null ? '' : (usdtPct >= 0 ? '+' : '') + usdtPct + '% 24s'}</span></div>
<div class="row"><span class="sub">Kripto dolar primi: <strong>${premium === null ? '—' : premium + '%'}</strong></span></div>`;
    return new Response(embedPage(body, ''), { headers: EMBED_HEADERS() });
  }

  if (kind === 'funding') {
    const sym = (url.searchParams.get('symbol') || 'BTCUSDT').toUpperCase();
    let binance: number | null = null;
    let bybit: number | null = null;
    const [bRes, byRes] = await Promise.allSettled([
      fetch(`https://fapi.binance.com/fapi/v1/premiumIndex?symbol=${sym}`, { headers: { Accept: 'application/json' } }),
      fetch(`https://api.bybit.com/v5/market/tickers?category=linear&symbol=${sym}`, { headers: { Accept: 'application/json' } }),
    ]);
    try {
      if (bRes.status === 'fulfilled' && bRes.value.ok) {
        const j: any = await bRes.value.json();
        binance = j?.lastFundingRate != null ? parseFloat(j.lastFundingRate) : null;
      }
    } catch { /* — */ }
    try {
      if (byRes.status === 'fulfilled' && byRes.value.ok) {
        const j: any = await byRes.value.json();
        bybit = j?.result?.list?.[0]?.fundingRate != null ? parseFloat(j.result.list[0].fundingRate) : null;
      }
    } catch { /* — */ }
    const pct = (v: number | null) => (v === null ? '—' : (v * 100).toFixed(4) + '%');
    const cls = (v: number | null) => (v === null ? 'g-neu' : v >= 0 ? 'g-pos' : 'g-neg');
    const body = `<div class="row"><span class="label">${sym} Fonlama (8h)</span></div>
<div class="row"><span class="label" style="text-transform:none">Binance</span><span class="sub ${cls(binance)}">${pct(binance)}</span></div>
<div class="row"><span class="label" style="text-transform:none">Bybit</span><span class="sub ${cls(bybit)}">${pct(bybit)}</span></div>
<div class="row"><span class="sub">APR tahmini: ${binance !== null ? (binance * 3 * 365 * 100).toFixed(1) : '—'}% / ${bybit !== null ? (bybit * 3 * 365 * 100).toFixed(1) : '—'}%</span></div>`;
    return new Response(embedPage(body, ''), { headers: EMBED_HEADERS() });
  }

  return new Response(embedPage('<div class="row"><span class="label">Bilinmeyen widget</span></div>', ''), { status: 404, headers: EMBED_HEADERS() });
}

// ---------- P3-11: İletişim formu (Cloudflare Turnstile korumalı) ----------
// Akış: tarayıcı widget token'ı → /api/contact → siteverify (TURNSTILE_SECRET_KEY) → D1'e kaydet.
// Secret Cloudflare Workers Secrets'ta tutulur (TURNSTILE_SECRET_KEY); repoya konmaz.
// Sahip mesajları okumak için: GET /api/contact (Authorization: Bearer <CMS_GITHUB_SECRET>).
async function handleContact(request: Request, env: Env): Promise<Response> {
  if (request.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Yalnızca POST' }), { status: 405, headers: JSON_HEADERS });
  }

  let body: any = null;
  try {
    body = await request.json();
  } catch { /* doğrulama hatası */ }
  const name = (typeof body?.name === 'string' ? body.name : '').trim().slice(0, 120);
  const email = (typeof body?.email === 'string' ? body.email : '').trim().slice(0, 200);
  const subject = (typeof body?.subject === 'string' ? body.subject : '').trim().slice(0, 160);
  const message = (typeof body?.message === 'string' ? body.message : '').trim().slice(0, 4000);
  const token = typeof body?.turnstileToken === 'string' ? body.turnstileToken : '';

  if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || message.length < 10) {
    return new Response(JSON.stringify({ error: 'Lütfen ad, geçerli e-posta ve en az 10 karakterlik mesaj girin.' }), { status: 400, headers: JSON_HEADERS });
  }

  // Turnstile doğrulaması zorunlu
  if (!env.TURNSTILE_SECRET_KEY) {
    return new Response(JSON.stringify({ error: 'Form doğrulama servisi henüz yapılandırılmadı. Lütfen e-posta ile yazın.' }), { status: 503, headers: JSON_HEADERS });
  }
  if (!token || token.length === 0 || token.length > 2048) {
    return new Response(JSON.stringify({ error: 'Lütfen insan doğrulamasını tamamlayın.' }), { status: 400, headers: JSON_HEADERS });
  }

  let siteverifyOk = false;
  try {
    const clientIp = request.headers.get('CF-Connecting-IP') || undefined;
    const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      signal: AbortSignal.timeout(10000),
      body: new URLSearchParams({
        secret: env.TURNSTILE_SECRET_KEY,
        response: token,
        ...(clientIp ? { remoteip: clientIp } : {}),
      }),
    });
    if (!r.ok) throw new Error(`siteverify ${r.status}`);
    const result: any = await r.json();
    // Frontend hostname beklentisi: yalnızca kriptonik.com'dan gelen token kabul edilir
    siteverifyOk = result?.success === true && (result?.hostname === 'kriptonik.com' || result?.hostname === 'www.kriptonik.com');
  } catch {
    siteverifyOk = false;
  }
  if (!siteverifyOk) {
    return new Response(JSON.stringify({ error: 'Doğrulama başarısız. Sayfayı yenileyip tekrar deneyin.' }), { status: 403, headers: JSON_HEADERS });
  }

  try {
    await ensureSchema(env);
    await env.LIQ_DB.prepare(
      'INSERT INTO contact_messages (created_at, name, email, subject, message, ip) VALUES (?, ?, ?, ?, ?, ?)'
    ).bind(Date.now(), name, email, subject || null, message, request.headers.get('CF-Connecting-IP') || null).run();
    return new Response(JSON.stringify({ ok: true, message: 'Mesajınız alındı. En kısa sürede dönüş yapacağız.' }), { headers: JSON_HEADERS });
  } catch {
    return new Response(JSON.stringify({ error: 'Mesaj kaydedilemedi. Lütfen e-posta ile yazın.' }), { status: 500, headers: JSON_HEADERS });
  }
}

// Sahibin mesaj okuma ucu (Bearer korumalı)
async function getContactMessages(env: Env, request: Request): Promise<Response> {
  const auth = request.headers.get('Authorization') || '';
  if (!env.CMS_GITHUB_SECRET || auth !== `Bearer ${env.CMS_GITHUB_SECRET}`) {
    return new Response(JSON.stringify({ error: 'unauthorized' }), { status: 401, headers: JSON_HEADERS });
  }
  try {
    await ensureSchema(env);
    const rows = await env.LIQ_DB.prepare(
      'SELECT id, created_at, name, email, subject, message FROM contact_messages ORDER BY id DESC LIMIT 100'
    ).all();
    return new Response(JSON.stringify({ items: rows.results || [] }), { headers: JSON_HEADERS });
  } catch {
    return new Response(JSON.stringify({ items: [] }), { status: 200, headers: JSON_HEADERS });
  }
}
