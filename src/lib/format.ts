/**
 * Standardized Crypto & Financial Formatting Utilities
 * Prevents $0.0000 truncation for micro-cap & meme tokens (PEPE, SHIB, BONK)
 */

/** Veri yoksa gösterilecek yer tutucu — asla "0" veya uydurma değer gösterme. */
export const NO_DATA = '—';

/** Amounts may legitimately be zero or negative; prices may not. */
export function formatMoney(value:number|null|undefined,currency:'USD'|'TRY'='USD'){
  if(value==null||!Number.isFinite(value))return NO_DATA;
  return new Intl.NumberFormat('tr-TR',{style:'currency',currency,minimumFractionDigits:0,maximumFractionDigits:Math.abs(value)>=1?2:8}).format(value);
}

export function formatUsd(price: number | undefined | null): string {
  if (price === undefined || price === null || !Number.isFinite(price) || price <= 0) return NO_DATA;

  if (price >= 1000) {
    return '$' + price.toLocaleString('tr-TR', { maximumFractionDigits: 2 });
  }
  if (price >= 1) {
    return '$' + price.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  if (price >= 0.1) {
    return '$' + price.toFixed(4);
  }
  if (price >= 0.001) {
    return '$' + price.toFixed(5);
  }
  if (price >= 0.00001) {
    return '$' + price.toFixed(7);
  }
  return '$' + price.toFixed(9);
}

export function formatTry(priceInTry: number | undefined | null): string {
  if (priceInTry === undefined || priceInTry === null || !Number.isFinite(priceInTry) || priceInTry <= 0) return NO_DATA;

  if (priceInTry >= 1000) {
    return '₺' + priceInTry.toLocaleString('tr-TR', { maximumFractionDigits: 2 });
  }
  if (priceInTry >= 1) {
    return '₺' + priceInTry.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  if (priceInTry >= 0.01) {
    return '₺' + priceInTry.toFixed(4);
  }
  if (priceInTry >= 0.0001) {
    return '₺' + priceInTry.toFixed(6);
  }
  return '₺' + priceInTry.toFixed(8);
}

export function formatLargeUsd(val: number | undefined | null): string {
  if (val === undefined || val === null || !Number.isFinite(val)) return NO_DATA;
  const abs = Math.abs(val);
  const sign = val < 0 ? '-' : '';

  if (abs >= 1e12) return `${sign}$${(abs / 1e12).toFixed(2)}T`;
  if (abs >= 1e9) return `${sign}$${(abs / 1e9).toFixed(2)}B`;
  if (abs >= 1e6) return `${sign}$${(abs / 1e6).toFixed(2)}M`;
  if (abs >= 1e3) return `${sign}$${(abs / 1e3).toFixed(1)}K`;
  if(abs>0&&abs<1)return sign+formatUsd(abs);
  return `${sign}$${abs.toFixed(0)}`;
}

export function formatPercent(pct: number | undefined | null): string {
  if (pct === undefined || pct === null || !Number.isFinite(pct)) return NO_DATA;
  const sign = pct > 0 ? '+' : '';
  return `${sign}${pct.toFixed(2)}%`;
}

export function formatFundingPercent(pct:number|null|undefined){
 if(pct==null||!Number.isFinite(pct))return NO_DATA;
 const abs=Math.abs(pct);const value=abs!==0&&abs<1e-8?abs.toExponential(3):abs.toLocaleString('tr-TR',{minimumFractionDigits:4,maximumFractionDigits:8});
 return `${pct<0?'−':pct>0?'+':''}${value}%`;
}
