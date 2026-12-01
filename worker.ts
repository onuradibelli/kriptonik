import {
  handleTelegramWebhook,
  setupTelegramAdminBot,
  getActiveManualAnnouncements,
  getNewsArticleBySlug,
  getNewsList,
  mainMenuKeyboard,
  isAutomationEnabled,
  getTodayEduSchedule,
  getTodayTipSchedule,
  processScheduledNews,
  runAnomalyRadar,
  updatePinnedLiveBoard,
  sendNightlyAdminSummary,
} from './src/lib/telegram-admin.ts';
import {loadWhaleEvm} from './src/lib/whale-evm.ts';
import {
  buildDailyBriefPayload,
  getBroadcastPayload,
  dispatchScheduledBroadcast,
  sendTelegramMessage,
  sendTweet,
  sendIftttWebhook,
  sendBufferPost,
  type BroadcastJobKey
} from './src/lib/broadcast.ts';
export {LiquidationCollector} from './src/lib/liquidation-collector.ts';
import {loadServerLiquidations} from './src/lib/server-liquidations.ts';
import {lighterProxy} from './src/lib/lighter-proxy.ts';
import {observedLiquidations,ensureLiquidationEvents} from './src/lib/liquidation-events.ts';
import {ingestServerLiquidations} from './src/lib/liquidation-ingest.ts';
import {loadSpotBook,pickSpotQuotes} from './src/lib/spot-book.ts';
import {loadEtfWeb} from './src/lib/etf-web.ts';
import {loadBinanceFunding} from './src/lib/binance-funding.ts';
import {loadEtfReports,sosoApiKey} from './src/lib/etf-source.ts';
import {buildEtfOverview, ETF_API_SYMBOLS, ETF_NAMES, etfSourceUrl, completeSum} from './src/lib/etf-data.ts';
import {binanceLiquidation,bybitLiquidation,okxUsdtContract} from './src/lib/finance.ts';
import { marketJson, sourceFetch, numeric, positive, parseSymbolList, isUsdtSymbol, loadSpotTickers, loadKlines, loadInstruments, bybitOi, contractRow, CONTRACT_ALIASES, performanceFromCandles, BYBIT_SYMBOL_ALIASES, canonicalContractSymbol, contractMultiplier, loadGlobalMarket } from './src/lib/market-sources.ts';
/**
 * Kriptonik Canlı Türev Veri Worker — TypeScript
 * ----------------------------------------------
 * (P3 sonrası kod kalitesi: env + D1 tipleri tanımlı; iş mantığı birebir korundu)
 */
import type { D1Database, Fetcher, ExportedHandler } from '@cloudflare/workers-types';

export interface Env {
  LIQ_DB: D1Database;
  LIQ_COLLECTOR?: any;
  LIQ_INGEST_SECRET?: string;
  ASSETS: Fetcher;
  CMS_GITHUB_SECRET?: string;
  CONTACT_ADMIN_SECRET?: string;
  DEPLOY_WEBHOOK_SECRET?: string;
  SOSO_API_KEY?: string;
  SOSO_ETF_API_KEY?: string;
  TURNSTILE_SECRET_KEY?: string;
  TELEGRAM_BOT_TOKEN?: string;
  TELEGRAM_CHAT_ID?: string;
  ADMIN_TELEGRAM_CHAT_ID?: string;
  BUFFER_API_TOKEN?: string;
  BUFFER_CHANNEL_ID?: string;
  CF_API_TOKEN?: string;
  CF_ZONE_ID?: string;
  AI?: any;
  GEMINI_API_KEY?: string;
  TWITTER_API_KEY?: string;
  TWITTER_API_SECRET?: string;
  TWITTER_ACCESS_TOKEN?: string;
  TWITTER_ACCESS_SECRET?: string;
  BROADCAST_SECRET?: string;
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

async function fetchJson(url) { return marketJson(url); }

async function globalMarketWithStorage(env:Env) {
  try {
    const data=await loadGlobalMarket();
    if(!data.stale)try {
      await env.LIQ_DB.prepare('CREATE TABLE IF NOT EXISTS global_market_cache (id INTEGER PRIMARY KEY, payload TEXT NOT NULL, fetched_at INTEGER NOT NULL)').run();
      await env.LIQ_DB.prepare('INSERT INTO global_market_cache (id,payload,fetched_at) VALUES (1,?,?) ON CONFLICT(id) DO UPDATE SET payload=excluded.payload,fetched_at=excluded.fetched_at WHERE excluded.fetched_at > global_market_cache.fetched_at').bind(JSON.stringify(data),data.fetchedAt).run();
    }catch { /* a storage error must not discard valid provider data */ }
    return data;
  }catch(error){
    try {
      const row=await env.LIQ_DB.prepare('SELECT payload,fetched_at FROM global_market_cache WHERE id=1').first<{payload:string;fetched_at:number}>();
      if(row && Date.now()-Number(row.fetched_at)<6*3600000){
        const data=JSON.parse(row.payload);
        if(positive(data.totalMarketCapUsd)!==null&&positive(data.btcDominancePct)!==null&&data.btcDominancePct<=100)return {...data,stale:true,providerErrors:{refresh:error instanceof Error?error.message:'Erişilemedi'}};
      }
    }catch { /* no previous valid record */ }
    throw error;
  }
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
        const ctVal = okxUsdtContract(row);
        if (ctVal!==null) ctValMap.set(row.instFamily, ctVal);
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
// Ondalık farkındalıklı fiyat metni (DOGE gibi <$1 varlıklarda "0 dolar" üretmez)
function fmtPriceNews(px: number): string {
  if (!Number.isFinite(px)) return '—';
  if (px >= 1000) return Math.round(px).toLocaleString('tr-TR');
  if (px >= 10) return px.toFixed(1).replace('.', ',');
  if (px >= 1) return px.toFixed(2).replace('.', ',');
  return px.toFixed(4).replace('.', ',');
}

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
    // 2) Anacoinlerin 24s değişimi — yön vurgusuyla (BTC/ETH/SOL + XRP/BNB/DOGE)
    const assets = ['BTC', 'ETH', 'SOL'];
    const slugs = ['/kripto/bitcoin/', '/kripto/ethereum/', '/kripto/solana/'];
    prices.forEach((p, i) => {
      if (!p || numeric(p.price24hPcnt)===null || positive(p.lastPrice)===null) return;
      const chg = parseFloat(p.price24hPcnt) * 100;
      const px = parseFloat(p.lastPrice);
      const dir = chg >= 0 ? 'yükseliş' : 'düşüş';
      news.push({
        tag: 'PİYASA',
        title: assets[i] + ' Bybit sürekli vadeli piyasasında son 24 saatte yüzde ' + Math.abs(chg).toFixed(2) + ' ' + dir + ' ile ' + fmtPriceNews(px) + ' dolar seviyesinde işlem görüyor.',
        date: new Date().toLocaleDateString('tr-TR', { day: 'numeric', month: 'short',timeZone:'Europe/Istanbul' }),
        link: slugs[i],
      });
    });

    // 2b) Majör USDT perpetuallar arasında günün en güçlü yükselişi/düşüşü
    const majors = ['BTCUSDT', 'ETHUSDT', 'SOLUSDT', 'XRPUSDT', 'BNBUSDT', 'DOGEUSDT', 'ADAUSDT', 'AVAXUSDT', 'LINKUSDT', 'LTCUSDT', 'SUIUSDT', 'DOTUSDT'];
    const movers = tickers
      .filter((t) => majors.includes(t.symbol) && Number.isFinite(parseFloat(t.price24hPcnt)) && positive(t.lastPrice)!==null)
      .map((t) => ({ symbol: t.symbol, chg: parseFloat(t.price24hPcnt) * 100, px: parseFloat(t.lastPrice) }))
      .sort((a, b) => b.chg - a.chg);
    if (movers.length >= 4) {
      const top = movers[0];
      const bot = movers[movers.length - 1];
      const base = (s) => (s || '').replace('USDT', '');
      if (top.chg > 0.15) {
        news.push({
          tag: 'YÜKSELİŞ',
          title: base(top.symbol) + ', majörler arasında öne çıkıyor: son 24 saatte yüzde ' + top.chg.toFixed(2) + ' yükselişle ' + fmtPriceNews(top.px) + ' dolar seviyesinde.',
          date: new Date().toLocaleDateString('tr-TR', { day: 'numeric', month: 'short',timeZone:'Europe/Istanbul' }),
          link: '/',
        });
      }
      if (bot.chg < -0.15) {
        news.push({
          tag: 'DÜŞÜŞ',
          title: base(bot.symbol) + ' majörler arasında zayıf kalan: son 24 saatte yüzde ' + Math.abs(bot.chg).toFixed(2) + ' gerilemeyle ' + fmtPriceNews(bot.px) + ' dolar seviyesinde.',
          date: new Date().toLocaleDateString('tr-TR', { day: 'numeric', month: 'short',timeZone:'Europe/Istanbul' }),
          link: '/',
        });
      }
    }

    // 2) Korku & Açgözlülük
    fng = await fetchJson('https://api.alternative.me/fng/?limit=1').catch(() => null);
    if (fng && fng.data && fng.data[0]) {
      const val = parseInt(fng.data[0].value);
      const label = fng.data[0].value_classification;
      news.push({
        tag: 'DUYARLILIK',
        title: 'Kripto Korku ve Açgözlülük Endeksi ' + val + ' — ' + label + ' bölgesinde.',
        date: new Date().toLocaleDateString('tr-TR', { day: 'numeric', month: 'short',timeZone:'Europe/Istanbul' }),
        link: '/bulten/',
      });
    }

    // 3) Bybit OI + fonlama
    bybit = await fetchJson('https://api.bybit.com/v5/market/tickers?category=linear&symbol=BTCUSDT').catch(() => null);
    if (bybit && bybit.result && bybit.result.list && bybit.result.list[0]) {
      const t = bybit.result.list[0];
      const oi = bybitOi(t);
      const fr = parseFloat(t.fundingRate) || 0;
      const frDir = fr >= 0 ? 'pozitif' : 'negatif';
      news.push({
        tag: 'TÜREV',
        title: 'BTC açık pozisyon (Bybit) ' + (oi === null ? 'veri yok' : '$' + Math.round(oi).toLocaleString('tr-TR')) + ', fonlama oranı yüzde ' + (fr * 100).toFixed(4) + ' (' + frDir + ').',
        date: new Date().toLocaleDateString('tr-TR', { day: 'numeric', month: 'short',timeZone:'Europe/Istanbul' }),
        link: '/fonlama-oranlari/',
      });
    }

    // 4) ETH fonlama oranı — türev duyarlılığı için ikinci sinyal
    const ethT = findTicker('ETHUSDT');
    if (ethT) {
      const eFr = parseFloat(ethT.fundingRate) || 0;
      const eFrDir = eFr >= 0 ? 'pozitif' : 'negatif';
      news.push({
        tag: 'TÜREV',
        title: 'ETH perpetual fonlama oranı yüzde ' + (eFr * 100).toFixed(4) + ' (' + eFrDir + ') — long taraf ' + (eFr >= 0 ? 'fonlama ödüyor' : 'prim alıyor') + '.',
        date: new Date().toLocaleDateString('tr-TR', { day: 'numeric', month: 'short',timeZone:'Europe/Istanbul' }),
        link: '/fonlama-oranlari/',
      });
    }

    // 5) USDT/TRY primi (BtcTürk USDT kuru + er-api serbest kuru)
    const [btcturkUsdt, erApi] = await Promise.all([
      fetchJson('https://api.btcturk.com/api/v2/ticker?pairSymbol=USDTTRY').catch(() => null),
      fetchJson('https://open.er-api.com/v6/latest/USD').catch(() => null),
    ]);
    const usdtTry = btcturkUsdt?.data?.[0] ? parseFloat(btcturkUsdt.data[0].last) : null;
    const usdTry = erApi?.rates?.TRY ? parseFloat(erApi.rates.TRY) : null;
    if (usdtTry && usdTry) {
      const prem = ((usdtTry - usdTry) / usdTry) * 100;
      const premTxt = Math.abs(prem).toFixed(2);
      news.push({
        tag: 'KUR',
        title: 'USDT/TRY ' + usdtTry.toFixed(2) + ' lira — serbest dolar kuruna göre ' + (prem >= 0 ? 'yüzde ' + premTxt + ' prim' : 'yüzde ' + premTxt + ' iskonto') + 'lı işlem görüyor.',
        date: new Date().toLocaleDateString('tr-TR', { day: 'numeric', month: 'short',timeZone:'Europe/Istanbul' }),
        link: '/kac-tl/',
      });
    }
  } catch (e) { /* genel hata */ }
  const debug = {
    btcFetch: !!prices[0],
    ethFetch: !!prices[1],
    solFetch: !!prices[2],
    fngFetch: !!fng,
    bybitFetch: !!bybit,
    newsCount: news.length,
  };
  return { debug, items: news.slice(0, 8) } as AutoNewsResult;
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
      'SELECT tag, title, date, link FROM auto_news WHERE auto = 1 ORDER BY rowid LIMIT 8'
    ).all();
    return (rows.results || []).map((r, i) => ({
      id: i + 1, tag: r.tag, title: r.title, date: r.date, link: r.link,
    }));
  } catch { return []; }
}

