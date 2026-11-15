'use client';
import type {LiveTicker} from '../context/TickerContext';

import React, { useState, useMemo, useRef, useEffect } from 'react';
import {createPortal} from 'react-dom';
import Link from 'next/link';
import { CoinData } from '../lib/types';
import { COINS_CLIENT_DATA as COINS_DATA } from '../lib/coins-client';
import { useLiveKurTr } from '../lib/useLiveKurTr';
import { computeSquarifiedTreemap, TreemapNode } from '../lib/squarify';
import CoinIcon from './CoinIcon';
import AlternativeMarketViews from './AlternativeMarketViews';
import {mapMetricValue,mapMetricLabel,mapMetricDisplay,isStablecoin,type MapMetric} from '../lib/market-map-metric';
import { 
  ChevronDown, 
  TrendingUp, 
  TrendingDown, 
  Maximize2,
  ExternalLink,
  Layers,
  Sparkles,
  Info,
  Tv,
  RotateCw,
  LayoutGrid
} from 'lucide-react';

interface CryptoMarketHeatmapGridProps {
  tickers: Record<string, LiveTicker>;
  /** Sayfa bazlı kategori filtresi (veri yerine filtre gönderilir — flight payload küçük kalır) */
  categoryFilter?: string;
}

type CoinFilter = 'ALL' | 'TOP30' | 'TOP50' | 'TOP100' | 'L1' | 'DEFI' | 'AI' | 'MEME';

// TradingView / Finviz style precise solid color palette
const getTradingViewColor = (change: number, isStable: boolean): { bg: string; text: string; hex: string; border: string } => {
  // Stablecoins near zero are rendered neutral slate-gray, matching TradingView Screenshot 2
  if (isStable || Math.abs(change) < 0.05) {
    return { 
      bg: 'bg-[#64748B] hover:bg-[#475569]', 
      text: 'text-white', 
      hex: '#64748B',
      border: 'border-white/20 dark:border-black/30'
    };
  }
  if (change >= 5.0) {
    return { 
      bg: 'bg-[#005A32] hover:bg-[#004727]', 
      text: 'text-white', 
      hex: '#005A32',
      border: 'border-emerald-300/30 dark:border-black/40'
    }; // Dark forest green
  }
  if (change >= 2.5) {
    return { 
      bg: 'bg-[#007A43] hover:bg-[#006839]', 
      text: 'text-white', 
      hex: '#007A43',
      border: 'border-emerald-300/30 dark:border-black/40'
    }; // Rich green
  }
  if (change >= 0.8) {
    return { 
      bg: 'bg-[#00A859] hover:bg-[#00934e]', 
      text: 'text-white', 
      hex: '#00A859',
      border: 'border-emerald-200/30 dark:border-black/40'
    }; // Emerald green
  }
  if (change > 0) {
    return { 
      bg: 'bg-[#10B981] hover:bg-[#059669]', 
      text: 'text-white', 
      hex: '#10B981',
      border: 'border-emerald-200/30 dark:border-black/40'
    }; // Soft light green
  }
  if (change > -0.8) {
    return { 
      bg: 'bg-[#F87171] hover:bg-[#ef4444]', 
      text: 'text-white', 
      hex: '#F87171',
      border: 'border-rose-200/30 dark:border-black/40'
    }; // Soft coral red
  }
  if (change > -2.5) {
    return { 
      bg: 'bg-[#EF4444] hover:bg-[#dc2626]', 
      text: 'text-white', 
      hex: '#EF4444',
      border: 'border-rose-300/30 dark:border-black/40'
    }; // Crimson red
  }
  if (change > -5.0) {
    return { 
      bg: 'bg-[#DC2626] hover:bg-[#b91c1c]', 
      text: 'text-white', 
      hex: '#DC2626',
      border: 'border-rose-300/30 dark:border-black/40'
    }; // Strong red
  }
  return { 
    bg: 'bg-[#991B1B] hover:bg-[#7f1d1d]', 
    text: 'text-white', 
    hex: '#991B1B',
    border: 'border-rose-400/30 dark:border-black/40'
  }; // Deep ruby red
};

function FullscreenPortal({active,children}:{active:boolean;children:React.ReactNode}){return active&&typeof document!=='undefined'?createPortal(children,document.body):<>{children}</>}

