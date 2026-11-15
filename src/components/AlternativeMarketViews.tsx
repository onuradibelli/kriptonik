'use client';
import Link from 'next/link';
import {useEffect,useState} from 'react';
import CoinIcon from './CoinIcon';
import type {CoinData} from '../lib/types';
import {mapMetricValue,mapMetricLabel,mapMetricDisplay,type MapMetric} from '../lib/market-map-metric';

type MarketCoin=CoinData&{effectivePrice:number;effectiveChange:number};
type Mode='bubbles'|'horizon';
const price=(n:number)=>n>=1?'$'+n.toLocaleString('tr-TR',{maximumFractionDigits:2}):'$'+n.toLocaleString('tr-TR',{maximumSignificantDigits:4});
const change=(n:number)=>(n>0?'+':'')+n.toFixed(2)+'%';
const color=(n:number)=>n>0?'is-up':n<0?'is-down':'is-neutral';
export default function AlternativeMarketViews({mode,coins,metric}:{mode:Mode;coins:MarketCoin[];metric:MapMetric}){
 const [page,setPage]=useState(0);
 const [waterfallNode,setWaterfallNode]=useState<HTMLDivElement|null>(null);
 const [waterfallWidth,setWaterfallWidth]=useState(600);
 useEffect(()=>{if(!waterfallNode)return;const update=()=>setWaterfallWidth(waterfallNode.clientWidth);update();const observer=typeof ResizeObserver!=='undefined'?new ResizeObserver(update):null;observer?.observe(waterfallNode);window.addEventListener('resize',update);return()=>{observer?.disconnect();window.removeEventListener('resize',update)}},[waterfallNode]);
 const data=coins.filter(c=>Number.isFinite(c.effectivePrice)&&c.effectivePrice>0&&Number.isFinite(c.effectiveChange));
 if(!data.length)return <div className="h-full grid place-items-center text-white/70 text-sm">Canlı fiyatlar bekleniyor…</div>;
 if(mode==='horizon'){
  const ranked=[...data].sort((a,b)=>mapMetricValue(b,metric)-mapMetricValue(a,metric));
  const columns=Math.min(25,Math.max(10,Math.floor((waterfallWidth-32)/38))),perPage=Math.max(50,columns*2),totalPages=Math.ceil(ranked.length/perPage),activePage=Math.min(page,totalPages-1),shown=ranked.slice(activePage*perPage,(activePage+1)*perPage);
  const max=Math.max(...shown.map(c=>mapMetricValue(c,metric)||0),0.000001);const groups=Array.from({length:Math.ceil(shown.length/columns)},(_,i)=>shown.slice(i*columns,(i+1)*columns));
  return <div ref={setWaterfallNode} className="market-waterfall" aria-label="Piyasa Ufuk Çizgisi"><div className="waterfall-head"><span>{mapMetricLabel(metric).toLocaleUpperCase('tr-TR')}</span><div className="waterfall-controls"><button type="button" disabled={activePage===0} onClick={()=>setPage(activePage-1)} aria-label="Önceki varlıklar">‹</button><span>{activePage+1} / {totalPages}</span><button type="button" disabled={activePage>=totalPages-1} onClick={()=>setPage(activePage+1)} aria-label="Sonraki varlıklar">›</button></div></div><div className="horizon-grid" style={{gridTemplateRows:`repeat(${groups.length},minmax(0,1fr))`}}>{groups.map((group,i)=><div className="horizon-stage" key={i}><div className="horizon-baseline" aria-hidden="true"/>{group.map(c=>{const value=mapMetricValue(c,metric)||0,magnitude=value/max*34,isUp=metric==='CHANGE'?c.effectiveChange>=0:true;return <Link href={`/kripto/${c.slug}/`} key={c.id} className={'horizon-column '+color(c.effectiveChange)+(isUp?' bar-up':' bar-down')} aria-label={`${c.name} ${price(c.effectivePrice)}, ${mapMetricLabel(metric)} ${mapMetricDisplay(c,metric)}, 24 saat ${change(c.effectiveChange)}`} title={`${c.symbol} · ${price(c.effectivePrice)} · ${mapMetricLabel(metric)} ${mapMetricDisplay(c,metric)} · 24s ${change(c.effectiveChange)}`}><span className="horizon-change">{mapMetricDisplay(c,metric)}</span><span className="horizon-bar" style={{height:`${magnitude}%`}} aria-hidden="true"/><span className="horizon-coin"><strong>{c.symbol}</strong><small>{price(c.effectivePrice)}</small></span></Link>})}</div>)}</div><p className="waterfall-note">{mapMetricLabel(metric)} sırasıyla {activePage*perPage+1}–{activePage*perPage+shown.length} / {ranked.length} varlık · Renk 24 saatlik değişimdir. {metric==='CHANGE'?'Sıfır çizgisine göre yön; büyüklük mutlak değişimdir.':'Sütun yüksekliği seçili referans değerdir.'} Küçük ekranda ayrıntılar için dokunun veya varlığı açın.</p></div>;
 }
 if(mode==='bubbles'){
  const selected=[...data].sort((a,b)=>mapMetricValue(b,metric)-mapMetricValue(a,metric)).slice(0,60),max=Math.max(...selected.map(c=>mapMetricValue(c,metric)||0),0.000001);
  return <div className="market-alt-scroll market-bubbles" aria-label="Piyasa baloncukları"><p className="market-alt-note">İlk 60 varlık · Çap: {mapMetricLabel(metric)} · Renk: 24s değişim</p><div className="market-bubbles-wrap">{selected.map(c=>{const size=Math.round(82+Math.sqrt(Math.max(0,mapMetricValue(c,metric)||0)/max)*96);return <Link href={`/kripto/${c.slug}/`} key={c.id} className={'market-bubble '+color(c.effectiveChange)} style={{width:size,height:size}} aria-label={`${c.symbol} ${change(c.effectiveChange)} ${price(c.effectivePrice)}, ${mapMetricLabel(metric)} ${mapMetricDisplay(c,metric)}`}><CoinIcon symbol={c.symbol} name={c.name} imageUrl={c.imageUrl} size={size>125?32:24}/><strong>{c.symbol}</strong><span>{change(c.effectiveChange)}</span><small>{mapMetricDisplay(c,metric)}</small>{size>135&&<small>{price(c.effectivePrice)}</small>}</Link>})}</div></div>
 }
 return null;
}
