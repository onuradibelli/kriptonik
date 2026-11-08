'use client';

import React, { useEffect, useRef } from 'react';
import { ADS_CLIENT } from '../lib/ads';

interface AdSlotProps {
  slotId?: string;
  /** Bileşenin minimum yüksekliği — CLS (yerleşim kayması) önlemek için */
  minHeight?: number;
  label?: string;
  className?: string;
}

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

/**
 * AdSense hazır reklam slotu.
 * - ADS_CLIENT veya slotId boşken hiçbir şey render ETMEZ.
 * - AdSense onayı gelip ID girilince otomatik aktifleşir.
 * - data-ad-client + data-ad-slot ile resmi <ins> etiketi kullanır.
 */
export default function AdSlot({ slotId, minHeight = 120, label = 'Reklam', className = '' }: AdSlotProps) {
  const ref = useRef<HTMLDivElement>(null);
  const pushed = useRef(false);

  useEffect(() => {
    if (!ADS_CLIENT || !slotId || pushed.current) return;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
      pushed.current = true;
    } catch {
      // AdSense script henüz yüklenmediyse sessizce geç
    }
  }, [slotId]);

  if (!ADS_CLIENT || !slotId) return null;

  return (
    <div ref={ref} className={`overflow-hidden ${className}`} style={{ minHeight }} aria-label={label}>
      <ins
        className="adsbygoogle block"
        style={{ display: 'block', minHeight }}
        data-ad-client={ADS_CLIENT}
        data-ad-slot={slotId}
        data-full-width-responsive="true"
      />
    </div>
  );
}