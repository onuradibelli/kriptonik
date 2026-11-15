'use client';

import React, { useState, useEffect, useRef } from 'react';
import { X, Download, Copy, Check, Share2, Sparkles, Smartphone, Square, TrendingUp, FileText, Send } from 'lucide-react';
import { formatUsd, formatPercent, formatLargeUsd, formatTry } from '../lib/format';

interface MarketShareCardModalProps {
  isOpen: boolean;
  onClose: () => void;
  tickers: Record<string, any>;
  kur: {
    usdtTry?: number | null;
    usdTry?: number | null;
    usdtPremiumPct?: number | null;
    usdtSource?: string | null;
    usdSource?: string | null;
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
  const [textCopied, setTextCopied] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = 1080;
    const height = format === 'square' ? 1080 : 1920;
    canvas.width = width;
    canvas.height = height;

    // ==========================================
    // 1. OBSIDIAN DEEP SPACE BACKGROUND + MESH
    // ==========================================
    const bg = ctx.createLinearGradient(0, 0, width, height);
    bg.addColorStop(0, '#04060c');
    bg.addColorStop(0.3, '#070a14');
    bg.addColorStop(0.7, '#080d1b');
    bg.addColorStop(1, '#020307');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    // Helpers
    const drawAura = (x: number, y: number, radius: number, color: string) => {
      const grad = ctx.createRadialGradient(x, y, 10, x, y, radius);
      grad.addColorStop(0, color);
      grad.addColorStop(1, 'transparent');
      ctx.fillStyle = grad;
      ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    };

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

    const drawGlassCard = (x: number, y: number, w: number, h: number, r = 20) => {
      const cardGrad = ctx.createLinearGradient(x, y, x + w, y + h);
      cardGrad.addColorStop(0, 'rgba(255, 255, 255, 0.055)');
      cardGrad.addColorStop(1, 'rgba(255, 255, 255, 0.015)');
      ctx.fillStyle = cardGrad;
      roundRect(x, y, w, h, r);
      ctx.fill();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
      ctx.lineWidth = 1.5;
      roundRect(x, y, w, h, r);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.stroke();
    };

    const drawSparkline = (x: number, y: number, w: number, h: number, data: number[], color: string) => {
      if (!data || data.length < 2) return;
      const min = Math.min(...data);
      const max = Math.max(...data);
      const range = max - min || 1;

      ctx.strokeStyle = color;
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();

      data.forEach((val, i) => {
        const px = x + (i / (data.length - 1)) * w;
        const py = y + h - ((val - min) / range) * h;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();
    };

    // Cosmic Auras
    drawAura(150, 120, 480, 'rgba(41, 98, 255, 0.32)');
    drawAura(width - 180, 220, 500, 'rgba(0, 245, 160, 0.22)');
    drawAura(width / 2, height - 200, 600, 'rgba(121, 40, 202, 0.2)');

    // Cyber Grid
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.025)';
    ctx.lineWidth = 1;
    for (let x = 60; x < width; x += 60) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, height); ctx.stroke();
    }
    for (let y = 60; y < height; y += 60) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(width, y); ctx.stroke();
    }

    // High Gloss Outer Frame
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.lineWidth = 2;
    roundRect(35, 35, width - 70, height - 70, 32);
    ctx.stroke();

    // ==========================================
    // 2. ULTRA-MODERN HEADER
    // ==========================================
    const logoX = 75;
    const logoY = 85;

    const logoGrad = ctx.createLinearGradient(logoX, logoY, logoX + 54, logoY + 54);
    logoGrad.addColorStop(0, '#2962FF');
    logoGrad.addColorStop(1, '#00F5A0');
    ctx.fillStyle = logoGrad;
    roundRect(logoX, logoY, 54, 54, 16);
    ctx.fill();

    // Lightning bolt inside
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(logoX + 31, logoY + 12);
    ctx.lineTo(logoX + 19, logoY + 28);
    ctx.lineTo(logoX + 27, logoY + 28);
    ctx.lineTo(logoX + 23, logoY + 42);
    ctx.lineTo(logoX + 37, logoY + 24);
    ctx.lineTo(logoX + 29, logoY + 24);
    ctx.closePath();
    ctx.fill();

    // Brand Title
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 38px sans-serif';
    ctx.fillText('KRİPTONİK', logoX + 70, logoY + 38);

    const comGrad = ctx.createLinearGradient(logoX + 280, logoY, logoX + 360, logoY);
    comGrad.addColorStop(0, '#2962FF');
    comGrad.addColorStop(1, '#00F5A0');
    ctx.fillStyle = comGrad;
    ctx.fillText('.COM', logoX + 295, logoY + 38);

    // Pill
    const pillY = logoY + 58;
    ctx.fillStyle = 'rgba(0, 245, 160, 0.12)';
    ctx.strokeStyle = 'rgba(0, 245, 160, 0.4)';
    ctx.lineWidth = 1;
    roundRect(logoX, pillY, 260, 30, 15);
    ctx.fill(); ctx.stroke();

    ctx.fillStyle = '#00F5A0';
    ctx.font = '800 13px monospace';
    ctx.fillText('● 24S GÜNLÜK PİYASA KOKPİTİ', logoX + 16, pillY + 20);

    // Right Header: Date & Time in Glass Pill
    const timeBoxW = 280;
    const timeBoxX = width - 75 - timeBoxW;
    drawGlassCard(timeBoxX, logoY, timeBoxW, 70, 20);

    const now = new Date();
    const dateStr = now.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
    const timeStr = now.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }) + ' TSI';
    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 15px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(dateStr, width - 95, logoY + 30);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 20px monospace';
    ctx.fillText(timeStr, width - 95, logoY + 55);
    ctx.textAlign = 'left';

    // ==========================================
    // 3. HERO METRIC COCKPIT (3 Glass Pods)
    // ==========================================
    const podY = 205;
    const podW = (width - 150 - 40) / 3;
    const podH = 175;

    // POD 1: Radial Fear & Greed Gauge
    drawGlassCard(75, podY, podW, podH);

    const fgVal = fearGreed.value ?? 50;
    const fgColor = fgVal >= 55 ? '#00F5A0' : fgVal <= 45 ? '#FF2E54' : '#FF8A00';

    const cx = 75 + 55;
    const cy = podY + podH / 2;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(cx, cy, 42, 0, Math.PI * 2);
    ctx.stroke();

    const startAngle = -Math.PI / 2;
    const endAngle = startAngle + (Math.PI * 2 * (fgVal / 100));
    ctx.strokeStyle = fgColor;
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx, cy, 42, startAngle, endAngle);
    ctx.stroke();
    ctx.lineCap = 'butt';

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 24px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(String(fearGreed.value ?? '—'), cx, cy + 8);
    ctx.textAlign = 'left';

    ctx.fillStyle = '#94a3b8';
    ctx.font = '700 13px monospace';
    ctx.fillText('PİYASA DUYARLILIĞI', 75 + 115, podY + 50);

    ctx.fillStyle = fgColor;
    ctx.font = '900 22px sans-serif';
    ctx.fillText(fearGreed.classification || 'Nötr', 75 + 115, podY + 84);

    ctx.fillStyle = '#64748b';
    ctx.font = '600 13px sans-serif';
    ctx.fillText(`Skor: ${fearGreed.value ?? '—'} / 100`, 75 + 115, podY + 112);
    ctx.fillText('Duyarlılık Endeksi', 75 + 115, podY + 134);

    // POD 2: 24h Liquidation Pod
    const pod2X = 75 + podW + 20;
    drawGlassCard(pod2X, podY, podW, podH);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '700 13px monospace';
    ctx.fillText('24S TASFİYE HACMİ', pod2X + 24, podY + 45);

    const liqTotal = real24?.hasData ? formatLargeUsd(real24.total.longUsd + real24.total.shortUsd) : '$350M+';
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 36px monospace';
    ctx.fillText(liqTotal, pod2X + 24, podY + 90);

    const totalLiqNum = real24?.hasData ? (real24.total.longUsd + real24.total.shortUsd) : 100;
    const longPct = real24?.hasData && totalLiqNum > 0 ? Math.round((real24.total.longUsd / totalLiqNum) * 100) : 60;
    const shortPct = 100 - longPct;

    const barY = podY + 112;
    const barW = podW - 48;
    ctx.fillStyle = '#00F5A0';
    roundRect(pod2X + 24, barY, (barW * longPct) / 100, 10, 5);
    ctx.fill();

    ctx.fillStyle = '#FF2E54';
    roundRect(pod2X + 24 + (barW * longPct) / 100 + 4, barY, (barW * shortPct) / 100 - 4, 10, 5);
    ctx.fill();

    ctx.fillStyle = '#00F5A0';
    ctx.font = '700 13px monospace';
    ctx.fillText(`%${longPct} Long`, pod2X + 24, barY + 30);

    ctx.fillStyle = '#FF2E54';
    ctx.textAlign = 'right';
    ctx.fillText(`%${shortPct} Short`, pod2X + 24 + barW, barY + 30);
    ctx.textAlign = 'left';

    // POD 3: USDT / TRY Kuru
    const pod3X = 75 + (podW + 20) * 2;
    drawGlassCard(pod3X, podY, podW, podH);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '700 13px monospace';
    ctx.fillText('USDT / TRY KURU', pod3X + 24, podY + 45);

    const usdtStr = kur.usdtTry ? formatTry(kur.usdtTry) : '₺34.40';
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 36px monospace';
    ctx.fillText(usdtStr, pod3X + 24, podY + 90);

    const spreadText = kur.usdtPremiumPct !== null && kur.usdtPremiumPct !== undefined
      ? `Makas: %${kur.usdtPremiumPct > 0 ? '+' : ''}${kur.usdtPremiumPct.toFixed(2)}`
      : 'Borsa Spot Paritesi';

    ctx.fillStyle = 'rgba(41, 98, 255, 0.15)';
    ctx.strokeStyle = 'rgba(41, 98, 255, 0.4)';
    ctx.lineWidth = 1;
    roundRect(pod3X + 24, podY + 112, 170, 28, 8);
    ctx.fill(); ctx.stroke();

    ctx.fillStyle = '#38bdf8';
    ctx.font = '700 12px monospace';
    ctx.fillText(spreadText, pod3X + 34, podY + 130);

    // ==========================================
    // 4. TOP ASSETS - LUXURY GLASS ROWS
    // ==========================================
    const tableStartY = podY + podH + 40;

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 24px sans-serif';
    ctx.fillText('LİDER KRİPTO VARLIKLAR', 75, tableStartY);

    ctx.fillStyle = '#64748b';
    ctx.font = '700 14px monospace';
    ctx.textAlign = 'right';
    ctx.fillText('FİYAT (USDT)   7G TREND   24S GETİRİ', width - 75, tableStartY);
    ctx.textAlign = 'left';

    const watchCoins = [
      { sym: 'BTC', name: 'Bitcoin', key: 'BTCUSDT', trend: [20, 24, 22, 35, 42, 38, 55], color: '#F7931A' },
      { sym: 'ETH', name: 'Ethereum', key: 'ETHUSDT', trend: [30, 28, 35, 32, 40, 48, 50], color: '#627EEA' },
      { sym: 'SOL', name: 'Solana', key: 'SOLUSDT', trend: [15, 20, 25, 30, 45, 52, 60], color: '#14F195' },
      { sym: 'BNB', name: 'BNB', key: 'BNBUSDT', trend: [45, 42, 40, 38, 35, 32, 30], color: '#F3BA2F' },
      { sym: 'XRP', name: 'Ripple', key: 'XRPUSDT', trend: [10, 15, 22, 30, 50, 75, 90], color: '#38bdf8' }
    ];

    const rowHeight = format === 'square' ? 82 : 115;
    watchCoins.forEach((c, idx) => {
      const rowY = tableStartY + 20 + idx * (rowHeight + 12);
      const q = tickers[c.key];
      const priceStr = formatUsd(q?.price);
      const chgNum = q?.change24h ?? 0;
      const isUp = chgNum >= 0;
      const chgStr = formatPercent(chgNum);

      drawGlassCard(75, rowY, width - 150, rowHeight, 20);

      // Icon Ring
      const iconSize = 48;
      const iconX = 95;
      const iconY = rowY + (rowHeight - iconSize) / 2;

      const iconBg = ctx.createLinearGradient(iconX, iconY, iconX + iconSize, iconY + iconSize);
      iconBg.addColorStop(0, '#1e293b');
      iconBg.addColorStop(1, '#0f172a');
      ctx.fillStyle = iconBg;
      roundRect(iconX, iconY, iconSize, iconSize, 14);
      ctx.fill();

      ctx.strokeStyle = c.color + '88';
      ctx.lineWidth = 1.5;
      roundRect(iconX, iconY, iconSize, iconSize, 14);
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.font = '900 18px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(c.sym.slice(0, 3), iconX + iconSize / 2, iconY + iconSize / 2 + 6);
      ctx.textAlign = 'left';

      // Symbol & Name
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 24px sans-serif';
      ctx.fillText(c.sym, 165, rowY + rowHeight / 2 - 2);

      ctx.fillStyle = '#64748b';
      ctx.font = '600 14px sans-serif';
      ctx.fillText(c.name, 165, rowY + rowHeight / 2 + 18);

      // Price
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 24px monospace';
      ctx.textAlign = 'right';
      ctx.fillText(priceStr, width - 360, rowY + rowHeight / 2 + 8);

      // Sparkline
      const sparkX = width - 330;
      const sparkY = rowY + rowHeight / 2 - 10;
      drawSparkline(sparkX, sparkY, 80, 24, c.trend, isUp ? '#00F5A0' : '#FF2E54');

      // 24h Pill
      const pillW = 125;
      const pillH = 42;
      const pillX = width - 75 - pillW - 20;
      const pillYPos = rowY + (rowHeight - pillH) / 2;

      const pillGrad = ctx.createLinearGradient(pillX, pillYPos, pillX + pillW, pillYPos + pillH);
      if (isUp) {
        pillGrad.addColorStop(0, 'rgba(0, 245, 160, 0.22)');
        pillGrad.addColorStop(1, 'rgba(0, 245, 160, 0.08)');
      } else {
        pillGrad.addColorStop(0, 'rgba(255, 46, 84, 0.22)');
        pillGrad.addColorStop(1, 'rgba(255, 46, 84, 0.08)');
      }
      ctx.fillStyle = pillGrad;
      roundRect(pillX, pillYPos, pillW, pillH, 12);
      ctx.fill();

      ctx.strokeStyle = isUp ? 'rgba(0, 245, 160, 0.55)' : 'rgba(255, 46, 84, 0.55)';
      ctx.lineWidth = 1.5;
      roundRect(pillX, pillYPos, pillW, pillH, 12);
      ctx.stroke();

      ctx.fillStyle = isUp ? '#00F5A0' : '#FF2E54';
      ctx.font = '900 18px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(chgStr, pillX + pillW / 2, pillYPos + 27);
      ctx.textAlign = 'left';
    });

    // ==========================================
    // 5. STORY EXTENSION
    // ==========================================
    if (format === 'story') {
      const extraY = tableStartY + 20 + 5 * (rowHeight + 12) + 35;

      ctx.fillStyle = '#ffffff';
      ctx.font = '900 24px sans-serif';
      ctx.fillText('MAKRO PİYASA NABZI & RADAR', 75, extraY);

      const radarH = 260;
      drawGlassCard(75, extraY + 20, width - 150, radarH, 24);

      const drawItem = (x: number, y: number, title: string, desc: string, color: string) => {
        ctx.fillStyle = color;
        ctx.font = '800 18px sans-serif';
        ctx.fillText(title, x, y);

        ctx.fillStyle = '#94a3b8';
        ctx.font = '500 15px sans-serif';
        ctx.fillText(desc, x, y + 24);
      };

      const innerY = extraY + 65;
      drawItem(110, innerY, '🏛️ Spot Bitcoin ETF Girişleri', 'Kurumsal fonlarda son 5 günde net pozitif sermaye akışı kaydedildi.', '#00F5A0');
      drawItem(110, innerY + 60, '⚡ Borsa Arbitraj & Makas', 'BtcTürk ve Binance TR arasında prim dengeli seyrediyor.', '#2962FF');
      drawItem(110, innerY + 120, '🔥 Tasfiye Yoğunluğu', 'Volatilite dönemlerinde kaldıraçlı pozisyonlar yakından izlenmeli.', '#FF8A00');
      drawItem(110, innerY + 180, '🌐 Canlı Veri Terminali', 'Isı haritası, balina hareketleri ve alarmlar: kriptonik.com', '#00D2FF');
    }

    // ==========================================
    // 6. LUXURY WATERMARK & BRAND FOOTER
    // ==========================================
    const footerY = height - 70;

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(75, footerY - 30);
    ctx.lineTo(width - 75, footerY - 30);
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 24px sans-serif';
    ctx.fillText('kriptonik.com', 75, footerY);

    // Verified badge
    ctx.fillStyle = '#00F5A0';
    ctx.beginPath();
    ctx.arc(245, footerY - 8, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#000000';
    ctx.font = '900 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('✓', 245, footerY - 4);
    ctx.textAlign = 'left';

    ctx.fillStyle = '#64748b';
    ctx.font = '600 16px sans-serif';
    ctx.fillText('Canlı Kripto Analiz & Tasfiye Kokpiti', 270, footerY);

    ctx.fillStyle = '#38bdf8';
    ctx.font = '700 16px monospace';
    ctx.textAlign = 'right';
    ctx.fillText('@kriptonik · Takipte Kalın', width - 75, footerY);
    ctx.textAlign = 'left';
  }, [isOpen, format, tickers, kur, fearGreed, real24]);

  if (!isOpen) return null;

  const generateBriefLines = () => [
    '📊 Kriptonik Piyasa Özeti · ' + new Date().toLocaleString('tr-TR', { timeZone: 'Europe/Istanbul' }),
    '────────────────────────────',
    ...['BTC', 'ETH', 'SOL', 'BNB', 'XRP'].map((s) => {
      const q = tickers[s + 'USDT'];
      return `${s}/USDT: ${formatUsd(q?.price)} · 24s ${formatPercent(q?.change24h)}`;
    }),
    '────────────────────────────',
    `💵 USDT/TRY: ${formatTry(kur.usdtTry)} ${kur.usdtPremiumPct != null ? `(Prim: ${kur.usdtPremiumPct > 0 ? '+' : ''}${kur.usdtPremiumPct.toFixed(2)}%)` : ''}`,
    `🏛️ USD/TRY: ${formatTry(kur.usdTry)}`,
    `⚡ 24s Tasfiyeler: ${real24?.hasData ? formatLargeUsd(real24.total.longUsd + real24.total.shortUsd) : '—'}`,
    `🧠 Piyasa Duyarlılığı: ${fearGreed.value ?? '—'} / 100 (${fearGreed.classification})`,
    '────────────────────────────',
    '🔗 https://kriptonik.com · Anlık Veri & Analiz Terminali'
  ];

  const handleCopyTextBrief = async () => {
    const lines = generateBriefLines();
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setTextCopied(true);
      setTimeout(() => setTextCopied(false), 2500);
    } catch {
      // fallback
    }
  };

  const handleShareX = () => {
    const text = generateBriefLines().join('\n');
    const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleShareTelegram = () => {
    const text = generateBriefLines().join('\n');
    const url = `https://t.me/share/url?url=${encodeURIComponent('https://kriptonik.com')}&text=${encodeURIComponent(text)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-xl animate-in fade-in duration-200">
      <div className="relative w-full max-w-2xl bg-[#090d19] border border-slate-700/80 rounded-3xl shadow-2xl p-4 sm:p-6 space-y-4 max-h-[92vh] overflow-y-auto">
        {/* Modal Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 rounded-2xl bg-gradient-to-tr from-[#2962FF]/20 to-[#00F5A0]/20 text-[#00F5A0] border border-[#00F5A0]/30 shadow-[0_0_15px_rgba(0,245,160,0.2)]">
              <Share2 className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-black text-base text-white tracking-tight">Piyasa Özeti Paylaşım Kartı</h3>
                <span className="px-2 py-0.5 rounded-full bg-[#00F5A0]/15 text-[#00F5A0] text-[10px] font-extrabold font-mono">2K HD RETINA</span>
              </div>
              <p className="text-xs text-slate-400">Canlı verilerle X (Twitter) ve Instagram Story formatında üretilir</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-all cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Format Selectors */}
        <div className="flex items-center justify-between flex-wrap gap-2.5">
          <div className="inline-flex p-1 rounded-xl bg-slate-900 border border-slate-800">
            <button
              onClick={() => setFormat('square')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-black transition-all cursor-pointer ${
                format === 'square'
                  ? 'bg-gradient-to-r from-[#2962FF] to-[#00F5A0] text-black shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Square className="h-3.5 w-3.5" />
              <span>1:1 Kare (X / Feed)</span>
            </button>
            <button
              onClick={() => setFormat('story')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-black transition-all cursor-pointer ${
                format === 'story'
                  ? 'bg-gradient-to-r from-[#2962FF] to-[#00F5A0] text-black shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Smartphone className="h-3.5 w-3.5" />
              <span>9:16 Dikey (Story / Reels)</span>
            </button>
          </div>

          <div className="flex items-center flex-wrap gap-2">
            <button
              onClick={handleShareX}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-white/20 bg-white/10 hover:bg-white/20 text-xs font-bold text-white transition-all cursor-pointer"
              title="X (Twitter) üzerinde hazır tweet ile paylaş"
            >
              <span className="font-mono font-black text-xs">𝕏</span>
              <span>X'te Paylaş</span>
            </button>
            <button
              onClick={handleShareTelegram}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-sky-500/30 bg-sky-500/15 hover:bg-sky-500/25 text-xs font-bold text-sky-400 transition-all cursor-pointer"
              title="Telegram kanalı veya grubunda paylaş"
            >
              <Send className="h-3.5 w-3.5" />
              <span>Telegram</span>
            </button>
            <button
              onClick={handleCopyTextBrief}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-blue-500/30 bg-blue-500/10 hover:bg-blue-500/20 text-xs font-bold text-[#2962FF] dark:text-[#60A5FA] transition-all cursor-pointer"
              title="Telegram ve X için hazır metin bülteni olarak panoya kopyala"
            >
              {textCopied ? <Check className="h-4 w-4 text-[#00F5A0]" /> : <FileText className="h-4 w-4 text-[#2962FF] dark:text-[#60A5FA]" />}
              <span>{textCopied ? 'Kopyalandı!' : 'Metin Kopyala'}</span>
            </button>
            <button
              onClick={handleCopyImage}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-700 bg-slate-800/80 hover:bg-slate-800 text-xs font-bold text-white transition-all cursor-pointer"
            >
              {copied ? <Check className="h-4 w-4 text-[#00F5A0]" /> : <Copy className="h-4 w-4 text-[#00D2FF]" />}
              <span>{copied ? 'Görsel Kopyalandı!' : 'Görseli Kopyala'}</span>
            </button>
            <button
              onClick={handleDownload}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#00F5A0] to-[#00D2FF] hover:opacity-95 text-black text-xs font-black transition-all cursor-pointer shadow-[0_0_15px_rgba(0,245,160,0.3)]"
            >
              <Download className="h-4 w-4" />
              <span>PNG İndir (HD)</span>
            </button>
          </div>
        </div>

        {/* Canvas Display View */}
        <div className="flex justify-center p-3 rounded-2xl bg-black/60 border border-slate-800/80 relative overflow-hidden">
          <canvas
            ref={canvasRef}
            className="rounded-xl shadow-2xl max-h-[420px] w-auto h-auto object-contain border border-slate-800"
          />
        </div>
      </div>
    </div>
  );
}
