'use client';

import React, { useState, useEffect } from 'react';
import { useKriptonikTv } from '../lib/useKriptonikTv';
import { Tv, ExternalLink, Play, X, Radio } from 'lucide-react';

export default function KriptonikTvBanner() {
  const tv = useKriptonikTv();
  const [isDismissed, setIsDismissed] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    try {
      const dismissed = sessionStorage.getItem('kriptonik_tv_dismissed');
      if (dismissed === 'true') {
        setIsDismissed(true);
      }
    } catch {}
  }, []);

  const handleDismiss = () => {
    setIsDismissed(true);
    try {
      sessionStorage.setItem('kriptonik_tv_dismissed', 'true');
    } catch {}
  };

  if (!tv.isLive || isDismissed) {
    return null;
  }

  return (
    <>
      <div className="relative overflow-hidden rounded-2xl border border-red-500/30 bg-gradient-to-r from-red-950/40 via-[var(--card)] to-neutral-900/60 p-4 sm:p-5 shadow-lg shadow-red-950/20 backdrop-blur-md transition-all animate-fadeIn">
        {/* Dekoratif Arka Plan Glow Efekti */}
        <div className="pointer-events-none absolute -right-12 -top-12 h-32 w-32 rounded-full bg-red-600/15 blur-2xl" />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative z-10">
          {/* Sol Kısım: Canlı Rozet & Başlık */}
          <div className="flex items-start sm:items-center gap-3 sm:gap-4 min-w-0">
            <div className="relative flex shrink-0 items-center justify-center h-10 w-10 sm:h-11 sm:w-11 rounded-xl bg-red-500/10 border border-red-500/30 text-red-500 shadow-inner">
              <Radio className="h-5 w-5 animate-pulse text-red-500" />
              <span className="absolute -top-1 -right-1 flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500" />
              </span>
            </div>

            <div className="min-w-0 space-y-0.5">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-md bg-red-500/20 border border-red-500/40 px-2 py-0.5 text-[10px] sm:text-xs font-bold text-red-400 uppercase tracking-wider">
                  <span className="h-1.5 w-1.5 rounded-full bg-red-400 animate-ping" />
                  Kriptonik TV Yayında
                </span>
                <span className="text-xs text-[var(--card-muted)] hidden sm:inline">
                  YouTube Canlı Veri Terminali
                </span>
              </div>
              <h3 className="text-sm sm:text-base font-bold text-[var(--foreground)] truncate max-w-xl">
                {tv.title}
              </h3>
            </div>
          </div>

          {/* Sağ Kısım: Aksiyon Butonları */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0 self-end sm:self-center">
            {/* Sitede İzle Butonu */}
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--card)] hover:bg-[var(--card-hover)] px-3 py-2 text-xs font-semibold text-[var(--foreground)] transition-colors shadow-sm"
            >
              <Play className="h-3.5 w-3.5 text-red-500 fill-red-500" />
              <span>Sitede İzle</span>
            </button>

            {/* YouTube'a Git Butonu */}
            <a
              href={tv.liveUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 hover:bg-red-500 px-3.5 py-2 text-xs font-bold text-white transition-all shadow-md shadow-red-600/30 active:scale-95"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>YouTube'da Aç</span>
            </a>

            {/* Kapat Butonu */}
            <button
              type="button"
              onClick={handleDismiss}
              aria-label="Canlı yayın bildirimini kapat"
              className="text-[var(--card-muted)] hover:text-[var(--foreground)] p-1.5 rounded-lg transition-colors ml-1"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Sitede İzle Modal Oynatıcı */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn">
          <div
            className="relative w-full max-w-4xl overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--card)] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-3 bg-[var(--background)]">
              <div className="flex items-center gap-2 min-w-0">
                <span className="flex h-2.5 w-2.5 rounded-full bg-red-500 animate-pulse" />
                <h4 className="text-sm font-bold text-[var(--foreground)] truncate">
                  {tv.title}
                </h4>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={tv.liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-semibold text-red-500 hover:underline flex items-center gap-1 mr-2"
                >
                  YouTube'da Aç <ExternalLink className="h-3 w-3" />
                </a>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg p-1 text-[var(--card-muted)] hover:bg-[var(--card-hover)] hover:text-[var(--foreground)]"
                  aria-label="Kapat"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Video Player (16:9 Responsive) */}
            <div className="relative aspect-video w-full bg-black">
              <iframe
                src={tv.embedUrl}
                title={tv.title}
                className="absolute inset-0 h-full w-full border-0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
