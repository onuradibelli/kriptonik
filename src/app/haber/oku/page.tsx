import type { Metadata } from 'next';
import NewsArticleClient from './NewsArticleClient';

export const metadata: Metadata = {
  title: 'Kripto Haber ve Gelişme | Kriptonik',
  description: 'Kriptonik son dakika kripto gelişmeleri ve analiz notları.',
};

export default function NewsArticlePage() {
  return <NewsArticleClient />;
}
