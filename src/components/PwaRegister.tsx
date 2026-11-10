'use client';

import { useEffect } from 'react';

/** P3-9: Servis çalışanı kaydı — yalnızca üretimde, install önerisi de event ile verilebilir. */
export default function PwaRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production') return;
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;

    let registration: ServiceWorkerRegistration | undefined;

    const register = async () => {
      try {
        registration = await navigator.serviceWorker.register('/sw.js', { scope: '/' });
      } catch {
        // Service worker kaydı başarısız — uygulama normal çalışır
      }
    };

    // Install önerisi (A2HS): kullanıcı az önce açtıysa yeniden sorulmasın
    let deferredPrompt: (Event & { prompt?: () => void }) | null = null;
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      deferredPrompt = e;
      try {
        const raw = localStorage.getItem('kriptonik-prefs');
        const seen = raw ? JSON.parse(raw).a2hsDismissed : false;
        if (!seen && deferredPrompt?.prompt) deferredPrompt.prompt();
      } catch {
        /* tercih okunamadı — sessiz geç */
      }
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    register();

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
    };
  }, []);

  return null;
}