async function getRealLiquidation24h(env,hours=24){return observedLiquidations(env,hours);}

// ---------- SoSoValue ETF: shared, rate-limited report snapshot ----------
const ETF_HEADERS = { ...JSON_HEADERS, 'Cache-Control': 'no-store', 'CDN-Cache-Control': 'no-store' };
async function handleEtfFlows(env, url) {
  const symbol = (url.searchParams.get('symbol') || 'BTC').toUpperCase();
  const country = (url.searchParams.get('country') || 'US').toUpperCase();
  if (!/^[A-Z0-9]{2,10}$/.test(symbol) || !['US','HK'].includes(country)) return Response.json({error:'Geçersiz ETF isteği'},{status:400,headers:ETF_HEADERS});
  if(country==='US'&&ETF_NAMES[symbol])try{const bundle=await loadEtfWeb(env),report=bundle.reports?.find((r:any)=>r.symbol===symbol);if(report?.items.length)return Response.json({source:'sosovalue-live',sourceKind:'public-web',symbol,country,supported:true,updatedAt:bundle.updatedAt,items:report.items},{headers:ETF_HEADERS})}catch{}
  const supported = country === 'US' ? ETF_API_SYMBOLS.includes(symbol) : ['BTC','ETH','SOL'].includes(symbol);
  if (!supported) return Response.json({source:'sosovalue-unsupported',status:'unsupported',symbol,country,supported:false,items:[],sourceUrl:country==='US'&&ETF_NAMES[symbol]?etfSourceUrl(symbol):'https://sosovalue.com/assets/etf/us-crypto-spot',detail:'Bu varlık/ülke SoSoValue v1 API kapsamında değil. Güncel web raporunu kaynak bağlantısından kontrol edin.'},{headers:ETF_HEADERS});
  if (!sosoApiKey(env)) return Response.json({error:'SOSO_ETF_API_KEY tanımlı değil.'},{status:503,headers:ETF_HEADERS});
  try {
    const bundle = await loadEtfReports(env,country), report = bundle.reports.find(r=>r.symbol===symbol);
    if (!report?.items.length) throw new Error('ETF raporu alınamadı');
    return Response.json({source:'sosovalue-live',symbol,country,supported:true,updatedAt:bundle.updatedAt,
      total:{netInflow:completeSum(report.items.map(r=>r.netInflowUsd)),valueTraded:completeSum(report.items.map(r=>r.valueTradedUsd))},items:report.items},{headers:ETF_HEADERS});
  } catch { return Response.json({error:'SoSoValue raporuna şu anda erişilemiyor. Kısa süre sonra tekrar deneyin.',source:'unavailable'},{status:502,headers:{...ETF_HEADERS,'Retry-After':'60'}}); }
}
async function handleEtfOverview(env) {
  try{const {reports,...overview}=await loadEtfWeb(env);return Response.json(overview,{headers:ETF_HEADERS})}catch{}
  if (!sosoApiKey(env)) return Response.json({error:'SOSO_ETF_API_KEY tanımlı değil.'},{status:503,headers:ETF_HEADERS});
  try {
    const bundle = await loadEtfReports(env);
    return Response.json({source:'sosovalue-live',updatedAt:bundle.updatedAt,...buildEtfOverview(bundle.reports)},{headers:ETF_HEADERS});
  } catch { return Response.json({error:'SoSoValue raporuna şu anda erişilemiyor. Kısa süre sonra tekrar deneyin.',source:'unavailable'},{status:502,headers:{...ETF_HEADERS,'Retry-After':'60'}}); }
}


// ---------- Crowdsourced Liquidation Data (tarayıcıdan gelen Binance WS verisi) ----------
// ---------- Deploy Durum Takibi (GitHub Actions → D1) ----------
async function handleDeployDone(request, env, url) {
  const params = new URLSearchParams(url.search);
  // Bearer token zorunlu — key asla URL/query string'de taşınmaz (log güvenliği).
  const auth = request.headers.get('Authorization') || '';
  const expected = env.DEPLOY_WEBHOOK_SECRET;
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
  const status = params.get('status') || 'unknown';
  const message = params.get('message') || '';
  await env.LIQ_DB.prepare(
    'INSERT OR REPLACE INTO deploy_status (ts, status, message) VALUES (?, ?, ?)'
  ).bind(Date.now(), status, message).run();

  if (env.TELEGRAM_BOT_TOKEN && env.ADMIN_TELEGRAM_CHAT_ID) {
    const icon = status === 'success' ? '✅' : '❌';
    const text = `${icon} <b>Kriptonik Deploy: ${status.toUpperCase()}</b>\nDurum: ${message || 'bilgi yok'}\nSite: https://kriptonik.com`;
    await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: env.ADMIN_TELEGRAM_CHAT_ID,
        text,
        parse_mode: 'HTML',
        disable_web_page_preview: true,
        reply_markup: mainMenuKeyboard(),
      }),
    }).catch(() => {});
  }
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

