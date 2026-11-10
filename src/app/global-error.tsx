'use client';

import React, { useEffect } from 'react';

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error('Kritik hata:', error);
  }, [error]);

  return (
    <html lang="tr">
      <body style={{ background: '#0B0E14', color: '#fff', fontFamily: 'system-ui, sans-serif' }}>
        <div style={{ maxWidth: 480, margin: '80px auto', textAlign: 'center', padding: '0 16px' }}>
          <div style={{ fontSize: 48 }}>⚠️</div>
          <h1 style={{ fontSize: 20, fontWeight: 800 }}>Kritik bir hata oluştu</h1>
          <p style={{ fontSize: 14, color: '#8a93a6', lineHeight: 1.6 }}>
            Uygulama beklenmedik bir hatayla karşılaştı. Yeniden denemek için aşağıdaki düğmeyi kullanın.
          </p>
          <button
            onClick={reset}
            style={{ marginTop: 16, background: '#2962FF', color: '#fff', border: 'none', borderRadius: 8, padding: '10px 20px', fontWeight: 700, cursor: 'pointer' }}
          >
            Yeniden dene
          </button>
        </div>
      </body>
    </html>
  );
}
