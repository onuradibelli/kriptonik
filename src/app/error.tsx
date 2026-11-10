'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error('Sayfa hatası:', error);
  }, [error]);

  return (
    <div className="mx-auto max-w-lg px-4 py-20 text-center space-y-4">
      <div className="text-5xl">⚠️</div>
      <h1 className="text-xl font-black text-[var(--foreground)]">Bir şeyler ters gitti</h1>
      <p className="text-sm text-[var(--card-muted)] leading-relaxed">
        Bu sayfa yüklenirken beklenmeyen bir hata oluştu. Sayfayı yenilemeyi deneyin; sorun sürerse
        bize bildirin.
      </p>
      {error.digest && (
        <p className="text-[11px] font-mono text-[var(--card-muted)]">Hata kodu: {error.digest}</p>
      )}
      <div className="flex items-center justify-center gap-3 pt-2">
        <button
          onClick={reset}
          className="rounded-lg bg-[#2962FF] px-4 py-2 text-sm font-bold text-white hover:bg-[#2563EB] transition-colors"
        >
          Yeniden dene
        </button>
        <Link
          href="/"
          className="rounded-lg border border-[var(--border)] px-4 py-2 text-sm font-bold text-[var(--foreground)] hover:bg-[var(--secondary)] transition-colors"
        >
          Ana sayfa
        </Link>
      </div>
    </div>
  );
}
