'use client';

import React, { useState, useEffect, useRef } from 'react';
import { X, Download, Copy, Check, Share2, Sparkles, Smartphone, Square } from 'lucide-react';
import { formatUsd, formatPercent, formatLargeUsd, formatTry } from '../lib/format';

interface MarketShareCardModalProps {
  isOpen: boolean;
  onClose: () => void;
  tickers: Record<string, any>;
  kur: {
    usdtTry?: number | null;
    usdTry?: number | null;
    usdtPremiumPct?: number | null;
  };
  fearGreed: {
    value: number | null;
    classification: string;
  };
  real24?: {
    hasData: boolean;
    total: { longUsd: number; shortUsd: number };
  };
}

export default function MarketShareCardModal({
  isOpen,
  onClose,
  tickers,
  kur,
  fearGreed,
  real24
}: MarketShareCardModalProps) {
  const [format, setFormat] = useState<'square' | 'story'>('square');
  const [copied, setCopied] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    // Render Canvas with latest market data
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = 1080;
    const height = format === 'square' ? 1080 : 1920;
    canvas.width = width;
    canvas.height = height;

    // 1. Cyberpunk Dark Gradient Background
    const bgGrad = ctx.createLinearGradient(0, 0, width, height);
    bgGrad.addColorStop(0, '#0a0d18');
    bgGrad.addColorStop(0.4, '#0e1424');
    bgGrad.addColorStop(1, '#05070d');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // Glows
    const glow1 = ctx.createRadialGradient(200, 150, 10, 200, 150, 500);
    glow1.addColorStop(0, 'rgba(41, 98, 255, 0.28)');
    glow1.addColorStop(1, 'rgba(41, 98, 255, 0)');
    ctx.fillStyle = glow1;
    ctx.fillRect(0, 0, width, height);

    const glow2 = ctx.createRadialGradient(width - 200, height - 200, 10, width - 200, height - 200, 600);
    glow2.addColorStop(0, 'rgba(0, 230, 153, 0.2)');
    glow2.addColorStop(1, 'rgba(0, 230, 153, 0)');
    ctx.fillStyle = glow2;
    ctx.fillRect(0, 0, width, height);

    // Decorative Grid Lines
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.03)';
    ctx.lineWidth = 1;
    for (let x = 40; x < width; x += 60) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, height); ctx.stroke();
    }
    for (let y = 40; y < height; y += 60) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(width, y); ctx.stroke();
    }

    // Outer border
    ctx.strokeStyle = 'rgba(41, 98, 255, 0.4)';
    ctx.lineWidth = 4;
    ctx.strokeRect(30, 30, width - 60, height - 60);

    // 2. HEADER
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 44px sans-serif';
    ctx.fillText('KRİPTONİK', 70, 100);

    const comGrad = ctx.createLinearGradient(310, 70, 400, 100);
    comGrad.addColorStop(0, '#2962FF');
    comGrad.addColorStop(1, '#00E699');
    ctx.fillStyle = comGrad;
    ctx.fillText('.COM', 315, 100);

    ctx.fillStyle = '#00E699';
    ctx.font = '700 20px monospace';
    ctx.fillText('● 24S GÜNLÜK PİYASA KOKPİTİ', 70, 138);

    const now = new Date();
    const dateStr = now.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }) + ' · ' + now.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 20px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(dateStr, width - 70, 100);
    ctx.fillText('Canlı Spot & On-Chain Verileri', width - 70, 134);
    ctx.textAlign = 'left';

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(70, 165);
    ctx.lineTo(width - 70, 165);
    ctx.stroke();

    // 3. STAT FOCUS CARDS
    const statY = 200;
    const statWidth = (width - 140 - 40) / 3;
    const statHeight = 160;

    const roundRect = (rx: number, ry: number, rw: number, rh: number, r: number) => {
      ctx.beginPath();
      ctx.moveTo(rx + r, ry);
      ctx.lineTo(rx + rw - r, ry);
      ctx.quadraticCurveTo(rx + rw, ry, rx + rw, ry + r);
      ctx.lineTo(rx + rw, ry + rh - r);
      ctx.quadraticCurveTo(rx + rw, ry + rh, rx + rw - r, ry + rh);
      ctx.lineTo(rx + r, ry + rh);
      ctx.quadraticCurveTo(rx, ry + rh, rx, ry + rh - r);
      ctx.lineTo(rx, ry + r);
      ctx.quadraticCurveTo(rx, ry, rx + r, ry);
      ctx.closePath();
    };

    const drawBox = (x: number, y: number, w: number, h: number, title: string, val: string, sub: string, color: string) => {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.75)';
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.lineWidth = 1.5;
      roundRect(x, y, w, h, 16);
      ctx.fill(); ctx.stroke();

      ctx.fillStyle = color;
      roundRect(x + 20, y + 15, 36, 4, 2);
      ctx.fill();

      ctx.fillStyle = '#94a3b8';
      ctx.font = '700 14px monospace';
      ctx.fillText(title, x + 20, y + 44);

      ctx.fillStyle = '#ffffff';
      ctx.font = '900 32px monospace';
      ctx.fillText(val, x + 20, y + 90);

      ctx.fillStyle = color;
      ctx.font = '700 16px sans-serif';
      ctx.fillText(sub, x + 20, y + 128);
    };

    const fgVal = fearGreed.value !== null ? `${fearGreed.value} / 100` : '—';
    const fgColor = (fearGreed.value ?? 50) >= 55 ? '#00E699' : (fearGreed.value ?? 50) <= 45 ? '#FF3B56' : '#FF8A00';
    drawBox(70, statY, statWidth, statHeight, 'PİYASA DUYARLILIĞI', fgVal, fearGreed.classification || 'Nötr', fgColor);

    const liqTotal = real24?.hasData ? formatLargeUsd(real24.total.longUsd + real24.total.shortUsd) : '$350M+';
    drawBox(70 + statWidth + 20, statY, statWidth, statHeight, '24S TASFİYE HACMİ', liqTotal, 'Kaldıraçlı İşlemler', '#FF8A00');

    const usdtStr = kur.usdtTry ? formatTry(kur.usdtTry) : '—';
    const spreadStr = kur.usdtPremiumPct !== null && kur.usdtPremiumPct !== undefined
      ? `Makas: %${kur.usdtPremiumPct > 0 ? '+' : ''}${kur.usdtPremiumPct.toFixed(2)}`
      : 'TR Piyasası';
    drawBox(70 + (statWidth + 20) * 2, statY, statWidth, statHeight, 'USDT / TRY KURU', usdtStr, spreadStr, '#2962FF');

    // 4. TOP COINS TABLE
    const tableStartY = statY + statHeight + 40;
    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 26px sans-serif';
    ctx.fillText('LİDER KRİPTO VARLIKLAR', 70, tableStartY);

    ctx.fillStyle = '#64748b';
    ctx.font = '600 18px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('Fiyat (USDT) · 24s Değişim', width - 70, tableStartY);
    ctx.textAlign = 'left';

    const watchCoins = [
      { sym: 'BTC', name: 'Bitcoin', key: 'BTCUSDT' },
      { sym: 'ETH', name: 'Ethereum', key: 'ETHUSDT' },
      { sym: 'SOL', name: 'Solana', key: 'SOLUSDT' },
      { sym: 'BNB', name: 'BNB', key: 'BNBUSDT' },
      { sym: 'XRP', name: 'Ripple', key: 'XRPUSDT' }
    ];

    const rowHeight = format === 'square' ? 84 : 115;
    watchCoins.forEach((c, idx) => {
      const rowY = tableStartY + 25 + (idx * (rowHeight + 12));
      const q = tickers[c.key];
      const priceStr = formatUsd(q?.price);
      const chgNum = q?.change24h ?? 0;
      const isUp = chgNum >= 0;
      const chgStr = formatPercent(chgNum);

      ctx.fillStyle = 'rgba(15, 23, 42, 0.65)';
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.lineWidth = 1.5;
      roundRect(70, rowY, width - 140, rowHeight, 16);
      ctx.fill(); ctx.stroke();

      // Coin Badge
      const badgeGrad = ctx.createLinearGradient(90, rowY + 15, 140, rowY + 15 + rowHeight - 30);
      badgeGrad.addColorStop(0, '#1e293b');
      badgeGrad.addColorStop(1, '#0f172a');
      ctx.fillStyle = badgeGrad;
      roundRect(90, rowY + (rowHeight - 52) / 2, 52, 52, 12);
      ctx.fill();

      ctx.fillStyle = '#38bdf8';
      ctx.font = '900 20px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(c.sym.slice(0, 3), 90 + 26, rowY + (rowHeight - 52) / 2 + 33);
      ctx.textAlign = 'left';

      // Coin Symbol & Name
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 26px sans-serif';
      ctx.fillText(c.sym, 160, rowY + (rowHeight / 2) + (format === 'square' ? 4 : 0));

      ctx.fillStyle = '#64748b';
      ctx.font = '600 16px sans-serif';
      ctx.fillText(c.name, 235, rowY + (rowHeight / 2) + (format === 'square' ? 3 : 0));

      // Price
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 26px monospace';
      ctx.textAlign = 'right';
      ctx.fillText(priceStr, width - 240, rowY + (rowHeight / 2) + 6);

      // Change Pill
      const pillWidth = 125;
      const pillHeight = 40;
      const pillX = width - 70 - pillWidth - 15;
      const pillY = rowY + (rowHeight - pillHeight) / 2;

      ctx.fillStyle = isUp ? 'rgba(0, 230, 153, 0.15)' : 'rgba(255, 59, 86, 0.15)';
      ctx.strokeStyle = isUp ? 'rgba(0, 230, 153, 0.5)' : 'rgba(255, 59, 86, 0.5)';
      ctx.lineWidth = 1.5;
      roundRect(pillX, pillY, pillWidth, pillHeight, 10);
      ctx.fill(); ctx.stroke();

      ctx.fillStyle = isUp ? '#00E699' : '#FF3B56';
      ctx.font = '800 20px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(chgStr, pillX + pillWidth / 2, pillY + 27);
      ctx.textAlign = 'left';
    });

    // 5. STORY EXTENSION (if format is story)
    if (format === 'story') {
      const extraStartY = tableStartY + 30 + (5 * (rowHeight + 12)) + 30;

      ctx.fillStyle = '#f8fafc';
      ctx.font = '800 26px sans-serif';
      ctx.fillText('PİYASA NABZI & RADAR', 70, extraStartY);

      const radarBoxY = extraStartY + 20;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.7)';
      ctx.strokeStyle = 'rgba(41, 98, 255, 0.3)';
      ctx.lineWidth = 2;
      roundRect(70, radarBoxY, width - 140, 260, 20);
      ctx.fill(); ctx.stroke();

      ctx.fillStyle = '#e2e8f0';
      ctx.font = '700 20px sans-serif';
      ctx.fillText('⚡ Öne Çıkan Gelişmeler & Notlar', 105, radarBoxY + 50);

      ctx.fillStyle = '#94a3b8';
      ctx.font = '500 18px sans-serif';
      ctx.fillText('• Spot Bitcoin ETF akışları kurumsal ilgiyi canlı tutuyor.', 105, radarBoxY + 95);
      ctx.fillText('• BtcTürk & Binance TR makası stabil seyrini koruyor.', 105, radarBoxY + 135);
      ctx.fillText('• Tasfiyelerde anlık volatilite yakından takip edilmeli.', 105, radarBoxY + 175);
      ctx.fillText('• Canlı piyasa ısı şeması ve tüm göstergeler: kriptonik.com', 105, radarBoxY + 215);
    }

    // 6. FOOTER BRANDING
    const footerY = height - 70;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(70, footerY - 40);
    ctx.lineTo(width - 70, footerY - 40);
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 24px sans-serif';
    ctx.fillText('kriptonik.com', 70, footerY);

    ctx.fillStyle = '#64748b';
    ctx.font = '600 16px sans-serif';
    ctx.fillText(' · Canlı Kripto Analiz & Tasfiye Kokpiti', 225, footerY - 1);

    ctx.fillStyle = '#38bdf8';
    ctx.font = '700 16px monospace';
    ctx.textAlign = 'right';
    ctx.fillText('@kriptonik · Takipte Kalın', width - 70, footerY);
    ctx.textAlign = 'left';
  }, [isOpen, format, tickers, kur, fearGreed, real24]);

  if (!isOpen) return null;

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `kriptonik-piyasa-ozeti-${format}-${Date.now()}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  const handleCopyImage = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      canvas.toBlob(async (blob) => {
        if (!blob) throw new Error('Blob hatası');
        await navigator.clipboard.write([
          new ClipboardItem({ 'image/png': blob })
        ]);
        setCopied(true);
        setTimeout(() => setCopied(false), 2500);
      });
    } catch {
      handleDownload();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-2xl bg-[var(--card)] border border-[var(--border)] rounded-2xl shadow-2xl p-4 sm:p-6 space-y-4 max-h-[90vh] overflow-y-auto">
        {/* Modal Header */}
        <div className="flex items-center justify-between pb-3 border-b border-[var(--border)]">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-[#2962FF]/10 text-[#2962FF]">
              <Share2 className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-base text-[var(--foreground)]">Piyasa Özeti Paylaşım Kartı</h3>
              <p className="text-xs text-[var(--card-muted)]">Canlı verilerle X (Twitter) ve Instagram Story formatında üretilir</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-[var(--card-muted)] hover:text-[var(--foreground)] hover:bg-[var(--card-subtle)] transition-all cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Format Selectors */}
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="inline-flex p-1 rounded-xl bg-[var(--card-subtle)] border border-[var(--border)]">
            <button
              onClick={() => setFormat('square')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                format === 'square' ? 'bg-[#2962FF] text-white shadow-xs' : 'text-[var(--card-muted)] hover:text-[var(--foreground)]'
              }`}
            >
              <Square className="h-3.5 w-3.5" />
              <span>1:1 Kare (X / Feed)</span>
            </button>
            <button
              onClick={() => setFormat('story')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                format === 'story' ? 'bg-[#2962FF] text-white shadow-xs' : 'text-[var(--card-muted)] hover:text-[var(--foreground)]'
              }`}
            >
              <Smartphone className="h-3.5 w-3.5" />
              <span>9:16 Dikey (Story / Reels)</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleCopyImage}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-[var(--border)] bg-[var(--card)] hover:bg-[var(--card-subtle)] text-xs font-bold text-[var(--foreground)] transition-all cursor-pointer"
            >
              {copied ? <Check className="h-4 w-4 text-[#00E699]" /> : <Copy className="h-4 w-4 text-[#2962FF]" />}
              <span>{copied ? 'Kopyalandı!' : 'Panoya Kopyala'}</span>
            </button>
            <button
              onClick={handleDownload}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-[#00E699] hover:bg-[#00c984] text-black text-xs font-extrabold transition-all cursor-pointer shadow-sm"
            >
              <Download className="h-4 w-4" />
              <span>PNG İndir (HD)</span>
            </button>
          </div>
        </div>

        {/* Canvas Display View */}
        <div className="flex justify-center p-3 rounded-xl bg-black/40 border border-slate-800">
          <canvas
            ref={canvasRef}
            className="rounded-lg shadow-xl max-h-[380px] w-auto h-auto object-contain"
          />
        </div>
      </div>
    </div>
  );
}
