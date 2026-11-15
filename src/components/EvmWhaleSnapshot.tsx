'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  ExternalLink,
  Layers,
  Flame,
  ArrowRight,
  Copy,
  Check,
  ShieldAlert,
  Coins
} from 'lucide-react';
import { useSharedResource } from '../lib/useSharedResource';
import { formatLargeUsd } from '../lib/format';

interface Transfer {
  id: string;
  chain: string;
  symbol: string;
  amount: number;
  block: number;
  hash: string;
  from: string;
  to: string;
  url: string;
}

const ZERO_ADDRESS = '0x' + '0'.repeat(40);

const getEventType = (r: Transfer) =>
  r.from.toLowerCase() === ZERO_ADDRESS
    ? 'Basım (Mint)'
    : r.to.toLowerCase() === ZERO_ADDRESS
    ? 'Yakım (Burn)'
    : 'Transfer';

const shortAddress = (s: string) => {
  if (!s || s.length < 12) return s;
  return s.slice(0, 6) + '…' + s.slice(-4);
};

const getEvmTierBadge = (amount: number) => {
  if (amount >= 10_000_000) {
    return { badge: '🐋 MEGA BALİNA', style: 'bg-indigo-500/15 text-indigo-400 border-indigo-500/30' };
  }
  if (amount >= 2_500_000) {
    return { badge: '🐳 BÜYÜK BALİNA', style: 'bg-[#00E699]/15 text-[#00A86B] dark:text-[#00E699] border-[#00E699]/30' };
  }
  return { badge: '🦈 KÖPEKBALIĞI', style: 'bg-sky-500/15 text-sky-500 dark:text-sky-400 border-sky-500/30' };
};

