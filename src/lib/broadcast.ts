/**
 * Kriptonik Sosyal Medya ve Kanal Otomasyonu (Telegram & Twitter / X)
 * -------------------------------------------------------------------
 * Günlük piyasa bültenini ve veri odaklı otomatik piyasa zekası postlarını
 * Telegram kanalına ve Twitter/X hesabına yayınlayan bağımsız motor.
 */

import { formatUsd, formatLargeUsd } from './format.ts';
import { ALL_EDU_ITEMS, type EduItem } from './edu-catalog.ts';
import { CRYPTO_TIPS_POOL, type CryptoTipItem } from './crypto-tips.ts';

export type BroadcastJobKey =
  | 'morning_cockpit'
  | 'etf_flow'
  | 'funding_radar'
  | 'liquidation_pulse'
  | 'top_movers'
  | 'whale_roundup'
  | 'edu_spotlight'
  | 'daily_tip';

export interface DailyBriefContent {
  dateStr: string;
  telegramHtml: string;
  twitterText: string;
  plainText: string;
  data: {
    btcPrice: number | null;
    btcChange: number | null;
    ethPrice: number | null;
    ethChange: number | null;
    solPrice: number | null;
    solChange: number | null;
    bnbPrice?: number | null;
    bnbChange?: number | null;
    xrpPrice?: number | null;
    xrpChange?: number | null;
    usdTry?: number | null;
    usdtTry: number | null;
    fngValue: number | null;
    fngLabel: string;
    liq24hTotal: number | null;
    liq24hLong?: number | null;
    liq24hShort?: number | null;
    btcD?: number | null;
    totalMcap?: number | null;
    topGainers?: Array<{ sym: string; pct: number }>;
    topLosers?: Array<{ sym: string; pct: number }>;
    btcEtfInflow?: number | null;
    ethEtfInflow?: number | null;
  };
}

export interface BroadcastContent {
  jobKey: BroadcastJobKey;
  dateStr: string;
  telegramHtml: string;
  twitterText: string;
  plainText: string;
  data: any;
}

// --------------------------------------------------------------------------
// Yardımcı Formatlayıcılar
// --------------------------------------------------------------------------
function getIstanbulDateInfo() {
  const dateObj = new Date();
  const dayName = dateObj.toLocaleDateString('tr-TR', { timeZone: 'Europe/Istanbul', weekday: 'long' });
  const dateOnly = dateObj.toLocaleDateString('tr-TR', { timeZone: 'Europe/Istanbul', day: 'numeric', month: 'long', year: 'numeric' });
  const timeOnly = dateObj.toLocaleTimeString('tr-TR', { timeZone: 'Europe/Istanbul', hour: '2-digit', minute: '2-digit' });
  const shortDate = dateObj.toLocaleDateString('tr-TR', { timeZone: 'Europe/Istanbul', day: 'numeric', month: 'short' });
  const dateStr = `${dateOnly} ${dayName} · ${timeOnly} TSİ`;
  return { dateObj, dayName, dateOnly, timeOnly, shortDate, dateStr };
}

const sign = (n: number | null | undefined) => (n != null && n > 0 ? '+' : '');
const dirEmoji = (n: number | null | undefined) => (n == null ? '⚪' : n > 0 ? '🟢' : n < 0 ? '🔴' : '⚪');
const fmtPct = (n: number | null | undefined) => (n != null && Number.isFinite(n) ? `${sign(n)}${n.toFixed(2)}%` : '—');
const fmtPctShort = (n: number | null | undefined) => (n != null && Number.isFinite(n) ? `${sign(n)}${n.toFixed(1)}%` : '—');

function fmtEtfFlow(val: number | null | undefined): string {
  if (val == null || !Number.isFinite(val)) return '—';
  const abs = Math.abs(val);
  if (abs < 50_000) return '$0.0M';
  const s = val > 0 ? '+' : '-';
  if (abs >= 1e9) {
    return `${s}$${(abs / 1e9).toFixed(2)}B`;
  }
  return `${s}$${(abs / 1e6).toFixed(1)}M`;
}

function formatIsoDateTr(isoDate?: string | null): { full: string; short: string; isStaleMarketDay: boolean } {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) {
    return { full: 'Son İşlem Günü', short: 'Son Gün', isStaleMarketDay: false };
  }
  const d = new Date(`${isoDate}T12:00:00Z`);
  const full = d.toLocaleDateString('tr-TR', { timeZone: 'Europe/Istanbul', day: 'numeric', month: 'long', year: 'numeric' });
  const short = d.toLocaleDateString('tr-TR', { timeZone: 'Europe/Istanbul', day: 'numeric', month: 'short' });
  const nowUtcDate = new Date().toISOString().slice(0, 10);
  const diffDays = Math.round((Date.parse(`${nowUtcDate}T00:00:00Z`) - Date.parse(`${isoDate}T00:00:00Z`)) / 86400000);
  return { full, short, isStaleMarketDay: diffDays >= 2 };
}

function fmtBillionUsd(val: number | null | undefined): string {
  if (val == null || !Number.isFinite(val)) return '—';
  return `$${(val / 1e9).toFixed(2)} Milyar`;
}

function fmtBillionUsdShort(val: number | null | undefined): string {
  if (val == null || !Number.isFinite(val)) return '—';
  return `$${(val / 1e9).toFixed(1)}B`;
}

