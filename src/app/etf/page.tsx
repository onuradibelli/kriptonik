import React from 'react';
import { Metadata } from 'next';
import EtfClient from './EtfClient';

export const metadata: Metadata = {
  title: 'ABD Kripto Spot ETF Genel Görünümü',
  description: 'BlackRock, Fidelity ve Grayscale dahil kurumsal kripto ETF günlük net akışları ve AUM rezervleri.',
  alternates: { canonical: 'https://kriptonik.com/etf/' },
};

export default function EtfPage() {
  return <EtfClient />;
}