export default function EvmWhaleSnapshot() {
  const { data, error, loading, isFresh } = useSharedResource<any>('/api/whale-evm', 30000);
  const [chain, setChain] = useState('Tümü');
  const [kind, setKind] = useState('Tümü');
  const [minAmount, setMinAmount] = useState<number>(500000);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const rows: Array<Transfer> = (Array.isArray(data?.items) ? data.items : []).filter(
    (r: Transfer) => {
      const matchChain = chain === 'Tümü' || r.chain === chain;
      const typeStr = getEventType(r);
      const matchKind =
        kind === 'Tümü' ||
        (kind === 'Basım' && typeStr.includes('Basım')) ||
        (kind === 'Yakım' && typeStr.includes('Yakım')) ||
        (kind === 'Transfer' && typeStr === 'Transfer');
      const matchAmount = r.amount >= minAmount;
      return matchChain && matchKind && matchAmount;
    }
  );

  const groups = Object.values(
    rows.reduce<Record<string, Transfer[]>>((acc, r) => {
      (acc[r.chain + ':' + r.hash] ??= []).push(r);
      return acc;
    }, {})
  );

  const seen = useRef<Set<string> | null>(null);
  const [arrivals, setArrivals] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!Array.isArray(data?.items)) return;
    const ids = data.items.map((r: Transfer) => r.id);
    const next = new Set<string>(ids);
    if (seen.current) {
      const fresh = ids.filter((id: string) => !seen.current!.has(id));
      if (fresh.length) {
        setArrivals(new Set<string>(fresh));
        const timer = setTimeout(() => setArrivals(new Set()), 4000);
        seen.current = next;
        return () => clearTimeout(timer);
      }
    }
    seen.current = next;
  }, [data]);

  const copyToClipboard = (text: string, id: string) => {
    if (navigator?.clipboard) {
      navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    }
  };

  return (
    <section className="cockpit-card p-5 sm:p-7 space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 pb-5 border-b border-[var(--border)]">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#2962FF]/15 text-[#2962FF] border border-[#2962FF]/30 shadow-xs">
              <Coins className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-lg sm:text-xl font-black text-[var(--foreground)] tracking-tight">
                  EVM Stablecoin Büyük Transfer Radarı
                </h2>
                <span className="rounded-full bg-[#2962FF]/15 text-[#2962FF] px-2.5 py-0.5 text-[11px] font-mono font-black flex items-center gap-1.5 border border-[#2962FF]/25">
                  <Activity className="h-3 w-3" />
                  ZİNCİR ÜSTÜ LOGLAR
                </span>
              </div>
              <p className="mt-1 text-xs text-[var(--card-muted)]">
                Ethereum, BNB Chain ve Arbitrum üzerinde ≥500K USDT / USDC token hareketleri, basımları ve yakımları.
              </p>
            </div>
          </div>
        </div>

        {/* Network status badges */}
        <div className="flex flex-wrap items-center gap-2">
          {(data?.networks || [
            { chain: 'Ethereum', ok: true, lagBlocks: 0 },
            { chain: 'BNB Chain', ok: true, lagBlocks: 0 },
            { chain: 'Arbitrum', ok: true, lagBlocks: 0 }
          ]).map((n: any) => (
            <span
              key={n.chain}
              className={`rounded-xl px-3 py-1 text-[11px] font-mono font-bold border ${
                n.ok
                  ? 'bg-emerald-500/10 text-[#00A86B] dark:text-[#00E699] border-emerald-500/25'
                  : 'bg-rose-500/10 text-rose-500 border-rose-500/25'
              }`}
            >
              {n.chain}: {n.ok ? (n.lagBlocks > 5 ? `${n.lagBlocks} blok geride` : 'Aktif') : 'Kesinti'}
            </span>
          ))}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5 text-xs">
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--background)] p-4 space-y-1">
          <span className="text-[var(--card-muted)] font-mono text-[11px] uppercase tracking-wider">
            Görüntülenen Olaylar
          </span>
          <div className="text-xl sm:text-2xl font-black font-mono text-[var(--foreground)]">
            {rows.length} Kayıt
          </div>
          <div className="text-[11px] text-[var(--card-muted)]">Seçili filtre kapsamı</div>
        </div>

        <div className="rounded-2xl border border-[var(--border)] bg-[var(--background)] p-4 space-y-1">
          <span className="text-[var(--card-muted)] font-mono text-[11px] uppercase tracking-wider">
            Aktif Ağlar
          </span>
          <div className="text-xl sm:text-2xl font-black font-mono text-[#2962FF]">
            {data ? data.networks?.filter((n: any) => n.ok).length : 3} / 3 Ağ
          </div>
          <div className="text-[11px] text-[var(--card-muted)]">Ethereum, BNB, Arbitrum</div>
        </div>

        <div className="rounded-2xl border border-[var(--border)] bg-[var(--background)] p-4 space-y-1 col-span-2 sm:col-span-1">
          <span className="text-[var(--card-muted)] font-mono text-[11px] uppercase tracking-wider">
            Asgari Eşik
          </span>
          <div className="text-xl sm:text-2xl font-black font-mono text-[#00A86B] dark:text-[#00E699]">
            {formatLargeUsd(minAmount)}
          </div>
          <div className="text-[11px] text-[var(--card-muted)]">USDT veya USDC transferi</div>
        </div>
      </div>

      {/* Interactive Filter Pills */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs pt-1">
        <div className="flex flex-wrap items-center gap-2">
          {/* Chain */}
          <div className="flex items-center gap-1 rounded-xl bg-[var(--background)] p-1 border border-[var(--border)]">
            {['Tümü', 'Ethereum', 'BNB Chain', 'Arbitrum'].map((ch) => (
              <button
                key={ch}
                onClick={() => setChain(ch)}
                className={`rounded-lg px-2.5 py-1 text-xs font-bold transition-all cursor-pointer ${
                  chain === ch
                    ? 'bg-[#2962FF] text-white shadow-xs'
                    : 'text-[var(--card-muted)] hover:text-[var(--foreground)]'
                }`}
              >
                {ch}
              </button>
            ))}
          </div>

          {/* Kind */}
          <div className="flex items-center gap-1 rounded-xl bg-[var(--background)] p-1 border border-[var(--border)]">
            {['Tümü', 'Transfer', 'Basım', 'Yakım'].map((k) => (
              <button
                key={k}
                onClick={() => setKind(k)}
                className={`rounded-lg px-2.5 py-1 text-xs font-bold transition-all cursor-pointer ${
                  kind === k
                    ? 'bg-gradient-to-r from-[#2962FF] to-[#00E699] text-white shadow-xs'
                    : 'text-[var(--card-muted)] hover:text-[var(--foreground)]'
                }`}
              >
                {k === 'Basım' ? 'Basım (Mint)' : k === 'Yakım' ? 'Yakım (Burn)' : k}
              </button>
            ))}
          </div>

          {/* Min Amount */}
          <div className="flex items-center gap-1 rounded-xl bg-[var(--background)] p-1 border border-[var(--border)]">
            {[500000, 1000000, 2500000, 5000000].map((amt) => (
              <button
                key={amt}
                onClick={() => setMinAmount(amt)}
                className={`rounded-lg px-2.5 py-1 text-xs font-mono font-bold transition-all cursor-pointer ${
                  minAmount === amt
                    ? 'bg-[#00E699]/20 text-[#00A86B] dark:text-[#00E699] border border-[#00E699]/40'
                    : 'text-[var(--card-muted)] hover:text-[var(--foreground)]'
                }`}
              >
                ≥ {formatLargeUsd(amt)}
              </button>
            ))}
          </div>
        </div>

        <span className="text-[11px] font-mono text-[var(--card-muted)]">
          {data?.updatedAt ? `Son sorgu: ${new Date(data.updatedAt).toLocaleTimeString('tr-TR')}` : 'Canlı dinleme devrede'}
        </span>
      </div>

      {/* Transaction List */}
      <div className="space-y-3">
        {loading && !data ? (
          <div className="p-8 text-center text-xs text-[var(--card-muted)]">Zincir kayıtları taranıyor…</div>
        ) : error && !data ? (
          <div className="p-8 text-center text-xs text-rose-400">Zincir verileri alınamadı; otomatik yeniden denenecek.</div>
        ) : rows.length === 0 ? (
          <div className="p-8 text-center text-xs text-[var(--card-muted)] rounded-2xl border border-dashed border-[var(--border)]">
            Seçili filtre kriterlerine uygun büyük transfer olayı bulunamadı.
          </div>
        ) : (
          groups.map((group) => {
            const first = group[0];
            return (
              <div
                key={first.chain + ':' + first.hash}
                className="rounded-2xl border border-[var(--border)] bg-[var(--background)] p-3 sm:p-4 space-y-2 hover:border-[#2962FF]/40 transition-colors"
              >
                <div className="flex items-center justify-between text-xs font-mono text-[var(--card-muted)] pb-1.5 border-b border-[var(--border)]">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-[var(--foreground)]">{first.chain}</span>
                    <span>· {group.length} Transfer Olayı</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[11px]">{shortAddress(first.hash)}</span>
                    <a
                      href={first.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#2962FF] hover:underline flex items-center gap-0.5 text-[11px]"
                    >
                      Explorer <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>

                <div className="space-y-2 pt-1">
                  {group.map((r) => {
                    const event = getEventType(r);
                    const tier = getEvmTierBadge(r.amount);
                    const isNew = arrivals.has(r.id);

                    return (
                      <div
                        key={r.id}
                        className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-xl bg-[var(--card-subtle)] border border-[var(--border)] transition-all ${
                          isNew ? 'ring-2 ring-[#00E699] animate-pulse' : ''
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <span
                            className={`px-2 py-0.5 rounded-lg text-[10px] font-black border font-mono uppercase tracking-wider ${tier.style}`}
                          >
                            {tier.badge}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-lg text-[10px] font-black border ${
                              event.includes('Basım')
                                ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                                : event.includes('Yakım')
                                ? 'bg-rose-500/15 text-rose-400 border-rose-500/30'
                                : 'bg-blue-500/15 text-blue-400 border-blue-500/30'
                            }`}
                          >
                            {event}
                          </span>
                          <span className="font-mono font-black text-sm text-[var(--foreground)]">
                            {r.amount.toLocaleString('tr-TR', { maximumFractionDigits: 0 })} {r.symbol}
                          </span>
                        </div>

                        <div className="flex items-center gap-3 text-xs font-mono text-[var(--card-muted)]">
                          <div className="flex items-center gap-1.5">
                            <span title={r.from}>Kimden: {shortAddress(r.from)}</span>
                            <ArrowRight className="h-3 w-3 text-[var(--card-muted)]" />
                            <span title={r.to}>Kime: {shortAddress(r.to)}</span>
                          </div>
                          <span className="text-[11px] text-[var(--card-muted)]">
                            Blok {r.block.toLocaleString('tr-TR')}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Transparency Note */}
      <div className="rounded-2xl border border-amber-500/25 bg-amber-500/5 p-4 text-xs text-[var(--card-muted)] leading-relaxed space-y-1">
        <p className="font-bold text-amber-500 flex items-center gap-1.5">
          <ShieldAlert className="h-4 w-4" />
          Metodoloji & Doğrulama Uyarısı:
        </p>
        <p>
          Yukarıdaki kayıtlar doğrulanmış akıllı kontrat transfer (Transfer event) loglarıdır. Büyük transferler arbitraj, borsa içi soğuk cüzdan taşımaları, likidite havuzu dengelemeleri veya tezgahüstü (OTC) anlaşmalar olabilir; doğrudan piyasa satış baskısı veya yön göstergesi olarak yorumlanmamalıdır.
        </p>
      </div>
    </section>
  );
}
