import type { Metadata } from 'next';
import { buildPageMetadata } from '../../lib/seo';
import NewsHubClient from './NewsHubClient';

export const metadata: Metadata = buildPageMetadata({
  title: 'Son Dakika Kripto Haberleri ve Gelişmeler',
  description: 'Kriptonik editör ekibinin anlık paylaştığı son dakika kripto gelişmeleri, piyasa duyuruları ve canlı analiz notları.',
  path: '/haber/',
});

export default function NewsHubPage() {
  return <NewsHubClient />;
}
