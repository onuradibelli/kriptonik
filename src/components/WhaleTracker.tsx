'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useTickers } from '../context/TickerContext';
import { formatUsd, formatLargeUsd } from '../lib/format';
import {
  ShieldAlert,
  ArrowRight,
  Volume2,
  VolumeX,
  Copy,
  Check,
  ExternalLink,
  Activity,
  Filter,
  Flame,
  Clock,
  Sparkles
} from 'lucide-react';

interface WhaleTrackerProps {}

interface DynamicWhaleTx {
  id: string;
  hash: string;
  fullHash: string;
  symbol: string;
  amount: number;
  amountUsd: number;
  fromName: string;
  toName: string;
  timestamp: string;
  secondsAgo: number;
}

const getWhaleTier = (amountBtc: number, amountUsd: number) => {
  if (amountBtc >= 100 || amountUsd >= 10_000_000) {
    return {
      tier: 'Mavi Balina',
      badge: '🐋 MEGA BALİNA',
      style: 'bg-indigo-500/15 text-indigo-400 border-indigo-500/30'
    };
  }
  if (amountBtc >= 25 || amountUsd >= 2_500_000) {
    return {
      tier: 'Kambur Balina',
      badge: '🐳 BÜYÜK BALİNA',
      style: 'bg-[#00E699]/15 text-[#00A86B] dark:text-[#00E699] border-[#00E699]/30'
    };
  }
  return {
    tier: 'Köpekbalığı',
    badge: '🦈 KÖPEKBALIĞI',
    style: 'bg-sky-500/15 text-sky-500 dark:text-sky-400 border-sky-500/30'
  };
};

