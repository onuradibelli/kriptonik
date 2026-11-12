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

/** Onay verildiğinde Consent Mode v2 çerezlerini açar (gtag zaten head'de yüklüdür). */
function grantConsent() {
  (window as any)['ga-disable-'+GA_MEASUREMENT_ID]=false;
  if (!document.getElementById('kriptonik-ga') && GA_MEASUREMENT_ID) {const s=document.createElement('script');s.id='kriptonik-ga';s.async=true;s.src='https://www.googletagmanager.com/gtag/js?id='+GA_MEASUREMENT_ID;document.head.appendChild(s);}
  const w = window as unknown as { dataLayer?: unknown[]; gtag?: (...a: unknown[]) => void };
  if (!w.gtag) {
    w.dataLayer = w.dataLayer || [];
    w.gtag = function gtag(...args: unknown[]) {
      w.dataLayer!.push(args);
    };
  }
  w.gtag('consent', 'update', {
    analytics_storage: 'granted',
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
  });
  if (GA_MEASUREMENT_ID && !GA_MEASUREMENT_ID.startsWith('GTM-')) {
    w.gtag('config', GA_MEASUREMENT_ID, { anonymize_ip: true });
  }
}

export default function ConsentBanner() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const consent = loadConsent();
    if (consent === 'granted') grantConsent();
    else if (consent === null) setShow(true);
    const reopen=()=>setShow(true);window.addEventListener('kriptonik-consent-open',reopen);return()=>window.removeEventListener('kriptonik-consent-open',reopen);
  }, []);

  const decide = (value: Exclude<Consent, null>) => {
    try {
      window.localStorage.setItem(CONSENT_KEY, value);
    } catch {
      // localStorage kapalı olabilir
    }
    setShow(false);
    if (value === 'granted') grantConsent();
    else { (window as any).gtag?.('consent','update',{analytics_storage:'denied'}); (window as any)['ga-disable-'+GA_MEASUREMENT_ID]=true; document.cookie.split(';').forEach(c=>{const key=c.split('=')[0].trim();if(key.startsWith('_ga')){document.cookie=key+'=; Max-Age=0; path=/';document.cookie=key+'=; Max-Age=0; path=/; domain=.'+location.hostname;}}); }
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