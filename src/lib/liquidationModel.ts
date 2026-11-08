import { CoinData } from './types';

export interface LiquidationSummary {
  totalLiqUsd: number;
  totalLongUsd: number;
  totalShortUsd: number;
  longPct: number;
  shortPct: number;
  dominantSide: string;
}

/** Stablecoins are not liquidated like leveraged positions; exclude them from the model. */
export const STABLECOIN_SYMBOLS = new Set([
  'USDT', 'USDC', 'BUSD', 'DAI', 'FDUSD', 'USDE', 'TUSD', 'USDP', 'PYUSD', 'USD1', 'USDS', 'USDY', 'USAT', 'STABLE',
]);

export function isStablecoin(coin: CoinData): boolean {
  return STABLECOIN_SYMBOLS.has(coin.symbol.toUpperCase()) || (coin.category || '').includes('Stabilcoin');
}

export interface CoinLiquidationEstimate {
  estLiqUsd: number;
  longPct: number;
  shortPct: number;
}

/**
 * Single shared per-coin liquidation estimate so every surface (heatmap tiles,
 * summary chips, homepage card) shows THE SAME number for the same coin.
 */
export function estimateCoinLiquidation(coin: CoinData, timeframeMult: number = 1.0): CoinLiquidationEstimate {
  const baseVol = Math.max(500000, coin.volume24hUsd || 1000000);
  const volatilityFactor = Math.min(0.04, 0.008 + Math.abs(coin.change24h) * 0.002);
  const estLiqUsd = Math.round(baseVol * volatilityFactor) * timeframeMult;

  const isPositive = coin.change24h >= 0;
  const longPct = isPositive
    ? Math.min(85, 55 + Math.abs(coin.change24h) * 2.5)
    : Math.max(15, 45 - Math.abs(coin.change24h) * 2.5);

  return { estLiqUsd, longPct, shortPct: 100 - longPct };
}

/**
 * Derives dynamic liquidation estimates from real 24h trading volume and price volatility.
 * Strictly uses active, non-stablecoin coins in COINS_DATA - NO synthetic stocks or copied third-party constants.
 */
export function getLiquidationSummary(coins: CoinData[], timeframeMult: number = 1.0): LiquidationSummary {
  const topCoins = coins.filter((c) => !isStablecoin(c)).slice(0, 20);
  let totalLiqUsd = 0;
  let totalLongUsd = 0;

  topCoins.forEach((c) => {
    const est = estimateCoinLiquidation(c, timeframeMult);
    totalLiqUsd += est.estLiqUsd;
    totalLongUsd += est.estLiqUsd * (est.longPct / 100);
  });

  const totalShortUsd = Math.max(0, totalLiqUsd - totalLongUsd);
  const longPct = totalLiqUsd > 0 ? (totalLongUsd / totalLiqUsd) * 100 : 50;
  const shortPct = 100 - longPct;
  const dominantSide = longPct >= 50 ? 'Uzun (Long) Ağırlıklı' : 'Kısa (Short) Ağırlıklı';

  return {
    totalLiqUsd,
    totalLongUsd,
    totalShortUsd,
    longPct,
    shortPct,
    dominantSide
  };
}