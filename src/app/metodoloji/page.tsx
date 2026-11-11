import { SITE_URL } from '../../lib/site-url';
import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Database, ShieldCheck, RefreshCw, FileText } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Veri ve Metodoloji | Kriptonik',
  description: "Kriptonik'te kullanılan her veri kaynağı, güncelleme sıklığı, model/gerçek veri ayrımı ve editöryel ilkeler — şeffaflık politikamız.",
  alternates: { canonical: SITE_URL + '/metodoloji/' },
};

const SOURCES: Array<{ name: string; use: string; freq: string }> = [
  { name: 'Binance (WebSocket + REST)', use: 'Canlı fiyatlar, 24s likidasyon olayları, fonlama oranı', freq: 'Gerçek zamanlı (WS)' },
  { name: 'Bybit (WebSocket + REST v5)', use: 'Canlı fiyatlar, likidasyon, fonlama, açık pozisyon, klines (performans)', freq: 'Gerçek zamanlı / 2-5 dk' },
  { name: 'OKX (REST + WebSocket)', use: 'Likidasyon kayıtları, açık pozisyon, fonlama', freq: '2 dakikada bir (cron)' },
  { name: 'BtcTürk', use: 'USDT/TRY, BTC/TRY, ETH/TRY gerçek Türkiye kurları ve prim', freq: '60 sn' },
  { name: 'SoSoValue', use: 'Spot ETF günlük net akışları ve fon büyüklükleri', freq: 'Günlük (ABD kapanışı sonrası)' },
  { name: 'alternative.me', use: 'Kripto Korku ve Açgözlülük Endeksi', freq: 'Günlük' },
  { name: 'open.er-api.com', use: 'USD/TRY serbest piyasa kuru', freq: '60-120 sn' },
  { name: 'mempool.space', use: 'Bitcoin mempool büyük transferler (≥10 BTC)', freq: '15 sn' },
  { name: 'CoinGecko', use: 'Piyasa değeri, arz, logo ve coin metaverisi', freq: 'Haftalık snapshot (statik alanlar)' },
];

export default function MetodolojiPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-8 px-4 py-10">
      <div className="space-y-2">
        <h1 className="text-3xl font-black text-[var(--foreground)] tracking-tight">Veri ve Metodoloji</h1>
        <p className="text-sm text-[var(--card-muted)] leading-relaxed">
          Kriptonik&apos;in temel prensibi: <strong className="text-[var(--foreground)]">uydurma veri üretilmez.</strong> Aşağıda her
          veri alanının kaynağını, güncelleme sıklığını ve gerçek/model ayrımını bulacaksın.
        </p>
      </div>

      <section className="panel-card p-5 space-y-4">
        <h2 className="flex items-center gap-2 text-base font-bold text-[var(--foreground)]">
          <Database className="h-4 w-4 text-[#2962FF]" /> Veri Kaynakları
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-mono">
            <thead>
              <tr className="border-b border-[var(--border)] text-[var(--card-muted)]">
                <th scope="col" className="py-2 pr-3">Kaynak</th>
                <th scope="col" className="py-2 pr-3">Kullanım</th>
                <th scope="col" className="py-2">Sıklık</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {SOURCES.map((s) => (
                <tr key={s.name}>
                  <td className="py-2.5 pr-3 font-bold text-[var(--foreground)]">{s.name}</td>
                  <td className="py-2.5 pr-3 text-[var(--card-muted)]">{s.use}</td>
                  <td className="py-2.5 text-[var(--card-muted)] whitespace-nowrap">{s.freq}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-2 text-[11px] text-[var(--card-muted)]">
            Tüm veriler <span className="rounded bg-[#00E699]/10 px-1.5 py-0.5 text-[11px] font-bold text-[#00E699]">GERÇEK</span> borsa
            ve sağlayıcı API&apos;lerinden gelir; formülle üretilmiş değer gerçek gibi gösterilmez.
          </p>
        </div>
      </section>

      <section className="panel-card p-5 space-y-3">
        <h2 className="flex items-center gap-2 text-base font-bold text-[var(--foreground)]">
          <ShieldCheck className="h-4 w-4 text-[#00E699]" /> Model / Gerçek Ayrımı
        </h2>
        <p className="text-sm text-[var(--card-muted)] leading-relaxed">
          Sitede hiçbir değer formülle üretilip gerçek gibi gösterilmez. Bir değer borsadan doğrudan alınmıyorsa
          ya gösterilmez (&quot;—&quot;) ya da açıkça <strong className="text-[var(--foreground)]">MODEL</strong> rozetiyle etiketlenir.
          Sentetik fonlama, likidasyon kümesi ve açık pozisyon alanları Ekim 2026&apos;da tamamen kaldırılmıştır;
          tüm türev verileri borsa API&apos;lerinden gelir.
        </p>
      </section>

      <section className="panel-card p-5 space-y-3">
        <h2 className="flex items-center gap-2 text-base font-bold text-[var(--foreground)]">
          <FileText className="h-4 w-4 text-[#F2C14E]" /> Editöryel İlkeler
        </h2>
        <ul className="list-disc space-y-1.5 pl-5 text-sm text-[var(--card-muted)] leading-relaxed">
          <li>İçerikler bilgilendirme amaçlıdır; <strong className="text-[var(--foreground)]">yatırım tavsiyesi değildir.</strong></li>
          <li>Her rehber sayfasında yayın ve güncelleme tarihleri görünür; içerikler düzenli gözden geçirilir.</li>
          <li>Alıntı yapılan verilerin kaynağı sayfa üzerinde belirtilir.</li>
          <li>Yatırım kararı öncesi birden fazla bağımsız kaynakla doğrulama önerilir.</li>
          <li>Hata bildirimi ve düzeltmeler <Link href="/iletisim/" className="text-[#2962FF] hover:underline">iletişim</Link> üzerinden öncelikli ele alınır.</li>
        </ul>
      </section>

      <section className="panel-card p-5 space-y-3">
        <h2 className="flex items-center gap-2 text-base font-bold text-[var(--foreground)]">
          <RefreshCw className="h-4 w-4 text-[#8B5CF6]" /> Güncelleme Sıklığı Özeti
        </h2>
        <p className="text-sm text-[var(--card-muted)] leading-relaxed">
          Fiyat ve türev verileri WebSocket ile saniyeler içinde güncellenir; cron işleri 2 dakikalık periyotla D1
          veritabanına toplu kayıt yazar. ETF verileri ABD piyasa kapanışından sonra günde bir kez yenilenir.
          Sayfalar statik export + Cloudflare Workers mimarisiyle dağıtılır; canlı veriler istemciden API&apos;ler üzerinden akar.
        </p>
      </section>

      <div className="text-xs text-[var(--card-muted)]">
        Bu sayfa şeffaflık politikamızın parçasıdır. Son güncelleme: Kasım 2026.
      </div>
    </div>
  );
}