export default function WhaleTracker({}: WhaleTrackerProps) {
  const { tickers } = useTickers();
  const btcPrice = tickers['BTCUSDT']?.price || 0;
  const btcPriceRef = useRef(btcPrice);
  useEffect(() => {
    btcPriceRef.current = btcPrice;
  }, [btcPrice]);

  const [minAmountFilter, setMinAmountFilter] = useState<number>(0);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [copiedHash, setCopiedHash] = useState<string | null>(null);

  // Canlı mempool verisi (Worker + doğrudan Esplora fallback)
  const [liveList, setLiveList] = useState<DynamicWhaleTx[]>([]);
  const [checkedAt, setCheckedAt] = useState<number | null>(null);
  const [fetchError, setFetchError] = useState(false);

  // Audio synthesizer for large transaction ping
  const playAlert = useCallback(() => {
    if (!soundEnabled) return;
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(520, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.15);
      gain.gain.setValueAtTime(0.05, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.15);
    } catch {
      // Audio safe
    }
  }, [soundEnabled]);

  // Real on-chain Bitcoin mempool transaction fetcher
  useEffect(() => {
    let isSubscribed = true;

    const fetchRealMempoolTx = async () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      try {
        let data: any[] | null = null;

        // 1. Önce dahili worker endpoint'ini dene
        try {
          const res = await fetch('/api/mempool?kind=recent', {
            headers: { Accept: 'application/json' },
            signal: AbortSignal.timeout(6000)
          });
          if (res.ok) {
            const payload = await res.json();
            if (Array.isArray(payload.items)) {
              data = payload.items;
            }
          }
        } catch {
          // dahili istek başarısız olduysa doğrudan genel mempool API'sine geç
        }

        // 2. Yedek: doğrudan açık mempool.space API (CORS izinlidir)
        if (!data) {
          const fallbackRes = await fetch('https://mempool.space/api/mempool/recent', {
            headers: { Accept: 'application/json' },
            signal: AbortSignal.timeout(8000)
          });
          if (fallbackRes.ok) {
            const fallbackList = await fallbackRes.json();
            if (Array.isArray(fallbackList)) {
              data = fallbackList;
            }
          }
        }

        if (!Array.isArray(data)) throw new Error('İşlem verisi geçersiz');

        if (isSubscribed) {
          setCheckedAt(Date.now());
          setFetchError(false);
        }

        if (Array.isArray(data) && isSubscribed && data.length > 0) {
          const currentBtcPrice = btcPriceRef.current > 0 ? btcPriceRef.current : null;
          const newEntries: DynamicWhaleTx[] = [];
          const WHALE_THRESHOLD_BTC = 10; // eşik: ≥10 BTC

          for (const item of data.slice(0, 35)) {
            const btcAmount = item.value ? item.value / 1e8 : 0;
            if (btcAmount < WHALE_THRESHOLD_BTC) continue;

            const shortHash = item.txid
              ? `${item.txid.slice(0, 6)}...${item.txid.slice(-4)}`
              : 'Mempool';

            newEntries.push({
              id: item.txid || `btc-${Date.now()}-${Math.random()}`,
              hash: shortHash,
              fullHash: item.txid || '',
              symbol: 'BTC',
              amount: parseFloat(btcAmount.toFixed(2)),
              amountUsd: currentBtcPrice !== null ? Math.round(btcAmount * currentBtcPrice) : 0,
              fromName: 'Bilinmeyen Cüzdan',
              toName: 'Bilinmeyen Cüzdan',
              timestamp: 'Az önce',
              secondsAgo: 0
            });
          }

          if (newEntries.length > 0) {
            setLiveList((prev) => {
              const existingIds = new Set(prev.map((p) => p.id));
              const fresh = newEntries.filter((e) => !existingIds.has(e.id));
              if (fresh.length > 0 && soundEnabled) {
                playAlert();
              }
              return [...fresh, ...prev].slice(0, 40);
            });
          }
        }
      } catch {
        if (isSubscribed) setFetchError(true);
      }
    };

    fetchRealMempoolTx();
    const interval = setInterval(fetchRealMempoolTx, 15000);

    // Aging timer
    const ageTimer = setInterval(() => {
      setLiveList((prev) =>
        prev.map((t) => ({ ...t, secondsAgo: t.secondsAgo + 1 }))
      );
    }, 1000);

    return () => {
      isSubscribed = false;
      clearInterval(interval);
      clearInterval(ageTimer);
    };
  }, [playAlert, soundEnabled]);

  const handleCopyHash = (hash: string) => {
    if (navigator?.clipboard) {
      navigator.clipboard.writeText(hash);
      setCopiedHash(hash);
      setTimeout(() => setCopiedHash(null), 2000);
    }
  };

  const filtered = liveList.filter((tx) => {
    if (minAmountFilter > 0 && tx.amount * (btcPrice || 90000) < minAmountFilter) return false;
    return true;
  });

  const totalVolumeDetected =
    checkedAt && !fetchError && btcPrice > 0
      ? liveList.reduce((acc, t) => acc + t.amount * btcPrice, 0)
      : null;
  const totalBtcDetected = liveList.reduce((acc, t) => acc + t.amount, 0);

  return (
    <div className="cockpit-card p-5 sm:p-7 space-y-6">
      {/* 1. Header with Live Status and Sound */}
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 pb-5 border-b border-[var(--border)]">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#F0B90B]/15 text-[#F0B90B] border border-[#F0B90B]/30 shadow-xs">
              <span className="font-black text-lg">₿</span>
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-lg sm:text-xl font-black text-[var(--foreground)] tracking-tight">
                  Bitcoin Mempool Büyük Transfer Radarı
                </h2>
                <span className="rounded-full bg-[#00E699]/15 text-[#00A86B] dark:text-[#00E699] px-2.5 py-0.5 text-[11px] font-mono font-black flex items-center gap-1.5 border border-[#00E699]/25">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#00E699] animate-pulse" />
                  0-KONFİRMAYON CANLI
                </span>
              </div>
              <p className="mt-1 text-xs text-[var(--card-muted)]">
                Mempool.space ve Blockstream açık Bitcoin düğümleri üzerinden blok öncesi yakalanan transferler.
              </p>
            </div>
          </div>
        </div>

        {/* Status + Audio Toggle */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            onClick={() => setSoundEnabled(!soundEnabled)}
            className={`rounded-2xl border px-3.5 py-2 transition-all cursor-pointer flex items-center gap-2 text-xs font-bold ${
              soundEnabled
                ? 'bg-[#00E699]/15 border-[#00E699]/40 text-[#00A86B] dark:text-[#00E699] shadow-xs'
                : 'border-[var(--border)] bg-[var(--background)] text-[var(--card-muted)] hover:text-[var(--foreground)]'
            }`}
            title={soundEnabled ? 'Sesli uyarıyı kapat' : 'Yeni transferde ses çal'}
          >
            {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            <span>{soundEnabled ? 'Sesli Uyarı Açık' : 'Ses Kapalı'}</span>
          </button>
        </div>
      </div>

      {/* 2. Key Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 text-xs">
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--background)] p-4 space-y-1">
          <span className="text-[var(--card-muted)] font-mono text-[11px] uppercase tracking-wider">
            İzlenen Transfer Değeri
          </span>
          <div className="text-xl sm:text-2xl font-black font-mono text-[var(--foreground)]">
            {formatLargeUsd(totalVolumeDetected)}
          </div>
          <div className="text-[11px] text-[var(--card-muted)]">
            Son 40 gözlem · çıktı brüt tutarı
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--border)] bg-[var(--background)] p-4 space-y-1">
          <span className="text-[var(--card-muted)] font-mono text-[11px] uppercase tracking-wider">
            Toplam İzlenen Miktar
          </span>
          <div className="text-xl sm:text-2xl font-black font-mono text-[#F0B90B]">
            {totalBtcDetected.toFixed(1)} BTC
          </div>
          <div className="text-[11px] text-[var(--card-muted)]">
            Canlı BTC kuru: {formatUsd(btcPrice)}
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--border)] bg-[var(--background)] p-4 space-y-1">
          <span className="text-[var(--card-muted)] font-mono text-[11px] uppercase tracking-wider">
            Veri Durumu
          </span>
          <div className="text-sm font-black font-mono text-[#00A86B] dark:text-[#00E699] flex items-center gap-1.5 pt-1">
            <Activity className="h-4 w-4" />
            <span>Mempool.space API</span>
          </div>
          <div className="text-[11px] text-[var(--card-muted)]">
            {checkedAt ? `Son kontrol: ${new Date(checkedAt).toLocaleTimeString('tr-TR')}` : 'Kontrol ediliyor…'}
          </div>
        </div>
      </div>

      {/* 3. Filter Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs pt-1">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-[var(--card-muted)] font-bold flex items-center gap-1">
            <Filter className="h-3.5 w-3.5" />
            Eşik Filtresi:
          </span>
          {[0, 500000, 1000000, 5000000, 10000000].map((amt) => (
            <button
              key={amt}
              onClick={() => setMinAmountFilter(amt)}
              className={`rounded-xl px-3 py-1.5 font-mono text-xs font-bold transition-all cursor-pointer ${
                minAmountFilter === amt
                  ? 'bg-[#2962FF] text-white shadow-xs'
                  : 'border border-[var(--border)] bg-[var(--background)] text-[var(--card-muted)] hover:text-[var(--foreground)]'
              }`}
            >
              {amt === 0 ? 'Tümü (≥10 BTC)' : `≥ ${formatLargeUsd(amt)}`}
            </button>
          ))}
        </div>

        <div className="text-[12px] font-mono text-[var(--card-muted)]">
          Listelenen: <strong className="text-[var(--foreground)]">{filtered.length}</strong> / {liveList.length} İşlem
        </div>
      </div>

      {/* 4. Live Table View */}
      <div className="overflow-x-auto rounded-2xl border border-[var(--border)] bg-[var(--background)]">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-[var(--border)] bg-[var(--card-subtle)] text-[var(--card-muted)] font-mono text-[11px] uppercase tracking-wider">
              <th scope="col" className="py-3 px-4 font-bold">Kategori</th>
              <th scope="col" className="py-3 px-4 font-bold">Zaman</th>
              <th scope="col" className="py-3 px-4 font-bold">Tutar & Değer</th>
              <th scope="col" className="py-3 px-4 font-bold">Durum</th>
              <th scope="col" className="py-3 px-4 font-bold">İşlem (TxID)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)] font-mono">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-12 text-center text-sm text-[var(--card-muted)]">
                  {liveList.length === 0
                    ? 'Mempool.space canlı dinleniyor — ≥10 BTC transferleri tespit edildikçe burada listelenecek…'
                    : 'Seçili filtreye uygun işlem bulunamadı.'}
                </td>
              </tr>
            ) : (
              filtered.map((tx) => {
                const tierInfo = getWhaleTier(tx.amount, tx.amountUsd);
                return (
                  <tr key={tx.id} className="hover:bg-[var(--card-subtle)] transition-colors">
                    <td className="py-3.5 px-4">
                      <span className={`inline-block px-2.5 py-1 rounded-lg text-[10px] font-black border uppercase tracking-wider ${tierInfo.style}`}>
                        {tierInfo.badge}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-[var(--card-muted)] text-[12px] whitespace-nowrap">
                      {tx.secondsAgo < 60 ? `${tx.secondsAgo} sn önce` : `${Math.floor(tx.secondsAgo / 60)} dk önce`}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-black text-sm text-[var(--foreground)] flex items-center gap-1.5">
                        <span className="text-[#F0B90B]">₿</span>
                        <span>{tx.amount.toLocaleString('tr-TR')} BTC</span>
                      </div>
                      <div className="text-[11px] text-[var(--card-muted)] font-semibold">
                        ≈ {formatLargeUsd(btcPrice > 0 ? tx.amount * btcPrice : tx.amountUsd)}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-[12px]">
                      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-amber-500/10 text-amber-500 text-[11px] font-bold">
                        <Clock className="h-3 w-3" />
                        0-Konfirmasyon
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-[12px]">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[var(--card-muted)]">{tx.hash}</span>
                        {tx.fullHash && (
                          <a
                            href={`https://mempool.space/tx/${tx.fullHash}`}
                            target="_blank"
                            rel="noopener noreferrer nofollow"
                            className="p-1 rounded-md hover:bg-[var(--card-subtle)] text-[#2962FF] transition-colors"
                            title="Mempool.space üzerinde incele"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        )}
                        <button
                          onClick={() => handleCopyHash(tx.fullHash || tx.hash)}
                          className="p-1 rounded-md hover:bg-[var(--card-subtle)] text-[var(--card-muted)] hover:text-[var(--foreground)] transition-colors cursor-pointer"
                          title="TxID kopyala"
                        >
                          {copiedHash === (tx.fullHash || tx.hash) ? (
                            <Check className="h-3.5 w-3.5 text-[#00E699]" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