// --------------------------------------------------------------------------
// 1. Sabah Piyasa Bülteni (09:00 TSİ / 06:00 UTC)
// --------------------------------------------------------------------------
export async function buildDailyBriefPayload(originUrl: string = 'https://kriptonik.com', env?: any): Promise<DailyBriefContent> {
  const { dateObj, shortDate, dateStr } = getIstanbulDateInfo();

  // 1. Bybit Spot Fiyatları & En Çok Hareket Edenler
  let btcPrice: number | null = null;
  let btcChange: number | null = null;
  let ethPrice: number | null = null;
  let ethChange: number | null = null;
  let solPrice: number | null = null;
  let solChange: number | null = null;
  let bnbPrice: number | null = null;
  let bnbChange: number | null = null;
  let xrpPrice: number | null = null;
  let xrpChange: number | null = null;

  const topGainers: Array<{ sym: string; pct: number }> = [];
  const topLosers: Array<{ sym: string; pct: number }> = [];

  // 1. Anlık Spot Fiyatları (Binance CDN -> Bybit -> OKX -> CoinLore son çare)
  try {
    const bSymbols = JSON.stringify(['BTCUSDT', 'ETHUSDT', 'SOLUSDT', 'BNBUSDT', 'XRPUSDT']);
    const bRes = await fetch(`https://data-api.binance.vision/api/v3/ticker/24hr?symbols=${encodeURIComponent(bSymbols)}`, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(5000)
    });
    if (bRes.ok) {
      const bList: any[] = await bRes.json();
      for (const item of Array.isArray(bList) ? bList : []) {
        const p = parseFloat(item.lastPrice);
        const c = parseFloat(item.priceChangePercent);
        if (item.symbol === 'BTCUSDT' && Number.isFinite(p)) { btcPrice = p; btcChange = c; }
        if (item.symbol === 'ETHUSDT' && Number.isFinite(p)) { ethPrice = p; ethChange = c; }
        if (item.symbol === 'SOLUSDT' && Number.isFinite(p)) { solPrice = p; solChange = c; }
        if (item.symbol === 'BNBUSDT' && Number.isFinite(p)) { bnbPrice = p; bnbChange = c; }
        if (item.symbol === 'XRPUSDT' && Number.isFinite(p)) { xrpPrice = p; xrpChange = c; }
      }
    }
  } catch {}

  // Bybit Spot (2. kaynak + günün en çok hareket edenleri için tam liste)
  try {
    const res = await fetch('https://api.bybit.com/v5/market/tickers?category=spot', {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(5000)
    });
    if (res.ok) {
      const j = await res.json();
      const list: any[] = j.result?.list || [];

      if (!btcPrice || !ethPrice || !solPrice) {
        for (const item of list) {
          const p = parseFloat(item.lastPrice);
          const c = parseFloat(item.price24hPcnt) * 100;
          if (item.symbol === 'BTCUSDT' && !btcPrice) { btcPrice = p; btcChange = c; }
          if (item.symbol === 'ETHUSDT' && !ethPrice) { ethPrice = p; ethChange = c; }
          if (item.symbol === 'SOLUSDT' && !solPrice) { solPrice = p; solChange = c; }
          if (item.symbol === 'BNBUSDT' && !bnbPrice) { bnbPrice = p; bnbChange = c; }
          if (item.symbol === 'XRPUSDT' && !xrpPrice) { xrpPrice = p; xrpChange = c; }
        }
      }

      const valid = list.filter((x: any) => {
        const sym = x.symbol || '';
        const turnover = parseFloat(x.turnover24h || '0');
        return (
          sym.endsWith('USDT') &&
          !sym.includes('3L') &&
          !sym.includes('3S') &&
          !sym.includes('2L') &&
          !sym.includes('2S') &&
          !sym.startsWith('USDC') &&
          !sym.startsWith('FDUSD') &&
          !sym.startsWith('EUR') &&
          turnover >= 400000
        );
      });

      valid.sort((a, b) => parseFloat(b.price24hPcnt) - parseFloat(a.price24hPcnt));

      if (valid.length >= 4) {
        const best = valid.slice(0, 2);
        for (const b of best) {
          topGainers.push({
            sym: b.symbol.replace('USDT', ''),
            pct: parseFloat((parseFloat(b.price24hPcnt) * 100).toFixed(1))
          });
        }
        const worst = valid.slice(-2).reverse();
        for (const w of worst) {
          topLosers.push({
            sym: w.symbol.replace('USDT', ''),
            pct: parseFloat((parseFloat(w.price24hPcnt) * 100).toFixed(1))
          });
        }
      }
    }
  } catch {}

  // OKX Spot (3. Gerçek Zamanlı Borsa Yedeği)
  if (!btcPrice || !ethPrice || !solPrice) {
    try {
      const okxRes = await fetch('https://www.okx.com/api/v5/market/tickers?instType=SPOT', {
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(5000)
      });
      if (okxRes.ok) {
        const okxJson = await okxRes.json();
        const okxList: any[] = okxJson.data || [];
        for (const item of okxList) {
          const last = parseFloat(item.last);
          const open = parseFloat(item.open24h);
          const c = open > 0 ? ((last - open) / open) * 100 : 0;
          if (item.instId === 'BTC-USDT' && !btcPrice && Number.isFinite(last)) { btcPrice = last; btcChange = c; }
          if (item.instId === 'ETH-USDT' && !ethPrice && Number.isFinite(last)) { ethPrice = last; ethChange = c; }
          if (item.instId === 'SOL-USDT' && !solPrice && Number.isFinite(last)) { solPrice = last; solChange = c; }
          if (item.instId === 'BNB-USDT' && !bnbPrice && Number.isFinite(last)) { bnbPrice = last; bnbChange = c; }
          if (item.instId === 'XRP-USDT' && !xrpPrice && Number.isFinite(last)) { xrpPrice = last; xrpChange = c; }
        }
      }
    } catch {}
  }

  // CoinLore 4. Son Çare Yedeği (yalnızca tüm borsalar erişilemezse)
  if (!btcPrice) {
    try {
      const cRes = await fetch('https://api.coinlore.net/api/tickers/?limit=25', {
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(4000)
      });
      if (cRes.ok) {
        const cJson = await cRes.json();
        const cList: any[] = cJson.data || [];
        for (const item of cList) {
          const p = parseFloat(item.price_usd);
          const c = parseFloat(item.percent_change_24h);
          if (item.symbol === 'BTC' && !isNaN(p)) { btcPrice = p; btcChange = c; }
          if (item.symbol === 'ETH' && !isNaN(p)) { ethPrice = p; ethChange = c; }
          if (item.symbol === 'SOL' && !isNaN(p)) { solPrice = p; solChange = c; }
          if (item.symbol === 'BNB' && !isNaN(p)) { bnbPrice = p; bnbChange = c; }
          if (item.symbol === 'XRP' && !isNaN(p)) { xrpPrice = p; xrpChange = c; }
        }
      }
    } catch {}
  }

  // 2-6. Kurlar, Global Veriler, F&G, Tasfiyeler ve Spot ETF (Paralel çekim — hızlı ve dayanıklı)
  let usdtTry: number | null = null;
  let usdTry: number | null = null;
  let totalMcap: number | null = null;
  let btcD: number | null = null;
  let fngValue: number | null = null;
  let fngLabel: string = 'Nötr';
  let fngEmoji = '⚪';
  let liq24hTotal: number | null = null;
  let liq24hLong: number | null = null;
  let liq24hShort: number | null = null;
  let longPct: number = 50;
  let shortPct: number = 50;
  let btcEtfInflow: number | null = null;
  let ethEtfInflow: number | null = null;
  let solEtfInflow: number | null = null;
  let etfReportDate: string | null = null;

  await Promise.all([
    // 2. Kurlar
    (async () => {
      try {
        const kurRes = await fetch('https://kriptonik.com/api/kur-tr', {
          headers: { Accept: 'application/json' },
          signal: AbortSignal.timeout(7000)
        });
        if (kurRes.ok) {
          const kurJson = await kurRes.json();
          if (kurJson.usdTry) usdTry = parseFloat(kurJson.usdTry);
          if (kurJson.usdtTry) usdtTry = parseFloat(kurJson.usdtTry);
        }
      } catch {}
      if (!usdTry) {
        try {
          const erRes = await fetch('https://open.er-api.com/v6/latest/USD', {
            headers: { Accept: 'application/json' },
            signal: AbortSignal.timeout(4500)
          });
          if (erRes.ok) {
            const erJson = await erRes.json();
            if (erJson?.rates?.TRY) usdTry = parseFloat(erJson.rates.TRY);
          }
        } catch {}
      }
      if (!usdtTry) {
        try {
          const res = await fetch('https://api.bybit.tr/v5/market/tickers?category=spot&symbol=USDTTRY', {
            headers: { Accept: 'application/json' },
            signal: AbortSignal.timeout(4000)
          });
          if (res.ok) {
            const j = await res.json();
            const row = j.result?.list?.[0];
            if (row?.lastPrice) usdtTry = parseFloat(row.lastPrice);
          }
        } catch {}
      }
    })(),

    // 3. Global Veriler
    (async () => {
      try {
        const gRes = await fetch('https://api.coinlore.net/api/global/', {
          headers: { Accept: 'application/json' },
          signal: AbortSignal.timeout(4500)
        });
        if (gRes.ok) {
          const gJson = await gRes.json();
          if (Array.isArray(gJson) && gJson[0]) {
            if (gJson[0].total_mcap) totalMcap = parseFloat(gJson[0].total_mcap);
            if (gJson[0].btc_d) btcD = parseFloat(gJson[0].btc_d);
          }
        }
      } catch {}
    })(),

    // 4. Duyarlılık (Fear & Greed)
    (async () => {
      try {
        const res = await fetch('https://api.alternative.me/fng/?limit=1', {
          headers: { Accept: 'application/json' },
          signal: AbortSignal.timeout(4500)
        });
        if (res.ok) {
          const j = await res.json();
          const val = parseInt(j.data?.[0]?.value, 10);
          if (!isNaN(val)) {
            fngValue = val;
            if (val <= 25) { fngLabel = 'Aşırı Korku'; fngEmoji = '🔴'; }
            else if (val <= 45) { fngLabel = 'Korku'; fngEmoji = '🟠'; }
            else if (val <= 55) { fngLabel = 'Nötr'; fngEmoji = '🟡'; }
            else if (val <= 75) { fngLabel = 'Açgözlülük'; fngEmoji = '🟢'; }
            else { fngLabel = 'Aşırı Açgözlülük'; fngEmoji = '🔥'; }
          }
        }
      } catch {}
    })(),

    // 5. 24s Tasfiyeler & Long/Short Dağılımı
    (async () => {
      try {
        const res = await fetch('https://141-147-19-24.sslip.io/snapshot?hours=24', {
          headers: { Accept: 'application/json' },
          signal: AbortSignal.timeout(6000)
        });
        if (res.ok) {
          const j = await res.json();
          const payload = j.payload || j;
          if (payload.total?.longUsd != null && payload.total?.shortUsd != null) {
            liq24hLong = payload.total.longUsd;
            liq24hShort = payload.total.shortUsd;
            liq24hTotal = payload.total.longUsd + payload.total.shortUsd;
            if (liq24hTotal > 0) {
              longPct = Math.round((liq24hLong / liq24hTotal) * 100);
              shortPct = 100 - longPct;
            }
          }
        }
      } catch {}
    })(),

    // 6. Spot ETF Net Akış Verileri (Worker içinde doğrudan bellekten, dışarıda HTTP)
    (async () => {
      try {
        let etfJson: any = null;
        if (typeof env?.getEtfOverview === 'function') {
          etfJson = await env.getEtfOverview();
        }
        if (!etfJson) {
          const etfRes = await fetch(`${originUrl}/api/etf-overview`, {
            headers: { Accept: 'application/json' },
            signal: AbortSignal.timeout(9000)
          });
          if (etfRes.ok) etfJson = await etfRes.json();
        }
        if (etfJson) {
          const items: any[] = etfJson.items || [];
          etfReportDate = etfJson.summary?.date || items[0]?.date || null;
          const btcItem = items.find((x) => x.symbol === 'BTC');
          const ethItem = items.find((x) => x.symbol === 'ETH');
          const solItem = items.find((x) => x.symbol === 'SOL');
          if (btcItem?.netInflow1d != null && Number.isFinite(btcItem.netInflow1d)) btcEtfInflow = btcItem.netInflow1d;
          if (ethItem?.netInflow1d != null && Number.isFinite(ethItem.netInflow1d)) ethEtfInflow = ethItem.netInflow1d;
          if (solItem?.netInflow1d != null && Number.isFinite(solItem.netInflow1d)) solEtfInflow = solItem.netInflow1d;
        }
      } catch {}
    })(),
  ]);
  const etfDateMeta = formatIsoDateTr(etfReportDate);

  // Telegram Zengin HTML Mesajı (Editoryal yorumsuz, salt ve doğrulanmış veri)
  const telegramLines: string[] = [
    `⚡️ <b>KRİPTONİK GÜNLÜK PİYASA KOKPİTİ</b>`,
    `🗓 <i>${dateStr}</i>`,
    `━━━━━━━━━━━━━━━━━━━━`,
    ``,
    `👑 <b>SPOT PİYASA &amp; KURLAR</b>`,
    `• <b>Bitcoin (BTC):</b> <code>${formatUsd(btcPrice)}</code> ${dirEmoji(btcChange)} <code>${fmtPct(btcChange)}</code>`,
    `• <b>Ethereum (ETH):</b> <code>${formatUsd(ethPrice)}</code> ${dirEmoji(ethChange)} <code>${fmtPct(ethChange)}</code>`,
    `• <b>Solana (SOL):</b> <code>${formatUsd(solPrice)}</code> ${dirEmoji(solChange)} <code>${fmtPct(solChange)}</code>`,
    ...(bnbPrice != null
      ? [`• <b>BNB:</b> <code>${formatUsd(bnbPrice)}</code> ${dirEmoji(bnbChange)} <code>${fmtPct(bnbChange)}</code>`]
      : []),
    `• <b>Resmî Dolar (USD/TL):</b> <code>${usdTry ? '₺' + usdTry.toFixed(2) : '—'}</code>`,
    `• <b>Kripto Dolar (USDT/TL):</b> <code>${usdtTry ? '₺' + usdtTry.toFixed(2) : '—'}</code>`,
    ``,
    `🏛 <b>KURUMSAL SPOT ETF AKIŞLARI (${etfDateMeta.short}${etfDateMeta.isStaleMarketDay ? ' · ABD Piyasası Kapalı' : ''})</b>`,
    `• <b>Bitcoin ETF:</b> <code>${fmtEtfFlow(btcEtfInflow)}</code> ${dirEmoji(btcEtfInflow)}`,
    `• <b>Ethereum ETF:</b> <code>${fmtEtfFlow(ethEtfInflow)}</code> ${dirEmoji(ethEtfInflow)}`,
    ...(solEtfInflow != null ? [`• <b>Solana ETF:</b> <code>${fmtEtfFlow(solEtfInflow)}</code> ${dirEmoji(solEtfInflow)}`] : []),
    ``,
    `🌐 <b>GLOBAL GÖSTERGELER</b>`,
    `• <b>Kripto Piyasa Değeri:</b> <code>${totalMcap ? '$' + (totalMcap / 1e12).toFixed(2) + ' Trilyon' : '—'}</code>`,
    `• <b>Bitcoin Hakimiyeti (BTC.D):</b> <code>${btcD ? '%' + btcD.toFixed(1) : '—'}</code>`,
    `• <b>Duyarlılık (F&amp;G):</b> <code>${fngValue ?? '—'}/100</code> ${fngEmoji} <b>${fngLabel}</b>`,
    ``,
    `⚡ <b>24s LİKİDASYON &amp; TÜREV TABLOSU</b>`,
    `• <b>Toplam Likidasyon:</b> <code>${liq24hTotal ? formatLargeUsd(liq24hTotal) : '—'}</code>`,
    `  ├ 🟢 <b>Long Likidasyonları:</b> <code>${liq24hLong ? formatLargeUsd(liq24hLong) : '—'} (%${longPct})</code>`,
    `  └ 🔴 <b>Short Likidasyonları:</b> <code>${liq24hShort ? formatLargeUsd(liq24hShort) : '—'} (%${shortPct})</code>`
  ];

  if (topGainers.length > 0 || topLosers.length > 0) {
    telegramLines.push(``, `🚀 <b>GÜNÜN ÖNE ÇIKANLARI (24s)</b>`);
    if (topGainers.length > 0) {
      telegramLines.push(`  ├ 🔥 <b>Yükselenler:</b> ${topGainers.map((g) => `${g.sym} <code>+${g.pct}%</code>`).join(' · ')}`);
    }
    if (topLosers.length > 0) {
      telegramLines.push(`  └ 🧊 <b>Düşenler:</b> ${topLosers.map((l) => `${l.sym} <code>${l.pct}%</code>`).join(' · ')}`);
    }
  }

  telegramLines.push(
    ``,
    `━━━━━━━━━━━━━━━━━━━━`,
    `🔗 <b>Canlı Analizler &amp; Veri Kokpiti:</b>`,
    `👉 <a href="https://kriptonik.com">kriptonik.com (Canlı Veri Takibi)</a>`,
    `👉 <a href="https://kriptonik.com/etf/">Spot ETF</a> | <a href="https://kriptonik.com/likidasyon/">Likidasyon Haritası</a>`
  );

  const telegramHtml = telegramLines.join('\n');

  // Twitter / X (260 Karakter Güvenli Sınırına Tam Uyumlu)
  const fmtP = (p: number | null) => (p ? '$' + Math.round(p).toLocaleString('tr-TR') : '—');
  const fmtSol = (p: number | null) => (p ? '$' + p.toFixed(2) : '—');

  const twitterText = [
    `⚡️ KRİPTONİK BÜLTEN · ${shortDate}`,
    ``,
    `${dirEmoji(btcChange)} BTC: ${fmtP(btcPrice)} (${fmtPctShort(btcChange)})`,
    `${dirEmoji(ethChange)} ETH: ${fmtP(ethPrice)} (${fmtPctShort(ethChange)})`,
    `${dirEmoji(solChange)} SOL: ${fmtSol(solPrice)} (${fmtPctShort(solChange)})`,
    `🇹🇷 USD: ${usdTry ? '₺' + usdTry.toFixed(2) : '—'} · USDT: ${usdtTry ? '₺' + usdtTry.toFixed(2) : '—'}`,
    `🏛 ETF (${etfDateMeta.short}): BTC ${fmtEtfFlow(btcEtfInflow)} · ETH ${fmtEtfFlow(ethEtfInflow)}`,
    `💥 Tasfiye: ${liq24hTotal ? formatLargeUsd(liq24hTotal) : '—'} · F&G: ${fngValue ?? '—'}/100`,
    ``,
    `👉 https://kriptonik.com/?v=2`,
    `#Bitcoin #Kripto`
  ].join('\n');

  // Düz Metin
  const plainText = [
    `KRİPTONİK PİYASA ÖZETİ · ${dateStr}`,
    `BTC: ${formatUsd(btcPrice)} (${fmtPct(btcChange)})`,
    `ETH: ${formatUsd(ethPrice)} (${fmtPct(ethChange)})`,
    `SOL: ${formatUsd(solPrice)} (${fmtPct(solChange)})`,
    `Dolar/TL: ${usdTry ? '₺' + usdTry.toFixed(2) : '—'}`,
    `USDT/TL: ${usdtTry ? '₺' + usdtTry.toFixed(2) : '—'}`,
    `ETF Net Akış: BTC ${fmtEtfFlow(btcEtfInflow)} | ETH ${fmtEtfFlow(ethEtfInflow)}`,
    `Piyasa Değeri: ${totalMcap ? '$' + (totalMcap / 1e12).toFixed(2) + 'T' : '—'}`,
    `BTC.D: ${btcD ? '%' + btcD.toFixed(1) : '—'}`,
    `Duyarlılık: ${fngValue ?? '—'}/100 (${fngLabel})`,
    `24s Toplam Likidasyon: ${liq24hTotal ? formatLargeUsd(liq24hTotal) : '—'} (Long %${longPct} / Short %${shortPct})`,
    `Detay: https://kriptonik.com`
  ].join('\n');

  return {
    dateStr,
    telegramHtml,
    twitterText,
    plainText,
    data: {
      btcPrice,
      btcChange,
      ethPrice,
      ethChange,
      solPrice,
      solChange,
      bnbPrice,
      bnbChange,
      xrpPrice,
      xrpChange,
      usdTry,
      usdtTry,
      fngValue,
      fngLabel,
      liq24hTotal,
      liq24hLong,
      liq24hShort,
      btcD,
      totalMcap,
      topGainers,
      topLosers,
      btcEtfInflow,
      ethEtfInflow
    }
  };
}

