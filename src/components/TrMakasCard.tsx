'use client';

import { useEffect, useState } from 'react';
import { TrendingUp, TrendingDown, RefreshCw, Info } from 'lucide-react';
import CoinIcon from './CoinIcon';

/**
 * P3-1: TR borsa makası — BtcTürk gerçek TRY fiyatı vs etkin küresel spot USDT × BtcTürk USDT/TRY.
 * Kaynak: /api/tr-makas (Worker). Veri yoksa "—" gösterilir (uydurma yok).
 */

interface MakasItem {
  symbol: string;
  name: string;
  globalUsd: number | null;
  btcturkTry: number | null;
  impliedTry: number | null;
  spreadPct: number | null;
}

interface MakasState {
  usdtTry: number | null;
  items: MakasItem[];
  updatedAt: string | null;
  error: string | null;
}

const fmtTry = (v: number | null | undefined) =>
  v === null || v === undefined
    ? '—'
    : '₺' + v.toLocaleString('tr-TR', { maximumFractionDigits: v > 1000 ? 0 : 2 });

const fmtUsd = (v: number | null | undefined) =>
  v === null || v === undefined
    ? '—'
    : '$' + v.toLocaleString('tr-TR', { maximumFractionDigits: v > 100 ? 0 : 4 });

export function TrMakasCard() {
  const [state, setState] = useState<MakasState>({ usdtTry: null, items: [], updatedAt: null, error: null });

  const load = async () => {
    try {
      const res = await fetch('/api/tr-makas', { headers: { Accept: 'application/json' } });
      if (!res.ok) throw new Error('Veri alınamadı');
      const j = await res.json();
      setState({ usdtTry: j.usdtTry ?? null, items: j.items ?? [], updatedAt: j.updatedAt ?? null, error: null });
    } catch {
      setState((prev) => ({ ...prev, error: 'Veri alınamadı — yeniden dene' }));
    }
  };

  useEffect(() => {
    let active = true;
    const tick = () => {
      if (!active) return;
      load();
    };
    tick();
    const iv = setInterval(tick, 60000);
    return () => {
      active = false;
      clearInterval(iv);
    };
  }, []);

  const hasData = state.items.some((i) => i.spreadPct !== null);

  return (
    <div className="panel-card p-5 sm:p-6 space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <h2 className="text-base sm:text-lg font-black text-[var(--foreground)] flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-[#00C087]" />
            TR Borsa Makası — BtcTürk vs Global × USDT/TRY
          </h2>
          <p className="text-xs text-[var(--card-muted)] mt-1">
            BtcTürk gerçek TRY fiyatı ile etkin küresel spot USDT fiyatının BtcTürk USDT/TRY kuruyla çarpımı arasındaki fark (makas). Pozitif makas: TR'de prim var.
          </p>
        </div>
        <div className="flex items-center gap-2 text-[11px] font-mono text-[var(--card-muted)]">
          {state.usdtTry && <span>USDT/TRY: ₺{state.usdtTry.toLocaleString('tr-TR')}</span>}
          <button onClick={load} aria-label="Yenile" className="p-1.5 rounded-lg hover:bg-[var(--card-subtle)] transition-colors">
            <RefreshCw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {state.error && !hasData ? (
        <div className="text-xs text-[var(--card-muted)] py-6 text-center border border-dashed border-[var(--border)] rounded-xl">
          {state.error}
        </div>
      ) : !hasData && state.items.length === 0 ? (
        <div className="text-xs text-[var(--card-muted)] py-6 text-center border border-dashed border-[var(--border)] rounded-xl animate-pulse">
          Yükleniyor…
        </div>
      ) : (
        <div className="overflow-x-auto -mx-1 px-1">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-[var(--card-muted)] text-left">
                <th scope="col" className="py-2 pr-3 font-semibold">Varlık</th>
                <th scope="col" className="py-2 pr-3 font-semibold text-right">BtcTürk TRY</th>
                <th scope="col" className="py-2 pr-3 font-semibold text-right">Global (Bybit) USD</th>
                <th scope="col" className="py-2 pr-3 font-semibold text-right">Global × USDT/TRY</th>
                <th scope="col" className="py-2 font-semibold text-right">Makas</th>
              </tr>
            </thead>
            <tbody className="font-mono">
              {state.items.map((i) => (
                <tr key={i.symbol} className="border-t border-[var(--border)]">
                  <td className="py-2.5 pr-3">
                    <span className="flex items-center gap-2 font-sans font-bold text-[var(--foreground)]">
                      <CoinIcon symbol={i.symbol} name={i.name} size={18} />
                      {i.name} ({i.symbol})
                    </span>
                  </td>
                  <td className="py-2.5 pr-3 text-right">{fmtTry(i.btcturkTry)}</td>
                  <td className="py-2.5 pr-3 text-right">{fmtUsd(i.globalUsd)}</td>
                  <td className="py-2.5 pr-3 text-right">{fmtTry(i.impliedTry)}</td>
                  <td className="py-2.5 text-right">
                    {i.spreadPct === null ? (
                      '—'
                    ) : (
                      <span
                        className={`inline-flex items-center gap-1 font-bold ${
                          i.spreadPct > 0.1 ? 'text-[#00C087]' : i.spreadPct < -0.1 ? 'text-[#FF3B56]' : 'text-[var(--card-muted)]'
                        }`}
                      >
                        {i.spreadPct > 0.1 ? <TrendingUp className="h-3 w-3" /> : i.spreadPct < -0.1 ? <TrendingDown className="h-3 w-3" /> : null}
                        {i.spreadPct > 0 ? '+' : ''}
                        {i.spreadPct.toFixed(2)}%
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="flex items-start gap-1.5 text-[11px] text-[var(--card-muted)]">
        <Info className="h-3.5 w-3.5 shrink-0 mt-0.5" />
        <span>
          Kaynak: BtcTürk + etkin spot sağlayıcısı · Son güncelleme: {state.updatedAt ? new Date(state.updatedAt).toLocaleTimeString('tr-TR') : '—'} ·
          Bilgilendirme amaçlıdır, yatırım tavsiyesi değildir. Makas borsa derinliği ve transfer maliyetlerini içerir.
        </span>
      </div>
    </div>
  );
}
