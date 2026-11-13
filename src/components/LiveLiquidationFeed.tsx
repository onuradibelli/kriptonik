'use client';

import React, { useMemo } from 'react';
import { useMultiExchangeLiquidationStream, type FeedLiqEvent } from '../lib/useMultiExchangeLiquidationStream';
import { formatLargeUsd } from '../lib/format';
import {useSharedResource} from '../lib/useSharedResource';
import { Activity } from 'lucide-react';

const EX_LABEL: Record<string, string> = {
  binance: 'Binance',
  bybit: 'Bybit',
  okx: 'OKX',
  dydx: 'dYdX',
};

/**
 * Canlı Likidasyon Akışı — gerçek borsa WS olayları (Binance + Bybit + OKX + dYdX),
 * büyüklüğe göre sıralı, yüze göre renk yoğunluklu. Olaylar sekme açıkken toplanır;
 * veri tabanı arşivi değildir (24s toplamlar için kartlara bakın).
 */
export default function LiveLiquidationFeed() {
  const resource=useSharedResource<any>('/api/liquidation-recent',10000);
  const recent=resource.isFresh?(resource.data?.items??[]).map((r:any)=>({...r,exchange:r.venue})):[];
  const totalCount=recent.length,windowMinutes=60;
  const sources=resource.isFresh?resource.data?.sources??[]:[];
  const badges=[...new Set(sources.map((s:any)=>s.venue))].map((venue:string)=>({key:venue,label:venue,t:{connected:sources.some((s:any)=>s.venue===venue&&['connected','available'].includes(s.status)&&Date.now()-s.checkedAt<180000)}}));

  const maxUsd = recent.reduce((m:number,e:any)=>Math.max(m,e.usd),0);

  return (
    <div className="panel-card p-5 sm:p-6 space-y-4">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-[var(--border)] pb-4">
        <div>
          <h2 className="text-base font-bold text-[var(--foreground)] flex items-center gap-2">
            <Activity className="h-4 w-4 text-[#FF3B56]" />
            Canlı Likidasyon Akışı
          </h2>
          <p className="text-xs text-[var(--card-muted)] mt-0.5">
            Kayıtlı borsa olayları · En yeni 50 kayıt · Son {windowMinutes} dakikalık kayan pencere
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            {badges.map((b) => (
              <span
                key={b.key}
                title={b.t.connected ? `${b.label} canlı akışa bağlı` : `${b.label} bağlanıyor…`}
                className={`flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-bold font-mono border ${
                  b.t.connected
                    ? 'bg-[#00E699]/10 text-[#00A86B] dark:text-[#00E699] border-[#00E699]/30'
                    : 'bg-amber-400/10 text-amber-500 border-amber-400/30'
                }`}
              >
                <span className={`h-1 w-1 rounded-full ${b.t.connected ? 'bg-[#00E699]' : 'bg-amber-400 animate-pulse'}`} />
                {b.label}
              </span>
            ))}
          </div>
        </div>
        <span className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 font-mono text-[11px] font-bold border ${
          totalCount > 0
            ? 'bg-[#00E699]/10 text-[#00A86B] dark:text-[#00E699] border-[#00E699]/30'
            : 'bg-amber-400/10 text-amber-500 border-amber-400/30'
        }`}>
          <span className={`h-1.5 w-1.5 rounded-full ${totalCount > 0 ? 'bg-[#00E699] animate-pulse' : 'bg-amber-400 animate-pulse'}`} />
          {totalCount > 0 ? `CANLI · ${totalCount} olay` : 'Bağlanıyor…'}
        </span>
      </div>

      {recent.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[var(--border)] p-8 text-center text-xs text-[var(--card-muted)]">
          Seçilen zaman aralığında henüz tasfiye kaydı yok. Yeni olaylar toplandıkça liste 10 saniyede bir yenilenir.
        </div>
      ) : (
        <div className="overflow-x-auto no-scrollbar">
          <table className="w-full text-xs font-mono">
            <thead>
              <tr className="text-left text-[var(--card-muted)] border-b border-[var(--border)]">
                <th scope="col" className="py-2 pr-3 font-semibold">Saat</th>
                <th scope="col" className="py-2 pr-3 font-semibold">Varlık</th>
                <th scope="col" className="py-2 pr-3 font-semibold">Borsa</th>
                <th scope="col" className="py-2 pr-3 font-semibold text-right">Tutar</th>
                <th scope="col" className="py-2 pr-3 font-semibold text-right">Yön</th>
                <th scope="col" className="py-2 font-semibold">Büyüklük</th>
              </tr>
            </thead>
            <tbody>
              {recent.map((e: any) => {
                const intensity = maxUsd > 0 ? Math.min(1, e.usd / maxUsd) : 0;
                const bg = e.side === 'long'
                  ? `rgba(0, 192, 135, ${0.08 + intensity * 0.32})`
                  : `rgba(246, 70, 93, ${0.08 + intensity * 0.32})`;
                return (
                  <tr
                    key={e.id}
                    className="border-b border-[var(--border)]/50 transition-colors"
                    style={{ backgroundColor: bg }}
                    title={`${new Date(e.ts).toLocaleTimeString('tr-TR')} · ${EX_LABEL[e.exchange] || e.exchange} · ${e.side === 'long' ? 'Long pozisyon tasfiyesi' : 'Short pozisyon tasfiyesi'}`}
                  >
                    <td className="py-1.5 pr-3 text-[var(--card-muted)]">{new Date(e.ts).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</td>
                    <td className="py-1.5 pr-3 font-bold text-[var(--foreground)]">{e.symbol.replace('USDT', '')}</td>
                    <td className="py-1.5 pr-3">
                      <span className="rounded px-1.5 py-0.5 text-[10px] font-bold bg-[var(--background)] border border-[var(--border)] text-[var(--card-muted)]">
                        {EX_LABEL[e.exchange] || e.exchange}
                      </span>
                    </td>
                    <td className="py-1.5 pr-3 text-right font-bold text-[var(--foreground)]">{formatLargeUsd(e.usd)}</td>
                    <td className={`py-1.5 pr-3 text-right font-bold ${e.side === 'long' ? 'text-[#00C087]' : 'text-[#F6465D]'}`}>
                      {e.side === 'long' ? 'Long' : 'Short'}
                    </td>
                    <td className="py-1.5 w-[26%] min-w-[120px]">
                      <div className="h-1.5 w-full rounded-full bg-[var(--border)] overflow-hidden">
                        <div
                          style={{ width: `${Math.max(4, intensity * 100)}%` }}
                          className={`h-full ${e.side === 'long' ? 'bg-[#00C087]' : 'bg-[#F6465D]'}`}
                        />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
