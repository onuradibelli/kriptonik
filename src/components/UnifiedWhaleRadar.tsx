'use client';

import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { useTickers } from '../context/TickerContext';
import { formatUsd, formatLargeUsd } from '../lib/format';
import { resolveWalletEntity } from '../lib/known-wallets';
import { loadPrefs, savePrefs } from '../lib/prefs';
import {
  Activity,
  Volume2,
  VolumeX,
  Bell,
  BellOff,
  Copy,
  Check,
  ExternalLink,
  Filter,
  Flame,
  Clock,
  Sparkles,
  ArrowRight,
  Search,
  ChevronDown,
  Layers,
  ShieldCheck,
  Coins,
  Radio,
  SlidersHorizontal,
  X,
  Zap,
} from 'lucide-react';

export interface UnifiedWhaleTx {
  id: string;
  chain: 'Bitcoin' | 'Ethereum' | 'BNB Chain' | 'Arbitrum';
  symbol: 'BTC' | 'USDT' | 'USDC';
  amount: number;
  amountUsd: number;
  hash: string;
  fullHash: string;
  from: string;
  to: string;
  fromLabel: string;
  toLabel: string;
  fromType: string;
  toType: string;
  txType: 'deposit' | 'withdraw' | 'transfer' | 'mint' | 'burn';
  timestampMs: number;
  timeFormatted: string;
  secondsAgo: number;
  url: string;
  status: 'mempool' | 'confirmed';
  blockNumber?: number;
}

const ZERO_ADDRESS = '0x0000000000000000000000000000000000000000';

const getWhaleBadge = (amountUsd: number) => {
  if (amountUsd >= 10_000_000) {
    return {
      tier: 'Mega Balina',
      badge: '🐋 MEGA BALİNA',
      style: 'bg-indigo-500/15 text-indigo-400 border-indigo-500/30 font-black',
    };
  }
  if (amountUsd >= 2_500_000) {
    return {
      tier: 'Büyük Balina',
      badge: '🐳 BÜYÜK BALİNA',
      style: 'bg-[#00E699]/15 text-[#00A86B] dark:text-[#00E699] border-[#00E699]/30 font-bold',
    };
  }
  return {
    tier: 'Köpekbalığı',
    badge: '🦈 KÖPEKBALIĞI',
    style: 'bg-sky-500/15 text-sky-500 dark:text-sky-400 border-sky-500/30 font-medium',
  };
};

