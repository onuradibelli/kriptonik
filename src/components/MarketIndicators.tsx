'use client';

import { useEffect, useState } from 'react';
import { Hourglass, TrendingUp, Activity, RefreshCw } from 'lucide-react';
import { useTickers } from '../context/TickerContext';
import {useSharedResource} from '../lib/useSharedResource';

/**
 * P3-5: Ek piyasa göstergeleri (gerçek veri, sentetik yok):
 *  - Bitcoin halving geri sayımı: mempool.space canlı blok yüksekliği → 1.050.000 bloğa kalan
 *  - ETH/BTC oranı: Binance ETHUSDT / BTCUSDT canlı fiyatları
 *  - BTC dominansı için gerekli serbest API (CoinGecko) Worker'dan engelli — gösterilmez
 */

const HALVING_BLOCK = 1_050_000; // Nisan 2024 halving 840.000'de; sonraki 1.050.000
const AVG_BLOCK_MIN = 10; // BTC hedef blok süresi

interface HalvingState {
  tipHeight: number | null;
  fetchedAt: number | null;
}

export default function MarketIndicators() {
  const { getTicker } = useTickers();
  const {data:globalMarket,isFresh:globalFresh,error:globalError,loading:globalLoading,refresh:refreshGlobal}=useSharedResource<any>('/api/market-global',300000);
  const [halving, setHalving] = useState<HalvingState>({ tipHeight: null, fetchedAt: null });
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    try {
      const res = await fetch('/api/mempool?kind=height', { headers: { Accept: 'application/json' } });
      if (!res.ok) throw new Error('ok');
      const h = Number((await res.json()).height);
      if (!Number.isFinite(h)) throw new Error('ok');
      setHalving({ tipHeight: h, fetchedAt: Date.now() });
      setError(null);
    } catch {
      setError('Veri alınamadı');
    }
  };

  useEffect(() => {
    load();
    const iv = setInterval(load, 5 * 60 * 1000);
    return () => clearInterval(iv);
  }, []);

  const btcPrice = getTicker('BTC')?.price ?? null;
  const ethPrice = getTicker('ETH')?.price ?? null;
  const ethBtc = btcPrice && ethPrice ? ethPrice / btcPrice : null;

  const remaining = halving.tipHeight !== null ? HALVING_BLOCK - halving.tipHeight : null;
  const days = remaining !== null && remaining > 0 ? Math.round((remaining * AVG_BLOCK_MIN) / (60 * 24)) : null;
  const progress = halving.tipHeight !== null ? Math.min(100, Math.max(0, ((halving.tipHeight - 840_000) / (HALVING_BLOCK - 840_000)) * 100)) : null;

  const etaDate = (() => {
    if (halving.fetchedAt === null || days === null || days < 0) return null;
    return new Date(halving.fetchedAt + days * 24 * 3600 * 1000).toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' });
  })();

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {/* Halving geri sayımı */}
      <div className="panel-card p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-black text-[var(--foreground)] flex items-center gap-2">
            <Hourglass className="h-4 w-4 text-[#F0B90B]" />
            Bitcoin Halving Geri Sayımı
          </h3>
          <button onClick={load} aria-label="Yenile" className="p-1 rounded hover:bg-[var(--card-subtle)] text-[var(--card-muted)]">
            <RefreshCw className="h-3.5 w-3.5" />
          </button>
        </div>
        {remaining !== null && remaining > 0 ? (
          <>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-black font-mono text-[var(--foreground)]">{remaining.toLocaleString('tr-TR')}</span>
              <span className="text-xs text-[var(--card-muted)]">blok kaldı</span>
            </div>
            <div className="h-2 w-full rounded-full bg-[var(--border)] overflow-hidden">
              <div className="h-full rounded-full bg-gradient-to-r from-[#F0B90B] to-[#F2C14E]" style={{ width: `${progress ?? 0}%` }} />
            </div>
            <div className="flex items-center justify-between text-[11px] font-mono text-[var(--card-muted)]">
              <span>≈ {days} gün · {etaDate}</span>
              <span>Blok {halving.tipHeight?.toLocaleString('tr-TR')} / 1.050.000</span>
            </div>
            <p className="text-[11px] text-[var(--card-muted)]">
              Halving'de blok ödülü %50 düşer (3,125 → 1,5625 BTC). Kaynak: mempool.space · {halving.fetchedAt ? new Date(halving.fetchedAt).toLocaleTimeString('tr-TR') : ''}
            </p>
          </>
        ) : (
          <div className="text-xs text-[var(--card-muted)] py-4 border border-dashed border-[var(--border)] rounded-lg text-center">
            {error || 'Yükleniyor…'}
          </div>
        )}
      </div>

      {/* ETH/BTC oranı */}
      <div className="panel-card p-5 space-y-3">
        <h3 className="text-sm font-black text-[var(--foreground)] flex items-center gap-2">
          <Activity className="h-4 w-4 text-[#2962FF]" />
          ETH/BTC Oranı
        </h3>
        {ethBtc !== null ? (
          <>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-black font-mono text-[var(--foreground)]">{ethBtc.toFixed(5)}</span>
              <span className={`text-xs font-mono font-bold ${ethBtc >= 0.05 ? 'text-[#00C087]' : 'text-[var(--card-muted)]'}`}>
                <TrendingUp className="h-3.5 w-3.5 inline" /> 1 ETH = {ethBtc.toFixed(5)} BTC
              </span>
            </div>
            <div className="text-[11px] text-[var(--card-muted)] font-mono">
              ETH ${ethPrice?.toLocaleString('tr-TR', { maximumFractionDigits: 0 })} · BTC ${btcPrice?.toLocaleString('tr-TR', { maximumFractionDigits: 0 })}
            </div>
            <p className="text-[11px] text-[var(--card-muted)] leading-relaxed">
              Oran, ETH fiyatının BTC fiyatına bölümüdür. Aynı andaki taze spot fiyatlardan hesaplanır; altcoin sezonunu veya gelecek fiyatı tek başına göstermez.
            </p>
          </>
        ) : (
          <div className="text-xs text-[var(--card-muted)] py-4 border border-dashed border-[var(--border)] rounded-lg text-center">
            Canlı fiyat bekleniyor…
          </div>
        )}
      </div>
      <div className="panel-card p-5 space-y-3"><div className="flex justify-between gap-2"><h3 className="text-sm font-black">Bitcoin dominansı</h3><button onClick={refreshGlobal} aria-label="Bitcoin dominansını yenile" className="text-xs underline">Yenile</button></div><div className="text-3xl font-black font-mono">{globalFresh&&globalMarket?.btcDominancePct!=null?`%${Number(globalMarket.btcDominancePct).toFixed(2)}`:'—'}</div><p className="text-xs text-[var(--card-muted)]">{globalLoading?'Kaynaklar kontrol ediliyor…':globalError?'Kaynağa erişilemedi; yeniden deneyebilirsiniz.':`Kaynak: ${globalMarket?.source||'—'}${globalMarket?.stale?' · Son başarılı kayıt (gecikmiş)':''}. Sağlayıcının kapsadığı piyasa değerleri içindeki BTC payıdır.`}</p>{globalMarket&&<p className="text-xs text-[var(--card-muted)]">{globalMarket.dataUpdatedAt?`Veri zamanı: ${new Date(globalMarket.dataUpdatedAt).toLocaleString('tr-TR')}`:'Sağlayıcı veri zamanı bildirmiyor.'} API kontrolü: {new Date(globalMarket.fetchedAt).toLocaleString('tr-TR')}. Fiyat öngörüsü değildir.</p>}</div>
    </div>
  );
}
