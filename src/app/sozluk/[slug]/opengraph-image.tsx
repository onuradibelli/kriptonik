import { ImageResponse } from 'next/og';
import { GLOSSARY, getTerm } from '../../../lib/glossary';

export const dynamic = 'force-static';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export const alt = 'Kriptonik — Kripto Sözlüğü';

export function generateStaticParams() {
  return GLOSSARY.map((t) => ({ slug: t.slug }));
}

export default async function OgImage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const term = getTerm(slug);

  return new ImageResponse(
    (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          width: '100%',
          height: '100%',
          background: 'linear-gradient(135deg, #080f1b 0%, #0d1527 50%, #152238 100%)',
          color: '#f8fafc',
          padding: '60px 80px',
          fontFamily: 'sans-serif'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div
              style={{
                width: '44px',
                height: '44px',
                borderRadius: '10px',
                background: '#2563eb',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '24px',
                fontWeight: 'bold',
                color: 'white'
              }}
            >
              K
            </div>
            <span style={{ fontSize: '26px', fontWeight: 800, letterSpacing: '2px', color: '#60a5fa' }}>
              KRİPTONİK SÖZLÜK
            </span>
          </div>
          <div
            style={{
              padding: '8px 20px',
              borderRadius: '20px',
              background: 'rgba(59, 130, 246, 0.15)',
              border: '1px solid rgba(96, 165, 250, 0.3)',
              color: '#93c5fd',
              fontSize: '18px',
              fontWeight: 600
            }}
          >
            {term?.category || 'Kripto Terimleri'}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '20px' }}>
            <span style={{ fontSize: '64px', fontWeight: 900, color: '#ffffff' }}>
              {term?.term || 'Kripto Terimi'}
            </span>
            {term?.en && (
              <span style={{ fontSize: '32px', fontWeight: 500, color: '#94a3b8' }}>
                ({term.en})
              </span>
            )}
          </div>
          <p
            style={{
              fontSize: '26px',
              lineHeight: '1.5',
              color: '#cbd5e1',
              maxWidth: '960px',
              margin: 0
            }}
          >
            {term?.shortDef || 'Kripto para ve türev piyasası terim açıklaması.'}
          </p>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderTop: '1px solid rgba(255, 255, 255, 0.1)',
            paddingTop: '24px'
          }}
        >
          <span style={{ fontSize: '20px', color: '#64748b' }}>
            Canlı veri &amp; analitik terminali
          </span>
          <span style={{ fontSize: '22px', fontWeight: 700, color: '#38bdf8' }}>
            kriptonik.com/sozluk/
          </span>
        </div>
      </div>
    ),
    size
  );
}
