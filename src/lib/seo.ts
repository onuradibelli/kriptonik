import { Metadata } from 'next';

const SITE_URL = 'https://kriptonik.com';
const OG_IMAGE = `${SITE_URL}/og-image.png`;

/**
 * P1-2: Sayfa bazlı OG/Twitter meta — layout'taki genel başlığı miras alma,
 * her sayfa kendi başlık/açıklama/görseliyle paylaşılır.
 */
export function buildPageMetadata(opts: {
  title: string;
  description: string;
  path: string; // örn. '/etf/'
  ogType?: 'website' | 'article';
  publishedTime?: string;
}): Metadata {
  const url = `${SITE_URL}${opts.path}`;
  return {
    title: opts.title,
    description: opts.description,
    alternates: { canonical: url },
    openGraph: {
      title: opts.title,
      description: opts.description,
      url,
      type: opts.ogType || 'website',
      siteName: 'Kriptonik',
      images: [{ url: OG_IMAGE, width: 1200, height: 630, alt: opts.title }],
      ...(opts.publishedTime ? { publishedTime: opts.publishedTime } : {}),
    },
    twitter: {
      card: 'summary_large_image',
      title: opts.title,
      description: opts.description,
      images: [OG_IMAGE],
    },
  };
}