// --------------------------------------------------------------------------
// 2. Kurumsal Spot ETF Akış Raporu (11:00 TSİ / 08:00 UTC)
// --------------------------------------------------------------------------
export async function buildEtfBriefPayload(originUrl: string = 'https://kriptonik.com', env?: any): Promise<BroadcastContent> {
  const { shortDate, dateStr } = getIstanbulDateInfo();

  let items: any[] = [];
  let reportDate: string | null = null;

  if (typeof env?.getEtfOverview === 'function') {
    try {
      const j = await env.getEtfOverview();
      if (j?.items?.length) {
        items = j.items;
        reportDate = j.summary?.date || null;
      }
    } catch {}
  }

  const fetchEtf = async (url: string) => {
    const res = await fetch(url, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(9000)
    });
    if (!res.ok) return null;
    return res.json();
  };

  if (!items.length) {
    try {
      const j = await fetchEtf(`${originUrl}/api/etf-overview`);
      if (j?.items?.length) {
        items = j.items;
        reportDate = j.summary?.date || null;
      }
    } catch {}
  }

  if (!items.length) {
    try {
      const j = await fetchEtf('https://kriptonik.com/api/etf-overview');
      if (j?.items?.length) {
        items = j.items;
        reportDate = j.summary?.date || null;
      }
    } catch {}
  }

  const btcItem = items.find((x) => x.symbol === 'BTC');
  const ethItem = items.find((x) => x.symbol === 'ETH');
  const solItem = items.find((x) => x.symbol === 'SOL');
  if (!reportDate) {
    reportDate = btcItem?.date || ethItem?.date || solItem?.date || null;
  }
  const etfDateMeta = formatIsoDateTr(reportDate);

  // BTC, ETH, SOL dışında günlük net giriş/çıkışı >= $1M olan diğer ETF'leri de öne çıkar
  const notableAltEtfs = items.filter(
    (x) =>
      x.supported &&
      !['BTC', 'ETH', 'SOL'].includes(x.symbol) &&
      x.netInflow1d != null &&
      Number.isFinite(x.netInflow1d) &&
      Math.abs(x.netInflow1d) >= 1_000_000
  );

  const btcFlow = fmtEtfFlow(btcItem?.netInflow1d);
  const btcCum = fmtBillionUsd(btcItem?.cumNetInflowUsd);
  const btcAum = fmtBillionUsd(btcItem?.netAssetsUsd);
  const btcCumShort = fmtBillionUsdShort(btcItem?.cumNetInflowUsd);
  const btcAumShort = fmtBillionUsdShort(btcItem?.netAssetsUsd);

  const ethFlow = fmtEtfFlow(ethItem?.netInflow1d);
  const ethCum = fmtBillionUsd(ethItem?.cumNetInflowUsd);
  const ethAum = fmtBillionUsd(ethItem?.netAssetsUsd);
  const ethCumShort = fmtBillionUsdShort(ethItem?.cumNetInflowUsd);
  const ethAumShort = fmtBillionUsdShort(ethItem?.netAssetsUsd);

  const solFlow = fmtEtfFlow(solItem?.netInflow1d);
  const solCum = fmtBillionUsd(solItem?.cumNetInflowUsd);
  const solAum = fmtBillionUsd(solItem?.netAssetsUsd);
  const solCumShort = fmtBillionUsdShort(solItem?.cumNetInflowUsd);
  const solAumShort = fmtBillionUsdShort(solItem?.netAssetsUsd);

  const staleNotice = etfDateMeta.isStaleMarketDay
    ? `⚠️ <i>ABD borsaları tatil/kapalı olduğu için son işlem günü (${etfDateMeta.short}) verisidir.</i>`
    : '';

  const telegramLines = [
    `🏛 <b>KURUMSAL SPOT ETF AKIŞ RAPORU</b>`,
    `🗓 <i>Rapor Tarihi: ${etfDateMeta.full} (Yayın: ${shortDate})</i>`,
    ...(staleNotice ? [staleNotice] : []),
    `━━━━━━━━━━━━━━━━━━━━`,
    ``,
    `📊 <b>BITCOIN SPOT ETF (ABD)</b>`,
    `• <b>Günlük Net Akış:</b> <code>${btcFlow}</code> ${dirEmoji(btcItem?.netInflow1d)}`,
    `• <b>Kümülatif Net Giriş:</b> <code>${btcCum}</code>`,
    `• <b>Toplam Fon Büyüklüğü (AUM):</b> <code>${btcAum}</code>`,
    ``,
    `📊 <b>ETHEREUM SPOT ETF (ABD)</b>`,
    `• <b>Günlük Net Akış:</b> <code>${ethFlow}</code> ${dirEmoji(ethItem?.netInflow1d)}`,
    `• <b>Kümülatif Net Giriş:</b> <code>${ethCum}</code>`,
    `• <b>Toplam Fon Büyüklüğü (AUM):</b> <code>${ethAum}</code>`,
    ``,
    `📊 <b>SOLANA SPOT ETF (ABD)</b>`,
    `• <b>Günlük Net Akış:</b> <code>${solFlow}</code> ${dirEmoji(solItem?.netInflow1d)}`,
    `• <b>Kümülatif Net Giriş:</b> <code>${solCum}</code>`,
    `• <b>Toplam Fon Büyüklüğü (AUM):</b> <code>${solAum}</code>`,
  ];

  if (notableAltEtfs.length > 0) {
    telegramLines.push(``, `🔥 <b>ÖNE ÇIKAN DİĞER ETF AKIŞLARI</b>`);
    for (const alt of notableAltEtfs) {
      telegramLines.push(
        `• <b>${alt.name} (${alt.symbol}):</b> <code>${fmtEtfFlow(alt.netInflow1d)}</code> ${dirEmoji(alt.netInflow1d)} (AUM: <code>${fmtBillionUsd(alt.netAssetsUsd)}</code>)`
      );
    }
  }

  telegramLines.push(
    ``,
    `━━━━━━━━━━━━━━━━━━━━`,
    `🔗 <b>Canlı Kurumsal Fon Akış Tablosu:</b>`,
    `👉 <a href="https://kriptonik.com/etf/">kriptonik.com/etf/</a>`
  );
  const telegramHtml = telegramLines.join('\n');

  const altTwLine =
    notableAltEtfs.length > 0
      ? `🔥 Diğer: ${notableAltEtfs.slice(0, 2).map((a) => `${a.symbol} ${fmtEtfFlow(a.netInflow1d)}`).join(' · ')}`
      : '';
  const dateHeaderTw = etfDateMeta.isStaleMarketDay
    ? `🏛 SPOT ETF AKIŞ (${etfDateMeta.short} · ABD Piyasası Kapalı)`
    : `🏛 SPOT ETF AKIŞ RAPORU · ${etfDateMeta.short}`;

  const twitterText = [
    dateHeaderTw,
    ``,
    `• BTC: ${btcFlow} ${dirEmoji(btcItem?.netInflow1d)} (AUM ${btcAumShort})`,
    `• ETH: ${ethFlow} ${dirEmoji(ethItem?.netInflow1d)} (AUM ${ethAumShort})`,
    `• SOL: ${solFlow} ${dirEmoji(solItem?.netInflow1d)} (AUM ${solAumShort})`,
    ...(altTwLine ? [altTwLine] : []),
    ``,
    `Canlı fon tablosu:`,
    `👉 https://kriptonik.com/etf/?v=2`,
    `#Bitcoin #Ethereum #SOL #ETF`
  ].join('\n');

  const plainText = [
    `SPOT ETF AKIŞ RAPORU · Veri Tarihi: ${etfDateMeta.full}`,
    `BTC ETF Net Akış: ${btcFlow} | Kümülatif: ${btcCum} | AUM: ${btcAum}`,
    `ETH ETF Net Akış: ${ethFlow} | Kümülatif: ${ethCum} | AUM: ${ethAum}`,
    `SOL ETF Net Akış: ${solFlow} | Kümülatif: ${solCum} | AUM: ${solAum}`,
    ...(notableAltEtfs.length > 0
      ? [`Diğer Öne Çıkanlar: ${notableAltEtfs.map((a) => `${a.symbol} ${fmtEtfFlow(a.netInflow1d)}`).join(', ')}`]
      : []),
    `Detay: https://kriptonik.com/etf/`
  ].join('\n');

  return {
    jobKey: 'etf_flow',
    dateStr,
    telegramHtml,
    twitterText,
    plainText,
    data: { reportDate, btcItem, ethItem, solItem, notableAltEtfs }
  };
}

