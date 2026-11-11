'use client';

import { useEffect, useMemo, useState, useCallback } from 'react';
import Link from 'next/link';
import CoinIcon from './CoinIcon';
import { useTickers } from '../context/TickerContext';
import { formatUsd, formatTry } from '../lib/format';
import { COINS_CLIENT_DATA as COINS_DATA } from '../lib/coins-client';
import { useLiveKurTr } from '../lib/useLiveKurTr';
import { Bell, BellOff, Plus, Trash2, TrendingUp, TrendingDown, Wallet, Info } from 'lucide-react';

/**
 * P3-6 + P3-2: İzleme listesi + portföy takibi + fiyat alarmları.
 * Hesapsız, sunucusuz — tamamen localStorage (kriptonik-portfolio). Canlı veri TickerContext'ten.
 * Alarmlar tarayıcı Notification API ile çalışır; sekme açıkken kontrol edilir.
 */

interface Holding {
  id: string;
  slug: string;
  symbol: string;
  amount: number;
  costUsd: number; // ortalama maliyet
}

interface Alarm {
  id: string;
  symbol: string;
  targetUsd: number;
  direction: 'above' | 'below';
  triggered?: boolean;
}

const STORE_KEY = 'kriptonik-portfolio';

interface PortfolioStore {
  holdings: Holding[];
  alarms: Alarm[];
  a2hsDismissed?: boolean;
}

const EMPTY: PortfolioStore = { holdings: [], alarms: [] };

function loadStore(): PortfolioStore {
  if (typeof window === 'undefined') return EMPTY;
  try {
    const raw = localStorage.getItem(STORE_KEY);
    return raw ? { ...EMPTY, ...JSON.parse(raw) } : EMPTY;
  } catch {
    return EMPTY;
  }
}

function saveStore(s: PortfolioStore) {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify({ holdings: s.holdings, alarms: s.alarms }));
  } catch {
    /* depolama dolu/kapalı — sessiz geç */
  }
}

const fmt = (v: number | null | undefined, frac = 2) =>
  v === null || v === undefined ? '—' : v.toLocaleString('tr-TR', { maximumFractionDigits: frac });

