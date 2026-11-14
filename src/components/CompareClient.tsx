'use client';
import {useState,useEffect} from 'react';
import Link from 'next/link';
import {Plus,Minus,Download,ArrowUpRight,GitCompareArrows} from 'lucide-react';
import CoinSearch from './CoinSearch';
import CoinIcon from './CoinIcon';
import {COINS_CLIENT_DATA as coins} from '../lib/coins-client';
import {useTickers} from '../context/TickerContext';
import {useLiveDerivatives} from '../lib/useLiveDerivatives';
import {formatUsd,formatLargeUsd,formatPercent,formatFundingPercent} from '../lib/format';
import {downloadCsv} from '../lib/download';
export default function CompareClient({initialA,initialB}:{initialA:string;initialB:string}){
 const [slugs,setSlugs]=useState([initialA,initialB]);
 const {getTicker}=useTickers();
 const selected=slugs.map(s=>coins.find(c=>c.slug===s)).filter(Boolean);
 const {data}=useLiveDerivatives(30000,selected.map(c=>c.binanceSymbol).join(','));
 useEffect(()=>{const raw=new URLSearchParams(location.search).get('coins');if(raw){const valid=[...new Set(raw.split(','))].filter(s=>coins.some(c=>c.slug===s)).slice(0,4);if(valid.length>=2)setSlugs(valid)}},[]);
 const change=(next:string[])=>{setSlugs(next);const u=new URL(location.href);u.searchParams.set('coins',next.join(','));history.replaceState(null,'',u)};
 const rows=[['Fiyat (USDT)',...selected.map(c=>formatUsd(getTicker(c.symbol)?.price))],['24 saat değişim',...selected.map(c=>formatPercent(getTicker(c.symbol)?.change24h))],['Piyasa değeri (referans)',...selected.map(c=>formatLargeUsd(c.marketCapUsd))],['Hacim (referans)',...selected.map(c=>formatLargeUsd(c.volume24hUsd))],['Bybit açık pozisyon',...selected.map(c=>formatLargeUsd(data[c.binanceSymbol]?.openInterestUsd))],['Binance fonlama',...selected.map(c=>{const n=data[c.binanceSymbol]?.funding.binance;return n==null?'—':formatFundingPercent(n*100)})],['Bybit fonlama',...selected.map(c=>{const n=data[c.binanceSymbol]?.funding.bybit;return n==null?'—':formatFundingPercent(n*100)})]];
 return <div className="tool-surface space-y-5">
  <section className="panel-card p-4 sm:p-6 space-y-5"><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-black flex items-center gap-2"><GitCompareArrows className="h-4 w-4 text-[#2962FF]"/>Varlıkları belirleyin</h2><p className="mt-1 text-xs text-[var(--card-muted)]">Coin adı veya sembol yazın; eşleşen sonuçlardan seçin.</p></div><span className="rounded-lg bg-[#2962FF]/10 text-[#2962FF] px-2.5 py-1 text-xs font-mono">{selected.length} / 4 varlık</span></div>
   <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">{selected.map((c,i)=><CoinSearch key={i} label={'Varlık '+(i+1)} value={c.slug} exclude={slugs.filter((_,k)=>k!==i)} onChange={slug=>change(slugs.map((s,k)=>k===i?slug:s))}/>)}</div>
   <div className="flex flex-wrap gap-2">{slugs.length<4&&<button type="button" className="tool-button tool-button-primary" onClick={()=>change([...slugs,coins.find(c=>!slugs.includes(c.slug))!.slug])}><Plus className="h-4 w-4"/>Varlık ekle</button>}{slugs.length>2&&<button type="button" className="tool-button" onClick={()=>change(slugs.slice(0,-1))}><Minus className="h-4 w-4"/>Son varlığı kaldır</button>}<button type="button" className="tool-button" onClick={()=>downloadCsv('kriptonik-karsilastirma.csv',[['Metrik',...selected.map(c=>c.symbol)],...rows,['Oluşturma zamanı',new Date().toISOString()]])}><Download className="h-4 w-4"/>CSV indir</button></div>
  </section>
  <div className="overflow-x-auto panel-card"><table className="w-full min-w-[600px] text-sm"><caption className="sr-only">Seçilen kripto varlıkların karşılaştırması</caption><thead><tr className="bg-[var(--card-subtle)]"><th scope="col" className="p-4 text-left text-xs text-[var(--card-muted)]">Metrik</th>{selected.map(c=><th key={c.slug} scope="col" className="p-4 text-left"><Link href={'/kripto/'+c.slug+'/'} className="inline-flex items-center gap-2 hover:text-[#2962FF]"><CoinIcon symbol={c.symbol} size={26}/><span>{c.symbol}</span><ArrowUpRight className="h-3 w-3"/></Link></th>)}</tr></thead><tbody>{rows.map(row=><tr key={row[0]} className="border-t border-[var(--border)] hover:bg-[var(--card-subtle)]"><th scope="row" className="p-4 text-left text-xs font-semibold text-[var(--card-muted)]">{row[0]}</th>{row.slice(1).map((v,i)=><td className="p-4 font-mono whitespace-nowrap" key={i}>{v}</td>)}</tr>)}</tbody></table></div>
  <div className="panel-card p-4 flex flex-wrap items-center justify-between gap-3"><p className="text-xs leading-relaxed text-[var(--card-muted)] max-w-3xl">Spot fiyat: etkin Binance/Bybit kaynağı. OI: Bybit. Piyasa değeri ve hacim referans veri setidir. Fonlama periyotları borsaya göre değişebilir. Seçimler adres çubuğunda paylaşılabilir.</p><Link href="/gecmis/" className="tool-button">100 bazlı fiyat geçmişi <ArrowUpRight className="h-3.5 w-3.5"/></Link></div>
 </div>;
}
