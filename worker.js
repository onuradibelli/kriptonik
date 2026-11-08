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
    scope: 'repo',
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
  if (!env.CMS_GITHUB_SECRET) {
    return new Response('CMS_GITHUB_SECRET tanımlı değil.', { status: 500 });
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

    if (url.pathname === '/api/cms/login' || url.pathname === '/api/cms/auth') return handleCmsAuth(env);
    if (url.pathname === '/api/cms/callback') return handleCmsCallback(request, env);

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