// --------------------------------------------------------------------------
// 3. Fonlama Oranları & Kaldıraç Radarı (14:00 TSİ / 11:00 UTC)
// --------------------------------------------------------------------------
export async function buildFundingBriefPayload(originUrl: string = 'https://kriptonik.com'): Promise<BroadcastContent> {
  const { shortDate, dateStr } = getIstanbulDateInfo();

  let ratesList: Array<{ sym: string; rate8h: number; rateAnn: number }> = [];

  // 1. Binance Futures REST
  try {
    const res = await fetch('https://fapi.binance.com/fapi/v1/premiumIndex', {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(5000)
    });
    if (res.ok) {
      const list: any[] = await res.json();
      ratesList = list
        .filter((x: any) => {
          const sym = x.symbol || '';
          return (
            sym.endsWith('USDT') &&
            !sym.includes('UP') &&
            !sym.includes('DOWN') &&
            !isNaN(parseFloat(x.lastFundingRate))
          );
        })
        .map((x: any) => {
          const r = parseFloat(x.lastFundingRate);
          return {
            sym: x.symbol.replace('USDT', ''),
            rate8h: parseFloat((r * 100).toFixed(4)),
            rateAnn: parseFloat((r * 3 * 365 * 100).toFixed(1))
          };
        });
    }
  } catch {}

  // 2. Bybit linear yedeği
  if (ratesList.length === 0) {
    try {
      const res = await fetch('https://api.bybit.com/v5/market/tickers?category=linear', {
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(5000)
      });
      if (res.ok) {
        const j = await res.json();
        const list: any[] = j.result?.list || [];
        ratesList = list
          .filter((x: any) => {
            const sym = x.symbol || '';
            return sym.endsWith('USDT') && !isNaN(parseFloat(x.fundingRate));
          })
          .map((x: any) => {
            const r = parseFloat(x.fundingRate);
            return {
              sym: x.symbol.replace('USDT', ''),
              rate8h: parseFloat((r * 100).toFixed(4)),
              rateAnn: parseFloat((r * 3 * 365 * 100).toFixed(1))
            };
          });
      }
    } catch {}
  }

  // 3. Kriptonik İç Derivatives API Yedeği (Edge / REST engeli durumunda WebSocket & Cache destekli)
  if (ratesList.length === 0) {
    try {
      const res = await fetch(`${originUrl}/api/derivatives`, {
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(6000)
      });
      if (res.ok) {
        const j: any = await res.json();
        const list: any[] = j.items || [];
        ratesList = list
          .filter((x: any) => typeof x.fundingRate === 'number' && !isNaN(x.fundingRate))
          .map((x: any) => {
            const r = x.fundingRate;
            return {
              sym: (x.symbol || '').replace('USDT', ''),
              rate8h: parseFloat((r * 100).toFixed(4)),
              rateAnn: parseFloat((x.annualizedRate || r * 3 * 365 * 100).toFixed(1))
            };
          });
      }
    } catch {}
  }

  ratesList.sort((a, b) => b.rate8h - a.rate8h);
  const topPos = ratesList.slice(0, 3);
  const topNeg = ratesList.slice(-3).reverse();

  const telegramHtml = [
    `⚡️ <b>TÜREV PİYASA FONLAMA RADARI</b>`,
    `🗓 <i>${dateStr}</i>`,
    `━━━━━━━━━━━━━━━━━━━━`,
    ``,
    `📈 <b>EN YÜKSEK POZİTİF FONLAMA (Long Primli)</b>`,
    ...topPos.map(
      (x) => `• <b>${x.sym}:</b> <code>+${x.rate8h}%</code> (8s) / <code>+${x.rateAnn}%</code> (Yıllık)`
    ),
    ``,
    `📉 <b>EN DÜŞÜK / NEGATİF FONLAMA (Short Baskılı)</b>`,
    ...topNeg.map(
      (x) => `• <b>${x.sym}:</b> <code>${x.rate8h}%</code> (8s) / <code>${x.rateAnn}%</code> (Yıllık)`
    ),
    ``,
    `💡 <i>Pozitif fonlama long pozisyonların prim ödediğini, negatif oranlar short baskısını gösterir.</i>`,
    `━━━━━━━━━━━━━━━━━━━━`,
    `🔗 <b>Vadeli Borsalar Canlı Fonlama Tablosu:</b>`,
    `👉 <a href="https://kriptonik.com/fonlama-oranlari/">kriptonik.com/fonlama-oranlari/</a>`
  ].join('\n');

  const twitterText = [
    `⚡️ VADELİ FONLAMA RADARI · ${shortDate}`,
    ``,
    `🟢 Long Primli (En Yüksek):`,
    topPos[0] ? `• ${topPos[0].sym}: +%${topPos[0].rate8h}` : `• —`,
    topPos[1] ? `• ${topPos[1].sym}: +%${topPos[1].rate8h}` : `• —`,
    ``,
    `🔴 Short Baskılı (En Düşük):`,
    topNeg[0] ? `• ${topNeg[0].sym}: %${topNeg[0].rate8h}` : `• —`,
    topNeg[1] ? `• ${topNeg[1].sym}: %${topNeg[1].rate8h}` : `• —`,
    ``,
    `Canlı oranlar & arbitraj:`,
    `👉 https://kriptonik.com/fonlama-oranlari/?v=2`,
    `#Kripto #Vadeli #Bitcoin`
  ].join('\n');

  const plainText = [
    `FONLAMA RADARI · ${dateStr}`,
    `En Yüksek Positif: ${topPos.map((x) => `${x.sym}: +${x.rate8h}%`).join(', ')}`,
    `En Düşük Negatif: ${topNeg.map((x) => `${x.sym}: ${x.rate8h}%`).join(', ')}`,
    `Detay: https://kriptonik.com/fonlama-oranlari/`
  ].join('\n');

  return {
    jobKey: 'funding_radar',
    dateStr,
    telegramHtml,
    twitterText,
    plainText,
    data: { topPos, topNeg }
  };
}