export default function PortfolioClient() {
  const { getTicker, isWsActive } = useTickers();
  const { usdtTry } = useLiveKurTr();
  const [store, setStore] = useState<PortfolioStore>(EMPTY);
  const [notifState, setNotifState] = useState<'default' | 'granted' | 'denied' | 'unsupported'>('unsupported');
  const [selSlug, setSelSlug] = useState('bitcoin');
  const [amount, setAmount] = useState('');
  const [cost, setCost] = useState('');
  const [alarmSymbol, setAlarmSymbol] = useState('BTC');
  const [alarmTarget, setAlarmTarget] = useState('');
  const [alarmDir, setAlarmDir] = useState<'above' | 'below'>('above');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    setStore(loadStore());
    if (typeof Notification !== 'undefined') setNotifState(Notification.permission);
    else if (typeof window !== 'undefined') setNotifState('unsupported');
  }, []);

  const update = useCallback((next: PortfolioStore) => {
    setStore(next);
    saveStore(next);
  }, []);

  const symbols = useMemo(() => [...new Set(store.holdings.map((h) => h.symbol))], [store.holdings]);

  const livePrice = useCallback(
    (symbol: string): number | null => {
      const t = getTicker(symbol);
      return t?.price ?? null;
    },
    [getTicker]
  );

  // P3-2: Alarm kontrolü — canlı fiyat geldiğinde ve her 30 sn'de bir.
  // Fonksiyonel setState kullanılır (stale closure + gereksiz render önlenir).
  useEffect(() => {
    if (mounted && notifState === 'granted') {
      const check = () => {
        setStore((prev) => {
          if (prev.alarms.length === 0) return prev;
          let fired = false;
          const stillActive: Alarm[] = [];
          for (const a of prev.alarms) {
            const p = getTicker(a.symbol)?.price ?? null;
            if (p === null) { stillActive.push(a); continue; }
            const hit = a.direction === 'above' ? p >= a.targetUsd : p <= a.targetUsd;
            if (hit && !a.triggered) {
              fired = true;
              try {
                new Notification(`Kriptonik Alarm: ${a.symbol}`, {
                  body: `${a.symbol} ${a.direction === 'above' ? '⬆' : '⬇'} hedef ${fmt(a.targetUsd)} → şimdi ${fmt(p)}`,
                  icon: '/icon-192.png',
                });
              } catch { /* bildirim gösterilemedi */ }
            } else if (!hit) {
              stillActive.push({ ...a, triggered: false });
            }
          }
          if (!fired && stillActive.length === prev.alarms.length) return prev;
          const next = { ...prev, alarms: stillActive };
          saveStore(next);
          return next;
        });
      };
      check();
      const iv = setInterval(check, 30000);
      return () => clearInterval(iv);
    }
  }, [notifState, getTicker, mounted]);

  const askPermission = async () => {
    if (typeof Notification === 'undefined') return;
    try {
      const res = await Notification.requestPermission();
      setNotifState(res as NotificationPermission);
    } catch { /* reddedildi */ }
  };

  const portfolioStats = useMemo(() => {
    let totalValue = 0;
    let totalCost = 0;
    const rows = store.holdings.map((h) => {
      const price = livePrice(h.symbol);
      const value = price !== null ? h.amount * price : null;
      const pnl = value !== null ? value - h.amount * h.costUsd : null;
      if (value !== null) totalValue += value;
      totalCost += h.amount * h.costUsd;
      return { ...h, price, value, pnl };
    });
    const totalPnl = rows.every((r) => r.pnl === null) ? null : totalValue - totalCost;
    return { rows, totalValue, totalCost, totalPnl };
  }, [store.holdings, livePrice]);

  const addHolding = () => {
    const coin = COINS_DATA.find((c) => c.slug === selSlug);
    const a = parseFloat(amount.replace(',', '.'));
    const c = parseFloat(cost.replace(',', '.'));
    if (!coin || !Number.isFinite(a) || a <= 0 || !Number.isFinite(c) || c < 0) return;
    update({ ...store, holdings: [...store.holdings, { id: Date.now().toString(36), slug: coin.slug, symbol: coin.symbol, amount: a, costUsd: c }] });
    setAmount('');
    setCost('');
  };

  const addAlarm = () => {
    const t = parseFloat(alarmTarget.replace(',', '.'));
    if (!Number.isFinite(t) || t <= 0) return;
    update({ ...store, alarms: [...store.alarms, { id: Date.now().toString(36), symbol: alarmSymbol, targetUsd: t, direction: alarmDir }] });
    setAlarmTarget('');
  };

  const popularSymbols = ['BTC', 'ETH', 'SOL', 'XRP', 'DOGE', 'BNB', 'ADA', 'AVAX', 'LINK', 'TRX'];

  if (!mounted) {
    return (
      <div className="panel-card p-6 text-sm text-[var(--card-muted)]">
        Portföy verileri tarayıcınızdan yükleniyor…
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Özet */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="panel-card p-4">
          <div className="text-xs text-[var(--card-muted)] font-semibold">Toplam Değer</div>
          <div className="text-xl font-black font-mono text-[var(--foreground)] mt-1">
            {formatUsd(portfolioStats.totalValue || null)}
          </div>
          {usdtTry && portfolioStats.totalValue ? (
            <div className="text-[11px] text-[var(--card-muted)] font-mono">{formatTry(portfolioStats.totalValue * usdtTry)}</div>
          ) : null}
        </div>
        <div className="panel-card p-4">
          <div className="text-xs text-[var(--card-muted)] font-semibold">Toplam Kâr/Zarar</div>
          {portfolioStats.totalPnl === null ? (
            <div className="text-xl font-black text-[var(--card-muted)] mt-1">—</div>
          ) : (
            <>
              <div className={`text-xl font-black font-mono mt-1 ${portfolioStats.totalPnl >= 0 ? 'text-[#00C087]' : 'text-[#FF3B56]'}`}>
                {portfolioStats.totalPnl >= 0 ? '+' : ''}
                {fmt(portfolioStats.totalPnl, 2)} $
              </div>
              <div className="text-[11px] font-mono text-[var(--card-muted)]">
                {totalCostOrPct(portfolioStats)}
              </div>
            </>
          )}
        </div>
        <div className="panel-card p-4">
          <div className="text-xs text-[var(--card-muted)] font-semibold flex items-center gap-1.5">
            Canlı Bağlantı
            <span className={`h-1.5 w-1.5 rounded-full ${isWsActive ? 'bg-[#00C087]' : 'bg-amber-400'}`} />
          </div>
          <div className="text-[11px] text-[var(--card-muted)] mt-1 leading-relaxed">
            {isWsActive ? 'Binance WebSocket aktif' : 'REST ile sorgulanıyor'}
            <br />Veriler yalnızca bu tarayıcıda saklanır.
          </div>
        </div>
      </div>

      {/* Pozisyonlar */}
      <div className="panel-card p-5 sm:p-6 space-y-4">
        <h2 className="text-base font-black text-[var(--foreground)] flex items-center gap-2">
          <Wallet className="h-5 w-5 text-[#2962FF]" /> Pozisyonlarım
        </h2>
        {store.holdings.length === 0 ? (
          <p className="text-xs text-[var(--card-muted)] border border-dashed border-[var(--border)] rounded-xl p-6 text-center">
            Henüz pozisyon yok. Aşağıdaki formdan manuel giriş yapın — veriler cihazınızda (localStorage) kalır.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-[var(--card-muted)] text-left border-b border-[var(--border)]">
                  <th scope="col" className="py-2 pr-3 font-semibold">Varlık</th>
                  <th scope="col" className="py-2 pr-3 font-semibold text-right">Miktar</th>
                  <th scope="col" className="py-2 pr-3 font-semibold text-right">Maliyet</th>
                  <th scope="col" className="py-2 pr-3 font-semibold text-right">Canlı Fiyat</th>
                  <th scope="col" className="py-2 pr-3 font-semibold text-right">Değer</th>
                  <th scope="col" className="py-2 font-semibold text-right">K/Z</th>
                  <th scope="col" className="w-8"></th>
                </tr>
              </thead>
              <tbody className="font-mono">
                {portfolioStats.rows.map((r) => (
                  <tr key={r.id} className="border-b border-[var(--border)]">
                    <td className="py-2.5 pr-3">
                      <Link href={`/kripto/${r.slug}/`} className="flex items-center gap-2 font-sans font-bold text-[var(--foreground)] hover:text-[#2962FF]">
                        <CoinIcon symbol={r.symbol} size={18} />{r.symbol}
                      </Link>
                    </td>
                    <td className="py-2.5 pr-3 text-right">{fmt(r.amount, 6)}</td>
                    <td className="py-2.5 pr-3 text-right">{formatUsd(r.costUsd)}</td>
                    <td className="py-2.5 pr-3 text-right">{formatUsd(r.price)}</td>
                    <td className="py-2.5 pr-3 text-right">{formatUsd(r.value)}</td>
                    <td className={`py-2.5 text-right font-bold ${r.pnl === null ? 'text-[var(--card-muted)]' : r.pnl >= 0 ? 'text-[#00C087]' : 'text-[#FF3B56]'}`}>
                      {r.pnl === null ? '—' : `${r.pnl >= 0 ? '+' : ''}${fmt(r.pnl, 2)}$`}
                    </td>
                    <td className="py-2.5">
                      <button
                        onClick={() => update({ ...store, holdings: store.holdings.filter((h) => h.id !== r.id) })}
                        aria-label={`${r.symbol} pozisyonunu sil`}
                        className="p-1 rounded hover:bg-[var(--card-subtle)] text-[var(--card-muted)] hover:text-[#FF3B56]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pozisyon ekleme formu */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 items-end pt-2 border-t border-[var(--border)]">
          <label className="col-span-2 sm:col-span-1 block text-[11px] text-[var(--card-muted)]">
            Varlık
            <select value={selSlug} onChange={(e) => setSelSlug(e.target.value)} className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--background)] px-2 py-1.5 text-xs text-[var(--foreground)]">
              {COINS_DATA.slice(0, 50).map((c) => (
                <option key={c.slug} value={c.slug}>{c.name} ({c.symbol})</option>
              ))}
            </select>
          </label>
          <label className="block text-[11px] text-[var(--card-muted)]">
            Miktar
            <input value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="decimal" placeholder="0.25" className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--background)] px-2 py-1.5 text-xs font-mono text-[var(--foreground)]" />
          </label>
          <label className="block text-[11px] text-[var(--card-muted)]">
            Ort. Maliyet ($)
            <input value={cost} onChange={(e) => setCost(e.target.value)} inputMode="decimal" placeholder="65000" className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--background)] px-2 py-1.5 text-xs font-mono text-[var(--foreground)]" />
          </label>
          <button onClick={addHolding} className="col-span-1 flex items-center justify-center gap-1 rounded-lg bg-[#2962FF] text-white px-3 py-2 text-xs font-bold hover:bg-[#1e4fd6] transition-colors">
            <Plus className="h-3.5 w-3.5" /> Ekle
          </button>
        </div>
      </div>

      {/* Fiyat Alarmları (P3-2) */}
      <div className="panel-card p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h2 className="text-base font-black text-[var(--foreground)] flex items-center gap-2">
            {notifState === 'granted' ? <Bell className="h-5 w-5 text-[#00C087]" /> : <BellOff className="h-5 w-5 text-[var(--card-muted)]" />}
            Fiyat Alarmları
          </h2>
          {notifState === 'granted' ? (
            <span className="text-[11px] font-mono text-[#00C087]">Bildirimler açık</span>
          ) : notifState === 'denied' ? (
            <span className="text-[11px] font-mono text-[var(--card-muted)]">Tarayıcıda bildirim izni reddedildi — site ayarlarından açabilirsiniz</span>
          ) : notifState === 'unsupported' ? (
            <span className="text-[11px] font-mono text-[var(--card-muted)]">Bu tarayıcı bildirimleri desteklemiyor</span>
          ) : (
            <button onClick={askPermission} className="rounded-lg bg-[#00C087]/15 border border-[#00C087]/30 text-[#00C087] px-3 py-1.5 text-xs font-bold hover:bg-[#00C087]/25 transition-colors">
              Bildirimlere izin ver
            </button>
          )}
        </div>
        {store.alarms.length > 0 && (
          <ul className="space-y-1.5">
            {store.alarms.map((a) => (
              <li key={a.id} className="flex items-center justify-between text-xs font-mono border border-[var(--border)] rounded-lg px-3 py-2">
                <span className="text-[var(--foreground)]">
                  <strong>{a.symbol}</strong> {a.direction === 'above' ? '≥' : '≤'} {fmt(a.targetUsd)} $
                  <span className="ml-2 text-[var(--card-muted)] font-sans">({a.direction === 'above' ? 'yükselirse' : 'düşerse'})</span>
                </span>
                <span className="flex items-center gap-2">
                  {(() => {
                    const p = livePrice(a.symbol);
                    if (p === null) return <span className="text-[var(--card-muted)]">—</span>;
                    const hit = a.direction === 'above' ? p >= a.targetUsd : p <= a.targetUsd;
                    return hit ? (
                      <span className="inline-flex items-center gap-1 text-[#FF8A00] font-bold"><TrendingUp className="h-3 w-3" />Hedefe ulaştı</span>
                    ) : (
                      <span className="text-[var(--card-muted)]">şimdi {fmt(p)}</span>
                    );
                  })()}
                  <button
                    onClick={() => update({ ...store, alarms: store.alarms.filter((x) => x.id !== a.id) })}
                    aria-label="Alarmı sil"
                    className="p-1 rounded hover:bg-[var(--card-subtle)] text-[var(--card-muted)] hover:text-[#FF3B56]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </span>
              </li>
            ))}
          </ul>
        )}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 items-end">
          <label className="block text-[11px] text-[var(--card-muted)]">
            Sembol
            <select value={alarmSymbol} onChange={(e) => setAlarmSymbol(e.target.value)} className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--background)] px-2 py-1.5 text-xs text-[var(--foreground)]">
              {popularSymbols.map((s) => <option key={s}>{s}</option>)}
            </select>
          </label>
          <label className="block text-[11px] text-[var(--card-muted)]">
            Hedef ($)
            <input value={alarmTarget} onChange={(e) => setAlarmTarget(e.target.value)} inputMode="decimal" placeholder="80000" className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--background)] px-2 py-1.5 text-xs font-mono text-[var(--foreground)]" />
          </label>
          <label className="block text-[11px] text-[var(--card-muted)]">
            Koşul
            <select value={alarmDir} onChange={(e) => setAlarmDir(e.target.value as 'above' | 'below')} className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--background)] px-2 py-1.5 text-xs text-[var(--foreground)]">
              <option value="above">Yükselirse ≥</option>
              <option value="below">Düşerse ≤</option>
            </select>
          </label>
          <button onClick={addAlarm} className="flex items-center justify-center gap-1 rounded-lg bg-[#2962FF] text-white px-3 py-2 text-xs font-bold hover:bg-[#1e4fd6] transition-colors">
            <Bell className="h-3.5 w-3.5" /> Alarm Kur
          </button>
        </div>
        <p className="flex items-start gap-1.5 text-[11px] text-[var(--card-muted)]">
          <Info className="h-3.5 w-3.5 shrink-0 mt-0.5" />
          Alarmlar cihazınızda saklanır, sunucuya gönderilmez; sekme açıkken çalışır (tarayıcı bildirimi). E-posta/Telegram kanalları için 🔑 kurulum gerekir.
        </p>
      </div>
    </div>
  );
}

function totalCostOrPct(stats: { totalPnl: number | null; totalCost: number }): string {
  if (stats.totalPnl === null || stats.totalCost <= 0) return '—';
  const pct = (stats.totalPnl / stats.totalCost) * 100;
  return `(%${pct >= 0 ? '+' : ''}${pct.toFixed(2)})`;
}
