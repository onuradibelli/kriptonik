'use client';

import React, { useState, useEffect } from 'react';
import { Download, X, Smartphone, Share } from 'lucide-react';

export default function PwaInstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [showPrompt, setShowPrompt] = useState(false);
  const [isIos, setIsIos] = useState(false);
  const [showIosGuide, setShowIosGuide] = useState(false);

  useEffect(() => {
    // Standalone check
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as any).standalone === true;

    if (isStandalone) return;

    // Dismissal check (wait 7 days after dismiss)
    const dismissedAt = localStorage.getItem('kriptonik:pwa_prompt_dismissed');
    if (dismissedAt && Date.now() - Number(dismissedAt) < 7 * 24 * 60 * 60 * 1000) {
      return;
    }

    // iOS check
    const userAgent = window.navigator.userAgent.toLowerCase();
    const isIosDevice = /iphone|ipad|ipod/.test(userAgent);
    setIsIos(isIosDevice);

    if (isIosDevice) {
      // Show for iOS after small delay
      const timer = setTimeout(() => setShowPrompt(true), 3000);
      return () => clearTimeout(timer);
    }

    // Android / Chrome beforeinstallprompt event
    const handler = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setShowPrompt(true);
    };

    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleDismiss = () => {
    setShowPrompt(false);
    setShowIosGuide(false);
    localStorage.setItem('kriptonik:pwa_prompt_dismissed', String(Date.now()));
  };

  const handleInstallClick = async () => {
    if (isIos) {
      setShowIosGuide(true);
      return;
    }

    if (deferredPrompt) {
      deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        setShowPrompt(false);
      }
      setDeferredPrompt(null);
    }
  };

  if (!showPrompt) return null;

  return (
    <div className="fixed bottom-16 sm:bottom-4 left-4 right-4 sm:left-auto sm:right-4 z-40 max-w-sm rounded-2xl bg-[var(--card)] border border-[#2962FF]/40 shadow-2xl p-3.5 space-y-2 animate-in fade-in slide-in-from-bottom duration-300">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="h-9 w-9 rounded-xl bg-[#2962FF]/15 text-[#2962FF] flex items-center justify-center shrink-0">
            <Smartphone className="h-5 w-5" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-[var(--foreground)]">
              Kriptonik Uygulamasını Yükleyin
            </h4>
            <p className="text-[11px] text-[var(--card-muted)]">
              Hızlı erişim, tam ekran ve anlık fiyat bildirimleri.
            </p>
          </div>
        </div>

        <button
          onClick={handleDismiss}
          className="text-[var(--card-muted)] hover:text-[var(--foreground)] p-1 rounded-lg"
          aria-label="Kapat"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {showIosGuide ? (
        <div className="p-2.5 rounded-xl bg-[var(--card-subtle)] text-[11px] text-[var(--card-muted)] space-y-1">
          <p className="font-semibold text-[var(--foreground)] flex items-center gap-1">
            <Share className="h-3.5 w-3.5 text-[#2962FF]" />
            Safari Kurulum Adımları:
          </p>
          <p>1. Aşağıdaki <strong>Paylaş (⬆)</strong> butonuna dokunun.</p>
          <p>2. Menüden <strong>"Ana Ekrana Ekle"</strong>yi seçin.</p>
        </div>
      ) : (
        <div className="flex items-center gap-2 pt-1">
          <button
            onClick={handleInstallClick}
            className="flex-1 py-1.5 px-3 rounded-xl bg-[#2962FF] hover:bg-[#2050d4] text-white text-xs font-bold transition-all text-center cursor-pointer shadow-xs"
          >
            {isIos ? 'Nasıl Yüklenir?' : 'Uygulamayı Ekle'}
          </button>
          <button
            onClick={handleDismiss}
            className="py-1.5 px-3 rounded-xl bg-[var(--card-subtle)] text-[var(--card-muted)] hover:text-[var(--foreground)] text-xs font-semibold"
          >
            Daha Sonra
          </button>
        </div>
      )}
    </div>
  );
}
