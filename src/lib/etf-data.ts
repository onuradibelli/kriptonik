// Coverage checked against the official API enum and public dashboard, 2026-11-13.
// Dashboard coverage is wider than the authenticated v1 API. Never invent flows.
export const ETF_ASSETS = [
  ['BTC', 'Bitcoin'], ['ETH', 'Ethereum'], ['XRP', 'XRP'], ['SOL', 'Solana'],
  ['ZEC', 'Zcash'], ['HYPE', 'Hyperliquid'], ['LINK', 'Chainlink'], ['BNB', 'BNB'],
  ['HBAR', 'Hedera'], ['NEAR', 'NEAR Protocol'], ['TRX', 'TRON'],
  ['AVAX', 'Avalanche'], ['LTC', 'Litecoin'], ['DOGE', 'Dogecoin'], ['DOT', 'Polkadot'],
] as const;
export const ETF_API_SYMBOLS = ['BTC', 'ETH', 'XRP', 'SOL', 'LTC', 'HBAR', 'DOGE', 'LINK', 'AVAX', 'DOT'];
export const ETF_NAMES: Record<string, string> = Object.fromEntries(ETF_ASSETS);
export const etfSourceUrl = (symbol: string) => `https://sosovalue.com/assets/etf/us-${symbol.toLowerCase()}-spot`;
export type EtfRow = { date: string; netInflowUsd: number | null; valueTradedUsd: number | null; netAssetsUsd: number | null; cumNetInflowUsd: number | null };
export type EtfReport = { symbol: string; items: EtfRow[]; unavailable?: boolean };
export function completeSum(values: (number | null | undefined)[]): number | null {
  return values.length && values.every(v => typeof v === 'number' && Number.isFinite(v)) ? values.reduce<number>((sum, v) => sum + v!, 0) : null;
}
export function etfWindow(rows: EtfRow[], date: string, minimumStart?: string) {
  const cutoff = new Date(Date.parse(date + 'T00:00:00Z') - 29 * 86400000).toISOString().slice(0, 10);
  // v1 only supplies the last month relative to TODAY. A delayed latest report
  // therefore may not have a full trailing 30-day history. Expose actual dates.
  const earliest = rows.map(r => r.date).sort()[0] ?? date;
  const start = [cutoff, earliest, minimumStart ?? cutoff].sort().at(-1)!;
  const selected = rows.filter(r => r.date >= start && r.date <= date);
  return { start, end: date, observations: selected.length, netInflow: completeSum(selected.map(r => r.netInflowUsd)) };
}
export function buildEtfOverview(reports: EtfReport[]) {
  const bySymbol = new Map(reports.map(r => [r.symbol, r]));
  const items = ETF_ASSETS.map(([symbol, name]) => {
    const report = bySymbol.get(symbol), latest = report?.items[0];
    const supported = ETF_API_SYMBOLS.includes(symbol);
    const window = latest ? etfWindow(report!.items, latest.date) : null;
    return { symbol, name, sourceUrl: etfSourceUrl(symbol), supported, etfCount: null,
      status: !supported ? 'unsupported' : !latest ? 'unavailable' : latest.netInflowUsd === null ? 'pending' : 'reported',
      date: latest?.date ?? null, netInflow1d: latest?.netInflowUsd ?? null,
      netInflow30d: window?.netInflow ?? null, windowStart: window?.start ?? null,
      cumNetInflowUsd: latest?.cumNetInflowUsd ?? null, netAssetsUsd: latest?.netAssetsUsd ?? null,
      valueTradedUsd: latest?.valueTradedUsd ?? null, observations: window?.observations ?? 0 };
  });
  // Aggregate only a date actually present for EVERY supported asset. A newer
  // XRP report must never be added to yesterday's BTC as a single daily total.
  const complete = ETF_API_SYMBOLS.map(s => bySymbol.get(s));
  const dates = complete[0]?.items.filter(r => r.netInflowUsd !== null).map(r => r.date) ?? [];
  const date = dates.find(d => complete.every(r => r?.items.some(row => row.date === d && row.netInflowUsd !== null))) ?? null;
  const rows = date ? complete.map(r => r!.items.find(row => row.date === date)!) : [];
  const windowStart = date ? complete.map(r => etfWindow(r!.items, date).start).sort().at(-1)! : null;
  const breakdown = date ? rows.map((r,index) => ({symbol:ETF_API_SYMBOLS[index],date,netInflowUsd:r.netInflowUsd})) : [];
  const summary = { date, windowStart, assetCount: rows.length, scope: 'supported-api-assets', breakdown,
    netInflow1d: completeSum(rows.map(r => r.netInflowUsd)),
    netAssetsUsd: completeSum(rows.map(r => r.netAssetsUsd)),
    cumNetInflowUsd: completeSum(rows.map(r => r.cumNetInflowUsd)),
    netInflow30d: date ? completeSum(complete.map(r => etfWindow(r!.items, date, windowStart!).netInflow)) : null };
  return { items, summary, coverage: { listed: ETF_ASSETS.length, apiSupported: ETF_API_SYMBOLS.length,
    available: items.filter(i => i.supported && i.date).length,
    unsupported: items.filter(i => !i.supported).map(i => i.symbol),
    unavailable: items.filter(i => i.supported && !i.date).map(i => i.symbol) } };
}
