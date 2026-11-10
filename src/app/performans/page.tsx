import React from 'react';
import { Metadata } from 'next';
import PerformanceClient from './PerformanceClient';

export const metadata: Metadata = {
  title: 'Getiri Performansı — Çoklu Dönem Analizi',
  description: 'Kripto varlıklarının 1 saat, 24 saat, 7 gün, 14 gün, 30 gün, 60 gün, 200 gün ve 1 yıllık getiri performansları. CoinGecko gerçek verisi.',
  alternates: { canonical: 'https://kriptonik.com/performans/' },
};

export default function PerformancePage() {
  return <PerformanceClient />;
}
