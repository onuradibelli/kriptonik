'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Cookie } from 'lucide-react';
import { GA_MEASUREMENT_ID } from '../lib/analytics';

const CONSENT_KEY = 'kriptonik-consent';

type Consent = 'granted' | 'denied' | null;

function loadConsent(): Consent {
  if (typeof window === 'undefined') return null;
  try {
    const v = window.localStorage.getItem(CONSENT_KEY);
    return v === 'granted' || v === 'denied' ? v : null;
  } catch {
    return null;
  }
}

/** GA4'ü yalnızca onay verilmişse yükler. */
function injectGa() {
  if (!GA_MEASUREMENT_ID || document.querySelector('script[data-ga]')) return;

  // Consent-mode: analytics_storage granted
  const w = window as unknown as { dataLayer?: unknown[]; gtag?: (...a: unknown[]) => void };
  w.dataLayer = w.dataLayer || [];
  w.gtag = function gtag(...args: unknown[]) {
    w.dataLayer!.push(args);
  };
  w.gtag('consent', 'default', { analytics_storage: 'granted', ad_storage: 'denied' });
  w.gtag('js', new Date());
  w.gtag('config', GA_MEASUREMENT_ID, { anonymize_ip: true });

  const script = document.createElement('script');
  script.src = GA_MEASUREMENT_ID.startsWith('GTM-')
    ? `https://www.googletagmanager.com/gtm.js?id=${GA_MEASUREMENT_ID}`
    : `https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`;
  script.async = true;
  script.dataset.ga = 'true';
  document.head.appendChild(script);
}

export default function ConsentBanner() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const consent = loadConsent();
    if (consent === 'granted') injectGa();
    else if (consent === null) setShow(true);
  }, []);

  const decide = (value: Exclude<Consent, null>) => {
    try {
      window.localStorage.setItem(CONSENT_KEY, value);
    } catch {
      // localStorage kapalı olabilir
    }
    setShow(false);
    if (value === 'granted') injectGa();
  };

  if (!show) return null;

  return (
    <div
      role="dialog"
      aria-label="Çerez onayı"
      className="fixed bottom-16 md:bottom-4 left-3 right-3 sm:left-auto sm:right-4 sm:max-w-md z-[80] rounded-2xl border border-[var(--border)] bg-[var(--card)] backdrop-blur-xl shadow-2xl p-4 space-y-3"
    >
      <div className="flex items-start gap-2.5">
        <Cookie className="h-4 w-4 text-[#2962FF] mt-0.5 shrink-0" />
        <div className="space-y-1.5">
          <p className="text-xs font-bold text-[var(--foreground)]">Çerez Tercihinizi Seçin</p>
          <p className="text-[11px] leading-relaxed text-[var(--card-muted)]">
            Sitemiz temel işleyiş için çerez zorunlu tutmaz. Trafik ölçümü için (Google Analytics) izninizle çerez
            kullanırız; reddederseniz ölçüm yüklenmez. Ayrıntılar:{' '}
            <Link href="/cerez-politikasi/" className="text-[#2962FF] underline">
              Çerez Politikası
            </Link>
          </p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <button
          onClick={() => decide('granted')}
          className="flex-1 py-2 rounded-xl bg-[#2962FF] text-white text-xs font-bold hover:bg-[#1e4fd6] transition-colors cursor-pointer"
        >
          Kabul Et
        </button>
        <button
          onClick={() => decide('denied')}
          className="flex-1 py-2 rounded-xl border border-[var(--border)] text-[var(--card-muted)] text-xs font-bold hover:text-[var(--foreground)] transition-colors cursor-pointer"
        >
          Reddet
        </button>
      </div>
    </div>
  );
}