// --------------------------------------------------------------------------
// 4. Tasfiye & Likidasyon Nabzı (17:00 TSİ / 14:00 UTC)
// --------------------------------------------------------------------------
export async function buildLiquidationBriefPayload(originUrl: string = 'https://kriptonik.com'): Promise<BroadcastContent> {
  const { shortDate, dateStr } = getIstanbulDateInfo();

  let liq24hLong = 0;
  let liq24hShort = 0;
  let liqCount = 0;
  const topCoins: Array<{ sym: string; usd: number }> = [];

  try {
    const res = await fetch('https://141-147-19-24.sslip.io/snapshot?hours=24', {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(6000)
    });
    if (res.ok) {
      const j = await res.json();
      const payload = j.payload || j;
      if (payload.total) {
        liq24hLong = payload.total.longUsd || 0;
        liq24hShort = payload.total.shortUsd || 0;
        liqCount = payload.total.count || 0;
      }
      if (payload.symbols && typeof payload.symbols === 'object') {
        const entries = Object.entries(payload.symbols) as [string, any][];
        entries.sort((a, b) => {
          const totalA = (a[1].longUsd || 0) + (a[1].shortUsd || 0);
          const totalB = (b[1].longUsd || 0) + (b[1].shortUsd || 0);
          return totalB - totalA;
        });
        for (const [sym, d] of entries.slice(0, 5)) {
          topCoins.push({
            sym: sym.replace(/(USDT|USDC)$/i, ''),
            usd: (d.longUsd || 0) + (d.shortUsd || 0)
          });
        }
      }
    }
  } catch {}

  const totalLiq = liq24hLong + liq24hShort;
  const longPct = totalLiq > 0 ? Math.round((liq24hLong / totalLiq) * 100) : 50;
  const shortPct = 100 - longPct;

  const countStr = liqCount > 0 ? `(${liqCount.toLocaleString('tr-TR')} İşlem)` : '';

  const telegramHtml = [
    `💥 <b>24 SAATLİK LİKİDASYON &amp; TASFİYE NABZI</b>`,
    `🗓 <i>${dateStr}</i>`,
    `━━━━━━━━━━━━━━━━━━━━`,
    ``,
    `📊 <b>GENEL TASFİYE ÖZETİ</b>`,
    `• <b>Toplam Likidasyon:</b> <code>${formatLargeUsd(totalLiq)}</code> ${countStr}`,
    `  ├ 🟢 <b>Long Tasfiyeleri:</b> <code>${formatLargeUsd(liq24hLong)} (%${longPct})</code>`,
    `  └ 🔴 <b>Short Tasfiyeleri:</b> <code>${formatLargeUsd(liq24hShort)} (%${shortPct})</code>`,
    ``,
    `🔥 <b>EN ÇOK TASFİYE EDİLEN 5 VARLIK</b>`,
    ...topCoins.map((c, i) => `${i + 1}. <b>${c.sym}:</b> <code>${formatLargeUsd(c.usd)}</code>`),
    ``,
    `━━━━━━━━━━━━━━━━━━━━`,
    `🔗 <b>Canlı Likidasyon Haritası &amp; Isı Grafiği:</b>`,
    `👉 <a href="https://kriptonik.com/likidasyon/">kriptonik.com/likidasyon/</a>`
  ].join('\n');

  const twitterText = [
    `💥 24s LİKİDASYON RAPORU · ${shortDate}`,
    ``,
    `📊 Toplam: ${formatLargeUsd(totalLiq)} (Long %${longPct} / Short %${shortPct})`,
    `• 🟢 Long: ${formatLargeUsd(liq24hLong)}`,
    `• 🔴 Short: ${formatLargeUsd(liq24hShort)}`,
    ``,
    `🔥 En Çok Tasfiye:`,
    topCoins[0] ? `• ${topCoins[0].sym}: ${formatLargeUsd(topCoins[0].usd)}` : `• BTC: —`,
    topCoins[1] ? `• ${topCoins[1].sym}: ${formatLargeUsd(topCoins[1].usd)}` : `• ETH: —`,
    topCoins[2] ? `• ${topCoins[2].sym}: ${formatLargeUsd(topCoins[2].usd)}` : `• SOL: —`,
    ``,
    `Canlı ısı haritası:`,
    `👉 https://kriptonik.com/likidasyon/?v=2`,
    `#Likidasyon #BTC`
  ].join('\n');

  const plainText = [
    `LİKİDASYON RAPORU · ${dateStr}`,
    `Toplam: ${formatLargeUsd(totalLiq)} (Long: ${formatLargeUsd(liq24hLong)}, Short: ${formatLargeUsd(liq24hShort)})`,
    `En çok tasfiye: ${topCoins.map((c) => `${c.sym}: ${formatLargeUsd(c.usd)}`).join(', ')}`,
    `Detay: https://kriptonik.com/likidasyon/`
  ].join('\n');

  return {
    jobKey: 'liquidation_pulse',
    dateStr,
    telegramHtml,
    twitterText,
    plainText,
    data: { totalLiq, liq24hLong, liq24hShort, topCoins }
  };
}

// --------------------------------------------------------------------------
// 5. Piyasa Isı Haritası & Günün Öne Çıkanları (20:00 TSİ / 17:00 UTC)
// --------------------------------------------------------------------------
export async function buildTopMoversBriefPayload(originUrl: string = 'https://kriptonik.com'): Promise<BroadcastContent> {
  const { shortDate, dateStr } = getIstanbulDateInfo();

  const topGainers: Array<{ sym: string; pct: number }> = [];
  const topLosers: Array<{ sym: string; pct: number }> = [];

  const isExcludedMoverSymbol = (base: string) =>
    !base ||
    base.includes('3L') ||
    base.includes('3S') ||
    base.includes('2L') ||
    base.includes('2S') ||
    ['USDC', 'FDUSD', 'EUR', 'USDE', 'TUSD', 'BUSD', 'DAI', 'USDT', 'PYUSD', 'USD1'].includes(base);

  const applyPairs = (pairs: Array<{ sym: string; pct: number }>) => {
    if (pairs.length < 6) return;
    pairs.sort((a, b) => b.pct - a.pct);
    for (const b of pairs.slice(0, 3)) {
      topGainers.push({ sym: b.sym, pct: parseFloat(b.pct.toFixed(1)) });
    }
    for (const w of pairs.slice(-3).reverse()) {
      topLosers.push({ sym: w.sym, pct: parseFloat(w.pct.toFixed(1)) });
    }
  };

  // 1) Bybit Spot
  try {
    const res = await fetch('https://api.bybit.com/v5/market/tickers?category=spot', {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(5000)
    });
    if (res.ok) {
      const j = await res.json();
      const list: any[] = j.result?.list || [];
      const pairs = list
        .filter((x: any) => {
          const sym = String(x.symbol || '');
          const base = sym.endsWith('USDT') ? sym.slice(0, -4) : '';
          return sym.endsWith('USDT') && !isExcludedMoverSymbol(base) && parseFloat(x.turnover24h || '0') >= 400000;
        })
        .map((x: any) => ({ sym: String(x.symbol).slice(0, -4), pct: parseFloat(x.price24hPcnt) * 100 }))
        .filter((x) => Number.isFinite(x.pct) && Math.abs(x.pct) < 500);
      applyPairs(pairs);
    }
  } catch {}

  // 2) Binance Spot Fallback (Cloudflare-dostu data-api.binance.vision)
  if (topGainers.length < 2 || topLosers.length < 2) {
    topGainers.length = 0;
    topLosers.length = 0;
    try {
      const res = await fetch('https://data-api.binance.vision/api/v3/ticker/24hr', {
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(6000)
      });
      if (res.ok) {
        const list: any[] = await res.json();
        const pairs = (Array.isArray(list) ? list : [])
          .filter((x: any) => {
            const sym = String(x.symbol || '');
            const base = sym.endsWith('USDT') ? sym.slice(0, -4) : '';
            return sym.endsWith('USDT') && !isExcludedMoverSymbol(base) && parseFloat(x.quoteVolume || '0') >= 1000000;
          })
          .map((x: any) => ({ sym: String(x.symbol).slice(0, -4), pct: parseFloat(x.priceChangePercent) }))
          .filter((x) => Number.isFinite(x.pct) && Math.abs(x.pct) < 500);
        applyPairs(pairs);
      }
    } catch {}
  }

  // 3) OKX Spot Fallback
  if (topGainers.length < 2 || topLosers.length < 2) {
    topGainers.length = 0;
    topLosers.length = 0;
    try {
      const res = await fetch('https://www.okx.com/api/v5/market/tickers?instType=SPOT', {
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(5000)
      });
      if (res.ok) {
        const j = await res.json();
        const list: any[] = j.data || [];
        const pairs = list
          .filter((x: any) => {
            const id = String(x.instId || '');
            const base = id.endsWith('-USDT') ? id.slice(0, -5) : '';
            const last = parseFloat(x.last || '0');
            const open = parseFloat(x.open24h || '0');
            const volUsd = parseFloat(x.volCcy24h || '0');
            return id.endsWith('-USDT') && !isExcludedMoverSymbol(base) && last > 0 && open > 0 && volUsd >= 500000;
          })
          .map((x: any) => {
            const last = parseFloat(x.last);
            const open = parseFloat(x.open24h);
            return { sym: String(x.instId).slice(0, -5), pct: ((last - open) / open) * 100 };
          })
          .filter((x) => Number.isFinite(x.pct) && Math.abs(x.pct) < 500);
        applyPairs(pairs);
      }
    } catch {}
  }

  let totalMcap: number | null = null;
  let btcD: number | null = null;
  try {
    const gRes = await fetch('https://api.coinlore.net/api/global/', {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(4000)
    });
    if (gRes.ok) {
      const gJson = await gRes.json();
      if (Array.isArray(gJson) && gJson[0]) {
        if (gJson[0].total_mcap) totalMcap = parseFloat(gJson[0].total_mcap);
        if (gJson[0].btc_d) btcD = parseFloat(gJson[0].btc_d);
      }
    }
  } catch {}

  const mcapStr = totalMcap ? '$' + (totalMcap / 1e12).toFixed(2) + ' Trilyon' : '—';
  const mcapShort = totalMcap ? '$' + (totalMcap / 1e12).toFixed(2) + 'T' : '—';
  const btcDStr = btcD ? '%' + btcD.toFixed(1) : '—';

  const telegramHtml = [
    `🌡 <b>PİYASA HAREKETLİLİK &amp; ISI RAPORU</b>`,
    `🗓 <i>${dateStr}</i>`,
    `━━━━━━━━━━━━━━━━━━━━`,
    ``,
    `🚀 <b>GÜNÜN EN ÇOK YÜKSELENLERİ (24s)</b>`,
    ...topGainers.map((g) => `• <b>${g.sym}:</b> <code>+${g.pct}%</code>`),
    ``,
    `🧊 <b>GÜNÜN EN ÇOK DÜŞENLERİ (24s)</b>`,
    ...topLosers.map((l) => `• <b>${l.sym}:</b> <code>${l.pct}%</code>`),
    ``,
    `🌐 <b>PİYASA GENELİ</b>`,
    `• <b>Kripto Piyasa Değeri:</b> <code>${mcapStr}</code>`,
    `• <b>Bitcoin Hakimiyeti (BTC.D):</b> <code>${btcDStr}</code>`,
    ``,
    `━━━━━━━━━━━━━━━━━━━━`,
    `🔗 <b>İnteraktif Piyasa Isı Haritası:</b>`,
    `👉 <a href="https://kriptonik.com/market-isi-semasi/">kriptonik.com/market-isi-semasi/</a>`
  ].join('\n');

  const twitterText = [
    `🌡 PİYASA HAREKETLİLİK · ${shortDate}`,
    ``,
    `🚀 24s Yükselenler:`,
    topGainers[0] ? `• ${topGainers[0].sym}: +${topGainers[0].pct}%` : `• —`,
    topGainers[1] ? `• ${topGainers[1].sym}: +${topGainers[1].pct}%` : `• —`,
    ``,
    `🧊 24s Düşenler:`,
    topLosers[0] ? `• ${topLosers[0].sym}: ${topLosers[0].pct}%` : `• —`,
    topLosers[1] ? `• ${topLosers[1].sym}: ${topLosers[1].pct}%` : `• —`,
    ``,
    `🌐 Mcap: ${mcapShort} · BTC.D: ${btcDStr}`,
    ``,
    `İnteraktif harita:`,
    `👉 https://kriptonik.com/market-isi-semasi/?v=2`,
    `#Kripto #Altcoin #Piyasa`
  ].join('\n');

  const plainText = [
    `PİYASA HAREKETLİLİK RAPORU · ${dateStr}`,
    `Yükselenler: ${topGainers.map((g) => `${g.sym} +${g.pct}%`).join(', ')}`,
    `Düşenler: ${topLosers.map((l) => `${l.sym} ${l.pct}%`).join(', ')}`,
    `Piyasa Değeri: ${mcapStr} | BTC.D: ${btcDStr}`,
    `Detay: https://kriptonik.com/market-isi-semasi/`
  ].join('\n');

  return {
    jobKey: 'top_movers',
    dateStr,
    telegramHtml,
    twitterText,
    plainText,
    data: { topGainers, topLosers, totalMcap, btcD }
  };
}

