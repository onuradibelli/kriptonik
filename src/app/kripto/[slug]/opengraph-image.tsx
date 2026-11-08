import { ImageResponse } from 'next/og';
import { COINS_DATA } from '../../../lib/data';

export const dynamic = 'force-static';

export function generateStaticParams() {
  return COINS_DATA.map((c) => ({ slug: c.slug }));
}

export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export const alt = 'Kriptonik coin terminal kartı';

export default async function OgImage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const coin = COINS_DATA.find((c) => c.slug === slug);

  const name = coin?.name ?? 'Kriptonik';
  const symbol = coin?.symbol ?? '';
  const price = coin?.price ?? 0;
  const change = coin?.change24h ?? 0;
  const isUp = change >= 0;
  const changeColor = isUp ? '#00E699' : '#FF3B56';
  const changeSign = isUp ? '+' : '';

  const formatPrice = price >= 1
    ? `$${price.toLocaleString('en-US', { maximumFractionDigits: 2 })}`
    : `$${price.toPrecision(4)}`;

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          backgroundColor: '#0B0E14',
          padding: '60px 80px',
          border: '4px solid #222938',
        }}
      >
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
            <div style={{
              width: 56, height: 56,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              borderRadius: 14, backgroundColor: '#121826',
              border: '2px solid #2962FF',
            }}>
              <div style={{
                width: 22, height: 22,
                transform: 'rotate(45deg)',
                backgroundColor: '#00C087',
                border: '3px solid #2962FF',
              }} />
            </div>
            <span style={{ color: '#FFFFFF', fontSize: 34, fontWeight: 700 }}>KRİPTONİK</span>
          </div>
          <span style={{
            color: '#8FA3C8', fontSize: 22, fontWeight: 600,
            border: '1px solid #29395A', borderRadius: 999, padding: '8px 22px',
            display: 'flex', backgroundColor: '#121826',
          }}>
            CANLI KRİPTO TERMİNALİ
          </span>
        </div>

        {/* Middle */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 24 }}>
            <span style={{ color: '#FFFFFF', fontSize: 96, fontWeight: 800 }}>{symbol}</span>
            <span style={{ color: '#8FA3C8', fontSize: 40, fontWeight: 600 }}>{name}</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 28 }}>
            <span style={{ color: '#FFFFFF', fontSize: 72, fontWeight: 700 }}>{formatPrice}</span>
            <span style={{ color: changeColor, fontSize: 44, fontWeight: 700 }}>
              {changeSign}{change.toFixed(2)}% (24s)
            </span>
          </div>
        </div>

        {/* Footer */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ color: '#5C6E8C', fontSize: 26 }}>Likidasyon · Fonlama · ETF · Balina Radar</span>
          <span style={{ color: '#5C6E8C', fontSize: 26 }}>kriptonik.com/kripto/{slug}</span>
        </div>
      </div>
    ),
    size
  );
}