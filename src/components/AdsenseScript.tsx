'use client';

import { useEffect } from 'react';

/** AdSense can insert siblings in head: load only after React has hydrated it. */
export default function AdsenseScript({ client }: { client: string }) {
  useEffect(() => {
    if (!client) return;
    let timer: ReturnType<typeof setTimeout>;
    // Head and streamed metadata can hydrate after this component's effect.
    // Let the document finish loading and painting before AdSense mutates head.
    const schedule = () => {
      timer = setTimeout(() => {
        if (document.getElementById('kriptonik-adsense') || document.querySelector('script[src*="pagead2.googlesyndication.com"]')) return;
        const script = document.createElement('script');
        script.id = 'kriptonik-adsense';
        script.async = true;
        script.crossOrigin = 'anonymous';
        script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(client)}`;
        document.head.appendChild(script);
      }, 1500);
    };
    if (document.readyState === 'complete') schedule();
    else window.addEventListener('load', schedule, { once: true });
    return () => { window.removeEventListener('load', schedule); clearTimeout(timer); };
  }, [client]);
  return null;
}
