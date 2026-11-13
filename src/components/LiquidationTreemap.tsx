'use client';
import {useEffect,useMemo,useRef,useState} from 'react';
import Link from 'next/link';
import {ArrowUpRight,Flame} from 'lucide-react';
import {useRealLiquidation24h} from '../lib/useRealLiquidation24h';
import {computeSquarifiedTreemap} from '../lib/squarify';
import {liquidationMapItems,liquidationMapColor} from '../lib/liquidation-treemap';
import type {LiquidationMapMetric} from '../lib/liquidation-treemap';
import {formatLargeUsd} from '../lib/format';
import {COINS_CLIENT_DATA} from '../lib/coins-client';
import {LOCAL_COIN_LOGOS} from '../lib/local-coin-logos';
import CoinIcon from './CoinIcon';

const METRICS=[['total','Toplam'],['long','Uzun'],['short','Kısa']] as const;
export default function LiquidationTreemap(){
  const [hours,setHours]=useState(24);
  const [metric,setMetric]=useState<LiquidationMapMetric>('total');
  const [groupBy,setGroupBy]=useState<'coin'|'venue'>('coin');
  const [selected,setSelected]=useState<string|null>(null);
  const [size,setSize]=useState({width:1000,height:560});
  const container=useRef<HTMLDivElement>(null);
  const data=useRealLiquidation24h(10000,hours);
  useEffect(()=>{
    const element=container.current;
    if(!element)return;
    const observer=new ResizeObserver(([entry])=>{
      const width=entry.contentRect.width;
      if(width>0)setSize({width,height:width<600?440:Math.min(650,Math.max(460,width*0.52))});
    });
    observer.observe(element);
    return()=>observer.disconnect();
  },[]);
  const items=useMemo(()=>{const balances=groupBy==='coin'?data.symbols:Object.fromEntries(data.venues.map(v=>[v.venue,{longUsd:v.longUsd,shortUsd:v.shortUsd,count:v.count}]));return liquidationMapItems(balances,metric,size.width<600?22:60)},[data.symbols,data.venues,groupBy,metric,size.width]);
  const nodes=useMemo(()=>computeSquarifiedTreemap(items,{x:0,y:0,...size}),[items,size]);
  const focused=items.find(i=>i.id===selected)??null;
  const coin=groupBy==='coin'&&focused&&!focused.grouped?COINS_CLIENT_DATA.find(c=>c.symbol.toUpperCase()===focused.symbol):null;
  const total=data.hasData?data.total.longUsd+data.total.shortUsd:null;
  const chooseHours=(next:number)=>{setSelected(null);setHours(next)};
  const chooseMetric=(next:LiquidationMapMetric)=>{setSelected(null);setMetric(next)};
  return <section id="toplu-tasfiye" className="panel-card scroll-mt-36 p-4 sm:p-6 space-y-4" aria-labelledby="liquidation-treemap-heading">
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div className="space-y-1"><h2 id="liquidation-treemap-heading" className="flex items-center gap-2 text-lg sm:text-xl font-black"><Flame className="h-5 w-5 text-[#FF3B56]"/>Toplu Tasfiye Isı Haritası</h2><p className="text-xs text-[var(--card-muted)]">Gerçekleşmiş tasfiyeler · İzlenen kayıtlar</p></div>
      <div className="flex flex-wrap items-center gap-2">
        <div className="inline-flex rounded-xl border border-[var(--border)] bg-[var(--background)] p-1" role="group" aria-label="Tasfiye haritası dönemi">{[1,4,12,24].map(value=><button key={value} type="button" onClick={()=>chooseHours(value)} aria-pressed={hours===value} className={'rounded-lg px-3 py-1.5 text-xs font-bold transition-colors '+(hours===value?'bg-[var(--tab-active-bg)] text-white shadow-sm':'text-[var(--card-muted)] hover:text-[var(--foreground)]')}>{value} sa.</button>)}</div>
        <div className="inline-flex rounded-xl border border-[var(--border)] bg-[var(--background)] p-1" role="group" aria-label="Tasfiyeleri grupla">{([['coin','Coin'],['venue','Borsa']] as const).map(([value,label])=><button key={value} type="button" onClick={()=>{setSelected(null);setGroupBy(value)}} aria-pressed={groupBy===value} className={'rounded-lg px-3 py-1.5 text-xs font-bold '+(groupBy===value?'bg-[var(--tab-active-bg)] text-white':'text-[var(--card-muted)] hover:text-[var(--foreground)]')}>{label}</button>)}</div>
        <div className="inline-flex rounded-xl border border-[var(--border)] bg-[var(--background)] p-1" role="group" aria-label="Tasfiye haritası ölçütü">{METRICS.map(([value,label])=><button key={value} type="button" onClick={()=>chooseMetric(value)} aria-pressed={metric===value} className={'rounded-lg px-3 py-1.5 text-xs font-bold transition-colors '+(metric===value?'bg-[var(--card)] text-[var(--foreground)] shadow-sm':'text-[var(--card-muted)] hover:text-[var(--foreground)]')}>{label}</button>)}</div>
      </div>
    </div>
    <div className="grid grid-cols-3 gap-2 sm:gap-3 text-xs">
      {[['Toplam tasfiye',total,'text-[var(--foreground)]'],['Uzun tasfiye',data.hasData?data.total.longUsd:null,'text-[#008267] dark:text-[#00E699]'],['Kısa tasfiye',data.hasData?data.total.shortUsd:null,'text-[#FF3B56]']].map(([label,value,color])=><div key={String(label)} className="rounded-xl border border-[var(--border)] bg-[var(--card-subtle)] p-3"><span className="block text-[10px] sm:text-xs text-[var(--card-muted)]">{label}</span><strong className={'block mt-1 text-base sm:text-xl font-mono '+color}>{formatLargeUsd(value as number|null)}</strong></div>)}
    </div>
    <div ref={container} className="relative overflow-hidden rounded-xl bg-[var(--background)] border border-[var(--border)]" style={{height:size.height}} role="group" aria-label={`${hours} saatlik ${metric==='total'?'toplam':metric==='long'?'uzun':'kısa'} tasfiye dağılım haritası`}>
      {data.loading?<div role="status" className="absolute inset-0 flex items-center justify-center text-sm text-[var(--card-muted)] animate-pulse">Tasfiye haritası yükleniyor…</div>:data.error?<div role="status" className="absolute inset-0 flex items-center justify-center p-6 text-center text-sm text-[var(--card-muted)]">Tasfiye kaynağına erişilemedi. Veri sıfır olarak gösterilmez.</div>:!nodes.length?<div role="status" className="absolute inset-0 flex items-center justify-center p-6 text-center text-sm text-[var(--card-muted)]">Seçili dönem ve yönde gösterilecek tasfiye kaydı yok.</div>:nodes.map(node=>{
        const item=node.data,total=item.longUsd+item.shortUsd,longPct=total>0?item.longUsd/total*100:0;
        const large=node.width>180&&node.height>160,medium=node.width>90&&node.height>75;
        const symbolSize=large?Math.min(48,node.width/5):medium?22:12;
        const showIcon=groupBy==='coin'&&medium&&LOCAL_COIN_LOGOS.has(item.symbol.toLowerCase());
        const label=`${item.symbol}${item.grouped?' ('+item.members+' varlık)':''}, toplam ${formatLargeUsd(total)}, uzun ${formatLargeUsd(item.longUsd)}, kısa ${formatLargeUsd(item.shortUsd)}`;
        return <button key={item.id} type="button" aria-label={label} title={label} onClick={()=>setSelected(item.id)} className="absolute flex flex-col items-center justify-center overflow-hidden border border-[var(--background)] text-white hover:brightness-110 focus-visible:z-10 focus-visible:outline focus-visible:outline-4 focus-visible:outline-[#2962FF] transition-[filter]" style={{left:node.x,top:node.y,width:node.width,height:node.height,backgroundColor:liquidationMapColor(item.longUsd,item.shortUsd)}}>
          {node.width>38&&node.height>30&&<span className="flex items-center justify-center gap-2 max-w-full px-1 font-black leading-tight" style={{fontSize:symbolSize}}>{showIcon&&<CoinIcon symbol={item.symbol} size={large?36:22}/>}<span className="truncate">{item.symbol}</span></span>}
          {medium&&<span className="font-mono font-black mt-1 max-w-full truncate px-1" style={{fontSize:large?Math.min(38,node.width/6):16}}>{formatLargeUsd(item.weight)}</span>}
          {large&&<span className="mt-3 text-xs sm:text-sm text-white/90">Uzun %{longPct.toFixed(1)} · Kısa %{(100-longPct).toFixed(1)}</span>}
        </button>;
      })}
    </div>
    <div className="flex flex-wrap justify-between items-center gap-2 text-[10px] sm:text-xs text-[var(--card-muted)]"><div className="flex items-center gap-2"><span>Uzun ağırlıklı</span><span className="h-2 w-24 rounded-full" style={{background:'linear-gradient(90deg,#118577,#526174,#d92f50)'}}/><span>Kısa ağırlıklı</span></div><span>Kutu boyutu: {metric==='total'?'toplam':metric==='long'?'uzun':'kısa'} tasfiye tutarı</span></div>
    {focused&&<div className="rounded-xl border border-[var(--border)] bg-[var(--card-subtle)] p-3 flex flex-wrap items-center justify-between gap-3 text-xs" role="status"><span><strong>{focused.symbol}{focused.grouped?' · '+focused.members+' varlık':''}</strong> · Uzun: {formatLargeUsd(focused.longUsd)} · Kısa: {formatLargeUsd(focused.shortUsd)} · Toplam: {formatLargeUsd(focused.longUsd+focused.shortUsd)}</span>{coin&&<Link href={'/likidasyon/'+coin.slug+'/'} className="inline-flex items-center gap-1 font-bold text-[#2962FF]">Varlık detayları <ArrowUpRight className="h-3 w-3"/></Link>}</div>}
    {data.venues.length>0&&<div className="grid grid-cols-2 md:grid-cols-4 gap-2">{data.venues.map(v=><div key={v.venue} className="rounded-xl border border-[var(--border)] bg-[var(--card-subtle)] p-3"><span className="text-xs text-[var(--card-muted)]">{v.venue}</span><strong className="block font-mono text-sm mt-1">{formatLargeUsd(v.usd)}</strong><span className="text-[10px] text-[var(--card-muted)]">{v.count.toLocaleString('tr-TR')} olay</span></div>)}</div>}
    <details className="text-xs text-[var(--card-muted)]"><summary className="cursor-pointer font-semibold">Veri kapsamı ve bağlantılar</summary><div className="mt-3 grid sm:grid-cols-2 gap-2">{data.sources.map(s=><p key={s.id} className="rounded-lg border border-[var(--border)] p-2"><strong>{s.venue}</strong> · {s.id} — {s.status==='connected'?'Canlı bağlantı':s.status==='available'?'Kayıt kaynağı erişilebilir':'Erişim / bağlantı sorunu'}{s.detail?' · '+s.detail:''}</p>)}</div><p className="mt-3 leading-relaxed">Binance, Aster ve Bitget kamu akışları olayları örnekleyebilir. CoinGlass farklı borsa kapsamı ve veri anlaşmaları kullanabilir; rakamları eşitlemek için tahmin veya çarpan uygulanmaz. Hyperliquid için Ironflow indeksinden bulunan adaylar Hyperliquid API’siyle doğrulanır ve gecikmeli gösterilir. Yeni sürekli kayıt kapsamının 24 saati doldurması zaman alır.</p></details>
    <p className="text-[11px] leading-relaxed text-[var(--card-muted)]">Kaynak: bağlı borsaların olay akışları ve tarihsel kayıtları · 10 saniyede bir yenilenir. {data.updatedAt?'Son kayıt: '+new Date(data.updatedAt).toLocaleString('tr-TR')+'. ':''}Tüm piyasanın eksiksiz toplamı değildir. Dönem, olayın gerçekleşme zamanına göredir. Küçük varlıklar “Diğer” kutusunda birleştirilir; tutarları toplamdan çıkarılmaz.</p>
  </section>;
}
