'use client';
import { annualizeFunding, fundingComparison } from '../lib/funding';
import type { FundingInput } from '../lib/funding';
import { formatPercent,formatFundingPercent } from '../lib/format';

export default function FundingVenueCards({item, symbol, updatedAt}: {item?:FundingInput;symbol:string;updatedAt?:string|null}) {
  const comparison=fundingComparison(item);
  return <section className="panel-card p-5 space-y-4" aria-label={`${symbol} borsa fonlama oranları`}>
    <h3 className="font-bold">{symbol}/USDT Borsalar Arası Fonlama Oranları</h3>
    <p className="text-sm text-[var(--card-muted)]">Her oran kendi ödeme dönemine aittir. Yıllık oran sabit fonlama varsayımıyla hesaplanır; gelecek getiri veya fiyat yönü göstermez.</p>
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">{comparison.quotes.map(q=><div key={q.venue} className="rounded-xl border border-[var(--border)] p-4 space-y-2">
      <div className="flex justify-between gap-2 font-semibold"><span>{q.name}</span><span className="text-xs text-[var(--card-muted)]">{q.raw===null?'Veri alınamadı':q.hours==null?'Periyot doğrulanamadı':`${q.hours} saatlik dönem`}</span></div>
      <div className="text-xl font-mono font-bold">{formatFundingPercent(q.raw===null?null:q.raw*100)}</div>
      <p className="text-xs text-[var(--card-muted)]">Yıllık basit oran: {formatPercent(annualizeFunding(q.raw,q.hours))}</p>
    </div>)}</div>
    <p className="text-xs text-[var(--card-muted)]">{comparison.pair?`8 saat eşdeğer fark: ${formatFundingPercent(comparison.pair.spread*100)} · ${comparison.pair.long.name} long / ${comparison.pair.short.name} short. İki eşit pozisyonun toplam sermayesine göre brüt yıllık fark: ${formatPercent(comparison.apr)}.`:'Karşılaştırma için dönemi doğrulanmış en az iki borsa gerekir.'} Komisyon, slipaj, teminat ve borsa riski ayrıca değerlendirilmelidir.</p>
    {updatedAt&&<p className="text-xs text-[var(--card-muted)]">API kontrolü: {new Date(updatedAt).toLocaleString('tr-TR')}</p>}
  </section>;
}
