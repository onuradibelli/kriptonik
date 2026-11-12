import EtfHistory from '../../components/EtfHistory';
import React from 'react';
import { Metadata } from 'next';
import { buildPageMetadata } from '../../lib/seo';
import EtfClient from './EtfClient';

export const metadata: Metadata = buildPageMetadata({
  title: 'Spot ETF Akışları — BTC, ETH ve SOL Kurumsal Net Sermaye | Kriptonik',
  description: 'Spot Bitcoin, Ethereum ve Solana ETF fonlarının günlük net sermaye akışları, kümülatif girişler ve toplam fon büyüklükleri — SoSoValue verisiyle günlük güncellenir.',
  path: '/etf/',
});

export default function EtfPage() {
  return <><EtfClient /><EtfHistory /></>;
}
