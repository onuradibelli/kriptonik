'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import CoinIcon from './CoinIcon';
import { useTickers } from '../context/TickerContext';
import { useLiveDerivatives, normalizePair } from '../lib/useLiveDerivatives';
import { COINS_CLIENT_DATA as COINS_DATA } from '../lib/coins-client';
import { useLiveKurTr } from '../lib/useLiveKurTr';
import { formatUsd, formatLargeUsd, formatPercent } from '../lib/format';

/**
 * P3-8: "Bunu bul: BTC vs ETH" — iki varlığı yan yana karşılaştır.
 * Canlı fiyat, 24s değişim, hacim, piyasa değeri, fonlama (Binance/Bybit/OKX) ve OI.
 */

const fmtN = (v: number | null | undefined, frac = 2) =>
  v === null || v === undefined ? '—' : v.toLocaleString('tr-TR', { maximumFractionDigits: frac });

export default function CompareClient({ initialA, initialB }: { initialA: string; initialB: string }) {
  const { getTicker } = useTickers();
  const { data: derivs } = useLiveDerivatives(60000);
  const { usdtTry } = useLiveKurTr();
  const [slugA, setSlugA] = useState(initialA);
  const [slugB, setSlugB] = useState(initialB);

  const coinA = COINS_DATA.find((c) => c.slug === slugA) || COINS_DATA[0];
  const coinB = COINS_DATA.find((c) => c.slug === slugB) || COINS_DATA[1];

  const stat = useMemo(() => {
    // COINS_DATA alanları şemalı ama derin erişimde any kullanımı bilinçli (tip düzeyinde zaten zayıf)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- plugin kurulu değil
    const build = (coin: any) => {
      const t = getTicker(coin.symbol);
      const price = t?.price ?? null;
      const change = t?.change24h ?? null;
      const d = derivs?.[normalizePair(coin.binanceSymbol)];
      return {
        coin,
        price,
        change,
        volumeUsd: coin.volume24hUsd ?? null,
        marketCapUsd: coin.marketCapUsd ?? null,
        rank: coin.marketCapRank ?? null,
        fundingBinance: d?.funding?.binance ?? null,
        fundingBybit: d?.funding?.bybit ?? null,
        oiUsd: d?.openInterestUsd ?? null,
      };
    };
    return [build(coinA), build(coinB)] as const;
  }, [coinA, coinB, getTicker, derivs]);

  const [a, b] = stat;

  const tryPrice = (p: number | null) => (p !== null && usdtTry ? p * usdtTry : null);

  const apr = (f: number | null) => (f === null ? null : Math.round(f * 3 * 365 * 10000) / 100);

  const rows: Array<{ label: string; render: (s: typeof a) => React.ReactNode; hint?: string }> = [
    { label: 'Canlı Fiyat (USD)', render: (s) => formatUsd(s.price) },
    { label: 'Canlı Fiyat (TRY)', render: (s) => { const p = tryPrice(s.price); return p === null ? '—' : formatUsd(p).replace('$', '₺'); }, hint: 'BtcTürk USDT/TRY kuru ile hesaplanır' },
    { label: '24s Değişim', render: (s) => (s.change === null ? '—' : <span className={s.change >= 0 ? 'text-[#00C087]' : 'text-[#FF3B56]'}>{formatPercent(s.change)}</span>) },
    { label: 'Piyasa Değeri', render: (s) => formatLargeUsd(s.marketCapUsd) },
    { label: 'Sıralama', render: (s) => (s.rank ? `#${s.rank}` : '—') },
    { label: '24s Hacim', render: (s) => formatLargeUsd(s.volumeUsd) },
    { label: 'Fonlama — Binance', render: (s) => (s.fundingBinance === null ? '—' : `${(s.fundingBinance * 100).toFixed(4)}% (APR ${apr(s.fundingBinance)}%)`) },
    { label: 'Fonlama — Bybit', render: (s) => (s.fundingBybit === null ? '—' : `${(s.fundingBybit * 100).toFixed(4)}% (APR ${apr(s.fundingBybit)}%)`) },
    { label: 'Açık Pozisyon (Bybit)', render: (s) => formatLargeUsd(s.oiUsd) },
  ];

  return (
    <div className="space-y-4">
      {/* Seçiciler */}
      <div className="grid grid-cols-2 gap-3">
        {([[a, setSlugA], [b, setSlugB]] as const).map(([s, setter], i) => (
          <label key={i} className="block text-[11px] text-[var(--card-muted)]">
            {i === 0 ? 'Sol varlık' : 'Sağ varlık'}
            <select value={s.coin.slug} onChange={(e) => setter(e.target.value)} className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--background)] px-2 py-2 text-xs text-[var(--foreground)]">
              {COINS_DATA.slice(0, 60).map((c) => (
                <option key={c.slug} value={c.slug}>{c.name} ({c.symbol})</option>
              ))}
            </select>
          </label>
        ))}
      </div>

      {/* Başlık kartları */}
      <div className="grid grid-cols-2 gap-3">
        {[a, b].map((s, i) => (
          <Link
            key={i}
            href={`/kripto/${s.coin.slug}/`}
            className={`panel-card p-4 flex items-center gap-3 hover:border-[#2962FF]/50 transition-all ${i === 0 ? '' : 'border-[#00C087]/30'}`}
          >
            <CoinIcon symbol={s.coin.symbol} name={s.coin.name} size={36} />
            <div className="min-w-0">
              <div className="font-black text-sm text-[var(--foreground)] truncate">{s.coin.name}</div>
              <div className="font-mono text-lg font-black text-[var(--foreground)] truncate">{formatUsd(s.price)}</div>
              {s.change !== null && (
                <div className={`text-[11px] font-mono font-bold ${s.change >= 0 ? 'text-[#00C087]' : 'text-[#FF3B56]'}`}>{formatPercent(s.change)} (24s)</div>
              )}
            </div>
          </Link>
        ))}
      </div>

      {/* Karşılaştırma tablosu */}
      <div className="panel-card overflow-hidden">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-[var(--border)] bg-[var(--card-subtle)]">
              <th scope="col" className="py-2.5 px-3 text-left font-semibold text-[var(--card-muted)]">Metrik</th>
              <th scope="col" className="py-2.5 px-3 text-right font-semibold text-[var(--foreground)]">{a.coin.symbol}</th>
              <th scope="col" className="py-2.5 px-3 text-right font-semibold text-[var(--foreground)]">{b.coin.symbol}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i} className="border-b border-[var(--border)] last:border-0">
                <th scope="row" className="py-2.5 px-3 text-left font-medium text-[var(--card-muted)]">
                  {r.label}
                  {r.hint && <span className="block text-[10px] text-[var(--card-muted)]">{r.hint}</span>}
                </th>
                <td className="py-2.5 px-3 text-right font-mono text-[var(--foreground)]">{r.render(a)}</td>
                <td className="py-2.5 px-3 text-right font-mono text-[var(--foreground)]">{r.render(b)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="text-[11px] text-[var(--card-muted)]">
        Fiyat/hacim: Binance WebSocket + CoinGecko snapshot · Fonlama/OI: {derivs ? 'Binance + Bybit + OKX canlı' : 'yükleniyor'} · {fmtN(usdtTry, 2) !== '—' ? `USDT/TRY ₺${fmtN(usdtTry)}` : ''}
      </p>
    </div>
  );
}
