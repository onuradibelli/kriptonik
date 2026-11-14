'use client';

import React, { useEffect, useRef, useState } from 'react';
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
  const container = useRef<HTMLSpanElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = container.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') { setVisible(true); return; }
    const observer = new IntersectionObserver((entries) => {
      if (entries.some(entry => entry.isIntersecting)) { setVisible(true); observer.disconnect(); }
    }, { rootMargin: '200px' });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const { closes } = useKlines(visible ? symbol : undefined, 100);
  const recent = closes ? closes.slice(-24) : undefined;

  return (
    <span ref={container} style={{ display: 'inline-block', width, height }}>
    <Sparkline
      change24h={change24h}
      width={width}
      height={height}
      data={recent}
      className={className}
    />
    </span>
  );
}
