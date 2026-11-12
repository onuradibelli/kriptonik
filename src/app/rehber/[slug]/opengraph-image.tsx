import fs from 'node:fs/promises';
import path from 'node:path';
import { ImageResponse } from 'next/og';
import { GUIDES, getGuide } from '../../../lib/guides';

export const dynamic = 'force-static';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export const alt = 'Kriptonik — kaynaklı kripto rehberi';
export function generateStaticParams() { return GUIDES.map((g) => ({ slug: g.slug })); }
export default async function OgImage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const guide = getGuide(slug);
  if (guide?.socialImage) {
    const image = await fs.readFile(path.join(process.cwd(), 'public', guide.socialImage));
    return new Response(new Uint8Array(image), { headers: { 'Content-Type': contentType } });
  }
  return new ImageResponse(<div style={{display:'flex',width:'100%',height:'100%',background:'#080f1b',color:'white',padding:80,fontSize:58,alignItems:'center'}}>{guide?.title || 'Kriptonik Rehberleri'}</div>, size);
}
