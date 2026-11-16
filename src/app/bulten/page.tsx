import React from 'react';
import { Metadata } from 'next';
import { buildPageMetadata } from '../../lib/seo';
import { SITE_URL } from '../../lib/site-url';
import BulletinClient from './BulletinClient';

export const metadata: Metadata = buildPageMetadata({
  title: 'Kripto Piyasa Bülteni — Günlük Canlı Özet | Kriptonik',
  description: 'Her gün canlı API verileriyle hazırlanan kripto piyasa özeti: fiyatlar, ETF akışları, likidasyon ve duyarlılık endeksi.',
  path: '/bulten/',
  image: `${SITE_URL}/bulten/opengraph-image`,
});

export default function BulletinPage() {
  return <BulletinClient />;
}
