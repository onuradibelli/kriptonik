export const FUNDING_VENUES = ['binance', 'bybit', 'okx'] as const;
export type FundingVenue = typeof FUNDING_VENUES[number];
export const VENUE_NAMES: Record<FundingVenue, string> = { binance: 'Binance', bybit: 'Bybit', okx: 'OKX' };
export interface FundingInput {
  funding: Record<FundingVenue, number | null>;
  binanceFundingIntervalHours?: number | null;
  bybitFundingIntervalHours?: number | null;
  okxFundingIntervalHours?: number | null;
}
export function normalizeFunding(rate: number | null | undefined, hours: number | null | undefined, targetHours = 8): number | null {
  return typeof rate === 'number' && Number.isFinite(rate) && typeof hours === 'number' && Number.isFinite(hours) && hours > 0 && Number.isFinite(targetHours) && targetHours > 0 ? rate * targetHours / hours : null;
}
export function annualizeFunding(rate: number | null | undefined, hours: number | null | undefined): number | null {
  const daily = normalizeFunding(rate, hours, 24);
  return daily === null ? null : daily * 365 * 100;
}
export function fundingComparison(item: FundingInput | undefined, hours = 8) {
  const quotes = FUNDING_VENUES.map(venue => ({ venue, name: VENUE_NAMES[venue], raw: item?.funding[venue] ?? null, hours: item?.[`${venue}FundingIntervalHours`] ?? null, rate: normalizeFunding(item?.funding[venue], item?.[`${venue}FundingIntervalHours`], hours) }));
  const valid = quotes.filter((q): q is typeof q & {rate:number} => q.rate !== null).sort((a,b) => a.rate - b.rate);
  const pair = valid.length >= 2 ? {long:valid[0], short:valid[valid.length-1], spread:valid[valid.length-1].rate-valid[0].rate} : null;
  return { quotes, pair, apr:pair ? pair.spread * (24 / hours) * 365 * 100 / 2 : null };
}