async function historySchema(env){await env.LIQ_DB.prepare('CREATE TABLE IF NOT EXISTS market_history (ts INTEGER NOT NULL, symbol TEXT NOT NULL, funding REAL, oi REAL, PRIMARY KEY(ts,symbol))').run()}
async function storeMarketHistory(env){
 await historySchema(env);const j=await fetchJson(BYBIT_LINEAR);const ts=Math.floor(Date.now()/120000)*120000;
 const items=(j?.result?.list||[]).filter(r=>CRON_SYMBOLS.includes(canonicalContractSymbol(r.symbol)));
 await env.LIQ_DB.batch(items.map(r=>env.LIQ_DB.prepare('INSERT OR REPLACE INTO market_history(ts,symbol,funding,oi) VALUES(?,?,?,?)').bind(ts,canonicalContractSymbol(r.symbol),toNum(r.fundingRate),toNum(r.openInterestValue))));
 await env.LIQ_DB.prepare('DELETE FROM market_history WHERE ts < ?').bind(Date.now()-90*86400000).run();
}
async function handleHistory(env,url){
 const symbol=(url.searchParams.get('symbol')||'BTCUSDT').toUpperCase();if(!isUsdtSymbol(symbol))return Response.json({error:'Geçersiz sembol'},{status:400});
 const kind=url.searchParams.get('kind')||'price';if(!['price','funding','oi'].includes(kind))return Response.json({error:'Geçersiz veri türü'},{status:400});let items=[];
 if(kind==='price'){const rows=await loadKlines(symbol,'D',90);items=rows.map(r=>({ts:r.ts,value:r.close}))}
 else {await historySchema(env);const column=kind==='funding'?'funding':'oi';const rows=await env.LIQ_DB.prepare(`SELECT ts, ${column} as value FROM market_history WHERE symbol=? AND ts>=? AND ${column} IS NOT NULL ORDER BY ts`).bind(symbol,Date.now()-30*86400000).all();items=(rows.results||[]).map((r:any)=>({ts:r.ts,value:Number(r.value)*(kind==='funding'?100:1)}))}
 return Response.json({source:'bybit',items},{headers:{'Cache-Control':'public, max-age=120'}});
}
let sourceHealthCache: { at: number; data: any } | null = null;
async function sourceStatus(env){
 if(sourceHealthCache && Date.now()-sourceHealthCache.at<60000)return Response.json(sourceHealthCache.data,{headers:{'Cache-Control':'no-store'}});
 const sources: Record<string,any>={};
 const probes: Array<[string,string,(j:any)=>boolean]> = [
 ['Binance spot','https://data-api.binance.vision/api/v3/ticker/24hr?symbol=BTCUSDT',j=>positive(j.lastPrice)!==null],

 ['Bybit spot','https://api.bybit.com/v5/market/tickers?category=spot&symbol=BTCUSDT',j=>positive(j.result?.list?.[0]?.lastPrice)!==null],
 ['Bybit türev',BYBIT_LINEAR,j=>Array.isArray(j.result?.list)&&j.result.list.length>0],
 ['OKX','https://www.okx.com/api/v5/public/funding-rate?instId=BTC-USDT-SWAP',j=>j.data?.[0]?.fundingRate!==undefined],
 ['BtcTürk','https://api.btcturk.com/api/v2/ticker?pairSymbol=USDTTRY',j=>positive(j.data?.[0]?.last)!==null],
 ['Bybit TR','https://api.bybit.tr/v5/market/tickers?category=spot&symbol=USDTTRY',j=>positive(j.result?.list?.[0]?.lastPrice)!==null],
 ['Paribu','https://api.paribu.com/market/ticker?market=usdt_tl',j=>positive(j?.[0]?.last)!==null],
 ['Binance TR','https://api.binance.me/api/v3/ticker/price?symbol=USDTTRY',j=>positive((j.data||j).price)!==null],
 ['OKX TR','https://tr.okx.com/api/v5/market/ticker?instId=USDT-TRY',j=>positive(j.data?.[0]?.last)!==null],
 ['ExchangeRate-API','https://open.er-api.com/v6/latest/USD',j=>positive(j.rates?.TRY)!==null],
 ['Frankfurter v2','https://api.frankfurter.dev/v2/rate/usd/try',j=>positive(j.rate)!==null],
 ['Alternative.me','https://api.alternative.me/fng/?limit=1',j=>numeric(j.data?.[0]?.value)!==null],
 ['CoinGecko','https://api.coingecko.com/api/v3/global',j=>positive(j.data?.total_market_cap?.usd)!==null],
 ];
 await Promise.all(probes.map(async([name,url,valid])=>{const start=Date.now();try{const j=await fetchJson(url);if(!valid(j))throw new Error('Geçersiz veri şeması');sources[name]={status:'erişilebilir',latencyMs:Date.now()-start,checkedAt:new Date().toISOString()}}catch(error){sources[name]={status:'erişilemiyor',detail:String(error).slice(0,180),checkedAt:new Date().toISOString()}}}));
 try{const j=await globalMarketWithStorage(env);sources['Global piyasa']={status:j.stale?'son kayıt (gecikmiş)':'erişilebilir',source:j.source,fallbackFor:j.unavailable,dataUpdatedAt:j.dataUpdatedAt,fetchedAt:j.fetchedAt,providerErrors:j.providerErrors}}catch{sources['Global piyasa']={status:'erişilemiyor'}}
 try{const r=await sourceFetch('https://www.tcmb.gov.tr/kurlar/today.xml');const xml=await r.text();sources['TCMB']={status:/<ForexBuying>[0-9.]+/.test(xml)?'erişilebilir':'şema hatası',frequency:'günlük bülten'}}catch{sources['TCMB']={status:'erişilemiyor'}}
 try{const r=await sourceFetch('https://mempool.space/api/blocks/tip/height');sources['Mempool.space']={status:positive((await r.text()).trim())!==null?'erişilebilir':'şema hatası'}}catch{sources['Mempool.space']={status:'erişilemiyor'}}
 try{const funding=await loadBinanceFunding();sources['Binance fonlama']={status:'erişilebilir',transport:funding.transport,detail:funding.transport==='websocket'?'REST engellenirse resmî mark-price WebSocket akışı kullanılır':'Resmî premiumIndex REST',checkedAt:new Date(funding.updatedAt).toISOString()}}catch{sources['Binance fonlama']={status:'erişilemiyor',detail:'REST ve resmî mark-price akışı doğrulanamadı'}}
 try{const overview=await loadEtfWeb(env);sources['SoSoValue ETF']={status:'erişilebilir',frequency:'son yayımlanan tablo',checkedAt:overview.updatedAt,reportDate:overview.summary.date,coverage:overview.coverage}}catch{sources['SoSoValue ETF']={status:'web tablosu erişilemiyor',detail:'Tarihsel API raporları yedek kaynak olarak denenir'}}
 try{const j=await loadServerLiquidations('snapshot');sources['Tasfiye kayıtları']={lastCollection:j.dataUpdatedAt,coverage:j.coverage,status:j.total.count?'kayıt mevcut':'henüz kayıt yok'}}catch{sources['Tasfiye kayıtları']={status:'veri alınamadı'}}
 const data={checkedAt:new Date().toISOString(),sources,note:'REST şema/erişim kontrolü. WebSocket abonelik ve olay testleri API denetim raporunda ayrı gösterilir.'};sourceHealthCache={at:Date.now(),data};return Response.json(data,{headers:{'Cache-Control':'no-store'}});
}

let tvStatusCache: { at: number; data: any } = { at: 0, data: null };

async function handleTvStatus() {
  const now = Date.now();
  if (tvStatusCache.data && now - tvStatusCache.at < 90000) {
    return Response.json(tvStatusCache.data, {
      headers: { ...JSON_HEADERS, 'Cache-Control': 'public, max-age=60' }
    });
  }

  const channelId = 'UCeBN_lWxcKGYqACIKjpS0pA';
  let isLive = false;
  let videoId: string | null = null;
  let title = '🔴 CANLI: BITCOIN & ETHEREUM | CANLI GRAFİK 7/24 | Kriptonik TV';

  // 1. Resmi YouTube Kanal Atom/RSS Akışı (Asla consent / öneri / başka kanal karıştırmaz)
  try {
    const rssRes = await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${channelId}`, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; KriptonikBot/1.0)' },
      signal: AbortSignal.timeout(3500)
    });
    if (rssRes.ok) {
      const xml = await rssRes.text();
      const vMatch = xml.match(/<yt:videoId>([a-zA-Z0-9_-]{11})<\/yt:videoId>/);
      const entryTitle = xml.match(/<entry>[\s\S]*?<title>([\s\S]*?)<\/title>/);
      if (vMatch) {
        const candidateId = vMatch[1];
        const watchRes = await fetch(`https://www.youtube.com/watch?v=${candidateId}`, {
          headers: {
            'User-Agent':
              'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
            'Accept-Language': 'tr,en;q=0.9'
          },
          signal: AbortSignal.timeout(3500)
        });
        if (watchRes.ok) {
          const wHtml = await watchRes.text();
          const isOurChannel =
            wHtml.includes(`"channelId":"${channelId}"`) ||
            wHtml.includes(`"externalChannelId":"${channelId}"`) ||
            wHtml.includes('/@KriptonikCOM') ||
            wHtml.includes('"author":"Kriptonik"');
          const liveActive =
            wHtml.includes('"isLive":true') ||
            wHtml.includes('"isLiveNow":true') ||
            wHtml.includes('"isLiveBroadcast":true');

          if (isOurChannel && liveActive) {
            isLive = true;
            videoId = candidateId;
            if (entryTitle && entryTitle[1]?.trim()) {
              title = entryTitle[1].replace(/&amp;/g, '&').trim();
            }
          }
        }
      }
    }
  } catch (err) {
    console.error('[tv-status rss check error]', err);
  }

  // 2. Yedek Doğrulama: /live kanonik adresi (Yalnızca ve yalnızca Kriptonik kanalı teyit edilirse kabul edilir)
  if (!isLive) {
    try {
      const liveRes = await fetch(`https://www.youtube.com/channel/${channelId}/live`, {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
          'Accept-Language': 'tr,en;q=0.9'
        },
        signal: AbortSignal.timeout(3500)
      });
      if (liveRes.ok) {
        const html = await liveRes.text();
        const vdIdx = html.indexOf('"videoDetails":{');
        if (vdIdx !== -1) {
          const slice = html.slice(vdIdx, vdIdx + 1500);
          const vMatch = slice.match(/"videoId":"([a-zA-Z0-9_-]{11})"/);
          const cMatch = slice.match(/"channelId":"([^"]+)"/);
          const lMatch = slice.match(/"isLive":(true|false)/);
          const tMatch = slice.match(/"title":"([^"]+)"/);

          if (vMatch && cMatch && cMatch[1] === channelId && lMatch && lMatch[1] === 'true') {
            isLive = true;
            videoId = vMatch[1];
            if (tMatch && tMatch[1]) {
              title = tMatch[1].replace(/\\u0026/g, '&').replace(/&amp;/g, '&').trim();
            }
          }
        }
      }
    } catch (err) {
      console.error('[tv-status fallback check error]', err);
    }
  }

  // 3. Kesin Doğrulama: Google oEmbed Güvenlik Kilidi (Kriptonik değilse KESİNLİKLE REDDET)
  if (isLive && videoId) {
    try {
      const oembedRes = await fetch(`https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${videoId}&format=json`, {
        signal: AbortSignal.timeout(3000)
      });
      if (oembedRes.ok) {
        const odata: any = await oembedRes.json();
        const authorMatch = odata.author_name === 'Kriptonik' || odata.author_url?.includes('@KriptonikCOM');
        if (!authorMatch) {
          isLive = false;
          videoId = null;
        } else if (odata.title?.trim()) {
          title = odata.title.trim();
        }
      }
    } catch (err) {
      console.error('[tv-status oembed check error]', err);
    }
  }

  // Kesin Güvenlik: Canlı değilse videoId null kalmalı
  if (!isLive) {
    videoId = null;
  }

  const data = {
    isLive,
    channelId,
    videoId,
    title,
    channelUrl: 'https://www.youtube.com/@KriptonikCOM',
    liveUrl: videoId
      ? `https://www.youtube.com/watch?v=${videoId}`
      : 'https://www.youtube.com/@KriptonikCOM/live',
    embedUrl: videoId
      ? `https://www.youtube.com/embed/${videoId}?autoplay=1`
      : `https://www.youtube.com/embed/live_stream?channel=${channelId}`,
    checkedAt: new Date().toISOString()
  };

  tvStatusCache = { at: now, data };

  return Response.json(data, {
    headers: { ...JSON_HEADERS, 'Cache-Control': 'no-store, no-cache, must-revalidate' }
  });
}

