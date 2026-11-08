/**
 * Kriptonik Canlı Türev Veri Worker
 * ----------------------------------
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
const CACHE_TTL = 120;

const JSON_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Access-Control-Allow-Origin': '*',
  'Cache-Control': `public, max-age=${CACHE_TTL}`,
};

async function fetchJson(url) {
  const res = await fetch(url, {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(8000),
    cf: { cacheTtl: 60, cacheEverything: true },
  });
  if (!res.ok) throw new Error(`${url} -> HTTP ${res.status}`);
  return res.json();
}

function toNum(v) {
  const n = parseFloat(v);
  return Number.isFinite(n) ? n : null;
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    if (url.pathname === '/api/derivatives') {
      return handleDerivatives(request, url, ctx);
    }

    if (url.pathname === '/api/health') {
      return new Response(JSON.stringify({ ok: true, ts: Date.now() }), { headers: JSON_HEADERS });
    }

    // Statik asset'ler ve 404 sayfası ASSETS binding'e delege edilir
    return env.ASSETS.fetch(request);
  },
};

async function handleDerivatives(request, url, ctx) {
  const cache = caches.default;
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

  const binanceMap = new Map(binanceList.map((i) => [i.symbol, i]));
  const bybitMap = new Map(bybitList.map((i) => [i.symbol, i]));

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
    const b = binanceMap.get(symbol);
    const by = bybitMap.get(symbol);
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
  };

  const response = new Response(JSON.stringify(payload), { headers: JSON_HEADERS });
  ctx.waitUntil(cache.put(cacheKey, response.clone()));
  return response;
}
