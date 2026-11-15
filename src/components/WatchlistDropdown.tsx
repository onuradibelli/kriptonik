'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { Star, X, TrendingUp, TrendingDown, ArrowRight } from 'lucide-react';
import { useWatchlist } from '../lib/useWatchlist';
import { useTickers } from '../context/TickerContext';
import { COINS_CLIENT_DATA as COINS_DATA } from '../lib/coins-client';
import { formatUsd, formatPercent } from '../lib/format';
import CoinIcon from './CoinIcon';

export default function WatchlistDropdown() {
  const [open, setOpen] = useState(false);
  const { watchlist, toggleWatchlist } = useWatchlist();
  const { getTicker } = useTickers();
  const menuRef = useRef<HTMLDivElement>(null);

  // Dışarı tıklayınca kapat
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    if (open) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  const watchedCoins = watchlist
    .map((sym) => COINS_DATA.find((c) => c.symbol === sym))
    .filter((c): c is (typeof COINS_DATA)[0] => c !== undefined);

  return (
    <div className="relative shrink-0" ref={menuRef}>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-haspopup="true"
        aria-label={`İzleme Listesi (${watchlist.length} varlık)`}
        title="İzleme Listem"
        className={`nav-search flex items-center gap-1.5 transition-colors cursor-pointer ${
          open ? 'is-active text-amber-500 border-amber-500/40 bg-amber-500/10' : ''
        }`}
      >
        <Star
          className={`h-4 w-4 transition-transform ${
            watchlist.length > 0
              ? 'fill-amber-400 text-amber-400'
              : 'text-[var(--card-muted)] hover:text-amber-400'
          }`}
        />
        <span className="hidden sm:inline text-xs font-bold font-mono">
          {watchlist.length}
        </span>
      </button>

      {open && (
        <div
          role="region"
          aria-label="İzleme Listesi Menüsü"
          className="absolute right-0 top-full mt-2 w-80 sm:w-96 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4 shadow-2xl z-50 animate-in fade-in zoom-in-95 duration-150 backdrop-blur-md"
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
            <div className="flex items-center gap-2">
              <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
              <h3 className="font-bold text-sm text-[var(--foreground)]">İzleme Listem</h3>
              <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] font-mono font-bold text-amber-500">
                {watchedCoins.length} varlık
              </span>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Kapat"
              className="text-[var(--card-muted)] hover:text-[var(--foreground)] p-1 rounded-lg"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* List */}
          <div className="max-h-72 overflow-y-auto py-2 divide-y divide-[var(--border)]/50">
            {watchedCoins.length === 0 ? (
              <div className="py-6 text-center text-xs text-[var(--card-muted)] space-y-2">
                <p>Henüz izleme listenize varlık eklemediniz.</p>
                <p className="text-[11px] opacity-80">
                  Ana tablodan veya coin detay sayfalarından ⭐ simgesine tıklayarak favorilerinizi buraya sabitleyebilirsiniz.
                </p>
              </div>
            ) : (
              watchedCoins.map((coin) => {
                const tick = getTicker(coin.binanceSymbol);
                const price = tick?.price ?? 0;
                const change = tick?.change24h ?? 0;
                const isPos = change >= 0;

                return (
                  <div
                    key={coin.symbol}
                    className="flex items-center justify-between py-2.5 px-1 hover:bg-[var(--card-subtle)] rounded-xl transition-colors group"
                  >
                    <Link
                      href={`/kripto/${coin.slug}/`}
                      onClick={() => setOpen(false)}
                      className="flex items-center gap-2.5 min-w-0 flex-1"
                    >
                      <CoinIcon
                        symbol={coin.symbol}
                        name={coin.name}
                        imageUrl={coin.imageUrl}
                        size={28}
                        className="shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-xs text-[var(--foreground)] group-hover:text-[#2962FF] transition-colors truncate">
                            {coin.name}
                          </span>
                          <span className="font-mono text-[10px] font-bold text-[var(--card-muted)]">
                            {coin.symbol}
                          </span>
                        </div>
                        <span className="text-[11px] font-mono text-[var(--foreground)] font-semibold">
                          {tick ? formatUsd(price) : '—'}
                        </span>
                      </div>
                    </Link>

                    <div className="flex items-center gap-2 shrink-0">
                      <div
                        className={`flex items-center gap-0.5 font-mono text-[11px] font-bold px-1.5 py-0.5 rounded-lg ${
                          isPos
                            ? 'bg-[#00E699]/15 text-[#00E699]'
                            : 'bg-[#FF3B56]/15 text-[#FF3B56]'
                        }`}
                      >
                        {isPos ? (
                          <TrendingUp className="h-3 w-3" />
                        ) : (
                          <TrendingDown className="h-3 w-3" />
                        )}
                        <span>{tick ? formatPercent(change) : '—'}</span>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleWatchlist(coin.symbol);
                        }}
                        aria-label={`${coin.symbol} takipten çıkar`}
                        title="Takipten Çıkar"
                        className="text-[var(--card-muted)] hover:text-[#FF3B56] p-1 transition-colors"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Footer */}
          <div className="border-t border-[var(--border)] pt-2.5 flex items-center justify-between text-xs">
            <Link
              href="/portfoy/"
              onClick={() => setOpen(false)}
              className="text-[#2962FF] hover:underline font-semibold flex items-center gap-1"
            >
              <span>Portföy & Alarmlar</span>
              <ArrowRight className="h-3 w-3" />
            </Link>
            <Link
              href="/"
              onClick={() => setOpen(false)}
              className="text-[var(--card-muted)] hover:text-[var(--foreground)] text-[11px]"
            >
              Ana Tablo
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