function hashString(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) - hash) + str.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

function withBroadcastResolvers(env) {
  return {
    ...env,
    getEtfOverview: async () => {
      try {
        const res = await handleEtfOverview(env);
        return res.ok ? res.json() : null;
      } catch {
        return null;
      }
    },
  };
}

export default {
  async scheduled(event, rawEnv, ctx) {
    const env = withBroadcastResolvers(rawEnv);
    if(env.LIQ_COLLECTOR)ctx.waitUntil(env.LIQ_COLLECTOR.get(env.LIQ_COLLECTOR.idFromName('global-v1'),{locationHint:'apac'}).fetch('https://collector/shutdown'));
    ctx.waitUntil(storeMarketHistory(env).catch(e=>console.error('market history',String(e))));

    // Otomatik Çoklu Günlük Bülten ve Piyasa Zekası Yayınları
    // 06:00 UTC (09:00 TSİ) -> Sabah Bülteni & Spot ETF (morning_cockpit)
    // 08:00 UTC (11:00 TSİ) -> Kurumsal Spot ETF Akış Raporu (etf_flow)
    // 11:00 UTC (14:00 TSİ) -> Vadeli Fonlama Radarı (funding_radar)
    // 14:00 UTC (17:00 TSİ) -> 24s Likidasyon Nabzı (liquidation_pulse)
    // 17:00 UTC (20:00 TSİ) -> Piyasa Isı Haritası & Hareketlilik (top_movers)
    // 19:00 UTC (22:00 TSİ) -> On-Chain Balina Takibi (whale_roundup)
    const nowUtc = new Date();
    const utcHour = nowUtc.getUTCHours();
    const utcMin = nowUtc.getUTCMinutes();

    if (utcMin < 10) {
      let jobKey: BroadcastJobKey | null = null;
      if (utcHour === 6) jobKey = 'morning_cockpit';
      else if (utcHour === 8) jobKey = 'etf_flow';
      else if (utcHour === 11) jobKey = 'funding_radar';
      else if (utcHour === 14) jobKey = 'liquidation_pulse';
      else if (utcHour === 17) jobKey = 'top_movers';
      else if (utcHour === 19) jobKey = 'whale_roundup';

      if (jobKey) {
        ctx.waitUntil(
          isAutomationEnabled(env.LIQ_DB, jobKey).then((enabled) => {
            if (!enabled) return;
            return dispatchScheduledBroadcast(env, jobKey, 'https://kriptonik.com').catch((err) =>
              console.error(`[scheduled broadcast ${jobKey}] error:`, err)
            );
          })
        );
      }
    }

    // 7. Otomatik Rastgele Gün & Saatlerde Eğitici İçerik Yayını (Rehberler & Kripto Sözlük)
    const today = nowUtc.toISOString().slice(0, 10);
    const eduSched = getTodayEduSchedule(today);
    if (eduSched.active && utcHour === eduSched.utcHour && Math.abs(utcMin - eduSched.utcMin) <= 2) {
      ctx.waitUntil(
        isAutomationEnabled(env.LIQ_DB, 'edu_spotlight').then((enabled) => {
          if (!enabled) return;
          return dispatchScheduledBroadcast(env, 'edu_spotlight', 'https://kriptonik.com').catch((err) =>
            console.error('[scheduled broadcast edu_spotlight] error:', err)
          );
        })
      );
    }

    // 7b. Her Gün Rastgele Saatte "Kriptonik'ten Bir Bilgi" Paylaşımı
    const tipSched = getTodayTipSchedule(today);
    if (utcHour === tipSched.utcHour && Math.abs(utcMin - tipSched.utcMin) <= 2) {
      ctx.waitUntil(
        isAutomationEnabled(env.LIQ_DB, 'daily_tip').then((enabled) => {
          if (!enabled) return;
          return dispatchScheduledBroadcast(env, 'daily_tip', 'https://kriptonik.com').catch((err) =>
            console.error('[scheduled broadcast daily_tip] error:', err)
          );
        })
      );
    }

    // 8. Zamanlanmış Haber Sırası (İleri tarihli haberleri saatinde yayınla)
    ctx.waitUntil(processScheduledNews(env).catch(() => {}));

    // 9. Saatlik Sabitlenmiş Kanal Canlı Panosu Güncellemesi (Pinned Live Board)
    if (utcMin < 2) {
      ctx.waitUntil(updatePinnedLiveBoard(env, false).catch(() => {}));
    }

    // 10. Akıllı Piyasa & Tasfiye Anomali Radarı (15 dk'da bir kontrol, onaylı DM)
    if (utcMin % 15 < 2) {
      ctx.waitUntil(runAnomalyRadar(env).catch(() => {}));
    }

    // 11. Gün Sonu Yönetici Özeti (23:00 TSİ = 20:00 UTC)
    if (utcHour === 20 && utcMin < 10) {
      ctx.waitUntil(sendNightlyAdminSummary(env).catch(() => {}));
    }
  },
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === '/api/telegram-webhook') {
      return handleTelegramWebhook(request, withBroadcastResolvers(env));
    }
    if (url.pathname === '/api/telegram/setup') {
      const secret = url.searchParams.get('secret') || request.headers.get('x-broadcast-secret');
      if (env.BROADCAST_SECRET && secret !== env.BROADCAST_SECRET) {
        return Response.json({ ok: false, error: 'unauthorized' }, { status: 401, headers: JSON_HEADERS });
      }
      return setupTelegramAdminBot(env);
    }
    if (url.pathname === '/api/broadcast/daily-brief') {
      try {
        const job = (url.searchParams.get('job') as BroadcastJobKey) || 'morning_cockpit';
        const payload = await getBroadcastPayload(job, 'https://kriptonik.com');
        return Response.json({ ok: true, job, ...payload }, {
          headers: { ...JSON_HEADERS, 'Cache-Control': 'public, max-age=60' }
        });
      } catch (e: any) {
        return Response.json({ ok: false, error: e?.message || 'Bülten oluşturulamadı' }, {
          status: 500,
          headers: JSON_HEADERS
        });
      }
    }
    if (url.pathname === '/api/broadcast/trigger') {
      const secret = url.searchParams.get('secret') || request.headers.get('x-broadcast-secret');
      if (env.BROADCAST_SECRET && secret !== env.BROADCAST_SECRET) {
        return Response.json({ ok: false, error: 'Yetkisiz işlem: geçersiz BROADCAST_SECRET' }, {
          status: 401,
          headers: JSON_HEADERS
        });
      }
      const job = (url.searchParams.get('job') as BroadcastJobKey) || 'morning_cockpit';
      const force = url.searchParams.get('force') === 'true';
      const res = await dispatchScheduledBroadcast(withBroadcastResolvers(env), job, 'https://kriptonik.com', force);
      if (!res.ok) {
        return Response.json({ ok: false, error: res.error || 'Gönderim başarısız' }, {
          status: 503,
          headers: JSON_HEADERS
        });
      }
      return Response.json({ ok: true, ...res }, { headers: JSON_HEADERS });
    }
    if (url.pathname === '/api/tv/status') return handleTvStatus();
    if(url.pathname==='/api/internal/lighter-proxy')return lighterProxy(request,env,ctx);
    if(['/api/likidasyon-durumu','/api/likidasyon-gecmis','/api/liquidation-sources','/api/liquidation-recent'].includes(url.pathname)){const path=url.pathname==='/api/likidasyon-gecmis'?'history':url.pathname==='/api/liquidation-recent'?'recent':'snapshot';const hours=Number(url.searchParams.get('hours'))||24;try{return Response.json(await loadServerLiquidations(path,hours),{headers:{'Cache-Control':'no-store'}})}catch{return Response.json({ok:false,error:'Sunucu verisi şu anda doğrulanamıyor'},{status:503,headers:{'Cache-Control':'no-store'}})}}
    if(url.pathname==='/api/internal/liquidation-ingest')return ingestServerLiquidations(request,env).catch(e=>Response.json({ok:false,error:String(e).slice(0,300)},{status:503,headers:{'Cache-Control':'no-store'}}));
    if(env.LIQ_COLLECTOR&&url.pathname.startsWith('/api/likidasyon'))ctx.waitUntil(env.LIQ_COLLECTOR.get(env.LIQ_COLLECTOR.idFromName('global-v1'),{locationHint:'apac'}).fetch('https://collector/start'));
    if(url.pathname==='/api/history')return handleHistory(env,url).catch(()=>Response.json({error:'Kaynak erişilemiyor'},{status:502}));
    if(url.pathname==='/api/liquidation-recent'){await ensureLiquidationEvents(env);const rows=await env.LIQ_DB.prepare("SELECT id,venue,symbol,side,usd,ts FROM liquidation_events_v2 WHERE ts>=? AND (venue <> 'Bitget' OR id LIKE '%:bitget-quote-v1') ORDER BY ts DESC LIMIT 250").bind(Date.now()-3600000).all();const status=await env.LIQ_DB.prepare('SELECT id,payload,at FROM liquidation_source_status').all();return Response.json({items:rows.results||[],sources:(status.results||[]).map((r:any)=>({id:r.id,...JSON.parse(r.payload),checkedAt:r.at})),updatedAt:new Date().toISOString()},{headers:{'Cache-Control':'no-store'}})}
    if(url.pathname==='/api/liquidation-sources'){if(env.LIQ_COLLECTOR)ctx.waitUntil(env.LIQ_COLLECTOR.get(env.LIQ_COLLECTOR.idFromName('global-v1'),{locationHint:'apac'}).fetch('https://collector/start'));return Response.json(await observedLiquidations(env,24),{headers:{'Cache-Control':'no-store'}})}
    if(url.pathname==='/api/source-status')return sourceStatus(env);
    if(url.pathname==='/api/ws-symbols') {try{const j=await fetchJson(BYBIT_LINEAR);const map=new Map<string,any>((j.result?.list||[]).map((r:any)=>[r.symbol,r]));const symbols=CRON_SYMBOLS.slice(0,20).map(s=>contractRow(map,s)?.symbol).filter(Boolean);return Response.json({symbols},{headers:{...JSON_HEADERS,'Cache-Control':'public, max-age=300'}})}catch{return Response.json({error:'Abonelik sembolleri alınamadı'},{status:502})}}
    if(url.pathname==='/api/spot-quotes') {
      const symbol=(url.searchParams.get('symbol')||'BTC').toUpperCase();if(!/^[\p{L}\p{N}]{1,24}$/u.test(symbol))return Response.json({error:'Geçersiz sembol'},{status:400});
      try{const book=await loadSpotBook();return Response.json({ok:true,items:pickSpotQuotes(book.items,symbol),sources:book.sources,updatedAt:book.updatedAt},{headers:{...JSON_HEADERS,'Cache-Control':'public, max-age=15'}})}catch{return Response.json({ok:false,error:'Spot kaynakları erişilemiyor'},{status:502})}
    }
    if(url.pathname==='/api/spot-tickers') {
      let symbols; try { symbols = parseSymbolList(url.searchParams.get('symbols')); } catch { return Response.json({error:'Geçersiz sembol listesi'}, {status:400}); }
      try { const payload=await loadSpotTickers(symbols); return Response.json(payload,{headers:{...JSON_HEADERS,'Cache-Control':'public, max-age=15'}}); }
      catch { return Response.json({ok:false,error:'Spot kaynakları erişilemiyor',items:[]},{status:502,headers:JSON_HEADERS}); }
    }
    if(url.pathname==='/api/klines') return handleHourlyCloses(url);
    if(url.pathname==='/api/fng') return handleFng();
    if(url.pathname==='/api/market-global') {try{const j=await globalMarketWithStorage(env);return Response.json({ok:true,...j,updatedAt:new Date(j.fetchedAt).toISOString()},{headers:{...JSON_HEADERS,'Cache-Control':j.stale?'no-store':'public, max-age=180'}})}catch{return Response.json({ok:false,error:'Global piyasa kaynakları erişilemiyor; kullanılabilir son kayıt yok'},{status:502,headers:JSON_HEADERS})}}
    if(url.pathname==='/api/mempool') return handleMempool(url);
    if(url.pathname==='/api/whale-evm') {try{return Response.json(await loadServerLiquidations('whale'),{headers:{...JSON_HEADERS,'Cache-Control':'no-store'}})}catch{return Response.json({error:'Sürekli zincir takibine ulaşılamadı'},{status:503})}}
    if(url.pathname==='/api/whale-evm-snapshot') {try{const cache=(caches as any).default;const cacheKey=new Request('https://kriptonik.com/api/whale-evm');const cached=await cache.match(cacheKey);if(cached)return cached;const data=await loadWhaleEvm();const response=Response.json(data,{headers:{...JSON_HEADERS,'Cache-Control':'public, max-age=30, s-maxage=30'}});if(data.networks.some(n=>n.ok))ctx.waitUntil(cache.put(cacheKey,response.clone()));return response}catch{return Response.json({error:'Zincir kaynaklarına ulaşılamadı'},{status:502})}}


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
      const hours = Math.max(1,Math.min(24,Number(url.searchParams.get('hours'))||24));
      const data = await getRealLiquidation24h(env,hours);
      return new Response(JSON.stringify(data), { headers: { ...JSON_HEADERS, 'Cache-Control': 'no-store' } });
    }

    // P3-3: Likidasyon zaman serisi — liq_ticks 5 dakikalık kovalara toplar (48 saat)
    if (url.pathname === '/api/likidasyon-gecmis') {
      try {
        await ensureLiquidationEvents(env);
        const now = Date.now();
        const bucketMs = 5 * 60 * 1000;
        const rows = await env.LIQ_DB.prepare(
          "SELECT CAST(ts / ? AS INTEGER) * ? AS bucket, SUM(CASE WHEN side='long' THEN usd ELSE 0 END) AS longUsd, SUM(CASE WHEN side='short' THEN usd ELSE 0 END) AS shortUsd, COUNT(*) AS cnt FROM liquidation_events_v2 WHERE ts >= ? AND (venue <> 'Bitget' OR id LIKE '%:bitget-quote-v1') GROUP BY bucket ORDER BY bucket ASC"
        ).bind(bucketMs, bucketMs, now - 48 * 3600_000).all();
        const items = (rows.results || []).map((r: Record<string, unknown>) => ({
          ts: Number(r.bucket),
          longUsd: Math.round(Number(r.longUsd) || 0),
          shortUsd: Math.round(Number(r.shortUsd) || 0),
          count: Number(r.cnt) || 0,
        }));
        return new Response(JSON.stringify({ source: 'multi-venue-observed', bucketMinutes: 5, items, updatedAt: new Date().toISOString() }), { headers: { ...JSON_HEADERS, 'Cache-Control': 'no-store' } });
      } catch {
        return new Response(JSON.stringify({ source: 'multi-venue-observed', items: [], error: 'Veri alınamadı' }), { status: 200, headers: { ...JSON_HEADERS, 'Cache-Control': 'no-store' } });
      }
    }

    if (url.pathname === '/api/etf-flows') return handleEtfFlows(env, url);
    if (url.pathname === '/api/etf-overview') return handleEtfOverview(env);


    if (url.pathname === '/api/announcements-live') {
      const [result, manualItems] = await Promise.all([
        generateAutoNews(env),
        getActiveManualAnnouncements(env.LIQ_DB, 5),
      ]);
      const items = [...manualItems, ...(result.items || [])];
      return new Response(JSON.stringify({ items, debug: result.debug, source: 'auto-generated-live' }), { headers: { ...JSON_HEADERS, 'Cache-Control': 'no-store' } });
    }

    if (url.pathname === '/api/performance') return handlePerformance(env, url);


