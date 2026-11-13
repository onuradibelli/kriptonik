import EtfHistory from '../../components/EtfHistory';
import React from 'react';
import { Metadata } from 'next';
import { buildPageMetadata } from '../../lib/seo';
import EtfClient from './EtfClient';

export const metadata: Metadata = buildPageMetadata({
  title: 'Kripto Spot ETF Raporları ve Veri Kapsamı | Kriptonik',
  description: 'BTC, ETH, XRP ve diğer kripto spot ETF raporları. SoSoValue API verileri, ortak rapor günü toplamları ve HYPE/ZEC dahil 15 varlığın kaynak bağlantıları.',
  path: '/etf/',
});

export default function EtfPage() {
  return <><EtfClient /><EtfHistory /></>;
}
