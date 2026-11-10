import React from 'react';
import { Metadata } from 'next';
import CoinPerformanceClient from './CoinPerformanceClient';

export async function generateStaticParams() {
  return ['BTC', 'ETH', 'SOL', 'XRP', 'DOGE', 'BNB', 'ADA', 'LINK', 'LTC', 'AVAX', 'TRX', 'DOT'].map((s) => ({ symbol: s }));
}

export async function generateMetadata({ params }: { params: Promise<{ symbol: string }> }): Promise<Metadata> {
  const { symbol } = await params;
  return {
    title: `${symbol.toUpperCase()} Aylık Getiri Isı Haritası`,
    description: `${symbol.toUpperCase()} kripto varlığının aylık getiri ısı haritası, yıllık toplamlar ve mevsimsellik analizi.`,
    alternates: { canonical: `https://kriptonik.com/performans/${symbol.toUpperCase()}/` },
  };
}

export default async function CoinPerformancePage({ params }: { params: Promise<{ symbol: string }> }) {
  const { symbol } = await params;
  return <CoinPerformanceClient symbol={symbol.toUpperCase()} />;
}