// ---------- Coin Detay Performans (aylık ısı haritası) ----------
const performanceDetailPending = new Map<string, Promise<Response>>();
function performanceClientResponse(response: Response) {
  const headers = new Headers(response.headers);
  headers.set('Cache-Control', 'no-store');
  headers.set('CDN-Cache-Control', 'no-store');
  headers.set('Cloudflare-CDN-Cache-Control', 'no-store');
  return new Response(response.body, {status:response.status, statusText:response.statusText, headers});
}

async function handlePerformanceDetail(env, url) {
  const symbol = (url.searchParams.get('symbol') || 'BTCUSDT').toUpperCase();
  if (!isUsdtSymbol(symbol)) return Response.json({error:'Geçersiz sembol'},{status:400});
  const key = new Request(url.origin + '/__kriptonik-cache/performance-detail-v2?symbol=' + encodeURIComponent(symbol));
  const cache = (globalThis as any).caches?.default;
  try { const cached = cache ? await cache.match(key) : null; if (cached) return performanceClientResponse(cached); } catch { /* cache availability must not prevent a fresh result */ }
  let pending = performanceDetailPending.get(key.url);
  if (!pending) {
    pending = (async () => {
      const response = await buildPerformanceDetail(env, url);
      if (response.ok && cache) { try { await cache.put(key, response.clone()); } catch { /* retain the validated response */ } }
      return response;
    })().finally(() => performanceDetailPending.delete(key.url));
    performanceDetailPending.set(key.url, pending);
  }
  return performanceClientResponse((await pending).clone());
}
async function buildPerformanceDetail(env, url) {
  const symbol = (url.searchParams.get('symbol') || 'BTCUSDT').toUpperCase();
  if (!isUsdtSymbol(symbol)) return Response.json({error:'Geçersiz sembol'},{status:400});
  try {
    let klines;
    for (let attempt = 0; attempt < 2; attempt++) {
      try { klines = await loadKlines(symbol, 'M', 200); break; }
      catch (error) { if (attempt === 1 || /HTTP 429|hata kodu: 10006/.test(String(error?.message || error))) throw error; await new Promise(resolve => setTimeout(resolve, 250)); }
    }
    if (klines.length < 2) throw new Error('klines yetersiz');

    const monthlyReturns = klines.map((k) => {
      const ts = k.ts;
      const open = k.open;
      const close = k.close;
      const year = new Date(ts).getUTCFullYear();
      const month = new Date(ts).getUTCMonth();
      const ret = open > 0 ? ((close - open) / open) * 100 : 0;
      return { year, month, ret: Math.round(ret * 100) / 100, open, close, complete: year !== new Date().getUTCFullYear() || month !== new Date().getUTCMonth() };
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
      const monthRet = monthlyReturns.filter(function (m) { const now=new Date();return m.month === month && !(m.year===now.getUTCFullYear()&&m.month===now.getUTCMonth()); }).map(function (m) { return m.ret; });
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
      monthlyReturns: monthlyReturns,
      yearlyReturns: yearlyReturns,
      seasonality: seasonality,
    }), { headers: { ...JSON_HEADERS, 'Cache-Control': 'public, max-age=300' } });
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
      const r = await sourceFetch('https://api.alternative.me/fng/?limit=1', { headers: { Accept: 'application/json' } });
      const j = await r.json();
      const d = j && j.data && j.data[0];
      out.fng = d ? { value: parseInt(d.value), label: d.value_classification } : null;
    } catch { out.fng = null; }
  })());

  jobs.push((async () => {
    try {
      const r = await sourceFetch('https://api.bybit.com/v5/market/kline?category=linear&symbol=BTCUSDT&interval=D&limit=370', { headers: { Accept: 'application/json' } });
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
      const key = env && sosoApiKey(env);
      if (!key) { out.etf = null; return; }
      const bundle = await loadEtfReports(env);
      const latest = bundle.reports.find(r=>r.symbol==='BTC')?.items[0];
      out.etf = latest ? {date:latest.date,netInflow:latest.netInflowUsd,updatedAt:bundle.updatedAt,scope:'BTC'} : null;
    } catch { out.etf = null; }
  })());

  jobs.push((async () => {
    try {
      const records=await loadServerLiquidations('snapshot');
      out.liq24h=records.total.count?{usd:records.total.longUsd+records.total.shortUsd,events:records.total.count,dataUpdatedAt:records.dataUpdatedAt,coverage:records.coverage}:null;
    } catch { out.liq24h = null; }
  })());

  await Promise.all(jobs);
  return new Response(JSON.stringify(out), { headers: { ...JSON_HEADERS, 'Cache-Control': 'public, max-age=120' } });
}


