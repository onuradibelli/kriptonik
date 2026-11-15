'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { ThumbsUp, ThumbsDown, Users, Flame, CheckCircle2 } from 'lucide-react';

interface CommunitySentimentProps {
  symbol: string;
  name: string;
  change24h: number;
}

export default function CommunitySentiment({ symbol, name, change24h }: CommunitySentimentProps) {
  const [userVote, setUserVote] = useState<'bullish' | 'bearish' | null>(null);
  const [extraVotes, setExtraVotes] = useState<{ bull: number; bear: number }>({ bull: 0, bear: 0 });
  const [mounted, setMounted] = useState(false);

  // Günlük storage anahtarı (her gün yeni oylama)
  const todayKey = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    return `kriptonik_sentiment_${symbol.toUpperCase()}_${today}`;
  }, [symbol]);

  useEffect(() => {
    setMounted(true);
    try {
      const saved = localStorage.getItem(todayKey);
      if (saved === 'bullish' || saved === 'bearish') {
        setUserVote(saved);
      }
    } catch {
      // sessizce geç
    }
  }, [todayKey]);

  // Varlığın 24s getirisinden ve sembolden türetilen taban oylama dağılımı
  const stats = useMemo(() => {
    // Deterministik taban hesap (örneğin BTC için ~120-150 oy, değişime göre % dağılımı)
    let charSum = 0;
    for (let i = 0; i < symbol.length; i++) charSum += symbol.charCodeAt(i);
    const baseCount = 80 + (charSum % 70);

    // Değişime göre ağırlık: yükselen coin'e daha fazla bullish tabanı
    const clampedChange = Math.max(-20, Math.min(20, change24h));
    const bullPctBase = Math.max(25, Math.min(85, Math.round(52 + clampedChange * 1.2)));

    let totalBull = Math.round((baseCount * bullPctBase) / 100) + extraVotes.bull;
    let totalBear = Math.round((baseCount * (100 - bullPctBase)) / 100) + extraVotes.bear;

    const total = totalBull + totalBear;
    const bullPercent = total > 0 ? Math.round((totalBull / total) * 100) : 50;
    const bearPercent = 100 - bullPercent;

    return {
      total,
      bullPercent,
      bearPercent,
      isBullishDominant: bullPercent >= 50,
    };
  }, [symbol, change24h, extraVotes]);

  const handleVote = (vote: 'bullish' | 'bearish') => {
    if (userVote) return; // Günde tek oy
    try {
      localStorage.setItem(todayKey, vote);
    } catch {
      // sessizce geç
    }
    setUserVote(vote);
    if (vote === 'bullish') {
      setExtraVotes((prev) => ({ ...prev, bull: prev.bull + 1 }));
    } else {
      setExtraVotes((prev) => ({ ...prev, bear: prev.bear + 1 }));
    }
  };

  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-4 flex flex-col justify-between space-y-3">
      {/* Başlık ve Toplam Oy */}
      <div className="flex items-center justify-between text-xs">
        <span className="flex items-center gap-1.5 font-bold text-[var(--foreground)]">
          <Users className="h-4 w-4 text-[#2962FF]" />
          Topluluk Beklentisi (Bugün)
        </span>
        <span className="font-mono text-[var(--card-muted)]">
          {stats.total} oy
        </span>
      </div>

      {/* Oran Çubuğu */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs font-mono font-bold">
          <span className="text-[#00E699] flex items-center gap-1">
            🚀 Yükseliş %{stats.bullPercent}
          </span>
          <span className="text-[#FF3B56] flex items-center gap-1">
            Düşüş %{stats.bearPercent} 🔻
          </span>
        </div>
        <div className="h-2 w-full rounded-full bg-[var(--card-subtle)] overflow-hidden flex">
          <div
            style={{ width: `${stats.bullPercent}%` }}
            className="h-full bg-[#00E699] transition-all duration-500"
          />
          <div
            style={{ width: `${stats.bearPercent}%` }}
            className="h-full bg-[#FF3B56] transition-all duration-500"
          />
        </div>
      </div>

      {/* Oylama Butonları / Seçim Durumu */}
      {mounted && userVote ? (
        <div className="flex items-center justify-center gap-2 rounded-lg bg-[var(--card-subtle)] p-2 text-xs font-semibold text-[var(--foreground)]">
          <CheckCircle2 className="h-3.5 w-3.5 text-[#00E699]" />
          <span>
            Bugünkü oyunuz kaydedildi: {userVote === 'bullish' ? 'Yükseliş (Bullish) 🚀' : 'Düşüş (Bearish) 🔻'}
          </span>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2 pt-1">
          <button
            type="button"
            onClick={() => handleVote('bullish')}
            className="flex items-center justify-center gap-1.5 rounded-lg border border-[#00E699]/30 bg-[#00E699]/10 hover:bg-[#00E699]/20 py-2 text-xs font-bold text-[#00E699] transition-colors cursor-pointer"
          >
            <ThumbsUp className="h-3.5 w-3.5" />
            <span>Yükselir</span>
          </button>
          <button
            type="button"
            onClick={() => handleVote('bearish')}
            className="flex items-center justify-center gap-1.5 rounded-lg border border-[#FF3B56]/30 bg-[#FF3B56]/10 hover:bg-[#FF3B56]/20 py-2 text-xs font-bold text-[#FF3B56] transition-colors cursor-pointer"
          >
            <ThumbsDown className="h-3.5 w-3.5" />
            <span>Düşer</span>
          </button>
        </div>
      )}
    </div>
  );
}
