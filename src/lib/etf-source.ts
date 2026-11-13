import { etfRows, sourceFetch } from './market-sources.ts';
import { ETF_API_SYMBOLS } from './etf-data.ts';
import type { EtfReport } from './etf-data.ts';

const TTL = 10 * 60 * 1000;
type Bundle = { updatedAt: string; expiresAt: number; reports: EtfReport[] };
const memory = new Map<string, { until: number; data: Bundle }>();
const pending = new Map<string, Promise<Bundle>>();
// Prefer the encrypted binding. The legacy name may be an existing plain-text
// Cloudflare variable and cannot be converted in-place by the secrets API.
export function sosoApiKey(env: any): string | undefined { return env.SOSO_ETF_API_KEY || env.SOSO_API_KEY; }

// D1 coordinates all Worker locations: a visitor refresh cannot trigger ten
// new paid/quota-limited calls. Cache identifiers contain a digest, never a key.
export async function loadEtfReports(env: any, country = 'US'): Promise<Bundle> {
  const apiKey = sosoApiKey(env);
  if (!apiKey) throw new Error('SOSO_ETF_API_KEY tanımlı değil');
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(apiKey));
  const id = 'v1:' + country + ':' + Array.from(new Uint8Array(digest)).map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 24);
  const cached = memory.get(id);
  if (cached && cached.until > Date.now()) return cached.data;
  if (pending.has(id)) return pending.get(id)!;
  const job = (async () => {
    const db = env.LIQ_DB;
    await db.prepare('CREATE TABLE IF NOT EXISTS etf_api_cache (id TEXT PRIMARY KEY, payload TEXT, fetched_at INTEGER NOT NULL DEFAULT 0, lease_until INTEGER NOT NULL DEFAULT 0)').run();
    const now = Date.now();
    const row = await db.prepare('SELECT payload,fetched_at FROM etf_api_cache WHERE id=?').bind(id).first();
    if (row?.payload && now - Number(row.fetched_at) < TTL) {
      const data = JSON.parse(row.payload);
      if (Number(data.expiresAt) > now) {
        memory.set(id, { until: Number(data.expiresAt), data });
        return data;
      }
    }
    await db.prepare('INSERT INTO etf_api_cache (id) VALUES (?) ON CONFLICT(id) DO NOTHING').bind(id).run();
    const lock = await db.prepare('UPDATE etf_api_cache SET lease_until=? WHERE id=? AND lease_until<=?').bind(now + 60000, id, now).run();
    if (!lock.meta?.changes) throw new Error('ETF raporu yenileniyor; kısa süre sonra tekrar deneyin');
    const symbols = country === 'US' ? ETF_API_SYMBOLS : ['BTC', 'ETH', 'SOL'];
    const reports = await Promise.all(symbols.map(async symbol => {
      try {
        const url = new URL('https://openapi.sosovalue.com/openapi/v1/etfs/summary-history');
        url.search = new URLSearchParams({ symbol, country_code: country, limit: '30' }).toString();
        // Do not use credential-blind Cloudflare fetch caching on this request.
        const response = await sourceFetch(url.toString(), { headers: { 'x-soso-api-key': apiKey, Accept: 'application/json' }, signal: AbortSignal.timeout(10000) });
        const items = etfRows(await response.json());
        return { symbol, items, unavailable: !items.length };
      } catch { return { symbol, items: [], unavailable: true }; }
    }));
    const fetchedAt = Date.now();
    // Retry partial coverage after one minute, rather than freezing a brief
    // provider error for ten minutes. The global lease still bounds requests.
    const expiresAt = fetchedAt + (reports.every(r => r.items.length) ? TTL : 60000);
    const data = { updatedAt: new Date(fetchedAt).toISOString(), expiresAt, reports };
    if (!reports.some(r => r.items.length)) {
      // Hold the one-minute lease on failure, preventing an outage retry storm.
      throw new Error('SoSoValue API raporu alınamadı');
    }
    // Keep the lease for a minute even on partial data: <= 13 upstream calls
    // per refresh across US/HK, within the documented 20/minute/key allowance.
    await db.prepare('UPDATE etf_api_cache SET payload=?,fetched_at=? WHERE id=?').bind(JSON.stringify(data), fetchedAt, id).run();
    memory.set(id, { until: expiresAt, data });
    if (memory.size > 8) memory.delete(memory.keys().next().value!);
    return data;
  })();
  pending.set(id, job);
  try { return await job; } finally { pending.delete(id); }
}