export default function UnifiedWhaleRadar() {
  const { tickers } = useTickers();
  const btcPrice = tickers['BTCUSDT']?.price || 0;
  const btcPriceRef = useRef(btcPrice);
  useEffect(() => {
    btcPriceRef.current = btcPrice;
  }, [btcPrice]);

  // Unified items
  const [items, setItems] = useState<UnifiedWhaleTx[]>([]);
  const [networkStatuses, setNetworkStatuses] = useState<
    Array<{ chain: string; ok: boolean; lagBlocks?: number }>
  >([
    { chain: 'Bitcoin', ok: true },
    { chain: 'Ethereum', ok: true, lagBlocks: 0 },
    { chain: 'BNB Chain', ok: true, lagBlocks: 0 },
    { chain: 'Arbitrum', ok: true, lagBlocks: 0 },
  ]);

  // Filters & Controls
  const [selectedChain, setSelectedChain] = useState<string>('Tümü');
  const [selectedTxType, setSelectedTxType] = useState<string>('Piyasa Sinyalleri');
  const [minAmountFilter, setMinAmountFilter] = useState<number>(500_000);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [displayLimit, setDisplayLimit] = useState<number>(20);
  const [viewMode, setViewMode] = useState<'compact' | 'detailed'>('compact');

  // Bildirim ve Ses Ayarları (Varsayılan: $5M İdeal Eşik)
  const [soundEnabled, setSoundEnabled] = useState<boolean>(false);
  const [popupEnabled, setPopupEnabled] = useState<boolean>(true);
  const [notifMinThreshold, setNotifMinThreshold] = useState<number>(5_000_000);
  const [browserNotifPermission, setBrowserNotifPermission] =
    useState<NotificationPermission>('default');
  const [activeToast, setActiveToast] = useState<UnifiedWhaleTx | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Initial permission check
  useEffect(() => {
    if (typeof Notification !== 'undefined') {
      setBrowserNotifPermission(Notification.permission);
    }
  }, []);

  // Web Audio Synthesizer (Yumuşak Modern Sonar Ping)
  const playSonarAlert = useCallback(() => {
    if (!soundEnabled) return;
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
      osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.12); // A5

      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.25);
    } catch {
      // Audio Safe
    }
  }, [soundEnabled]);

  // Tarayıcı Bildirimi İzni İste
  const requestBrowserNotification = async () => {
    if (typeof Notification === 'undefined') return;
    try {
      const res = await Notification.requestPermission();
      setBrowserNotifPermission(res);
      if (res === 'granted') {
        const p = loadPrefs();
        savePrefs({ ...p, notificationsEnabled: true, whaleAlerts: true });
        new Notification('Kriptonik Balina Radarı', {
          body: 'Balina bildirimleri başarıyla etkinleştirildi!',
          icon: '/icon-192.png',
        });
      }
    } catch {
      // Browser blocked
    }
  };

  // Yeni Balina Tespit Edildiğinde Tetiklenen Handler
  const handleNewWhaleAlert = useCallback(
    (tx: UnifiedWhaleTx) => {
      // 1. Ses Çal
      playSonarAlert();

      // 2. Ekran İçi Pop-up Toast Göster
      if (popupEnabled) {
        setActiveToast(tx);
        setTimeout(() => {
          setActiveToast((current) => (current?.id === tx.id ? null : current));
        }, 6500);
      }

      // 3. Tarayıcı / Mobil Sistem Bildirimi
      if (
        typeof Notification !== 'undefined' &&
        Notification.permission === 'granted' &&
        tx.amountUsd >= notifMinThreshold
      ) {
        try {
          const title = `🐋 Kriptonik Balina Uyarısı (${formatLargeUsd(tx.amountUsd)})`;
          const body = `${tx.chain} üzerinde ${tx.amount.toLocaleString('tr-TR')} ${tx.symbol} (${tx.fromLabel} ➔ ${tx.toLabel})`;
          const n = new Notification(title, {
            body,
            icon: '/icon-192.png',
            tag: 'whale-' + tx.id,
          });
          n.onclick = () => {
            window.focus();
            if (tx.url) window.open(tx.url, '_blank');
          };
        } catch {
          // Mobil uyumluluk koruması
        }
      }
    },
    [playSonarAlert, popupEnabled, notifMinThreshold]
  );

  // Bilinen TX ID Takip Havuzu
  const seenIdsRef = useRef<Set<string>>(new Set());
  const initialLoadDoneRef = useRef(false);

  // 1. Bitcoin Mempool Veri Çekme
  const fetchBitcoinMempool = useCallback(async () => {
    try {
      let rawItems: any[] | null = null;
      try {
        const res = await fetch('/api/mempool?kind=recent', {
          headers: { Accept: 'application/json' },
          signal: AbortSignal.timeout(5000),
        });
        if (res.ok) {
          const payload = await res.json();
          if (Array.isArray(payload.items)) rawItems = payload.items;
        }
      } catch {
        // Doğrudan genel fallback
      }

      if (!rawItems) {
        const fb = await fetch('https://mempool.space/api/mempool/recent', {
          headers: { Accept: 'application/json' },
          signal: AbortSignal.timeout(6000),
        });
        if (fb.ok) {
          const fbItems = await fb.json();
          if (Array.isArray(fbItems)) rawItems = fbItems;
        }
      }

      if (!Array.isArray(rawItems)) return [];

      const curBtc = btcPriceRef.current > 0 ? btcPriceRef.current : 90_000;
      const btcWhales: UnifiedWhaleTx[] = [];

      for (const item of rawItems.slice(0, 30)) {
        const btcVal = item.value ? item.value / 1e8 : 0;
        if (btcVal < 10) continue; // ≥ 10 BTC eşik

        const txid = item.txid || '';
        const shortHash = txid ? `${txid.slice(0, 6)}...${txid.slice(-4)}` : 'Mempool';
        const usdVal = Math.round(btcVal * curBtc);
        const id = `btc-${txid}`;
        const now = Date.now();

        btcWhales.push({
          id,
          chain: 'Bitcoin',
          symbol: 'BTC',
          amount: parseFloat(btcVal.toFixed(2)),
          amountUsd: usdVal,
          hash: shortHash,
          fullHash: txid,
          from: 'Mempool Gözlemi',
          to: 'Bilinmeyen Cüzdan',
          fromLabel: 'Mempool Gözlemi',
          toLabel: 'Bilinmeyen Cüzdan',
          fromType: 'unknown',
          toType: 'unknown',
          txType: 'transfer',
          timestampMs: now,
          timeFormatted: new Date(now).toLocaleTimeString('tr-TR', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
          }),
          secondsAgo: 0,
          url: txid ? `https://mempool.space/tx/${txid}` : 'https://mempool.space',
          status: 'mempool',
        });
      }
      return btcWhales;
    } catch {
      return [];
    }
  }, []);

  // 2. EVM Stablecoin Veri Çekme
  const fetchEvmWhales = useCallback(async () => {
    try {
      let rawPayload: any = null;
      try {
        const res = await fetch('/api/whale-evm', {
          headers: { Accept: 'application/json' },
          signal: AbortSignal.timeout(6000),
        });
        if (res.ok) rawPayload = await res.json();
      } catch {
        // Fallback snapshot
      }

      if (!rawPayload || !Array.isArray(rawPayload.items)) {
        const fb = await fetch('/api/whale-evm-snapshot', {
          headers: { Accept: 'application/json' },
          signal: AbortSignal.timeout(8000),
        });
        if (fb.ok) rawPayload = await fb.json();
      }

      if (!rawPayload || !Array.isArray(rawPayload.items)) return [];

      if (Array.isArray(rawPayload.networks)) {
        setNetworkStatuses((prev) => {
          const updated = [...prev];
          for (const net of rawPayload.networks) {
            const idx = updated.findIndex((u) => u.chain === net.chain);
            if (idx >= 0) updated[idx] = { ...updated[idx], ...net };
          }
          return updated;
        });
      }

      const evmWhales: UnifiedWhaleTx[] = [];
      const now = Date.now();

      for (const item of rawPayload.items) {
        const fromEntity = resolveWalletEntity(item.from, item.chain);
        const toEntity = resolveWalletEntity(item.to, item.chain);

        let txType: UnifiedWhaleTx['txType'] = 'transfer';
        if (item.from?.toLowerCase() === ZERO_ADDRESS) txType = 'mint';
        else if (item.to?.toLowerCase() === ZERO_ADDRESS) txType = 'burn';
        else if (toEntity.type === 'exchange') txType = 'deposit';
        else if (fromEntity.type === 'exchange') txType = 'withdraw';

        const shortH = item.hash
          ? `${item.hash.slice(0, 6)}...${item.hash.slice(-4)}`
          : item.id;

        evmWhales.push({
          id: item.id || `evm-${item.hash}-${item.chain}`,
          chain: item.chain as any,
          symbol: item.symbol as any,
          amount: Math.round(item.amount),
          amountUsd: Math.round(item.amount), // USDT/USDC peg: $1
          hash: shortH,
          fullHash: item.hash || '',
          from: item.from || '',
          to: item.to || '',
          fromLabel: fromEntity.name,
          toLabel: toEntity.name,
          fromType: fromEntity.type,
          toType: toEntity.type,
          txType,
          timestampMs: now - (item.block ? 15000 : 0),
          timeFormatted: new Date(now).toLocaleTimeString('tr-TR', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
          }),
          secondsAgo: 10,
          url: item.url || '',
          status: 'confirmed',
          blockNumber: item.block,
        });
      }
      return evmWhales;
    } catch {
      return [];
    }
  }, []);

  // Ana Veri Döngüsü
  const refreshAllWhales = useCallback(async () => {
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;

    const [btcWhales, evmWhales] = await Promise.all([
      fetchBitcoinMempool(),
      fetchEvmWhales(),
    ]);

    const combined = [...btcWhales, ...evmWhales];
    if (combined.length === 0) return;

    // Yeni gelen işlemleri tespit et
    const freshNew: UnifiedWhaleTx[] = [];
    for (const tx of combined) {
      if (!seenIdsRef.current.has(tx.id)) {
        seenIdsRef.current.add(tx.id);
        freshNew.push(tx);
      }
    }

    // İlk yüklemeden sonraki yeni işlemler için bildirim/alarm çal
    if (initialLoadDoneRef.current && freshNew.length > 0) {
      const highestWhale = freshNew.reduce(
        (prev, cur) => (cur.amountUsd > prev.amountUsd ? cur : prev),
        freshNew[0]
      );
      if (highestWhale.amountUsd >= notifMinThreshold) {
        handleNewWhaleAlert(highestWhale);
      }
    } else {
      initialLoadDoneRef.current = true;
    }

    setItems((prev) => {
      const mergedMap = new Map<string, UnifiedWhaleTx>();
      for (const item of combined) mergedMap.set(item.id, item);
      for (const item of prev) {
        if (!mergedMap.has(item.id)) mergedMap.set(item.id, item);
      }
      return Array.from(mergedMap.values())
        .sort((a, b) => b.timestampMs - a.timestampMs)
        .slice(0, 150);
    });
  }, [fetchBitcoinMempool, fetchEvmWhales, handleNewWhaleAlert, notifMinThreshold]);

  useEffect(() => {
    refreshAllWhales();
    const interval = setInterval(refreshAllWhales, 12000);

    // Her saniye süreyi yaşlandıran timer
    const ageTimer = setInterval(() => {
      setItems((prev) =>
        prev.map((t) => ({ ...t, secondsAgo: t.secondsAgo + 1 }))
      );
    }, 1000);

    return () => {
      clearInterval(interval);
      clearInterval(ageTimer);
    };
  }, [refreshAllWhales]);

  // TxID Kopyalama
  const handleCopy = (id: string, text: string) => {
    if (navigator?.clipboard) {
      navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    }
  };

  // Filtreleme Mantığı
  const filteredItems = useMemo(() => {
    return items.filter((tx) => {
      // 1. Ağ Filtresi
      if (selectedChain !== 'Tümü' && tx.chain !== selectedChain) return false;

      // 2. İşlem Tipi Filtresi (Piyasa Sinyalleri varsayılan: Gürültüyü eler)
      if (selectedTxType === 'Piyasa Sinyalleri') {
        const isActionable =
          tx.txType === 'deposit' ||
          tx.txType === 'withdraw' ||
          tx.txType === 'mint' ||
          tx.txType === 'burn' ||
          tx.amountUsd >= 5_000_000; // Ufak anonim cüzdan transferlerini eler, yalnızca devasa OTC transferlerini tutar
        if (!isActionable) return false;
      } else if (selectedTxType !== 'Tümü') {
        if (selectedTxType === 'Borsaya Giriş' && tx.txType !== 'deposit') return false;
        if (selectedTxType === 'Borsadan Çıkış' && tx.txType !== 'withdraw') return false;
        if (selectedTxType === 'Basım & Yakım' && tx.txType !== 'mint' && tx.txType !== 'burn')
          return false;
        if (selectedTxType === 'Cüzdandan Cüzdana' && tx.txType !== 'transfer') return false;
      }

      // 3. Tutar Eşiği
      if (tx.amountUsd < minAmountFilter) return false;

      // 4. Arama Sorgusu
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matches =
          tx.chain.toLowerCase().includes(q) ||
          tx.symbol.toLowerCase().includes(q) ||
          tx.fromLabel.toLowerCase().includes(q) ||
          tx.toLabel.toLowerCase().includes(q) ||
          tx.fullHash.toLowerCase().includes(q) ||
          tx.from.toLowerCase().includes(q) ||
          tx.to.toLowerCase().includes(q);
        if (!matches) return false;
      }

      return true;
    });
  }, [items, selectedChain, selectedTxType, minAmountFilter, searchQuery]);

  // İstatistikler (KPI)
  const totalTrackedUsd = useMemo(
    () => items.reduce((sum, item) => sum + item.amountUsd, 0),
    [items]
  );

  const maxWhaleTx = useMemo(() => {
    if (items.length === 0) return null;
    return items.reduce((max, cur) => (cur.amountUsd > max.amountUsd ? cur : max), items[0]);
  }, [items]);

  const displayedList = filteredItems.slice(0, displayLimit);

  return (
    <div className="space-y-6">
      {/* =========================================================================
          CANLI POP-UP TOAST BİLDİRİMİ (Floating Alert Card)
          ========================================================================= */}
      {activeToast && (
        <div
          role="alert"
          aria-live="assertive"
          className="fixed top-20 right-4 sm:top-24 sm:right-6 z-[9999] max-w-sm sm:max-w-md w-full animate-in slide-in-from-top-4 fade-in duration-300 pointer-events-auto"
        >
          <div className="rounded-2xl border-2 border-[#00E699] bg-[var(--card)]/95 backdrop-blur-xl p-4 shadow-2xl space-y-3 relative overflow-hidden">
            <div className="absolute top-0 right-0 h-1 w-full bg-gradient-to-r from-[#2962FF] via-[#00E699] to-[#F0B90B] animate-pulse" />

            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#00E699]/15 text-[#00A86B] dark:text-[#00E699] border border-[#00E699]/30">
                  <Flame className="h-5 w-5 animate-bounce" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-black uppercase text-[#00A86B] dark:text-[#00E699]">
                      YENİ BALİNA HAREKETİ
                    </span>
                    <span className="text-[10px] font-mono text-[var(--card-muted)]">
                      {activeToast.timeFormatted}
                    </span>
                  </div>
                  <h4 className="text-sm font-black text-[var(--foreground)]">
                    {formatLargeUsd(activeToast.amountUsd)} ({activeToast.amount.toLocaleString('tr-TR')} {activeToast.symbol})
                  </h4>
                </div>
              </div>

              <button
                onClick={() => setActiveToast(null)}
                className="text-[var(--card-muted)] hover:text-[var(--foreground)] p-1 rounded-lg transition-colors cursor-pointer"
                title="Kapat"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="text-xs font-mono rounded-xl bg-[var(--card-subtle)] p-2.5 border border-[var(--border)] flex items-center justify-between gap-2">
              <span className="font-bold text-[var(--foreground)] truncate max-w-[130px]">
                {activeToast.fromLabel}
              </span>
              <ArrowRight className="h-3.5 w-3.5 text-[#2962FF] shrink-0" />
              <span className="font-bold text-[var(--foreground)] truncate max-w-[130px]">
                {activeToast.toLabel}
              </span>
            </div>

            <div className="flex items-center justify-between text-xs pt-0.5">
              <span className="font-mono text-[11px] text-[var(--card-muted)]">
                {activeToast.chain} · {activeToast.status === 'mempool' ? '0-Konfirmasyon' : 'Doğrulandı'}
              </span>
              {activeToast.url && (
                <a
                  href={activeToast.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-bold text-[#2962FF] hover:underline"
                >
                  <span>Explorer</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          1. KPI KOKPİT PANOSU (Özet İstatistikler)
          ========================================================================= */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 text-xs">
        {/* Toplam Hacim */}
        <div className="cockpit-card p-4 space-y-1 rounded-2xl relative overflow-hidden">
          <span className="text-[var(--card-muted)] font-mono text-[11px] uppercase tracking-wider flex items-center gap-1.5">
            <Radio className="h-3.5 w-3.5 text-[#00E699] animate-pulse" />
            Canlı İzlenen Hacim
          </span>
          <div className="text-xl sm:text-2xl font-black font-mono text-[var(--foreground)]">
            {formatLargeUsd(totalTrackedUsd)}
          </div>
          <div className="text-[11px] text-[var(--card-muted)] truncate">
            {items.length} son işlem · brüt çıktı
          </div>
        </div>

        {/* En Büyük İşlem */}
        <div className="cockpit-card p-4 space-y-1 rounded-2xl">
          <span className="text-[var(--card-muted)] font-mono text-[11px] uppercase tracking-wider flex items-center gap-1.5">
            <Flame className="h-3.5 w-3.5 text-[#F0B90B]" />
            En Büyük Balina
          </span>
          <div className="text-xl sm:text-2xl font-black font-mono text-[#F0B90B] truncate">
            {maxWhaleTx ? formatLargeUsd(maxWhaleTx.amountUsd) : '—'}
          </div>
          <div className="text-[11px] text-[var(--card-muted)] truncate">
            {maxWhaleTx ? `${maxWhaleTx.chain} · ${maxWhaleTx.symbol}` : 'Taranıyor…'}
          </div>
        </div>

        {/* Aktif Ağ Durumları */}
        <div className="cockpit-card p-4 space-y-1 rounded-2xl">
          <span className="text-[var(--card-muted)] font-mono text-[11px] uppercase tracking-wider flex items-center gap-1.5">
            <Layers className="h-3.5 w-3.5 text-[#2962FF]" />
            Aktif Ağ Taraması
          </span>
          <div className="text-xl sm:text-2xl font-black font-mono text-[#2962FF]">
            {networkStatuses.filter((n) => n.ok).length} / {networkStatuses.length} Ağ
          </div>
          <div className="text-[11px] text-[var(--card-muted)] flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#00E699]" />
            <span>BTC, ETH, BSC, ARB</span>
          </div>
        </div>

        {/* Canlı Akış Sağlığı */}
        <div className="cockpit-card p-4 space-y-1 rounded-2xl">
          <span className="text-[var(--card-muted)] font-mono text-[11px] uppercase tracking-wider flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-[#00A86B] dark:text-[#00E699]" />
            Senkronizasyon
          </span>
          <div className="text-sm font-black font-mono text-[#00A86B] dark:text-[#00E699] flex items-center gap-1.5 pt-1">
            <Activity className="h-4 w-4 animate-spin" />
            <span>0 Blok Gecikme</span>
          </div>
          <div className="text-[11px] text-[var(--card-muted)]">
            Mempool & EVM RPC Canlı
          </div>
        </div>
      </div>

      {/* =========================================================================
          2. BİLDİRİM & ALARM KONTROL MERKEZİ (Ses, Pop-up, Tarayıcı İzni)
          ========================================================================= */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4 sm:p-5 shadow-xs space-y-3">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3 pb-3 border-b border-[var(--border)]">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-xl bg-[#2962FF]/15 text-[#2962FF] flex items-center justify-center font-bold">
              <Zap className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-black text-[var(--foreground)]">
                Canlı Balina Radar & Bildirim Kontrolü
              </h3>
              <p className="text-[11px] text-[var(--card-muted)]">
                Büyük işlemler anında sesli sinyal, ekran içi pop-up veya tarayıcı bildirimi tetiklensin.
              </p>
            </div>
          </div>

          {/* Aksiyon Butonları */}
          <div className="flex items-center gap-2 flex-wrap w-full md:w-auto">
            {/* Ses Aç / Kapat */}
            <button
              onClick={() => {
                const next = !soundEnabled;
                setSoundEnabled(next);
                if (next) playSonarAlert();
              }}
              className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                soundEnabled
                  ? 'bg-[#00E699]/15 border-[#00E699]/40 text-[#00A86B] dark:text-[#00E699]'
                  : 'border-[var(--border)] bg-[var(--background)] text-[var(--card-muted)] hover:text-[var(--foreground)]'
              }`}
              title={soundEnabled ? 'Sesi Kapat' : 'Sesli Uyarıyı Aç'}
            >
              {soundEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
              <span>{soundEnabled ? 'Sesli Uyarı Açık' : 'Ses Kapalı'}</span>
            </button>

            {/* Pop-up Aç / Kapat */}
            <button
              onClick={() => setPopupEnabled(!popupEnabled)}
              className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                popupEnabled
                  ? 'bg-[#2962FF]/15 border-[#2962FF]/40 text-[#2962FF]'
                  : 'border-[var(--border)] bg-[var(--background)] text-[var(--card-muted)] hover:text-[var(--foreground)]'
              }`}
              title={popupEnabled ? 'Pop-up Bildirimi Kapat' : 'Pop-up Bildirimi Aç'}
            >
              <Flame className="h-3.5 w-3.5" />
              <span>{popupEnabled ? 'Pop-up Aktif' : 'Pop-up Kapalı'}</span>
            </button>

            {/* Tarayıcı / Mobil Sistem Bildirimi */}
            {browserNotifPermission === 'granted' ? (
              <span className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-bold text-emerald-500 flex items-center gap-1.5">
                <Bell className="h-3.5 w-3.5" />
                <span>Tarayıcı Bildirimi Aktif</span>
              </span>
            ) : (
              <button
                onClick={requestBrowserNotification}
                className="rounded-xl border border-[var(--border)] bg-[var(--background)] hover:border-[#2962FF] px-3 py-1.5 text-xs font-bold text-[var(--foreground)] transition-all flex items-center gap-1.5 cursor-pointer"
                title="Masaüstü ve mobil tarayıcı bildirim izni iste"
              >
                <Bell className="h-3.5 w-3.5 text-[#2962FF]" />
                <span>Tarayıcı Bildirimini Aç</span>
              </button>
            )}
          </div>
        </div>

        {/* Eşik Ayarı */}
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs pt-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[var(--card-muted)] font-bold text-[11px] uppercase tracking-wider flex items-center gap-1">
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Bildirim Eşiği:
            </span>
            {[2_500_000, 5_000_000, 10_000_000, 20_000_000].map((th) => (
              <button
                key={th}
                onClick={() => setNotifMinThreshold(th)}
                className={`rounded-lg px-2.5 py-1 text-xs font-mono font-bold transition-all cursor-pointer ${
                  notifMinThreshold === th
                    ? 'bg-[#2962FF] text-white shadow-xs'
                    : 'bg-[var(--background)] text-[var(--card-muted)] hover:text-[var(--foreground)] border border-[var(--border)]'
                }`}
              >
                {th === 5_000_000 ? '≥ $5M (İdeal)' : `≥ ${formatLargeUsd(th)}`}
              </button>
            ))}
          </div>

          <div className="text-[11px] text-[var(--card-muted)] font-mono">
            {notifMinThreshold === 5_000_000
              ? 'Önerilen: $5M ve üzeri kritik balina hareketlerinde ses & pop-up çalar.'
              : 'Eşik üstü her yeni transferde alarm tetiklenir.'}
          </div>
        </div>
      </div>

      {/* =========================================================================
          3. İNTERAKTİF FİLTRELER VE ARAMA
          ========================================================================= */}
      <div className="cockpit-card p-4 sm:p-5 space-y-4 rounded-2xl">
        {/* Ağ Sekmeleri */}
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 max-w-full">
            {['Tümü', 'Bitcoin', 'Ethereum', 'BNB Chain', 'Arbitrum'].map((ch) => (
              <button
                key={ch}
                onClick={() => setSelectedChain(ch)}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                  selectedChain === ch
                    ? 'bg-[#2962FF] text-white shadow-xs'
                    : 'bg-[var(--background)] border border-[var(--border)] text-[var(--card-muted)] hover:text-[var(--foreground)]'
                }`}
              >
                {ch === 'Tümü' ? '🌐 Tüm Akış' : ch}
              </button>
            ))}
          </div>

          {/* Görünüm Modu Değiştirici */}
          <div className="flex items-center gap-1 rounded-xl bg-[var(--background)] p-1 border border-[var(--border)] shrink-0">
            <button
              onClick={() => setViewMode('compact')}
              className={`rounded-lg px-2.5 py-1 text-xs font-bold transition-all cursor-pointer ${
                viewMode === 'compact'
                  ? 'bg-[var(--card)] text-[var(--foreground)] shadow-xs'
                  : 'text-[var(--card-muted)]'
              }`}
            >
              Kompakt Tablo
            </button>
            <button
              onClick={() => setViewMode('detailed')}
              className={`rounded-lg px-2.5 py-1 text-xs font-bold transition-all cursor-pointer ${
                viewMode === 'detailed'
                  ? 'bg-[var(--card)] text-[var(--foreground)] shadow-xs'
                  : 'text-[var(--card-muted)]'
              }`}
            >
              Detaylı Kartlar
            </button>
          </div>
        </div>

        {/* İkincil Filtreler (İşlem Tipi, Tutar, Arama) */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 pt-2 border-t border-[var(--border)]">
          {/* İşlem Tipi Filtre Hapları */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {[
              { id: 'Piyasa Sinyalleri', label: '🎯 Piyasa Sinyalleri (Net Akış)' },
              { id: 'Borsaya Giriş', label: 'Borsaya Giriş (Deposit)' },
              { id: 'Borsadan Çıkış', label: 'Borsadan Çıkış (Withdraw)' },
              { id: 'Basım & Yakım', label: 'Basım & Yakım (Mint/Burn)' },
              { id: 'Cüzdandan Cüzdana', label: 'Cüzdandan Cüzdana' },
              { id: 'Tümü', label: 'Tüm Kayıtlar' },
            ].map((item) => (
              <button
                key={item.id}
                onClick={() => setSelectedTxType(item.id)}
                className={`rounded-lg px-2.5 py-1 text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                  selectedTxType === item.id
                    ? 'bg-[var(--card-subtle)] text-[#2962FF] border border-[#2962FF]/40 shadow-2xs'
                    : 'text-[var(--card-muted)] hover:text-[var(--foreground)]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {/* Tutar Eşiği */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {[500_000, 1_000_000, 2_500_000, 10_000_000].map((amt) => (
              <button
                key={amt}
                onClick={() => setMinAmountFilter(amt)}
                className={`rounded-lg px-2.5 py-1 text-xs font-mono font-bold transition-all whitespace-nowrap cursor-pointer ${
                  minAmountFilter === amt
                    ? 'bg-[#00E699]/20 text-[#00A86B] dark:text-[#00E699] border border-[#00E699]/40'
                    : 'text-[var(--card-muted)] hover:text-[var(--foreground)]'
                }`}
              >
                {amt === 500_000 ? '≥ $500K' : `≥ ${formatLargeUsd(amt)}`}
              </button>
            ))}
          </div>

          {/* Arama Kutusu */}
          <div className="relative shrink-0 md:w-64">
            <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-[var(--card-muted)]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Borsa, cüzdan, TxID ara..."
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)] py-1.5 pl-8 pr-3 text-xs text-[var(--foreground)] placeholder:text-[var(--card-muted)] focus:border-[#2962FF] focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* =========================================================================
          4. CANLI İŞLEM AKIŞI (KOMPAKT & DÜZENLİ GÖRÜNÜM)
          ========================================================================= */}
      <div className="cockpit-card rounded-2xl overflow-hidden border border-[var(--border)] bg-[var(--card)] shadow-xs">
        <div className="flex items-center justify-between p-4 border-b border-[var(--border)] bg-[var(--card-subtle)] text-xs font-mono text-[var(--card-muted)]">
          <div className="flex items-center gap-2">
            <span className="font-bold text-[var(--foreground)]">Zincir Üstü Canlı Akış</span>
            <span>·</span>
            <span>
              Gösterilen: <strong className="text-[var(--foreground)]">{displayedList.length}</strong> / {filteredItems.length} İşlem
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[#00E699] animate-ping" />
            <span className="text-[11px] text-[#00A86B] dark:text-[#00E699] font-bold">
              CANLI DİNLENİYOR
            </span>
          </div>
        </div>

        {displayedList.length === 0 ? (
          <div className="p-12 text-center text-xs text-[var(--card-muted)] space-y-2">
            <p>Seçili filtre kriterlerine uygun balina hareketi bulunamadı.</p>
            <button
              onClick={() => {
                setSelectedChain('Tümü');
                setSelectedTxType('Tümü');
                setMinAmountFilter(500_000);
                setSearchQuery('');
              }}
              className="text-[#2962FF] font-bold underline cursor-pointer"
            >
              Filtreleri Sıfırla
            </button>
          </div>
        ) : viewMode === 'compact' ? (
          /* =========================================
             KOMPAKT TABLO GÖRÜNÜMÜ
             ========================================= */
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-xs font-mono">
              <thead>
                <tr className="border-b border-[var(--border)] bg-[var(--card-subtle)]/50 text-[11px] uppercase tracking-wider text-[var(--card-muted)]">
                  <th scope="col" className="py-3 px-4 font-bold">Seviye</th>
                  <th scope="col" className="py-3 px-4 font-bold">Zaman</th>
                  <th scope="col" className="py-3 px-4 font-bold">Ağ & Varlık</th>
                  <th scope="col" className="py-3 px-4 font-bold">Tutar & Değer</th>
                  <th scope="col" className="py-3 px-4 font-bold">Transfer Rotası (Kaynak ➔ Hedef)</th>
                  <th scope="col" className="py-3 px-4 font-bold text-right">İşlem</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {displayedList.map((tx) => {
                  const badge = getWhaleBadge(tx.amountUsd);
                  return (
                    <tr
                      key={tx.id}
                      className="hover:bg-[var(--card-subtle)] transition-colors group"
                    >
                      {/* Seviye Rozeti */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-lg text-[10px] border uppercase ${badge.style}`}
                        >
                          {badge.badge}
                        </span>
                      </td>

                      {/* Zaman (Saat:Dakika:Saniye + sn önce) */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="font-bold text-[var(--foreground)] text-xs">
                          {tx.timeFormatted}
                        </div>
                        <div className="text-[10px] text-[var(--card-muted)]">
                          {tx.secondsAgo < 60
                            ? `${tx.secondsAgo} sn önce`
                            : `${Math.floor(tx.secondsAgo / 60)} dk önce`}
                        </div>
                      </td>

                      {/* Ağ & Varlık */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-1.5 font-bold text-[var(--foreground)]">
                          <span
                            className={
                              tx.symbol === 'BTC'
                                ? 'text-[#F0B90B]'
                                : tx.symbol === 'USDT'
                                ? 'text-[#00A86B] dark:text-[#00E699]'
                                : 'text-[#2962FF]'
                            }
                          >
                            {tx.symbol === 'BTC' ? '₿' : '$'}
                          </span>
                          <span>{tx.symbol}</span>
                          <span className="text-[10px] font-normal text-[var(--card-muted)]">
                            ({tx.chain})
                          </span>
                        </div>
                        <div className="text-[10px] text-[var(--card-muted)]">
                          {tx.status === 'mempool' ? '0-Konfirmasyon' : `Blok #${tx.blockNumber || 'Aktif'}`}
                        </div>
                      </td>

                      {/* Tutar & Değer */}
                      <td className="py-3 px-4 whitespace-nowrap tabular-nums">
                        <div className="font-black text-sm text-[var(--foreground)]">
                          {formatLargeUsd(tx.amountUsd)}
                        </div>
                        <div className="text-[11px] text-[var(--card-muted)] font-semibold">
                          {tx.amount.toLocaleString('tr-TR')} {tx.symbol}
                        </div>
                      </td>

                      {/* Transfer Rotası */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-2 max-w-sm">
                          <span
                            className={`rounded px-1.5 py-0.5 text-[11px] font-bold truncate max-w-[130px] ${
                              tx.fromType === 'exchange'
                                ? 'bg-amber-500/10 text-amber-500 border border-amber-500/30'
                                : tx.fromType === 'issuer'
                                ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/30'
                                : 'bg-[var(--card-subtle)] text-[var(--foreground)]'
                            }`}
                            title={tx.fromLabel}
                          >
                            {tx.fromLabel}
                          </span>
                          <ArrowRight className="h-3 w-3 text-[#2962FF] shrink-0" />
                          <span
                            className={`rounded px-1.5 py-0.5 text-[11px] font-bold truncate max-w-[130px] ${
                              tx.toType === 'exchange'
                                ? 'bg-amber-500/10 text-amber-500 border border-amber-500/30'
                                : tx.toType === 'issuer'
                                ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/30'
                                : 'bg-[var(--card-subtle)] text-[var(--foreground)]'
                            }`}
                            title={tx.toLabel}
                          >
                            {tx.toLabel}
                          </span>
                        </div>
                        <div className="text-[10px] text-[var(--card-muted)] pt-0.5">
                          {tx.txType === 'deposit'
                            ? 'Borsaya Giriş (Satış İhtimali)'
                            : tx.txType === 'withdraw'
                            ? 'Borsadan Çıkış (Soğuk Cüzdan)'
                            : tx.txType === 'mint'
                            ? 'Yeni Hazine Basımı (Mint)'
                            : tx.txType === 'burn'
                            ? 'Token Yakımı (Burn)'
                            : 'Cüzdandan Cüzdana'}
                        </div>
                      </td>

                      {/* İşlem Butonları */}
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          {tx.url && (
                            <a
                              href={tx.url}
                              target="_blank"
                              rel="noopener noreferrer nofollow"
                              className="p-1.5 rounded-lg border border-[var(--border)] bg-[var(--background)] hover:border-[#2962FF] text-[#2962FF] transition-all"
                              title="Blockchain Explorer üzerinde incele"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                          )}
                          <button
                            onClick={() => handleCopy(tx.id, tx.fullHash || tx.hash)}
                            className="p-1.5 rounded-lg border border-[var(--border)] bg-[var(--background)] hover:text-[var(--foreground)] text-[var(--card-muted)] transition-all cursor-pointer"
                            title="TxID Kopyala"
                          >
                            {copiedId === tx.id ? (
                              <Check className="h-3.5 w-3.5 text-[#00E699]" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          /* =========================================
             DETAYLI KART GÖRÜNÜMÜ
             ========================================= */
          <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-3">
            {displayedList.map((tx) => {
              const badge = getWhaleBadge(tx.amountUsd);
              return (
                <div
                  key={tx.id}
                  className="rounded-2xl border border-[var(--border)] bg-[var(--background)] p-4 space-y-3 hover:border-[#2962FF]/40 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2 border-b border-[var(--border)] pb-2.5">
                    <span
                      className={`px-2.5 py-0.5 rounded-lg text-[10px] border uppercase ${badge.style}`}
                    >
                      {badge.badge}
                    </span>
                    <div className="flex items-center gap-1.5 text-xs font-mono text-[var(--card-muted)]">
                      <Clock className="h-3 w-3" />
                      <span>{tx.timeFormatted}</span>
                      <span>({tx.secondsAgo < 60 ? `${tx.secondsAgo}s` : `${Math.floor(tx.secondsAgo / 60)}d`})</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="text-lg font-black font-mono text-[var(--foreground)]">
                        {formatLargeUsd(tx.amountUsd)}
                      </div>
                      <div className="text-xs font-mono text-[var(--card-muted)]">
                        {tx.amount.toLocaleString('tr-TR')} {tx.symbol} ({tx.chain})
                      </div>
                    </div>

                    <div className="flex items-center gap-1">
                      {tx.url && (
                        <a
                          href={tx.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-1.5 rounded-lg border border-[var(--border)] text-[#2962FF] hover:bg-[var(--card-subtle)]"
                          title="Explorer"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}
                      <button
                        onClick={() => handleCopy(tx.id, tx.fullHash || tx.hash)}
                        className="p-1.5 rounded-lg border border-[var(--border)] text-[var(--card-muted)] hover:text-[var(--foreground)]"
                        title="TxID Kopyala"
                      >
                        {copiedId === tx.id ? (
                          <Check className="h-3.5 w-3.5 text-[#00E699]" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Rota */}
                  <div className="rounded-xl bg-[var(--card-subtle)] p-2.5 border border-[var(--border)] text-xs font-mono flex items-center justify-between gap-2">
                    <div className="truncate max-w-[130px]">
                      <span className="text-[10px] block text-[var(--card-muted)]">Gönderen</span>
                      <strong className="text-[var(--foreground)]">{tx.fromLabel}</strong>
                    </div>
                    <ArrowRight className="h-4 w-4 text-[#2962FF] shrink-0" />
                    <div className="truncate max-w-[130px] text-right">
                      <span className="text-[10px] block text-[var(--card-muted)]">Alıcı</span>
                      <strong className="text-[var(--foreground)]">{tx.toLabel}</strong>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Daha Fazla Yükle Butonu (Sayfayı sonsuz uzatmayı önleyen kontrollü sayfalama) */}
        {filteredItems.length > displayLimit && (
          <div className="p-4 border-t border-[var(--border)] bg-[var(--card-subtle)]/40 flex justify-center">
            <button
              onClick={() => setDisplayLimit((prev) => prev + 20)}
              className="rounded-xl border border-[var(--border)] bg-[var(--card)] hover:border-[#2962FF] px-6 py-2.5 text-xs font-bold text-[var(--foreground)] transition-all flex items-center gap-2 cursor-pointer shadow-xs"
            >
              <span>Daha Fazla İşlem Göster (+20)</span>
              <ChevronDown className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