// --------------------------------------------------------------------------
// 6. On-Chain Balina Özeti (22:00 TSİ / 19:00 UTC)
// --------------------------------------------------------------------------
export async function buildWhaleBriefPayload(originUrl: string = 'https://kriptonik.com'): Promise<BroadcastContent> {
  const { shortDate, dateStr } = getIstanbulDateInfo();

  let items: any[] = [];
  try {
    const res = await fetch('https://141-147-19-24.sslip.io/whale', {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(6000)
    });
    if (res.ok) {
      const j = await res.json();
      const payload = j.payload || j;
      items = payload.items || [];
    }
  } catch {}

  const txCount = items.length;
  let totalVol = 0;
  for (const it of items) {
    if (it.amount && !isNaN(it.amount)) {
      totalVol += it.amount;
    }
  }

  // En büyük 3 işlemi seç
  const sorted = [...items].sort((a, b) => (b.amount || 0) - (a.amount || 0));
  const topWhales = sorted.slice(0, 3).map((w) => ({
    chain: w.chain || 'EVM',
    symbol: w.symbol || 'USD',
    amountStr: formatLargeUsd(w.amount),
    amountShort: w.amount >= 1e6 ? `$${(w.amount / 1e6).toFixed(1)}M` : formatLargeUsd(w.amount),
    from: w.from ? `${w.from.slice(0, 6)}...${w.from.slice(-4)}` : 'Cüzdan',
    to: w.to ? `${w.to.slice(0, 6)}...${w.to.slice(-4)}` : 'Borsa'
  }));

  const totalVolStr = formatLargeUsd(totalVol);
  const totalVolShort = totalVol >= 1e9 ? `$${(totalVol / 1e9).toFixed(2)}B` : totalVol >= 1e6 ? `$${(totalVol / 1e6).toFixed(0)}M` : formatLargeUsd(totalVol);

  const telegramHtml = [
    `🐋 <b>ON-CHAIN BÜYÜK BALİNA İŞLEMLERİ (24s)</b>`,
    `🗓 <i>${dateStr}</i>`,
    `━━━━━━━━━━━━━━━━━━━━`,
    ``,
    `📊 <b>24 SAATLİK BÜYÜK TRANSFER ÖZETİ</b>`,
    `• <b>İzlenen Büyük Transfer:</b> <code>${txCount}+ İşlem</code>`,
    `• <b>Toplam Balina Hacmi:</b> <code>${totalVolStr}</code>`,
    ``,
    `🌊 <b>EN BÜYÜK ON-CHAIN TRANSFERLER</b>`,
    ...topWhales.map((w, i) => `${i + 1}. <b>${w.chain}:</b> <code>${w.amountStr} ${w.symbol}</code> (${w.from} ➔ ${w.to})`),
    ``,
    `━━━━━━━━━━━━━━━━━━━━`,
    `🔗 <b>Anlık On-Chain Balina Radarı &amp; Cüzdan Takibi:</b>`,
    `👉 <a href="https://kriptonik.com/balina-takibi/">kriptonik.com/balina-takibi/</a>`
  ].join('\n');

  const twitterText = [
    `🐋 24s ON-CHAIN BALİNA ÖZETİ · ${shortDate}`,
    ``,
    `📊 ${txCount}+ Büyük Transfer · ${totalVolShort} Hacim`,
    ``,
    `🌊 Son Büyük Transferler:`,
    topWhales[0] ? `• ${topWhales[0].chain}: ${topWhales[0].amountShort} ${topWhales[0].symbol}` : `• —`,
    topWhales[1] ? `• ${topWhales[1].chain}: ${topWhales[1].amountShort} ${topWhales[1].symbol}` : `• —`,
    ``,
    `Canlı on-chain takip:`,
    `👉 https://kriptonik.com/balina-takibi/?v=2`,
    `#Balina #OnChain #Kripto`
  ].join('\n');

  const plainText = [
    `ON-CHAIN BALİNA ÖZETİ · ${dateStr}`,
    `İşlem Sayısı: ${txCount} | Toplam Hacim: ${totalVolStr}`,
    `En büyükler: ${topWhales.map((w) => `${w.chain} ${w.amountStr} ${w.symbol}`).join(', ')}`,
    `Detay: https://kriptonik.com/balina-takibi/`
  ].join('\n');

  return {
    jobKey: 'whale_roundup',
    dateStr,
    telegramHtml,
    twitterText,
    plainText,
    data: { txCount, totalVol, topWhales }
  };
}

// --------------------------------------------------------------------------
// 7. Rastgele Eğitici İçerik Yayını (Rehberler & Kripto Sözlük)
// --------------------------------------------------------------------------
export async function buildEduSpotlightPayload(
  originUrl: string = 'https://kriptonik.com',
  targetSlug?: string,
  recentSlugs?: string[]
): Promise<BroadcastContent> {
  const { dateStr } = getIstanbulDateInfo();

  let item: EduItem | undefined;

  if (targetSlug) {
    item = ALL_EDU_ITEMS.find((x) => x.slug === targetSlug);
  }

  if (!item) {
    const candidates =
      recentSlugs && recentSlugs.length > 0
        ? ALL_EDU_ITEMS.filter((x) => !recentSlugs.includes(x.slug))
        : ALL_EDU_ITEMS;
    const pool = candidates.length > 0 ? candidates : ALL_EDU_ITEMS;

    // Gün ve zamana dayalı deterministik seçim
    const now = new Date();
    const seed = now.getUTCDate() * 37 + now.getUTCHours() * 11 + now.getUTCMinutes();
    item = pool[seed % pool.length] || pool[0];
  }

  let telegramHtml = '';
  let twitterText = '';
  let plainText = '';
  const imageUrl = item.image.startsWith('http')
    ? item.image
    : `${originUrl}${item.image.startsWith('/') ? item.image : '/' + item.image}`;

  if (item.type === 'guide') {
    const rawTitle = item.title.length > 42 ? item.title.slice(0, 39) + '...' : item.title;
    const descTw = item.description.length > 80 ? item.description.slice(0, 77) + '...' : item.description;

    telegramHtml = [
      `📚 <b>Günün Kripto Rehberi: ${item.title}</b>`,
      ``,
      `${item.description}`,
      ``,
      `Kripto piyasalarında doğru analiz ve risk yönetimi için hazırladığımız adım adım inceleme:`,
      `👉 <a href="${item.url}">${item.url}</a>`
    ].join('\n');

    twitterText = [
      `📚 Günün Rehberi: ${rawTitle}`,
      ``,
      descTw,
      ``,
      `Rehber ve ipuçları:`,
      `👉 ${item.url}`
    ].join('\n');

    plainText = [
      `GÜNÜN REHBERİ: ${item.title}`,
      ``,
      item.description,
      ``,
      `Detaylı inceleme: ${item.url}`
    ].join('\n');
  } else {
    // Sözlük Terimi — Doğal, akıcı, kategorisiz ve insani üslup
    const enLabel = item.en && item.en.toLowerCase() !== item.term.toLowerCase() ? ` (${item.en})` : '';
    const exampleBlock = item.example ? `\n\n🎯 <b>Örnek:</b> <i>${item.example}</i>` : '';
    const rawTerm = item.term.length > 30 ? item.term.slice(0, 27) + '...' : item.term;
    const enLabelTw = enLabel.length > 25 ? enLabel.slice(0, 22) + '...)' : enLabel;
    const defTw = item.shortDef.length > 85 ? item.shortDef.slice(0, 82) + '...' : item.shortDef;

    telegramHtml = [
      `💡 <b>Kripto Terimleri: ${item.term}${enLabel} Nedir?</b>`,
      ``,
      `${item.shortDef}${exampleBlock}`,
      ``,
      `👉 <b>Detaylı inceleme ve pratik ipuçları:</b>`,
      `<a href="${item.url}">${item.url}</a>`
    ].join('\n');

    twitterText = [
      `💡 ${rawTerm}${enLabelTw} Nedir?`,
      ``,
      defTw,
      ``,
      `Detaylı inceleme:`,
      `👉 ${item.url}`
    ].join('\n');

    plainText = [
      `KRİPTO TERİMLERİ: ${item.term}${enLabel}`,
      ``,
      item.shortDef,
      ...(item.example ? [`Örnek: ${item.example}`] : []),
      ``,
      `Detay: ${item.url}`
    ].join('\n');
  }

  return {
    jobKey: 'edu_spotlight',
    dateStr,
    telegramHtml,
    twitterText,
    plainText,
    data: { item, imageUrl }
  };
}

