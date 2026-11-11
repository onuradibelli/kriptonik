'use client';

import { useMemo, useState } from 'react';
import { Scale, Info } from 'lucide-react';
import { useLiveDerivatives, normalizePair } from '../lib/useLiveDerivatives';
import { COINS_CLIENT_DATA as COINS_DATA } from '../lib/coins-client';

/**
 * P3-4: Borsa karşılaştırmalı fonlama arbitrajı — gerçek Binance/Bybit/OKX fonlama
 * farkından yıllıklandırılmış getiri ve işlem maliyeti sonrası net hesap.
 * Fonlama pozitif → long pozisyonlar short'a öder. Arbitraj: fonlamayı ÖDEMEYEN borsada
 * long, ÖDEYEN borsada short → farkın yıllık getirisi (delta nötr).
 */

interface Row {
  symbol: string;
  name: string;
  binance: number | null;
  bybit: number | null;
  okx: number | null;
  spreadAnnualizedPct: number | null;
  netAfterFeesPct: number | null;
  side: string | null;
}

const TAKER_FEE_PCT = 0.075; // spot/perp genel taker maliyeti per bacak (Binance/Bybit varsayılan)
const LEGS = 2;

function annualize(spreadPer8h: number): number {
  // 8 saatlik fonlama → 3 x 365 = 1095 dönem
  return Math.round(spreadPer8h * 3 * 365 * 10000) / 100;
}

export default function FundingArbCalculator() {
  const { data: derivs, isLive } = useLiveDerivatives(60000);
  const [minSpread, setMinSpread] = useState(0.02); // en az %0.02/8h

  const rows: Row[] = useMemo(() => {
    if (!derivs) return [];
    const out: Row[] = [];
    for (const coin of COINS_DATA.slice(0, 60)) {
      const d = derivs[normalizePair(coin.binanceSymbol)];
      if (!d?.funding) continue;
      const { binance, bybit, okx } = d.funding;
      if (binance === null && bybit === null && okx === null) continue;
      const rates = [binance, bybit, okx].filter((r): r is number => r !== null);
      if (rates.length < 2) continue;
      const maxR = Math.max(...rates);
      const minR = Math.min(...rates);
      const spread = maxR - minR;
      if (spread < minSpread) continue;
      // spread pozitifse: yüksek fonlama borsasında SHORT, düşükte LONG (delta nötr)
      const feeAnnualized = (TAKER_FEE_PCT / 100) * LEGS * 3; // günde 3 fonlama döneminde maliyet tek seferlik girilir
      const net = annualize(spread) - (TAKER_FEE_PCT * LEGS * 3);
      const high = binance === maxR ? 'Binance' : bybit === maxR ? 'Bybit' : 'OKX';
      const low = binance === minR ? 'Binance' : bybit === minR ? 'Bybit' : 'OKX';
      out.push({
        symbol: coin.symbol,
        name: coin.name,
        binance,
        bybit,
        okx,
        spreadAnnualizedPct: annualize(spread),
        netAfterFeesPct: Math.round(net * 100) / 100,
        side: `${high}'da short · ${low}'da long`,
      });
    }
    out.sort((a, b) => (b.netAfterFeesPct ?? -999) - (a.netAfterFeesPct ?? -999));
    return out.slice(0, 10);
  }, [derivs, minSpread]);

  return (
    <div className="panel-card p-5 sm:p-6 space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <h2 className="text-base sm:text-lg font-black text-[var(--foreground)] flex items-center gap-2">
            <Scale className="h-5 w-5 text-[#2962FF]" />
            Fonlama Arbitraj Hesabı (Delta Nötr)
          </h2>
          <p className="text-xs text-[var(--card-muted)] mt-1">
            Borsalar arası fonlama farkının yıllıklandırılmış getirisi; taker komisyonu (2 bacak × %0.075 × 3 fonlama/gün) düşülmüş net değer.
          </p>
        </div>
        <label className="block text-[11px] text-[var(--card-muted)]">
          Min. spread (%/8h)
          <select value={minSpread} onChange={(e) => setMinSpread(parseFloat(e.target.value))} className="mt-1 block rounded-lg border border-[var(--border)] bg-[var(--background)] px-2 py-1.5 text-xs text-[var(--foreground)]">
            <option value={0}>0.00</option>
            <option value={0.01}>0.01</option>
            <option value={0.02}>0.02</option>
            <option value={0.05}>0.05</option>
          </select>
        </label>
      </div>

      {!derivs ? (
        <div className="text-xs text-[var(--card-muted)] py-6 border border-dashed border-[var(--border)] rounded-xl text-center animate-pulse">
          Canlı fonlama verisi bekleniyor…
        </div>
      ) : rows.length === 0 ? (
        <div className="text-xs text-[var(--card-muted)] py-6 border border-dashed border-[var(--border)] rounded-xl text-center">
          {isLive ? 'Seçilen eşiğin üzerinde borsalar arası fonlama farkı yok.' : 'Veri alınamadı — birkaç saniye sonra yeniden yüklenir.'}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-[var(--card-muted)] text-left border-b border-[var(--border)]">
                <th scope="col" className="py-2 pr-3 font-semibold">Varlık</th>
                <th scope="col" className="py-2 pr-3 font-semibold text-right">Binance</th>
                <th scope="col" className="py-2 pr-3 font-semibold text-right">Bybit</th>
                <th scope="col" className="py-2 pr-3 font-semibold text-right">OKX</th>
                <th scope="col" className="py-2 pr-3 font-semibold text-right">Spread (APR)</th>
                <th scope="col" className="py-2 pr-3 font-semibold text-right">Net (komisyon sonrası)</th>
                <th scope="col" className="py-2 font-semibold">Yön</th>
              </tr>
            </thead>
            <tbody className="font-mono">
              {rows.map((r) => (
                <tr key={r.symbol} className="border-b border-[var(--border)]">
                  <td className="py-2.5 pr-3 font-sans font-bold text-[var(--foreground)]">{r.name} ({r.symbol})</td>
                  <td className="py-2.5 pr-3 text-right">{r.binance === null ? '—' : `${(r.binance * 100).toFixed(4)}%`}</td>
                  <td className="py-2.5 pr-3 text-right">{r.bybit === null ? '—' : `${(r.bybit * 100).toFixed(4)}%`}</td>
                  <td className="py-2.5 pr-3 text-right">{r.okx === null ? '—' : `${(r.okx * 100).toFixed(4)}%`}</td>
                  <td className="py-2.5 pr-3 text-right font-bold text-[var(--foreground)]">{r.spreadAnnualizedPct === null ? '—' : `%${r.spreadAnnualizedPct}`}</td>
                  <td className={`py-2.5 pr-3 text-right font-bold ${(r.netAfterFeesPct ?? 0) > 0 ? 'text-[#00C087]' : 'text-[var(--card-muted)]'}`}>
                    {r.netAfterFeesPct === null ? '—' : `%${r.netAfterFeesPct}`}
                  </td>
                  <td className="py-2.5 font-sans text-[11px] text-[var(--card-muted)]">{r.side}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <p className="flex items-start gap-1.5 text-[11px] text-[var(--card-muted)]">
        <Info className="h-3.5 w-3.5 shrink-0 mt-0.5" />
        Kaynak: Binance + Bybit + OKX gerçek 8 saatlik fonlama · Hesap tanıtım amaçlıdır; fonlama oranları 8 saatte bir değişir, slipaj ve transfer maliyetleri dahil değildir. Yatırım tavsiyesi değildir.
      </p>
    </div>
  );
}
