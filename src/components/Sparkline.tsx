'use client';

import React, { useId } from 'react';

interface SparklineProps {
  change24h: number;
  width?: number;
  height?: number;
  data?: number[];
  className?: string;
}

export default function Sparkline({
  change24h,
  width = 96,
  height = 32,
  data,
  className = ''
}: SparklineProps) {
  const rawId = useId();

  // Data integrity: never draw synthetic/fake shapes. Without real closes, show a neutral skeleton.
  if (!data || data.length < 2) {
    return (
      <div
        style={{ width: `${width}px`, height: `${height}px` }}
        className={`rounded-md bg-[var(--card-subtle)] animate-pulse ${className}`}
        aria-hidden="true"
      />
    );
  }

  const isPositive = change24h >= 0;
  const strokeColor = isPositive ? 'var(--bull)' : 'var(--bear)';
  const fillGradientId = `grad-${isPositive ? 'bull' : 'bear'}-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;

  const points = data;

  const min = Math.min(...points);
  const max = Math.max(...points);
  const range = max - min || 1;

  const padding = 2;
  const effectiveHeight = height - padding * 2;
  const stepX = (width - padding * 2) / (points.length - 1);

  const coords = points.map((val, idx) => {
    const x = padding + idx * stepX;
    const y = padding + effectiveHeight - ((val - min) / range) * effectiveHeight;
    return { x, y };
  });

  const pathD = coords.reduce((acc, curr, idx) => {
    if (idx === 0) return `M ${curr.x} ${curr.y}`;
    // Simple smooth bezier interpolation
    const prev = coords[idx - 1];
    const cpX1 = prev.x + (curr.x - prev.x) / 2;
    const cpY1 = prev.y;
    const cpX2 = prev.x + (curr.x - prev.x) / 2;
    const cpY2 = curr.y;
    return `${acc} C ${cpX1} ${cpY1}, ${cpX2} ${cpY2}, ${curr.x} ${curr.y}`;
  }, '');

  const areaD = `${pathD} L ${coords[coords.length - 1].x} ${height} L ${coords[0].x} ${height} Z`;

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className={`overflow-visible ${className}`}
    >
      <defs>
        <linearGradient id={fillGradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={strokeColor} stopOpacity="0.25" />
          <stop offset="100%" stopColor={strokeColor} stopOpacity="0.0" />
        </linearGradient>
      </defs>

      {/* Area fill */}
      <path d={areaD} fill={`url(#${fillGradientId})`} />

      {/* Line */}
      <path
        d={pathD}
        fill="none"
        stroke={strokeColor}
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Pulsing end dot */}
      <circle
        cx={coords[coords.length - 1].x}
        cy={coords[coords.length - 1].y}
        r="2.5"
        fill={strokeColor}
      />
    </svg>
  );
}

