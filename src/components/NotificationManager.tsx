'use client';

import React, { useEffect, useState, useRef, useCallback } from 'react';
import Link from 'next/link';
import { Bell, X, ArrowUpRight, Volume2, ShieldAlert } from 'lucide-react';
import { useTickers } from '../context/TickerContext';
import { evaluatePriceAlarms, PriceAlarm } from '../lib/price-alarms';
import { playAlarmAudio } from '../lib/alarm-audio';
import { formatUsd } from '../lib/format';
import { COINS_CLIENT_DATA as COINS_DATA } from '../lib/coins-client';
import { loadPrefs, savePrefs } from '../lib/prefs';
import { useLiquidationUnified } from '../lib/useLiquidationUnified';

interface PortfolioStore {
  holdings: any[];
  alarms: PriceAlarm[];
  soundEnabled?: boolean;
}

interface ActiveToast {
  id: string;
  title: string;
  message: string;
  symbol?: string;
  slug?: string;
  type: 'alarm' | 'liquidation' | 'permission' | 'whale';
  timestamp: number;
}

const PORTFOLIO_KEY = 'kriptonik-portfolio';

export default function NotificationManager() {
  const { getTicker } = useTickers();
  const liq = useLiquidationUnified();
  const [toasts, setToasts] = useState<ActiveToast[]>([]);
  const lastProcessedLiqCount = useRef<number | null>(null);
  const isChecking = useRef(false);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback((toast: ActiveToast) => {
    setToasts((prev) => [toast, ...prev.slice(0, 3)]); // En fazla 4 aktif toast
    // 8 saniye sonra otomatik kaldır
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== toast.id));
    }, 8000);
  }, []);

  // Fiyat Alarmlarını Arka Planda Değerlendir
  const checkAlarms = useCallback(() => {
    if (typeof window === 'undefined' || isChecking.current) return;
    isChecking.current = true;

    try {
      const raw = window.localStorage.getItem(PORTFOLIO_KEY);
      if (!raw) return;
      const store: PortfolioStore = JSON.parse(raw);
      if (!Array.isArray(store?.alarms) || store.alarms.length === 0) return;

      const activeAlarms = store.alarms.filter((a) => !a.triggered);
      if (activeAlarms.length === 0) return;

      const result = evaluatePriceAlarms(store.alarms, (sym) => getTicker(sym)?.price);

      if (result.fired.length > 0) {
        // Güncellenmiş store'u kaydet
        store.alarms = result.alarms;
        window.localStorage.setItem(PORTFOLIO_KEY, JSON.stringify(store));

        for (const alarm of result.fired) {
          const tick = getTicker(alarm.symbol);
          const currPrice = tick?.price ?? alarm.targetUsd;
          const coin = COINS_DATA.find((c) => c.symbol === alarm.symbol);
          const slug = coin?.slug ?? 'bitcoin';

          const title = `Kriptonik · ${alarm.symbol} Fiyat Alarmı`;
          const body = `${alarm.direction === 'above' ? '↑' : '↓'} Hedef: ${formatUsd(
            alarm.targetUsd
          )} · Güncel: ${formatUsd(currPrice)}`;

          // 1. Sistem Masaüstü / Mobil Bildirimi
          if (
            typeof Notification !== 'undefined' &&
            Notification.permission === 'granted'
          ) {
            try {
              const n = new Notification(title, {
                body,
                icon: '/icon-192.png',
                tag: alarm.id,
              });
              n.onclick = () => {
                window.focus();
                window.location.href = `/kripto/${slug}/`;
              };
            } catch {
              // Bazı mobil tarayıcılarda Notification instance oluşturulamayabilir
            }
          }

          // 2. Sesli Alarm
          if (store.soundEnabled) {
            void playAlarmAudio();
          }

          // 3. Ekran İçi Görsel Toast
          addToast({
            id: 'alarm-' + alarm.id + '-' + Date.now(),
            title,
            message: body,
            symbol: alarm.symbol,
            slug,
            type: 'alarm',
            timestamp: Date.now(),
          });
        }
      }
    } catch {
      // JSON veya localStorage hatası
    } finally {
      isChecking.current = false;
    }
  }, [getTicker, addToast]);

  // Periyodik kontrol
  useEffect(() => {
    checkAlarms();
    const interval = setInterval(checkAlarms, 8000);
    return () => clearInterval(interval);
  }, [checkAlarms]);

  // Büyük Tasfiye Uyarısı (> $1M) Kontrolü
  useEffect(() => {
    const prefs = loadPrefs();
    if (!prefs.liquidationAlerts) return;

    const totalCount = liq.display.count ?? 0;
    if (lastProcessedLiqCount.current === null) {
      lastProcessedLiqCount.current = totalCount;
      return;
    }

    // Yeni tasfiye dalgası var mı?
    if (totalCount > lastProcessedLiqCount.current + 50) {
      lastProcessedLiqCount.current = totalCount;
      const title = 'Kriptonik · Yüksek Tasfiye Dalgası';
      const body = `Son dakikalarda ${liq.display.mode === 'real24' ? '24s' : 'canlı'} tasfiye hacmi arttı: ${formatUsd(
        liq.display.totalUsd ?? 0
      )}`;

      if (
        typeof Notification !== 'undefined' &&
        Notification.permission === 'granted'
      ) {
        try {
          new Notification(title, {
            body,
            icon: '/icon-192.png',
            tag: 'liq-spike',
          });
        } catch {}
      }

      addToast({
        id: 'liq-' + Date.now(),
        title,
        message: body,
        slug: 'likidasyon',
        type: 'liquidation',
        timestamp: Date.now(),
      });
    }
  }, [liq.display.count, liq.display.totalUsd, liq.display.mode, addToast]);

  // Büyük Balina Transfer Uyarısı (≥ 50 BTC veya ≥ $5M Stablecoin) Kontrolü
  const seenTxRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    let active = true;
    const checkWhales = async () => {
      const prefs = loadPrefs();
      if (!prefs.whaleAlerts) return;

      try {
        // 1. Bitcoin Mempool
        const res = await fetch('/api/mempool?kind=recent', {
          headers: { Accept: 'application/json' },
          signal: AbortSignal.timeout(6000),
        });
        if (res.ok) {
          const j = await res.json();
          const items = j.items;
          if (Array.isArray(items) && active) {
            for (const tx of items.slice(0, 10)) {
              const btc = tx.value ? tx.value / 1e8 : 0;
              if (btc >= 50 && !seenTxRef.current.has(tx.txid)) {
                seenTxRef.current.add(tx.txid);
                const title = `🐋 Kriptonik · Mega Balina Transferi (${btc.toFixed(1)} BTC)`;
                const body = `Zincir üzerinde onaysız büyük transfer tespit edildi: ${btc.toFixed(1)} BTC.`;

                if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
                  try {
                    new Notification(title, { body, icon: '/icon-192.png', tag: 'whale-' + tx.txid });
                  } catch {}
                }

                addToast({
                  id: 'whale-' + tx.txid,
                  title,
                  message: body,
                  slug: 'balina-takibi',
                  type: 'whale',
                  timestamp: Date.now(),
                });
                break;
              }
            }
          }
        }

        // 2. EVM Stablecoin
        const evmRes = await fetch('/api/whale-evm', {
          headers: { Accept: 'application/json' },
          signal: AbortSignal.timeout(6000),
        });
        if (evmRes.ok && active) {
          const evmJ = await evmRes.json();
          if (Array.isArray(evmJ.items)) {
            for (const item of evmJ.items.slice(0, 5)) {
              if (item.amount >= 5_000_000 && !seenTxRef.current.has(item.id)) {
                seenTxRef.current.add(item.id);
                const title = `🐋 Kriptonik · Mega Balina ($${(item.amount / 1e6).toFixed(1)}M ${item.symbol})`;
                const body = `${item.chain} üzerinde $${(item.amount / 1e6).toFixed(1)}M ${item.symbol} hareketi tespit edildi.`;

                if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
                  try {
                    new Notification(title, { body, icon: '/icon-192.png', tag: 'whale-' + item.id });
                  } catch {}
                }

                addToast({
                  id: 'whale-' + item.id,
                  title,
                  message: body,
                  slug: 'balina-takibi',
                  type: 'whale',
                  timestamp: Date.now(),
                });
                break;
              }
            }
          }
        }
      } catch {}
    };

    checkWhales();
    const interval = setInterval(checkWhales, 25000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [addToast]);

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      aria-label="Anlık Bildirimler"
      className="fixed bottom-20 right-4 sm:bottom-6 sm:right-6 z-[999] flex flex-col gap-2 max-w-sm w-full pointer-events-none"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="pointer-events-auto rounded-2xl border border-[var(--border)] bg-[var(--card)]/95 backdrop-blur-md p-4 shadow-2xl animate-in slide-in-from-bottom-5 duration-200"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#2962FF]/15 text-[#2962FF]">
                {toast.type === 'liquidation' ? (
                  <ShieldAlert className="h-4 w-4 text-amber-500" />
                ) : toast.type === 'whale' ? (
                  <span className="text-base">🐋</span>
                ) : (
                  <Bell className="h-4 w-4" />
                )}
              </span>
              <div>
                <p className="font-bold text-xs text-[var(--foreground)]">
                  {toast.title}
                </p>
                <p className="mt-0.5 text-xs text-[var(--card-muted)] font-mono">
                  {toast.message}
                </p>
                {toast.slug && (
                  <Link
                    href={
                      toast.type === 'liquidation'
                        ? '/likidasyon/'
                        : toast.type === 'whale'
                        ? '/balina-takibi/'
                        : `/kripto/${toast.slug}/`
                    }
                    onClick={() => removeToast(toast.id)}
                    className="mt-2 inline-flex items-center gap-1 text-[11px] font-bold text-[#2962FF] hover:underline"
                  >
                    <span>İncele</span>
                    <ArrowUpRight className="h-3 w-3" />
                  </Link>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => removeToast(toast.id)}
              aria-label="Bildirimi kapat"
              className="text-[var(--card-muted)] hover:text-[var(--foreground)] p-1 rounded-lg"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