export default function CryptoMarketHeatmapGrid({ tickers, categoryFilter }: CryptoMarketHeatmapGridProps) {
  const [filterGroup, setFilterGroup] = useState<CoinFilter>('ALL');
  const kur = useLiveKurTr();
  const [isSectorMode, setIsSectorMode] = useState<boolean>(false);
  const [viewMode,setViewMode]=useState<'treemap'|'sector'|'grid'|'bubbles'|'horizon'>('treemap');
  const [fullscreen,setFullscreen]=useState(false);
  const [fullscreenError,setFullscreenError]=useState('');
  const [fallbackFullscreen,setFallbackFullscreen]=useState(false);
  const [currentTime, setCurrentTime] = useState('');
  const [autoCycle, setAutoCycle] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const controlsTimeoutRef = useRef<any>(null);

  // TV / Kiosk Modu Ekran Uyanık Tutma (WakeLock API)
  useEffect(() => {
    if (!fullscreen) return;
    let lock: any = null;
    if (typeof navigator !== 'undefined' && 'wakeLock' in navigator) {
      (navigator as any).wakeLock?.request('screen').then((l: any) => { lock = l; }).catch(() => {});
    }
    return () => {
      if (lock) lock.release?.().catch(() => {});
    };
  }, [fullscreen]);

  // Otomatik Döngü (Auto-Cycle): 15 saniyede bir görünüm değiştir
  useEffect(() => {
    if (!fullscreen || !autoCycle) return;
    const cycleModes: ('treemap' | 'sector' | 'horizon' | 'bubbles')[] = ['treemap', 'sector', 'horizon', 'bubbles'];
    const timer = setInterval(() => {
      setViewMode((prev) => {
        const idx = cycleModes.indexOf(prev as any);
        const nextMode = cycleModes[(idx + 1) % cycleModes.length];
        setIsSectorMode(nextMode === 'sector');
        return nextMode;
      });
    }, 15000);
    return () => clearInterval(timer);
  }, [fullscreen, autoCycle]);

  useEffect(() => {
    if (!fullscreen) return;
    const updateTime = () => {
      setCurrentTime(new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    };
    updateTime();
    const timer = setInterval(updateTime, 1000);
    return () => clearInterval(timer);
  }, [fullscreen]);

  const handleMouseMove = () => {
    setShowControls(true);
    if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
    if (fullscreen) {
      controlsTimeoutRef.current = setTimeout(() => setShowControls(false), 4500);
    }
  };

  const toggleTvMode = async () => {
    if (fullscreen) {
      if (fallbackFullscreen) {
        setFallbackFullscreen(false);
        setFullscreen(false);
      } else {
        try {
          if (document.fullscreenElement) await document.exitFullscreen();
        } catch {}
        setFullscreen(false);
      }
      return;
    }

    try {
      if (containerRef.current) {
        await containerRef.current.requestFullscreen();
        setFullscreen(true);
      }
    } catch {
      setFallbackFullscreen(true);
      setFullscreen(true);
    }
  };
  const panelRef=useRef<HTMLDivElement>(null);
  const toggleFullscreen=async()=>{if(fallbackFullscreen){setFallbackFullscreen(false);setFullscreen(false);return}try{if(document.fullscreenElement===containerRef.current)await document.exitFullscreen();else if(containerRef.current)await containerRef.current.requestFullscreen();setFullscreenError('')}catch{setFallbackFullscreen(true);setFullscreen(true);setFullscreenError('')}};
  useEffect(()=>{if(!fallbackFullscreen)return;const onKey=(event:KeyboardEvent)=>{if(event.key==='Escape'){setFallbackFullscreen(false);setFullscreen(false)}};document.addEventListener('keydown',onKey);return()=>document.removeEventListener('keydown',onKey)},[fallbackFullscreen]);
  useEffect(()=>{const update=()=>setFullscreen(document.fullscreenElement===containerRef.current);document.addEventListener('fullscreenchange',update);return()=>document.removeEventListener('fullscreenchange',update)},[]);
  const [weightMetric, setWeightMetric] = useState<MapMetric>('MARKET_CAP');
  const [hoveredCoin, setHoveredCoin] = useState<{
    coin: CoinData & { effectivePrice: number; effectiveChange: number };
    x: number;
    y: number;
  } | null>(null);

  useEffect(()=>{setHoveredCoin(null)},[viewMode]);

  const containerRef = useRef<HTMLDivElement>(null);
  const [canvasDimensions, setCanvasDimensions] = useState<{ width: number; height: number }>({
    width: 1100,
    height: 640
  });

  const usdtRate: number | null = kur.usdtTry;

  // Measure container dimensions for pixel-perfect squarified aspect ratio calculation
  useEffect(() => {
    const updateSize = () => {
      if (containerRef.current) {
        const w = containerRef.current.clientWidth;
        // Keep a golden 16:9 or 16:10 ratio on desktop, square-like on mobile
        const h = fullscreen ? Math.max(180, containerRef.current.clientHeight || window.innerHeight) : w > 768 ? Math.max(580, Math.round(w * 0.58)) : 500;
        setCanvasDimensions({ width: w, height: h });
      }
    };

    updateSize();
    window.addEventListener('resize', updateSize);
    const observer=typeof ResizeObserver!=='undefined'?new ResizeObserver(updateSize):null;if(containerRef.current)observer?.observe(containerRef.current);
    return () => {window.removeEventListener('resize', updateSize);observer?.disconnect()};
  }, [fullscreen]);

  // Map real-time Binance tickers and filter by category/limit
  const mappedCoins = useMemo(() => {
    const cat = (categoryFilter || 'ALL').toLowerCase();
    const preFiltered = cat === 'all'
      ? COINS_DATA
      : COINS_DATA.filter((c) => {
          const coinCat = (c.category || '').toLowerCase();
          if (cat === 'layer-1') return coinCat.includes('katman');
          if (cat === 'defi') return coinCat.includes('defi');
          if (cat === 'ai') return coinCat.includes('yapay') || coinCat.includes('ai');
          if (cat === 'meme') return coinCat.includes('meme');
          return true;
        });
    const list = preFiltered.filter(c=>!isStablecoin(c)&&!!tickers[c.binanceSymbol]).map((c) => {
      const liveTick = tickers[c.binanceSymbol];
      const livePrice = liveTick?.price ?? 0;
      const liveChange = liveTick?.change24h !== undefined ? liveTick.change24h : 0;

      return {
        ...c,
        effectivePrice: livePrice,
        effectiveChange: liveChange
      };
    });

    if (filterGroup === 'TOP30') return list.slice(0, 30);
    if (filterGroup === 'TOP50') return list.slice(0, 50);
    if (filterGroup === 'TOP100') return list.slice(0, 100);
    if (filterGroup === 'L1') {
      return list.filter((c) => (c.category || '').toLowerCase().includes('katman 1') || ['BTC', 'ETH', 'SOL', 'BNB', 'AVAX', 'SUI', 'ADA', 'NEAR'].includes(c.symbol));
    }
    if (filterGroup === 'DEFI') {
      return list.filter((c) => (c.category || '').toLowerCase().includes('defi') || ['UNI', 'AAVE', 'CRV', 'RAY', 'CAKE', 'JUP', 'ENA', 'LDO'].includes(c.symbol));
    }
    if (filterGroup === 'AI') {
      return list.filter((c) => (c.category || '').toLowerCase().includes('yapay zeka') || (c.category || '').toLowerCase().includes('ai') || ['TAO', 'RENDER', 'NEAR', 'WLD', 'FET'].includes(c.symbol));
    }
    if (filterGroup === 'MEME') {
      return list.filter((c) => (c.category || '').toLowerCase().includes('meme') || ['DOGE', 'SHIB', 'PEPE', 'WIF', 'BONK', 'FLOKI'].includes(c.symbol));
    }

    return list;
  }, [tickers, filterGroup, categoryFilter]);

  // Compute global treemap nodes (when Sector is OFF)
  const globalNodes = useMemo(() => {
    if (isSectorMode || mappedCoins.length === 0) return [];

    const items = mappedCoins.map((coin) => ({
      ...coin,
      id: coin.id,
      weight: Math.max(0.000001, mapMetricValue(coin,weightMetric)||0)
    }));

    return computeSquarifiedTreemap(items, {
      x: 0,
      y: 0,
      width: canvasDimensions.width,
      height: canvasDimensions.height
    });
  }, [mappedCoins, isSectorMode, weightMetric, canvasDimensions]);

  // Compute sector-partitioned treemap nodes (when Sector is ON)
  const sectorGroups = useMemo(() => {
    if (!isSectorMode || mappedCoins.length === 0) return [];

    const groups: Record<string, (CoinData & { effectivePrice: number; effectiveChange: number })[]> = {};
    mappedCoins.forEach((coin) => {
      const cat = coin.category || 'Diğer Altcoinler';
      if (!groups[cat]) groups[cat] = [];
      groups[cat].push(coin);
    });

    const sectorItems = Object.entries(groups).map(([category, coinList]) => {
      const totalWeight = coinList.reduce((sum, c) => {
        return sum + Math.max(0.000001, mapMetricValue(c,weightMetric)||0);
      }, 0);

      const avgChange = coinList.reduce((sum, c) => sum + c.effectiveChange, 0) / (coinList.length || 1);

      return {
        id: category,
        category,
        weight: totalWeight,
        avgChange,
        coinList
      };
    });

    const sectorRects = computeSquarifiedTreemap(sectorItems, {
      x: 0,
      y: 0,
      width: canvasDimensions.width,
      height: canvasDimensions.height
    });

    return sectorRects.map((sNode) => {
      const headerHeight = 24;
      const innerBounds = {
        x: sNode.x + 1,
        y: sNode.y + headerHeight,
        width: Math.max(10, sNode.width - 2),
        height: Math.max(10, sNode.height - headerHeight - 1)
      };

      const coinItems = sNode.data.coinList.map((coin: any) => ({
        ...coin,
        id: coin.id,
        weight: Math.max(0.000001, mapMetricValue(coin,weightMetric)||0)
      }));

      const coinNodes = computeSquarifiedTreemap(coinItems, innerBounds);

      return {
        sector: sNode.data,
        rect: sNode,
        nodes: coinNodes
      };
    });
  }, [mappedCoins, isSectorMode, weightMetric, canvasDimensions]);

  const formatPrice = (price: number) => {
    if (price >= 1000) return price.toLocaleString('tr-TR', { maximumFractionDigits: 0 });
    if (price >= 1) return price.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    if (price >= 0.001) return price.toFixed(4);
    return price.toFixed(6);
  };

  const formatLargeUsd = (usd: number) => {
    if (usd >= 1e12) return `$${(usd / 1e12).toFixed(2)}T`;
    if (usd >= 1e9) return `$${(usd / 1e9).toFixed(2)}B`;
    if (usd >= 1e6) return `$${(usd / 1e6).toFixed(1)}M`;
    return `$${(usd / 1e3).toFixed(0)}K`;
  };

  return (
    <div ref={panelRef} className="market-map-panel panel-card p-4 sm:p-5 space-y-4 select-none">
      <div className="space-y-4 pb-4 border-b border-[var(--border)]">
        {/* Üst Başlık: İkon, Başlık, Canlı Rozet, Varlık Sayısı ve TV Modu Butonu */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#2962FF]/15 text-[#2962FF] border border-[#2962FF]/25 font-bold shadow-xs">
              <LayoutGrid className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl sm:text-2xl font-black text-[var(--foreground)] tracking-tight">
                  Market Isı Şeması
                </h2>
                <span className="flex items-center gap-1.5 rounded-lg bg-[#00E699]/15 border border-[#00E699]/30 px-2.5 py-0.5 text-xs font-mono font-bold text-[#00E699]">
                  <span className="h-2 w-2 rounded-full bg-[#00E699] pulse-bull" />
                  CANLI AKIŞ
                </span>
              </div>
              <p className="text-xs text-[var(--card-muted)] mt-0.5 font-mono">
                <strong className="text-[var(--foreground)]">{mappedCoins.length} kripto varlık</strong> · Stabilcoinler hariç
              </p>
            </div>
          </div>

          {/* TV Modu (Tam Ekran) Butonu - Başlıkla Hizalı ve Vurgulu */}
          <button
            type="button"
            onClick={() => void toggleTvMode()}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-black transition-all cursor-pointer border shadow-xs shrink-0 ${
              fullscreen
                ? 'bg-[#2962FF] text-white border-[#2962FF] shadow-[0_0_15px_rgba(41,98,255,0.4)]'
                : 'bg-[#2962FF]/10 hover:bg-[#2962FF]/20 text-[#2962FF] border-[#2962FF]/30 hover:border-[#2962FF]/50'
            }`}
            aria-label="TV Modu (Tam Ekran)"
          >
            <Tv className="h-4 w-4" />
            <span>TV Modu (Tam Ekran)</span>
          </button>
        </div>

        {/* Tek ve Derli Toplu Kontrol Şeridi: Görünüm Sekmeleri + Kapsam + Gösterge */}
        <div className="grid grid-cols-1 lg:grid-cols-[auto_1fr] items-center gap-3 pt-1">
          {/* Görünüm Sekmeleri (Segmented Tabs) */}
          <div role="group" aria-label="Harita görünümü" className="flex items-center gap-1 p-1 rounded-xl bg-[var(--card-subtle)] border border-[var(--border)] overflow-x-auto no-scrollbar">
            {([
              ['treemap', 'Harita'],
              ['sector', 'Sektörler'],
              ['grid', 'Kartlar'],
              ['bubbles', 'Baloncuklar'],
              ['horizon', 'Ufuk Çizgisi']
            ] as const).map(([mode, label]) => (
              <button
                key={mode}
                type="button"
                aria-pressed={viewMode === mode}
                onClick={() => {
                  setViewMode(mode);
                  setIsSectorMode(mode === 'sector');
                }}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                  viewMode === mode
                    ? 'bg-[#2962FF] text-white shadow-xs'
                    : 'text-[var(--card-muted)] hover:text-[var(--foreground)] hover:bg-[var(--background)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Kapsam ve Gösterge Açılır Menüleri */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 py-1.5 text-xs">
              <span className="text-[11px] font-bold text-[var(--card-muted)] uppercase tracking-wider shrink-0">Kapsam:</span>
              <select
                aria-label="Varlık kapsamı seçimi"
                value={filterGroup}
                onChange={(e) => setFilterGroup(e.target.value as CoinFilter)}
                className="w-full bg-transparent font-bold text-[var(--foreground)] focus:outline-none cursor-pointer"
              >
                <option value="ALL">Tüm Varlıklar ({COINS_DATA.length})</option>
                <option value="TOP30">İlk 30 Büyük Varlık</option>
                <option value="TOP50">İlk 50 Varlık</option>
                <option value="TOP100">İlk 100 Varlık</option>
                <option value="L1">Katman 1 (L1)</option>
                <option value="DEFI">DeFi & DEX</option>
                <option value="AI">Yapay Zekâ (AI)</option>
                <option value="MEME">Meme Coinler</option>
              </select>
            </div>

            <div className="flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 py-1.5 text-xs">
              <span className="text-[11px] font-bold text-[var(--card-muted)] uppercase tracking-wider shrink-0">Gösterge:</span>
              <select
                aria-label="Gösterge seçimi"
                value={weightMetric}
                onChange={(e) => setWeightMetric(e.target.value as MapMetric)}
                className="w-full bg-transparent font-bold text-[var(--foreground)] focus:outline-none cursor-pointer"
              >
                <option value="MARKET_CAP">Piyasa Değeri</option>
                <option value="VOLUME">24s İşlem Hacmi</option>
                <option value="CHANGE">24s Fiyat Değişimi</option>
              </select>
            </div>
          </div>
        </div>

        <p className="text-[11px] text-[var(--card-muted)]">
          Seçili gösterge: <strong className="text-[var(--foreground)]">{mapMetricLabel(weightMetric)}</strong>{weightMetric === 'CHANGE' ? ' (büyüklük mutlak değişimi gösterir)' : ' (referans veri)'} · Renkler 24 saatlik getiri yönünü temsil eder.
        </p>
      </div>
      {fullscreenError&&<p role="status" className="text-xs text-red-500">{fullscreenError}</p>}
      {/* 2. SQUARIFIED TREEMAP CANVAS (TRADINGVIEW & FINVIZ STYLE) */}
      <FullscreenPortal active={fallbackFullscreen}><div
        ref={containerRef}
        style={{ height: fullscreen ? '100dvh' : `${canvasDimensions.height}px` }}
        className={"market-map-canvas w-full relative rounded-xl overflow-hidden border border-[var(--border)] bg-slate-900 shadow-inner "+(fallbackFullscreen?"is-fullscreen-fallback":"")}
        onMouseLeave={() => setHoveredCoin(null)}
        onMouseMove={handleMouseMove}
      >
        {fullscreen&&<div className={`market-fullscreen-controls flex items-center justify-between gap-3 bg-slate-950/95 backdrop-blur-md px-4 py-2 border-b border-slate-800 text-white z-50 transition-opacity duration-300 ${showControls?'opacity-100 pointer-events-auto':'opacity-0 pointer-events-none'}`}>
          <div className="flex items-center gap-3">
            <span className="font-black text-xs tracking-wider flex items-center gap-1.5 text-[#00E699]">
              <span className="h-2 w-2 rounded-full bg-[#00E699] pulse-bull" />
              KRİPTONİK TV · CANLI AKIŞ
            </span>
            {currentTime && (
              <span className="font-mono text-xs font-bold text-slate-300 bg-slate-800/80 px-2 py-0.5 rounded">
                {currentTime}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setAutoCycle(!autoCycle)}
              title={autoCycle ? 'Otomatik döngüyü durdur' : 'Görünümleri 15 saniyede bir otomatik döndür'}
              className={`px-2.5 py-1 rounded text-xs font-bold flex items-center gap-1.5 border transition-colors cursor-pointer ${
                autoCycle
                  ? 'bg-[#00E699]/20 border-[#00E699] text-[#00E699]'
                  : 'bg-slate-800 border-slate-700 text-slate-300 hover:text-white'
              }`}
            >
              <RotateCw className={`h-3 w-3 ${autoCycle ? 'animate-spin' : ''}`} />
              <span>Oto Döngü {autoCycle ? 'Açık' : 'Kapalı'}</span>
            </button>
            <label><span className="sr-only">Görünüm seç</span><select aria-label="Tam ekran görünümü" value={viewMode} onChange={e=>{const mode=e.target.value as typeof viewMode;setViewMode(mode);setIsSectorMode(mode==='sector')}} className="bg-slate-800 text-xs rounded px-2 py-1 border border-slate-700 text-white"><option value="treemap">Harita</option><option value="sector">Sektörler</option><option value="grid">Kartlar</option><option value="bubbles">Baloncuklar</option><option value="horizon">Piyasa Ufuk Çizgisi</option></select></label>
            <select aria-label="Tam ekran göstergesi" value={weightMetric} onChange={e=>setWeightMetric(e.target.value as MapMetric)} className="bg-slate-800 text-xs rounded px-2 py-1 border border-slate-700 text-white"><option value="MARKET_CAP">Piyasa değeri</option><option value="VOLUME">24s hacim</option><option value="CHANGE">24s değişim</option></select>
            <button type="button" onClick={()=>void toggleTvMode()} aria-label="TV modundan çık" className="bg-rose-950/60 hover:bg-rose-900 border border-rose-800 text-rose-200 px-2.5 py-1 rounded text-xs font-bold cursor-pointer transition-colors">✕ <span>Çıkış</span></button>
          </div>
        </div>}
        {(viewMode==='bubbles'||viewMode==='horizon') ? <AlternativeMarketViews mode={viewMode} coins={mappedCoins} metric={weightMetric}/> : viewMode==='grid' ? <div className="h-full overflow-auto p-2 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8 gap-1 content-start">{[...mappedCoins].sort((a,b)=>mapMetricValue(b,weightMetric)-mapMetricValue(a,weightMetric)).map(coin=>{const colors=getTradingViewColor(coin.effectiveChange,['USDT','USDC','FDUSD','DAI','USDE','TUSD','PYUSD'].includes(coin.symbol.toUpperCase()));return <Link key={coin.id} href={`/kripto/${coin.slug}/`} className={`rounded-lg p-3 min-h-[100px] flex flex-col justify-between ${colors.bg} ${colors.text}`}><span className="flex items-center gap-2"><CoinIcon symbol={coin.symbol} name={coin.name} imageUrl={coin.imageUrl} size={26}/><strong>{coin.symbol}</strong></span><span className="font-mono font-bold">{coin.effectiveChange>=0?'+':''}{coin.effectiveChange.toFixed(2)}%</span><span className="text-xs font-mono">${formatPrice(coin.effectivePrice)} · {mapMetricDisplay(coin,weightMetric)}</span></Link>})}</div> : !isSectorMode ? (
          /* A) UNIFIED GLOBAL TREEMAP (TRADINGVIEW STYLE - SCREENSHOT 2) */
          globalNodes.map((node) => {
            const coin = node.data;
            const isStable = ['USDT', 'USDC', 'FDUSD', 'DAI', 'USDE', 'TUSD', 'PYUSD'].includes(coin.symbol.toUpperCase());
            const colors = getTradingViewColor(coin.effectiveChange, isStable);

            // Responsive sizing thresholds
            const w = node.width;
            const h = node.height;
            const isHuge = w >= 130 && h >= 100;
            const isLarge = w >= 80 && h >= 65;
            const isSmall = w >= 34 && h >= 30;
            // Scale typography with tile dimensions while keeping space for each line.
            const symbolSize = Math.max(11, Math.min(36, w * 0.12, h * 0.16));
            const changeSize = Math.max(11, Math.min(30, w * 0.105, h * 0.14));
            const priceSize = Math.max(12, Math.min(24, w * 0.085, h * 0.11));
            const showPrice = w >= 110 && h >= 105 && coin.effectivePrice > 0;
            const showIcon = isSmall && h >= (showPrice ? 155 : 75) && w >= 55;
            const iconSize = Math.round(Math.min(42, Math.max(18, Math.min(w, h) * 0.16)));

            return (
              <Link
                key={coin.id}
                href={`/kripto/${coin.slug}/`}
                style={{
                  position: 'absolute',
                  left: `${(node.x / canvasDimensions.width) * 100}%`,
                  top: `${(node.y / canvasDimensions.height) * 100}%`,
                  width: `${(node.width / canvasDimensions.width) * 100}%`,
                  height: `${(node.height / canvasDimensions.height) * 100}%`,
                  padding: '1px'
                }}
                onMouseEnter={(e) => {
                  const rect = containerRef.current?.getBoundingClientRect();
                  if (rect) {
                    setHoveredCoin({
                      coin,
                      x: e.clientX - rect.left,
                      y: e.clientY - rect.top
                    });
                  }
                }}
                className="group transition-transform hover:z-20 cursor-pointer"
              >
                <div
                  className={`w-full h-full rounded-[2px] border ${colors.border} ${colors.bg} ${colors.text} flex flex-col items-center justify-center text-center p-1 overflow-hidden transition-all duration-150 group-hover:brightness-110 group-hover:ring-2 group-hover:ring-white`}
                >
                  {/* 1. Official Coin Logo Displayed on ALL Visible Tiles */}
                  {showIcon && (
                    <div className="shrink-0 mb-1 flex items-center justify-center">
                      <CoinIcon
                        symbol={coin.symbol}
                        name={coin.name}
                        imageUrl={coin.imageUrl}
                        size={iconSize}
                        className="shadow-sm border border-white/20"
                      />
                    </div>
                  )}

                  {/* 2. Coin Name / Symbol (TradingView Screenshot 2: "Bitcoin", "Ethereum", "BNB", "XRP") */}
                  <span style={{ fontSize: symbolSize }} className="font-black tracking-tight leading-none drop-shadow-sm truncate max-w-full px-0.5">
                    {isHuge || (isLarge && coin.name.length <= 10) ? coin.name : coin.symbol}
                  </span>

                  {/* 3. 24h Change % */}
                  <span style={{ fontSize: changeSize }} className="font-mono font-bold leading-tight drop-shadow-sm mt-0.5 truncate max-w-full">
                    {coin.effectiveChange >= 0 ? '+' : ''}{coin.effectiveChange.toFixed(2)}%
                  </span>

                  {/* 4. Formatted Price on Big Tiles */}
                  {showPrice && (
                    <span style={{ fontSize: priceSize }} className="font-mono leading-tight max-w-full truncate opacity-95 mt-1 drop-shadow-sm font-semibold">
                      ${formatPrice(coin.effectivePrice)}
                    </span>
                  )}
                </div>
              </Link>
            );
          })
        ) : (
          /* B) SECTOR-PARTITIONED TREEMAP (SECTOR MODE ENABLED - SCREENSHOT 3) */
          sectorGroups.map(({ sector, rect, nodes }) => {
            const isSectorPositive = sector.avgChange >= 0;

            return (
              <div
                key={sector.id}
                style={{
                  position: 'absolute',
                  left: `${(rect.x / canvasDimensions.width) * 100}%`,
                  top: `${(rect.y / canvasDimensions.height) * 100}%`,
                  width: `${(rect.width / canvasDimensions.width) * 100}%`,
                  height: `${(rect.height / canvasDimensions.height) * 100}%`,
                  padding: '2px'
                }}
                className="overflow-hidden"
              >
                <div className="w-full h-full rounded-lg border border-[var(--border)] bg-[var(--card)]/95 flex flex-col overflow-hidden shadow-xs">
                  {/* Sector Header Banner */}
                  <div className="h-6 shrink-0 bg-[var(--background)] px-2 flex items-center justify-between border-b border-[var(--border)] text-[12px] font-bold">
                    <span className="truncate text-[var(--foreground)]">{sector.category}</span>
                    <span className={`font-mono font-black ${isSectorPositive ? 'text-[#00E699]' : 'text-[#FF3B56]'}`}>
                      {isSectorPositive ? '+' : ''}{sector.avgChange.toFixed(2)}%
                    </span>
                  </div>

                  {/* Sector Inner Tiles with Logos */}
                  <div className="w-full flex-1 relative">
                    {nodes.map((node: TreemapNode<any>) => {
                      const coin = node.data;
                      const isStable = ['USDT', 'USDC', 'FDUSD', 'DAI', 'USDE', 'TUSD', 'PYUSD'].includes(coin.symbol.toUpperCase());
                      const colors = getTradingViewColor(coin.effectiveChange, isStable);

                      const relX = node.x - (rect.x + 1);
                      const relY = node.y - (rect.y + 24);
                      const innerW = rect.width - 2;
                      const innerH = rect.height - 25;

                      const showIcon = node.width >= 36 && node.height >= 34;
                      const iconSize = node.width >= 60 ? 22 : 16;

                      return (
                        <Link
                          key={coin.id}
                          href={`/kripto/${coin.slug}/`}
                          style={{
                            position: 'absolute',
                            left: `${(relX / innerW) * 100}%`,
                            top: `${(relY / innerH) * 100}%`,
                            width: `${(node.width / innerW) * 100}%`,
                            height: `${(node.height / innerH) * 100}%`,
                            padding: '1px'
                          }}
                          onMouseEnter={(e) => {
                            const containerRect = containerRef.current?.getBoundingClientRect();
                            if (containerRect) {
                              setHoveredCoin({
                                coin,
                                x: e.clientX - containerRect.left,
                                y: e.clientY - containerRect.top
                              });
                            }
                          }}
                          className="group transition-transform hover:z-20 cursor-pointer"
                        >
                          <div
                            className={`w-full h-full rounded-[2px] ${colors.bg} ${colors.text} flex flex-col items-center justify-center text-center p-0.5 overflow-hidden transition-all group-hover:brightness-110 group-hover:ring-2 group-hover:ring-white`}
                          >
                            {showIcon && (
                              <div className="shrink-0 mb-0.5">
                                <CoinIcon
                                  symbol={coin.symbol}
                                  name={coin.name}
                                  imageUrl={coin.imageUrl}
                                  size={iconSize}
                                />
                              </div>
                            )}
                            <span className="font-black text-[11px] leading-tight truncate max-w-full">
                              {coin.symbol}
                            </span>
                            <span className="font-mono text-[11px] font-bold leading-tight truncate max-w-full opacity-95">
                              {coin.effectiveChange >= 0 ? '+' : ''}{coin.effectiveChange.toFixed(1)}%
                            </span>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })
        )}

        {/* 3. FLOATING RICH HOVER TOOLTIP */}
        {hoveredCoin && (
          <div
            style={{
              position: 'absolute',
              left: Math.min(hoveredCoin.x + 15, canvasDimensions.width - 260),
              top: Math.min(hoveredCoin.y + 15, canvasDimensions.height - 180),
              pointerEvents: 'none',
              zIndex: 50
            }}
            className="w-64 rounded-xl border border-[var(--border)] bg-slate-950/95 p-3.5 text-white shadow-2xl backdrop-blur-md transition-opacity duration-100"
          >
            <div className="flex items-center gap-3 border-b border-white/10 pb-2.5">
              <CoinIcon
                symbol={hoveredCoin.coin.symbol}
                name={hoveredCoin.coin.name}
                imageUrl={hoveredCoin.coin.imageUrl}
                size={34}
                className="border border-white/20"
              />
              <div className="min-w-0">
                <div className="font-black text-sm text-white truncate flex items-center gap-1.5">
                  <span>{hoveredCoin.coin.name}</span>
                  <span className="font-mono text-xs text-white/60">({hoveredCoin.coin.symbol})</span>
                </div>
                <div className="text-[12px] font-mono text-white/60">
                  Sıralama #{hoveredCoin.coin.marketCapRank} • {hoveredCoin.coin.category}
                </div>
              </div>
            </div>

            <div className="mt-2.5 space-y-1.5 font-mono text-xs">
              <div className="flex justify-between items-center">
                <span className="text-white/60">Canlı Fiyat:</span>
                <span className="font-black text-white">
                  ${formatPrice(hoveredCoin.coin.effectivePrice)}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-white/60">TL Karşılığı:</span>
                <span className="font-black text-white/90">
                  {usdtRate !== null ? `₺${(hoveredCoin.coin.effectivePrice * usdtRate).toLocaleString('tr-TR', { maximumFractionDigits: 2 })}` : '₺—'}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-white/60">24s Değişim:</span>
                <span className={`font-black flex items-center gap-1 ${
                  hoveredCoin.coin.effectiveChange >= 0 ? 'text-[#00E699]' : 'text-[#FF3B56]'
                }`}>
                  {hoveredCoin.coin.effectiveChange >= 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                  {hoveredCoin.coin.effectiveChange >= 0 ? '+' : ''}{hoveredCoin.coin.effectiveChange.toFixed(2)}%
                </span>
              </div>
              <div className="flex justify-between items-center border-t border-white/10 pt-1.5 text-[12px]">
                <span className="text-white/60">Piyasa Değeri:</span>
                <span className="font-bold text-white/90">
                  {formatLargeUsd(hoveredCoin.coin.marketCapUsd)}
                </span>
              </div>
              <div className="flex justify-between items-center text-[12px]">
                <span className="text-white/60">24s Hacim:</span>
                <span className="font-bold text-white/90">
                  {formatLargeUsd(hoveredCoin.coin.volume24hUsd)}
                </span>
              </div>
            </div>

            <div className="mt-2.5 pt-2 border-t border-white/10 text-[11px] text-white/50 text-center font-sans">
              Detaylı analiz ve likidasyon haritası için tıklayın
            </div>
          </div>
        )}
      </div></FullscreenPortal>

      {/* 4. Color Scale Legend Matching TradingView & Finviz */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 text-xs font-mono text-[var(--card-muted)]">
        {(viewMode==='treemap'||viewMode==='sector'||viewMode==='grid') && <div className="flex items-center gap-1.5">
          <span className="font-bold">Renk Skalası:</span>
          <div className="flex items-center gap-1">
            <span className="px-1.5 py-0.5 rounded text-[11px] bg-[#991B1B] text-white font-bold">&lt;-5%</span>
            <span className="px-1.5 py-0.5 rounded text-[11px] bg-[#DC2626] text-white font-bold">-3%</span>
            <span className="px-1.5 py-0.5 rounded text-[11px] bg-[#F87171] text-white font-bold">-1%</span>
            <span className="px-1.5 py-0.5 rounded text-[11px] bg-[#64748B] text-white font-bold">0%</span>
            <span className="px-1.5 py-0.5 rounded text-[11px] bg-[#10B981] text-white font-bold">+1%</span>
            <span className="px-1.5 py-0.5 rounded text-[11px] bg-[#00A859] text-white font-bold">+3%</span>
            <span className="px-1.5 py-0.5 rounded text-[11px] bg-[#005A32] text-white font-bold">&gt;+5%</span>
          </div>
        </div>}

        {(viewMode==='bubbles'||viewMode==='horizon') && <span>Yeşil: yükseliş · Kırmızı: düşüş · Gri: değişim yok</span>}
        <div className="flex items-center gap-3">
          <span>Haritada fiyatı bulunan: <strong className="text-[var(--foreground)]">{mappedCoins.length}</strong></span>
          {(viewMode==='treemap'||viewMode==='sector')&&<span>Ağırlık: <strong className="text-[var(--foreground)]">{mapMetricLabel(weightMetric)}</strong></span>}
        </div>
      </div>
    </div>
  );
}
