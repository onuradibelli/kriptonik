import { ImageResponse } from 'next/og';
import { GUIDES, getGuide } from '../../../../lib/guides';

export const dynamic = 'force-static';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export const alt = 'Kriptonik Rehber';

export function generateStaticParams() {
  return GUIDES.map((g) => ({ slug: g.slug }));
}

export default async function OgImage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const guide = getGuide(slug);
  const title = guide?.title ?? 'Kriptonik Rehberi';
  const category = guide?.category ?? 'Rehber';
  const readMinutes = guide?.readMinutes ?? 5;

  return new ImageResponse(
    (
      <div style={{
        width: '100%', height: '100%',
        display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
        backgroundColor: '#0B0E14', padding: '60px 80px',
        border: '4px solid #222938',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
            <div style={{ width: 52, height: 52, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: '#121826', border: '2px solid #2962FF' }}>
              <div style={{ width: 20, height: 20, transform: 'rotate(45deg)', backgroundColor: '#00C087', border: '3px solid #2962FF' }} />
            </div>
            <span style={{ color: '#FFFFFF', fontSize: 32, fontWeight: 700 }}>KRİPTONİK</span>
          </div>
          <span style={{ color: '#8FA3C8', fontSize: 22, fontWeight: 600, border: '1px solid #29395A', borderRadius: 999, padding: '8px 22px', display: 'flex', backgroundColor: '#121826' }}>
            {category.toUpperCase()}
          </span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <span style={{ color: '#FFFFFF', fontSize: 56, fontWeight: 800, lineHeight: 1.2 }}>{title}</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
            <span style={{ color: '#8FA3C8', fontSize: 28 }}>{readMinutes} dk okuma</span>
            <span style={{ color: '#5C6E8C', fontSize: 28 }}>kriptonik.com/rehber</span>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ color: '#5C6E8C', fontSize: 26 }}>Sıfır Gürültü, Maksimum Sinyal</span>
          <span style={{ color: '#00E699', fontSize: 26 }}>Bilgilendirme amaçlıdır · Yatırım tavsiyesi değildir</span>
        </div>
      </div>
    ),
    size
  );
}