// --------------------------------------------------------------------------
// 8. Kriptonik'ten Bir Bilgi (Günlük Rastgele Saatte Doğrulanmış İpucu)
// --------------------------------------------------------------------------
export async function buildDailyTipPayload(
  originUrl: string = 'https://kriptonik.com',
  recentTipIds?: string[]
): Promise<BroadcastContent> {
  const { dateStr } = getIstanbulDateInfo();
  const candidates =
    recentTipIds && recentTipIds.length > 0
      ? CRYPTO_TIPS_POOL.filter((x) => !recentTipIds.includes(x.id))
      : CRYPTO_TIPS_POOL;
  const pool = candidates.length > 0 ? candidates : CRYPTO_TIPS_POOL;

  const now = new Date();
  const seed = now.getUTCFullYear() * 372 + (now.getUTCMonth() + 1) * 31 + now.getUTCDate() * 17;
  const item: CryptoTipItem = pool[seed % pool.length] || pool[0];

  const imageUrl = `${originUrl.replace(/\/$/, '')}/images/kriptonik-bir-bilgi.png`;
  const telegramHtml = [
    `💡 <b>KRİPTONİK&apos;TEN BİR BİLGİ · ${item.category.toLocaleUpperCase('tr-TR')}</b>`,
    ``,
    `📌 <b>${item.title}</b>`,
    ``,
    item.tgDetail,
    ``,
    `🔗 <a href="https://kriptonik.com">kriptonik.com</a> · <i>Bilgilendirme amaçlıdır</i>`,
  ].join('\n');

  const buildTweet = (body: string, tags: string) =>
    [`💡 Kriptonik'ten Bir Bilgi`, ``, body.trim(), ``, tags].filter((x, i) => x !== '' || i === 1 || i === 3).join('\n');

  let tagsLine = item.hashtags.slice(0, 3).join(' ');
  let body = item.xText.trim();
  let twitterText = buildTweet(body, tagsLine);

  if (twitterText.length > 260) {
    tagsLine = item.hashtags.slice(0, 2).join(' ');
    twitterText = buildTweet(body, tagsLine);
  }
  if (twitterText.length > 260) {
    // Cümle veya paragraf sınırında kısalt; asla kelime ortasında "..." ile kesme
    const headerFootLen = `💡 Kriptonik'ten Bir Bilgi\n\n\n\n${tagsLine}`.length;
    const budget = 260 - headerFootLen;
    const sentences = body.split(/(?<=[.!?])\s+|\n\n+/).map((s) => s.trim()).filter(Boolean);
    let fitted = '';
    for (const s of sentences) {
      const candidate = fitted ? `${fitted}\n\n${s}` : s;
      if (candidate.length <= budget) {
        fitted = candidate;
      } else {
        break;
      }
    }
    if (!fitted) {
      const slice = body.slice(0, budget - 1);
      const sp = slice.lastIndexOf(' ');
      fitted = (sp > 60 ? slice.slice(0, sp) : slice).replace(/[.,;:!?-]+$/, '') + '.';
    }
    twitterText = buildTweet(fitted, tagsLine);
  }

  const plainText = [
    `KRİPTONİK'TEN BİR BİLGİ (${item.category})`,
    item.title,
    '',
    item.tgDetail.replace(/<[^>]+>/g, ''),
  ].join('\n');

  return {
    jobKey: 'daily_tip',
    dateStr,
    telegramHtml,
    twitterText,
    plainText,
    data: { item, imageUrl },
  };
}

// --------------------------------------------------------------------------
// Payload Seçici (Router)
// --------------------------------------------------------------------------
export async function getBroadcastPayload(
  jobKey: BroadcastJobKey,
  originUrl: string = 'https://kriptonik.com',
  env?: any
): Promise<DailyBriefContent | BroadcastContent> {
  switch (jobKey) {
    case 'morning_cockpit':
      return buildDailyBriefPayload(originUrl, env);
    case 'etf_flow':
      return buildEtfBriefPayload(originUrl, env);
    case 'funding_radar':
      return buildFundingBriefPayload(originUrl);
    case 'liquidation_pulse':
      return buildLiquidationBriefPayload(originUrl);
    case 'top_movers':
      return buildTopMoversBriefPayload(originUrl);
    case 'whale_roundup':
      return buildWhaleBriefPayload(originUrl);
    case 'edu_spotlight':
      return buildEduSpotlightPayload(originUrl);
    case 'daily_tip':
      return buildDailyTipPayload(originUrl);
    default:
      return buildDailyBriefPayload(originUrl);
  }
}

// --------------------------------------------------------------------------
// Otomatik Zamanlanmış Gönderici ve Dağıtıcı (Worker Scheduled Handler)
// --------------------------------------------------------------------------
export async function dispatchScheduledBroadcast(
  env: any,
  jobKey: BroadcastJobKey,
  originUrl: string = 'https://kriptonik.com',
  force: boolean = false
): Promise<{ ok: boolean; skipped?: boolean; error?: string; results?: any; payload?: any }> {
  const nowUtc = new Date();
  const today = nowUtc.toISOString().slice(0, 10);
  const dedupeKey = `${today}:${jobKey}`;

  // 1. Yinelenen Gönderimi Engelle (Deduplication)
  if (!force && env.LIQ_DB) {
    try {
      await env.LIQ_DB.prepare(
        'CREATE TABLE IF NOT EXISTS broadcast_history (day TEXT PRIMARY KEY, sent_at INTEGER)'
      ).run();
      const existing = await env.LIQ_DB.prepare(
        'SELECT day FROM broadcast_history WHERE day = ? OR (day = ? AND ? = "morning_cockpit")'
      )
        .bind(dedupeKey, today, jobKey)
        .first();
      if (existing) {
        return { ok: true, skipped: true };
      }
    } catch (e: any) {
      console.error('[broadcast dedupe error]', e);
    }
  }

  // edu_spotlight ve daily_tip için son paylaşılan içerikleri filtrele
  let recentSlugs: string[] = [];
  if (jobKey === 'edu_spotlight' && env.LIQ_DB) {
    try {
      const rows = await env.LIQ_DB.prepare(
        "SELECT day FROM broadcast_history WHERE day LIKE 'edu_slug:%' ORDER BY sent_at DESC LIMIT 160"
      ).all();
      if (rows?.results) {
        recentSlugs = rows.results.map((r: any) => String(r.day).replace('edu_slug:', ''));
      }
    } catch {}
  }

  let recentTipIds: string[] = [];
  if (jobKey === 'daily_tip' && env.LIQ_DB) {
    try {
      const rows = await env.LIQ_DB.prepare(
        "SELECT day FROM broadcast_history WHERE day LIKE 'tip_id:%' ORDER BY sent_at DESC LIMIT 160"
      ).all();
      if (rows?.results) {
        recentTipIds = rows.results.map((r: any) => String(r.day).replace('tip_id:', ''));
      }
    } catch {}
  }

  // 2. İlgili İşin Verisini Çek ve Mesajları Üret
  const payload =
    jobKey === 'edu_spotlight'
      ? await buildEduSpotlightPayload(originUrl, undefined, recentSlugs)
      : jobKey === 'daily_tip'
      ? await buildDailyTipPayload(originUrl, recentTipIds)
      : await getBroadcastPayload(jobKey, originUrl, env);

  // 3. Kritik Güvenlik Bariyerleri (Eksik veya bozuk veriyle tweet atmama)
  if (jobKey === 'morning_cockpit') {
    const d = (payload as DailyBriefContent).data;
    if (!d.btcPrice || !Number.isFinite(d.btcPrice)) {
      return { ok: false, error: 'Sabah kokpiti: BTC fiyatı doğrulanamadı' };
    }
  }
  if (jobKey === 'funding_radar') {
    const d = payload.data as any;
    if (!d?.topPos?.length || !d?.topNeg?.length) {
      return { ok: false, error: 'Fonlama radarı: Oranlar temin edilemedi, boş gönderim engellendi' };
    }
  }
  if (jobKey === 'etf_flow') {
    const d = payload.data as any;
    if (!d?.btcItem && !d?.ethItem && !d?.solItem) {
      return { ok: false, error: 'Spot ETF: Veri alınamadı, boş gönderim engellendi' };
    }
  }
  if (jobKey === 'liquidation_pulse') {
    const d = payload.data as any;
    if (!d?.totalLiq || d.totalLiq <= 0) {
      return { ok: false, error: 'Likidasyon nabzı: Toplam likidasyon verisi alınamadı, boş gönderim engellendi' };
    }
  }
  if (jobKey === 'whale_roundup') {
    const d = payload.data as any;
    if (!d?.txCount || d.txCount <= 0) {
      return { ok: false, error: 'Balina özeti: Transfer verisi alınamadı, boş gönderim engellendi' };
    }
  }
  if (jobKey === 'top_movers') {
    const d = payload.data as any;
    if (!d?.topGainers?.length || !d?.topLosers?.length) {
      return { ok: false, error: 'Piyasa hareketlilik: Yükselen/düşen verisi temin edilemedi, boş gönderim engellendi' };
    }
  }

  const results: any = { time: nowUtc.toISOString(), jobKey, telegram: null, twitter: null };

  const defaultOgImage = `${originUrl.replace(/\/$/, '')}/og-image.png?v=2`;
  const tweetImageUrl = payload.data?.imageUrl || defaultOgImage;

  // 4. Telegram Gönderimi (Görseli varsa sendPhoto, yoksa sendMessage)
  const imageUrl = payload.data?.imageUrl;
  if (env.TELEGRAM_BOT_TOKEN && env.TELEGRAM_CHAT_ID) {
    if (imageUrl && (jobKey === 'edu_spotlight' || jobKey === 'daily_tip')) {
      const photoRes = await sendTelegramPhoto(
        env.TELEGRAM_BOT_TOKEN,
        env.TELEGRAM_CHAT_ID,
        imageUrl,
        payload.telegramHtml,
        'HTML'
      );
      if (photoRes.ok) {
        results.telegram = photoRes;
      } else {
        // Fallback to text message
        results.telegram = await sendTelegramMessage(
          env.TELEGRAM_BOT_TOKEN,
          env.TELEGRAM_CHAT_ID,
          payload.telegramHtml,
          'HTML'
        );
      }
    } else {
      results.telegram = await sendTelegramMessage(
        env.TELEGRAM_BOT_TOKEN,
        env.TELEGRAM_CHAT_ID,
        payload.telegramHtml,
        'HTML'
      );
    }
  } else {
    results.telegram = { ok: false, error: 'TELEGRAM_BOT_TOKEN veya TELEGRAM_CHAT_ID tanımlanmamış' };
  }

  // 5. Twitter / X Gönderimi (Buffer -> IFTTT -> Twitter API v2)
  const bufferToken = env.BUFFER_API_TOKEN || 'oJGStmn-jrbiB6qRMOAWqqNLP7mAM5mlvhuJK1cZP0i';
  const bufferChannel = env.BUFFER_CHANNEL_ID || '6afab208ece6dfde5fe0ae84';
  const iftttKey = env.IFTTT_WEBHOOK_KEY;

  if (bufferToken && bufferChannel) {
    const bufRes = await sendBufferPost(bufferToken, bufferChannel, payload.twitterText, tweetImageUrl);
    if (bufRes.ok) {
      results.twitter = { ok: true, channel: 'buffer_official', postId: bufRes.postId };
    } else {
      console.warn('[broadcast] Buffer failed, falling back:', bufRes.error);
    }
  }

  // Buffer başarısız olursa veya tanımlı değilse IFTTT / Twitter API fallback
  if (!results.twitter?.ok) {
    if (iftttKey) {
      const iftttRes = await sendIftttWebhook(iftttKey, 'kriptonik_tweet', payload.twitterText);
      results.twitter = iftttRes.ok ? { ok: true, channel: 'ifttt_webhook' } : iftttRes;
    } else if (
      env.TWITTER_API_KEY &&
      env.TWITTER_API_SECRET &&
      env.TWITTER_ACCESS_TOKEN &&
      env.TWITTER_ACCESS_SECRET
    ) {
      results.twitter = await sendTweet(
        {
          apiKey: env.TWITTER_API_KEY,
          apiSecret: env.TWITTER_API_SECRET,
          accessToken: env.TWITTER_ACCESS_TOKEN,
          accessSecret: env.TWITTER_ACCESS_SECRET
        },
        payload.twitterText
      );
    } else if (!results.twitter) {
      results.twitter = { ok: false, error: 'Twitter, Buffer veya IFTTT kimlik bilgisi tanımlanmamış' };
    }
  }

  // 6. Başarılı İşlemi Veritabanına Kaydet (Tekrarlanmayı önler)
  if (env.LIQ_DB) {
    try {
      await env.LIQ_DB.prepare(
        'INSERT OR REPLACE INTO broadcast_history (day, sent_at) VALUES (?, ?)'
      )
        .bind(dedupeKey, Date.now())
        .run();

      if (jobKey === 'edu_spotlight' && payload.data?.item?.slug) {
        await env.LIQ_DB.prepare(
          'INSERT OR REPLACE INTO broadcast_history (day, sent_at) VALUES (?, ?)'
        )
          .bind(`edu_slug:${payload.data.item.slug}`, Date.now())
          .run();
      }
      if (jobKey === 'daily_tip' && payload.data?.item?.id) {
        await env.LIQ_DB.prepare(
          'INSERT OR REPLACE INTO broadcast_history (day, sent_at) VALUES (?, ?)'
        )
          .bind(`tip_id:${payload.data.item.id}`, Date.now())
          .run();
      }
    } catch (e: any) {
      console.error('[broadcast record error]', e);
    }
  }

  return { ok: true, results, payload };
}