// ---------- Türkiye Kurları (BtcTürk gerçek + er-api USD/TRY) ----------
async function handleKurTr(env, url?) {
 try { const data=await loadKurPayload();return Response.json(data,{headers:{...JSON_HEADERS,'Cache-Control':'public, max-age=30'}}); }
 catch { return Response.json({error:'Kur kaynaklarına erişilemiyor',source:'unavailable'},{status:502,headers:JSON_HEADERS}); }
}

    if (url.pathname === '/api/kur-tr') return handleKurTr(env, url);
    if (url.pathname === '/api/tr-makas') return handleTrMakas(env);

// ---------- CSP ihbar toplama ----------
async function handleCspReport(request, env) {
  try {
    const body = await request.text();
    if (body.length > 2000) return new Response('ok');
    let j, doc;
    try { j = JSON.parse(body); } catch { return new Response('ok'); }
    doc = j && j['csp-report'] ? j['csp-report'] : j;
    if (!doc || !doc['violated-directive']) return new Response('ok');
    // Input sanitization - sadece printable karakterler, kontrol karakterleri atla, max 200 char
    const sanitize = (str) => String(str).replace(/[\x00-\x1f\x7f]/g, '').slice(0, 200);
    const violated = sanitize(doc['violated-directive'] || '');
    const blocked = sanitize(doc['blocked-uri'] || '');
    const source = sanitize((doc['source-file'] || '').slice(0, 80));
    const line = `${violated} | ${blocked} | ${source}`;
    // IP'ten hash'le ayrı tablo (ana auto_news'i kirletme / rate limit)
    await env.LIQ_DB.prepare('CREATE TABLE IF NOT EXISTS csp_reports (id INTEGER PRIMARY KEY AUTOINCREMENT, ts INTEGER, line TEXT)').run();
    const recent=await env.LIQ_DB.prepare('SELECT COUNT(*) as cnt FROM csp_reports WHERE ts>?').bind(Date.now()-30000).first();
    if(Number(recent?.cnt)>100)return new Response('rate limited',{status:429});
    await env.LIQ_DB.prepare('INSERT INTO csp_reports(ts,line) VALUES(?,?)').bind(Date.now(),line).run();
    await env.LIQ_DB.prepare('DELETE FROM csp_reports WHERE ts<?').bind(Date.now()-7*86400000).run();
  } catch { /* sessiz - CSP ihbari geri bildirim olmalı, uygulama quebralığına yol açmasın */ }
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

    if (url.pathname === '/api/news') {
      const slug = url.searchParams.get('slug');
      if (slug) {
        const article = await getNewsArticleBySlug(env.LIQ_DB, slug);
        if (!article) return Response.json({ ok: false, error: 'Not found' }, { status: 404, headers: JSON_HEADERS });
        return Response.json({ ok: true, article }, { headers: { ...JSON_HEADERS, 'Cache-Control': 'no-store' } });
      }
      const items = await getNewsList(env.LIQ_DB, 30);
      return Response.json({ ok: true, items }, { headers: { ...JSON_HEADERS, 'Cache-Control': 'no-store' } });
    }

    if (url.pathname === '/api/haber-gorsel') {
      const fileId = url.searchParams.get('id') || '';
      if (!fileId || !env.TELEGRAM_BOT_TOKEN) {
        return new Response('Not found', { status: 404 });
      }
      try {
        const metaRes = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/getFile?file_id=${encodeURIComponent(fileId)}`);
        const meta: any = await metaRes.json();
        const filePath = meta?.result?.file_path;
        if (!filePath) return new Response('Not found', { status: 404 });
        const imgRes = await fetch(`https://api.telegram.org/file/bot${env.TELEGRAM_BOT_TOKEN}/${filePath}`);
        if (!imgRes.ok) return new Response('Upstream error', { status: 502 });
        const rawCt = (imgRes.headers.get('Content-Type') || '').toLowerCase();
        const ext = String(filePath).split('.').pop()?.toLowerCase() || '';
        const mimeByExt =
          ext === 'png'
            ? 'image/png'
            : ext === 'webp'
            ? 'image/webp'
            : ext === 'gif'
            ? 'image/gif'
            : 'image/jpeg';
        const contentType = rawCt.startsWith('image/') ? rawCt : mimeByExt;
        const headers = new Headers();
        headers.set('Content-Type', contentType);
        headers.set('Cache-Control', 'public, max-age=86400');
        return new Response(imgRes.body, { status: 200, headers });
      } catch {
        return new Response('Error', { status: 500 });
      }
    }

    // Dinamik haber sayfaları (/haber/<slug>/) — /haber/oku/ statik şablonunu D1 meta etiketleriyle sunar
    if (url.pathname.startsWith('/haber/') && url.pathname !== '/haber/' && !url.pathname.startsWith('/haber/oku')) {
      const slug = url.pathname.replace(/^\/haber\//, '').replace(/\/+$/, '');
      if (slug && !slug.includes('.')) {
        const shellUrl = new URL('/haber/oku/index.html', url.origin);
        const shellRes = await env.ASSETS.fetch(new Request(shellUrl.toString()));
        if (shellRes.ok) {
          const article = await getNewsArticleBySlug(env.LIQ_DB, slug);
          if (article) {
            let html = await shellRes.text();
            const esc = (v: string) => String(v || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
            const title = esc(`${article.title} | Kriptonik`);
            const desc = esc(article.summary);
            const ogImg = article.image_url ? esc(`https://kriptonik.com${article.image_url}`) : 'https://kriptonik.com/og-image.png?v=2';
            html = html
              .replace(/<title>[^<]*<\/title>/i, `<title>${title}</title>`)
              .replace(/<meta name="description" content="[^"]*"/i, `<meta name="description" content="${desc}"`)
              .replace(/<meta property="og:title" content="[^"]*"/i, `<meta property="og:title" content="${title}"`)
              .replace(/<meta property="og:description" content="[^"]*"/i, `<meta property="og:description" content="${desc}"`)
              .replace(/<meta property="og:image" content="[^"]*"/i, `<meta property="og:image" content="${ogImg}"`)
              .replace(/<meta name="twitter:image" content="[^"]*"/i, `<meta name="twitter:image" content="${ogImg}"`);
            return new Response(html, {
              status: 200,
              headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' },
            });
          }
          return new Response(shellRes.body, {
            status: 200,
            headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' },
          });
        }
      }
    }

    // Statik asset'ler ve 404 sayfası ASSETS binding'e delege edilir
    return env.ASSETS.fetch(request);
  },
};

let derivativeBaseCache:any=null,derivativeBaseAt=0,derivativeBasePending:Promise<any>|null=null;
async function derivativeBase(){
 if(derivativeBaseCache&&Date.now()-derivativeBaseAt<30000)return derivativeBaseCache;
 if(derivativeBasePending)return derivativeBasePending;
 derivativeBasePending=(async()=>{
  const [binanceRes,bybitRes,instruments,binanceInfo]=await Promise.all([
   loadBinanceFunding().then(result=>({status:'fulfilled',value:result.items,transport:result.transport}),reason=>({status:'rejected',reason})),
   fetchJson(BYBIT_LINEAR).then(value=>({status:'fulfilled',value}),reason=>({status:'rejected',reason})),
   loadInstruments().catch(()=>[]),fetchJson('https://fapi.binance.com/fapi/v1/fundingInfo').catch(()=>null)
  ]);
  const data={binanceRes,bybitRes,instruments,binanceInfo};derivativeBaseCache=data;derivativeBaseAt=Date.now();return data;
 })();
 try{return await derivativeBasePending}finally{derivativeBasePending=null;}
}

async function handleDerivatives(request, url, ctx) {
  const cache = (globalThis as any).caches?.default;
  const keyUrl=new URL(url);keyUrl.pathname='/__kriptonik-cache/derivatives-v3';
  const cacheKey=new Request(keyUrl.toString());
  const clientResponse=(response:Response)=>{const headers=new Headers(response.headers);headers.set('Cache-Control','no-store');headers.set('CDN-Cache-Control','no-store');return new Response(response.body,{status:response.status,headers})};
  const cached=cache?await cache.match(cacheKey):null;
  if(cached)return clientResponse(cached);

  let requested;
  try { requested = parseSymbolList(url.searchParams.get('symbols')); }
  catch { return Response.json({error:'Geçersiz sembol listesi'}, {status:400,headers:JSON_HEADERS}); }

  // 1) Tüm piyasa verilerini paralel çek (tek istek = tüm semboller)
  const {binanceRes,bybitRes,instruments,binanceInfo}=await derivativeBase();

  const binanceList = binanceRes.status === 'fulfilled' && Array.isArray(binanceRes.value) ? binanceRes.value : [];
  const bybitList =
    bybitRes.status === 'fulfilled' && bybitRes.value?.result?.list ? bybitRes.value.result.list : [];

  const binanceMap = new Map<string, any>(binanceList.map((i: any) => [i.symbol, i]));
  const bybitMap = new Map<string, any>(bybitList.map((i: any) => [i.symbol, i]));
  const binanceIntervals=new Map((Array.isArray(binanceInfo)?binanceInfo:[]).map((i:any)=>[i.symbol,positive(i.fundingIntervalHours)]));
  const intervals=new Map(instruments.map((i:any)=>[i.symbol,positive(i.fundingInterval) === null ? null : Number(i.fundingInterval)/60]));

  // Hedef sembol kümesi: istek varsa o, yoksa Bybit turnover'a göre top-150
  let target;
  if (requested) {
    target = requested;
  } else {
    target = [...(bybitList.length ? bybitList : binanceList)].filter((i) => i.symbol.endsWith('USDT'))
      .sort((a, b) => (parseFloat(b.turnover24h) || 0) - (parseFloat(a.turnover24h) || 0))
      .slice(0, 150)
      .map((i) => canonicalContractSymbol(i.symbol));
    target = [...new Set([...target, ...Object.keys(CONTRACT_ALIASES)])];
  }

  // Bound OKX calls: requested products (up to 3), otherwise top 20 USDT products.
  const okxFundingMap = new Map<string,any>();
  const okxTargets = requested ? requested.slice(0,3) : target.slice(0,20);
  const okxResults = await Promise.allSettled(okxTargets.map(async(sym)=>{
    const instId=sym.endsWith('USDT')?`${sym.slice(0,-4)}-USDT-SWAP`:null;if(!instId)return null;
    const data=await fetchJson(`${OKX_FUNDING}?instId=${encodeURIComponent(instId)}`);const row=data.data?.[0];if(!row)return null;
    const current=positive(row.fundingTime),next=positive(row.nextFundingTime);
    const hours=current&&next&&next>current?(next-current)/3600000:null;
    return [sym,{rate:numeric(row.fundingRate),intervalHours:hours,nextFundingTime:current}];
  }));
  for(const result of okxResults)if(result.status==='fulfilled'&&result.value)okxFundingMap.set(result.value[0] as string,result.value[1]);

  // 3) Birleştir
  const items = {};
  for (const symbol of target) {
    const b = contractRow(binanceMap, symbol) as any | undefined;
    const by = contractRow(bybitMap, symbol) as any | undefined;
    if (!b && !by) continue;

    const funding = {
      binance: b ? toNum(b.lastFundingRate) : null,
      bybit: by ? toNum(by.fundingRate) : null,
      okx: okxFundingMap.get(symbol)?.rate ?? null,
    };
    const nextFundingTime = b ? toNum(b.nextFundingTime) : null;

    const openInterestUsd = bybitOi(by);

    items[symbol] = {
      funding,
      openInterestUsd,
      binanceFundingIntervalHours: b && Array.isArray(binanceInfo) ? binanceIntervals.get(b.symbol) ?? 8 : null,
      okxNextFundingTime: okxFundingMap.get(symbol)?.nextFundingTime ?? null,
      okxFundingIntervalHours: okxFundingMap.get(symbol)?.intervalHours ?? null,
      bybitFundingIntervalHours: positive(by?.fundingIntervalHour) ?? intervals.get(by?.symbol) ?? null,
      providerSymbols: { binance: b?.symbol ?? null, bybit: by?.symbol ?? null },
      bybitNextFundingTime: by ? toNum(by.nextFundingTime) : null,
      binanceDataUpdatedAt: b ? positive(b.time) : null,
      binanceTransport: b ? (binanceRes as any).transport : null,
      binanceMarkPrice: b ? Number(b.markPrice)/contractMultiplier(symbol,b.symbol) : null,
      nextFundingTime,
    };
  }

  // Liquidation totals have their own observed-event endpoint. Avoid 20 extra
  // liquidation REST calls on every funding refresh.
  const liquidations=null;
  const liquidationSource='see-/api/likidasyon-durumu';

  const payload = {
    ok: binanceList.length > 0 || bybitList.length > 0,
    updatedAt: new Date().toISOString(),
    sources: {
      binance: binanceList.length ? 'live' : 'unavailable',
      binanceTransport: binanceList.length ? (binanceRes as any).transport : null,
      bybit: bybitList.length ? 'live' : 'unavailable',
      okx: okxFundingMap.size > 0 ? 'live' : 'unavailable',
    },
    count: Object.keys(items).length,
    items,
    liquidations,
    liquidationSource,
  };

  const response = new Response(JSON.stringify(payload), { headers: {...JSON_HEADERS,'Cache-Control':'public, max-age=30'} });
  if (payload.ok && cache) ctx.waitUntil(cache.put(cacheKey, response.clone()));
  return clientResponse(response);
}async function handlePerformance(env, url) {
  let symbols; try { symbols=parseSymbolList(url.searchParams.get('symbols') || 'BTCUSDT,ETHUSDT,SOLUSDT,XRPUSDT,BNBUSDT,DOGEUSDT,ADAUSDT,LINKUSDT,LTCUSDT,AVAXUSDT,TRXUSDT,DOTUSDT,BCHUSDT,NEARUSDT,APTUSDT,ARBUSDT,OPUSDT,SUIUSDT,TONUSDT,SHIBUSDT,UNIUSDT,XLMUSDT,HBARUSDT,FILUSDT,ATOMUSDT,ETCUSDT,INJUSDT,SEIUSDT,RUNEUSDT,AAVEUSDT,TIAUSDT,ICPUSDT,GRTUSDT,ALGOUSDT,VETUSDT,SANDUSDT,MANAUSDT,AXSUSDT,GALAUSDT,CRVUSDT,LDOUSDT,DYDXUSDT,WIFUSDT,JUPUSDT,STXUSDT,KASUSDT,PEPEUSDT,ORDIUSDT,FLOWUSDT',60); }
  catch { return Response.json({error:'Geçersiz sembol listesi'},{status:400,headers:JSON_HEADERS}); }
  try {
    const j=await fetchJson(BYBIT_LINEAR);const map=new Map<string, any>((j.result?.list||[]).map((r:any)=>[r.symbol,r]));
    const results=[];
    // Small batches avoid a burst of 60 simultaneous requests against one provider.
    for(let index=0;index<symbols.length;index+=6){
      const batch=await Promise.all(symbols.slice(index,index+6).map(async(symbol)=>{
        try { const ticker=contractRow(map,symbol);if(!ticker)return null;const rows=await loadKlines(symbol,'D',370);const multiple=contractMultiplier(symbol,ticker.symbol);const normalized={...ticker,lastPrice:Number(ticker.lastPrice)/multiple,prevPrice1h:positive(ticker.prevPrice1h)===null?null:Number(ticker.prevPrice1h)/multiple};
          return {symbol:symbol.replace('USDT',''),name:symbol.replace('USDT',''),providerSymbol:ticker.symbol,...performanceFromCandles(normalized,rows)};
        } catch {return null;}
      })); results.push(...batch.filter(Boolean));
    }
    if(!results.length)throw new Error('Performans verisi yok');
    return Response.json({source:'bybit-klines-live',updatedAt:new Date().toISOString(),basis:'1h ve 24h ticker referanslarıdır; 7g ve üzeri UTC günlük kapanışlarına göre yaklaşık getiridir.',items:results},{headers:{...JSON_HEADERS,'Cache-Control':'public, max-age=120'}});
  } catch {return Response.json({error:'Performans kaynağı erişilemiyor',items:[],source:'unavailable'},{status:502,headers:JSON_HEADERS});}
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
 try {
  const spot=await loadSpotTickers(TR_MAKAS_PAIRS.map(p=>p.global));const map=new Map(spot.items.map(r=>[r.symbol,r]));
  const j=await fetchJson('https://api.btcturk.com/api/v2/ticker');const local=new Map((j.data||[]).map((r:any)=>[r.pair,r]));
  const usdtTry=positive((local.get('USDTTRY') as any)?.last);if(!usdtTry)throw new Error('USDT/TRY yok');
  const items=TR_MAKAS_PAIRS.map(p=>{const global=map.get(p.global) as any;const price=positive(global?.lastPrice);const tr=positive((local.get(p.btcturk) as any)?.last);const implied=price===null?null:price*usdtTry;return{symbol:p.symbol,name:p.name,globalUsd:price,globalSource:global?.source??null,quoteCurrency:'USDT',btcturkTry:tr,impliedTry:implied,spreadPct:tr!==null&&implied!==null?(tr/implied-1)*100:null}});
  return Response.json({source:'spot+btcturk',quoteCurrency:'USDT',updatedAt:new Date().toISOString(),usdtTry,items},{headers:{...JSON_HEADERS,'Cache-Control':'public, max-age=60'}});
 }catch{return Response.json({source:'unavailable',error:'Borsa karşılaştırma kaynağı erişilemiyor',items:[]},{status:502,headers:JSON_HEADERS});}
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
      const r = await sourceFetch('https://api.alternative.me/fng/?limit=1', { headers: { Accept: 'application/json' } });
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
      const r = await sourceFetch('https://api.btcturk.com/api/v2/ticker?pairSymbol=USDTTRY', { headers: { Accept: 'application/json' } });
      const j: any = await r.json();
      const t = j?.data?.[0];
      if (t) { usdtTry = t.last; usdtPct = t.dailyPercent; }
    } catch { /* — */ }
    try {
      const r = await sourceFetch('https://open.er-api.com/v6/latest/USD', { headers: { Accept: 'application/json' } });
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
    const sym=(url.searchParams.get('symbol')||'BTCUSDT').toUpperCase();
    if(!isUsdtSymbol(sym))return new Response('Geçersiz sembol',{status:400,headers:EMBED_HEADERS()});
    const [bn,by,info]=await Promise.allSettled([loadBinanceFunding().then(r=>r.items),fetchJson(BYBIT_LINEAR),fetchJson('https://fapi.binance.com/fapi/v1/fundingInfo')]);
    const b=bn.status==='fulfilled'&&Array.isArray(bn.value)?contractRow(new Map(bn.value.map((r:any)=>[r.symbol,r])),sym):null;
    const y=by.status==='fulfilled'?contractRow(new Map((by.value.result?.list||[]).map((r:any)=>[r.symbol,r])),sym):null;
    const hoursB=b&&info.status==='fulfilled'&&Array.isArray(info.value)?positive(info.value.find((r:any)=>r.symbol===b.symbol)?.fundingIntervalHours)||8:null;
    const hoursY=positive(y?.fundingIntervalHour);
    const rateB=numeric(b?.lastFundingRate),rateY=numeric(y?.fundingRate);
    const pct=(n:number|null)=>n===null?'—':(n*100).toFixed(4)+'%';
    const apr=(n:number|null,h:number|null)=>n===null||h===null?'—':(n*24/h*365*100).toFixed(1)+'%';
    const body=`<div class="row"><span class="label">${sym} Fonlama</span></div><div class="row"><span class="label">Binance (${hoursB??'?'} saat)</span><span>${pct(rateB)}</span></div><div class="row"><span class="label">Bybit (${hoursY??'?'} saat)</span><span>${pct(rateY)}</span></div><div class="sub">Sabit oran varsayımıyla basit yıllık karşılık: ${apr(rateB,hoursB)} / ${apr(rateY,hoursY)}. Getiri garantisi değildir.</div>`;
    return new Response(embedPage(body,''),{headers:EMBED_HEADERS()});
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
  if (!env.CONTACT_ADMIN_SECRET || auth !== `Bearer ${env.CONTACT_ADMIN_SECRET}`) {
    return new Response(JSON.stringify({ error: 'unauthorized' }), { status: 401, headers: {...JSON_HEADERS,'Cache-Control':'private, no-store'} });
  }
  try {
    await ensureSchema(env);
    const rows = await env.LIQ_DB.prepare(
      'SELECT id, created_at, name, email, subject, message FROM contact_messages ORDER BY id DESC LIMIT 100'
    ).all();
    return new Response(JSON.stringify({ items: rows.results || [] }), { headers: {...JSON_HEADERS,'Cache-Control':'private, no-store'} });
  } catch {
    return new Response(JSON.stringify({ items: [] }), { status: 200, headers: {...JSON_HEADERS,'Cache-Control':'private, no-store'} });
  }
}

async function handleHourlyCloses(url: URL) {
  const symbol=(url.searchParams.get('symbol')||'BTCUSDT').toUpperCase();
  const raw=Number(url.searchParams.get('limit')||100);
  if(!isUsdtSymbol(symbol)||!Number.isInteger(raw)||raw<2||raw>1000)return Response.json({error:'Geçersiz mum isteği'},{status:400});
  try {
    let closes: number[],source: string;
    try {const rows=await fetchJson(`https://data-api.binance.vision/api/v3/klines?symbol=${symbol}&interval=1h&limit=${raw}`);if(!Array.isArray(rows))throw new Error('Mum şeması yok');closes=rows.map(r=>positive(r[4])).filter((v):v is number=>v!==null);if(closes.length<2)throw new Error('Yetersiz mum');source='binance-spot';}
    catch {const rows=await loadKlines(symbol,'60',raw,'spot');closes=rows.map(r=>r.close);source='bybit-spot';}
    return Response.json({ok:true,source,interval:'1h',symbol,closes,updatedAt:new Date().toISOString()},{headers:{...JSON_HEADERS,'Cache-Control':'public, max-age=60'}});
  }catch{return Response.json({error:'Saatlik mum verisi alınamadı',closes:[]},{status:502});}
}
async function handleFng() {
  try {const j=await fetchJson('https://api.alternative.me/fng/?limit=2');const items=(j.data||[]).map(r=>({value:numeric(r.value),classification:r.value_classification,dataUpdatedAt:positive(r.timestamp)!*1000})).filter(r=>r.value!==null&&r.value>=0&&r.value<=100&&Number.isFinite(r.dataUpdatedAt));if(!items.length)throw new Error('Endeks verisi yok');return Response.json({ok:true,source:'alternative.me',frequency:'daily',items,updatedAt:new Date().toISOString()},{headers:{...JSON_HEADERS,'Cache-Control':'public, max-age=900'}});}
  catch{return Response.json({error:'Duyarlılık kaynağı erişilemiyor',items:[]},{status:502});}
}
async function handleMempool(url: URL) {
  const kind=url.searchParams.get('kind')||'recent';if(!['recent','height'].includes(kind))return Response.json({error:'Geçersiz mempool isteği'},{status:400});
  for(const [host,source] of [['https://mempool.space','mempool.space'],['https://blockstream.info','blockstream.info']]){
    try {const response=await sourceFetch(host+'/api/'+(kind==='height'?'blocks/tip/height':'mempool/recent'));
      if(kind==='height'){const height=positive((await response.text()).trim());if(height===null||!Number.isInteger(height))throw new Error('Blok yüksekliği yok');return Response.json({ok:true,source,height,updatedAt:new Date().toISOString()},{headers:{...JSON_HEADERS,'Cache-Control':'public, max-age=120'}});}
      const list=await response.json();if(!Array.isArray(list))throw new Error('İşlem dizisi yok');const items=list.filter(r=>/^[0-9a-f]{64}$/.test(r.txid)&&numeric(r.value)!>=0);return Response.json({ok:true,source,items,updatedAt:new Date().toISOString(),coverage:'Son mempool işlemlerinin toplam çıktı tutarı; net ekonomik transfer veya kimlik belirlemesi değildir.'},{headers:{...JSON_HEADERS,'Cache-Control':'public, max-age=15'}});
    }catch{/* independent Esplora fallback */}
  }
  return Response.json({error:'Bitcoin ağ kaynakları erişilemiyor',items:[]},{status:502});
}
async function loadKurPayload() {
  const out: any={source:'',updatedAt:new Date().toISOString(),quotes:{}};
  const sources=new Set<string>();
  const quote=(field:string,value:unknown,source:string,at:unknown,frequency:string,extra:any={})=>{
    const price=positive(value);if(price===null)return false;
    out[field]=price;sources.add(source);out.quotes[field]={source,dataUpdatedAt:at||null,frequency,...extra};return true;
  };
  const ticker=async(pair:string)=>{
    try {const j=await fetchJson('https://api.btcturk.com/api/v2/ticker?pairSymbol='+pair);const t=j.data?.find(r=>r.pair===pair);if(positive(t?.last)!==null)return{last:Number(t.last),change:numeric(t.dailyPercent),source:'btcturk',at:numeric(t.timestamp)};}catch{}
    try {const j=await fetchJson('https://api.bybit.tr/v5/market/tickers?category=spot&symbol='+pair);const t=j.result?.list?.[0];if(positive(t?.lastPrice)!==null)return{last:Number(t.lastPrice),change:numeric(t.price24hPcnt)===null?null:Number(t.price24hPcnt)*100,source:'bybit-tr',at:numeric(j.time)};}catch{}
    return null;
  };
  await Promise.all([
    ...[['USDTTRY','usdtTry'],['BTCTRY','btcTry'],['ETHTRY','ethTry']].map(async([pair,field])=>{const t=await ticker(pair);out[field]=null;out[field+'ChangePct']=null;if(t){quote(field,t.last,t.source,t.at,'exchange-ticker');out[field+'ChangePct']=t.change;}}),
    (async()=>{out.usdTry=null;try{const j=await fetchJson('https://open.er-api.com/v6/latest/USD');if(quote('usdTry',j.rates?.TRY,'er-api',positive(j.time_last_update_unix)!*1000,'daily-reference'))return;}catch{}try{const j=await fetchJson('https://api.frankfurter.dev/v2/rate/usd/try');quote('usdTry',j.rate,'frankfurter-v2',j.date,'daily-reference');}catch{}})(),
    (async()=>{out.tcmbUsdTry=null;try{const response=await sourceFetch('https://www.tcmb.gov.tr/kurlar/today.xml');const xml=await response.text();const usd=xml.match(/<Currency[^>]*Kod="USD"[\s\S]*?<\/Currency>/)?.[0]||'';const buy=positive(usd.match(/<ForexBuying>([\d.]+)/)?.[1]);const sell=positive(usd.match(/<ForexSelling>([\d.]+)/)?.[1]);if(buy&&sell)quote('tcmbUsdTry',(buy+sell)/2,'tcmb',xml.match(/Date="([^"]+)/)?.[1],'daily-reference',{buy,sell});}catch{}})(),
    (async()=>{out.usdTryYahoo=null;try{const j=await marketJson('https://query1.finance.yahoo.com/v8/finance/chart/TRY=X?interval=1m&range=1d',{headers:{'User-Agent':'Kriptonik/1.0'}});const meta=j.chart?.result?.[0]?.meta;quote('usdTryYahoo',meta?.regularMarketPrice,'yahoo',positive(meta?.regularMarketTime)!*1000,'indicative-quote');}catch{}})(),
    (async()=>{out.bybitTrUsdtTry=null;try{const j=await fetchJson('https://api.bybit.tr/v5/market/tickers?category=spot&symbol=USDTTRY');const t=j.result?.list?.[0];quote('bybitTrUsdtTry',t?.lastPrice,'bybit-tr',j.time,'exchange-ticker');out.bybitTrUsdtChangePct=numeric(t?.price24hPcnt)===null?null:Number(t.price24hPcnt)*100;}catch{}})(),
    (async()=>{out.binanceTrUsdtTry=null;try{const j=await fetchJson('https://api.binance.me/api/v3/ticker/price?symbol=USDTTRY');const row=j.data||j;if(row.symbol==='USDTTRY')quote('binanceTrUsdtTry',row.price,'binance-tr',j.timestamp||null,'exchange-ticker');}catch{}})(),
    (async()=>{out.okxTrUsdtTry=null;try{const j=await fetchJson('https://tr.okx.com/api/v5/market/ticker?instId=USDT-TRY');quote('okxTrUsdtTry',j.data?.[0]?.last,'okx-tr',j.data?.[0]?.ts,'exchange-ticker');}catch{}})(),
    (async()=>{out.paribuUsdtTry=null;try{const j=await fetchJson('https://api.paribu.com/market/ticker?market=usdt_tl');const row=(Array.isArray(j)?j:j.result||[]).find(r=>r.market==='usdt_tl');quote('paribuUsdtTry',row?.last,'paribu',null,'exchange-ticker');}catch{}})(),
  ]);
  out.usdtPremiumPct=out.usdtTry&&out.usdTry?(out.usdtTry/out.usdTry-1)*100:null;
  out.source=[...sources].join('+')||'unavailable';if(!sources.size)throw new Error('Kur kaynakları erişilemiyor');return out;
}
