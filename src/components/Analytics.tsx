'use client';

import React, { useEffect } from 'react';
import { CF_BEACON_TOKEN } from '../lib/analytics';

/**
 * Cloudflare Web Analytics beacon — yalnızca token tanımlıysa yüklenir.
 * Script async ve defer'dır; render'ı engellemez.
 */
export default function Analytics() {
  useEffect(() => {
    if (!CF_BEACON_TOKEN) return;
    if (document.querySelector('script[data-cf-beacon]')) return;

    const script = document.createElement('script');
    script.src = 'https://static.cloudflareinsights.com/beacon.min.js';
    script.dataset.cfBeacon = CF_BEACON_TOKEN;
    script.defer = true;
    document.body.appendChild(script);
  }, []);

  return null;
}