// --------------------------------------------------------------------------
// Kanal Gönderim Fonksiyonları (Telegram, Buffer, IFTTT, Twitter API)
// --------------------------------------------------------------------------
export async function sendTelegramMessage(
  botToken: string,
  chatId: string,
  text: string,
  parseMode: 'HTML' | 'MarkdownV2' | 'None' = 'HTML'
): Promise<{ ok: boolean; error?: string; messageId?: number }> {
  try {
    const url = `https://api.telegram.org/bot${botToken}/sendMessage`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        parse_mode: parseMode === 'None' ? undefined : parseMode,
        disable_web_page_preview: false
      })
    });

    const data = await res.json();
    if (!res.ok || !data.ok) {
      return { ok: false, error: data.description || `HTTP ${res.status}` };
    }
    return { ok: true, messageId: data.result?.message_id };
  } catch (e: any) {
    return { ok: false, error: e?.message || 'Telegram bağlantı hatası' };
  }
}

export async function sendTelegramPhoto(
  botToken: string,
  chatId: string,
  photoUrl: string,
  caption: string,
  parseMode: 'HTML' | 'MarkdownV2' | 'None' = 'HTML'
): Promise<{ ok: boolean; error?: string; messageId?: number }> {
  try {
    const url = `https://api.telegram.org/bot${botToken}/sendPhoto`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        photo: photoUrl,
        caption,
        parse_mode: parseMode === 'None' ? undefined : parseMode
      })
    });

    const data = await res.json();
    if (!res.ok || !data.ok) {
      return { ok: false, error: data.description || `HTTP ${res.status}` };
    }
    return { ok: true, messageId: data.result?.message_id };
  } catch (e: any) {
    return { ok: false, error: e?.message || 'Telegram fotoğraf gönderim hatası' };
  }
}

export async function sendBufferPost(
  token: string,
  channelId: string,
  text: string,
  imageUrl?: string
): Promise<{ ok: boolean; postId?: string; error?: string }> {
  try {
    const res = await fetch('https://api.buffer.com', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        query: `mutation CreatePost($input: CreatePostInput!) {
          createPost(input: $input) {
            ... on PostActionSuccess {
              post { id status }
            }
            ... on LimitReachedError { message }
            ... on InvalidInputError { message }
          }
        }`,
        variables: {
          input: {
            channelId,
            text,
            mode: 'shareNow',
            schedulingType: 'automatic',
            needsApproval: false,
            assets: imageUrl ? [{ image: { url: imageUrl } }] : []
          }
        }
      })
    });

    const data = await res.json();
    const payload = data?.data?.createPost;
    if (payload?.post?.id) {
      return { ok: true, postId: payload.post.id };
    }
    const err = payload?.message || data?.errors?.[0]?.message || 'Buffer paylaşım hatası';
    return { ok: false, error: err };
  } catch (e: any) {
    return { ok: false, error: e?.message || 'Buffer bağlantı hatası' };
  }
}

export async function sendIftttWebhook(
  key: string,
  eventName: string = 'kriptonik_tweet',
  value1: string
): Promise<{ ok: boolean; error?: string }> {
  try {
    const url = `https://maker.ifttt.com/trigger/${encodeURIComponent(eventName)}/with/key/${encodeURIComponent(key)}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ value1 })
    });
    if (!res.ok) {
      const txt = await res.text();
      return { ok: false, error: txt || `HTTP ${res.status}` };
    }
    return { ok: true };
  } catch (e: any) {
    return { ok: false, error: e?.message || 'IFTTT bağlantı hatası' };
  }
}

export async function sendTweet(
  creds: {
    apiKey: string;
    apiSecret: string;
    accessToken: string;
    accessSecret: string;
  },
  text: string
): Promise<{ ok: boolean; error?: string; tweetId?: string }> {
  try {
    const endpoint = 'https://api.twitter.com/2/tweets';
    const method = 'POST';
    const oauthTimestamp = Math.floor(Date.now() / 1000).toString();
    const oauthNonce = crypto.randomUUID().replace(/-/g, '');

    const oauthParams: Record<string, string> = {
      oauth_consumer_key: creds.apiKey,
      oauth_nonce: oauthNonce,
      oauth_signature_method: 'HMAC-SHA1',
      oauth_timestamp: oauthTimestamp,
      oauth_token: creds.accessToken,
      oauth_version: '1.0'
    };

    const paramString = Object.keys(oauthParams)
      .sort()
      .map((k) => `${encodeURIComponent(k)}=${encodeURIComponent(oauthParams[k])}`)
      .join('&');

    const baseString = [
      method,
      encodeURIComponent(endpoint),
      encodeURIComponent(paramString)
    ].join('&');

    const signingKey = `${encodeURIComponent(creds.apiSecret)}&${encodeURIComponent(creds.accessSecret)}`;

    const encoder = new TextEncoder();
    const cryptoKey = await crypto.subtle.importKey(
      'raw',
      encoder.encode(signingKey),
      { name: 'HMAC', hash: 'SHA-1' },
      false,
      ['sign']
    );

    const signatureBytes = await crypto.subtle.sign('HMAC', cryptoKey, encoder.encode(baseString));
    const oauthSignature = btoa(String.fromCharCode(...new Uint8Array(signatureBytes)));

    oauthParams['oauth_signature'] = oauthSignature;

    const authHeader =
      'OAuth ' +
      Object.keys(oauthParams)
        .sort()
        .map((k) => `${encodeURIComponent(k)}="${encodeURIComponent(oauthParams[k])}"`)
        .join(', ');

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: authHeader,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ text })
    });

    const data = await res.json();
    if (!res.ok || data.errors) {
      return { ok: false, error: JSON.stringify(data.errors || data) };
    }
    return { ok: true, tweetId: data.data?.id };
  } catch (e: any) {
    return { ok: false, error: e?.message || 'Twitter API hatası' };
  }
}
