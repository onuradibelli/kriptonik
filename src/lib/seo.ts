import { SITE_URL } from './site-url';
import { Metadata } from 'next';


const OG_IMAGE = `${SITE_URL}/og-image.png?v=2`;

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
  image?: string;
}): Metadata {
  const url = `${SITE_URL}${opts.path}`;
  const ogImg = opts.image || OG_IMAGE;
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
      images: [{ url: ogImg, width: 1200, height: 630, alt: opts.title }],
      ...(opts.publishedTime ? { publishedTime: opts.publishedTime } : {}),
    },
    twitter: {
      card: 'summary_large_image',
      title: opts.title,
      description: opts.description,
      images: [ogImg],
    },
  };
}
