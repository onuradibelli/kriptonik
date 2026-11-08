'use client';

import React from 'react';
import Sparkline from './Sparkline';
import { useKlines } from '../lib/useKlines';

interface KlinesSparklineProps {
  symbol?: string;
  change24h: number;
  width?: number;
  height?: number;
  className?: string;
}

/**
 * Sparkline backed by real Binance hourly klines (last 24 closes).
 * Renders a neutral skeleton while loading and nothing meaningful is faked —
 * if data is unavailable the line simply does not appear.
 */
export default function KlinesSparkline({
  symbol,
  change24h,
  width = 96,
  height = 32,
  className = ''
}: KlinesSparklineProps) {
  const { closes } = useKlines(symbol, 100);
  const recent = closes ? closes.slice(-24) : undefined;

  return (
    <Sparkline
      change24h={change24h}
      width={width}
      height={height}
      data={recent}
      className={className}
    />
  );
}