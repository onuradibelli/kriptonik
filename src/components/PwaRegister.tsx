'use client';

import { useEffect } from 'react';

/** PWA servis çalışanı kaldırıldı (cache-first önbelleği bayat HTML + 404 chunk
 * sorunlarına yol açıyordu). Bu bileşen, daha önce kayıt olmuş istemcilerdeki
 * eski SW'yi ve Cache API önbelleklerini temizler. */
export default function PwaRegister() {
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;

    let cancelled = false;
    const cleanup = async () => {
      try {
        const regs = await navigator.serviceWorker.getRegistrations();
        if (cancelled) return;
        await Promise.all(regs.map((r) => r.unregister()));
      } catch {
        /* sessiz geç */
      }
      try {
        const keys = await caches.keys();
        if (cancelled) return;
        await Promise.all(keys.map((k) => caches.delete(k)));
      } catch {
        /* sessiz geç */
      }
    };
    cleanup();

    return () => {
      cancelled = true;
    };
  }, []);

  return null;
}
