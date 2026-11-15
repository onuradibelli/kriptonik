'use client';
import Link from 'next/link';
import {useEffect,useState} from 'react';
import CoinIcon from './CoinIcon';
import type {CoinData} from '../lib/types';

type MarketCoin=CoinData&{effectivePrice:number;effectiveChange:number};
type Mode='bubbles'|'waterfall';
const price=(n:number)=>n>=1?'$'+n.toLocaleString('tr-TR',{maximumFractionDigits:2}):'$'+n.toLocaleString('tr-TR',{maximumSignificantDigits:4});
const change=(n:number)=>(n>0?'+':'')+n.toFixed(2)+'%';
const color=(n:number)=>n>0?'is-up':n<0?'is-down':'is-neutral';
export default function AlternativeMarketViews({mode,coins}:{mode:Mode;coins:MarketCoin[]}){
 const [page,setPage]=useState(0);
 const [waterfallNode,setWaterfallNode]=useState<HTMLDivElement|null>(null);
 const [waterfallWidth,setWaterfallWidth]=useState(600);
 useEffect(()=>{if(!waterfallNode)return;const update=()=>setWaterfallWidth(waterfallNode.clientWidth);update();const observer=typeof ResizeObserver!=='undefined'?new ResizeObserver(update):null;observer?.observe(waterfallNode);window.addEventListener('resize',update);return()=>{observer?.disconnect();window.removeEventListener('resize',update)}},[waterfallNode]);
 const data=coins.filter(c=>Number.isFinite(c.effectivePrice)&&c.effectivePrice>0&&Number.isFinite(c.effectiveChange));
 if(!data.length)return <div className="h-full grid place-items-center text-white/70 text-sm">Canlı fiyatlar bekleniyor…</div>;
 if(mode==='waterfall'){
  const ranked=[...data].sort((a,b)=>(a.marketCapRank||Infinity)-(b.marketCapRank||Infinity));
  const perPage=Math.max(3,Math.min(24,Math.floor((waterfallWidth-32)/105))),totalPages=Math.ceil(ranked.length/perPage),activePage=Math.min(page,totalPages-1),shown=ranked.slice(activePage*perPage,(activePage+1)*perPage);
  const max=Math.max(...shown.map(c=>Math.abs(c.effectiveChange)),0.01);
  return <div ref={setWaterfallNode} className="market-waterfall" aria-label="Veri Şelalesi piyasa görünümü"><div className="waterfall-head"><span>24 SAATLİK HAREKET</span><div className="waterfall-controls"><button type="button" disabled={activePage===0} onClick={()=>setPage(activePage-1)} aria-label="Önceki varlıklar">‹</button><span>{activePage+1} / {totalPages}</span><button type="button" disabled={activePage>=totalPages-1} onClick={()=>setPage(activePage+1)} aria-label="Sonraki varlıklar">›</button></div></div><div className="waterfall-stage">{shown.map(c=>{const magnitude=Math.max(23,Math.abs(c.effectiveChange)/max*64);return <Link href={`/kripto/${c.slug}/`} key={c.id} className={'waterfall-column '+color(c.effectiveChange)} aria-label={`${c.name} ${price(c.effectivePrice)}, 24 saat ${change(c.effectiveChange)}`}><span className="waterfall-beam" style={{height:`${magnitude}%`}}><strong>{c.symbol}</strong><b>{change(c.effectiveChange)}</b></span><span className="waterfall-price">{price(c.effectivePrice)}</span></Link>})}</div><p className="waterfall-note">Referans piyasa sırasıyla {activePage*perPage+1}–{activePage*perPage+shown.length} / {ranked.length} varlık · Sütun yüksekliği sayfadaki en büyük 24 saatlik değişime göredir; küçük değerlerde okunabilirlik için asgari yükseklik uygulanır.</p></div>;
 }
 if(mode==='bubbles'){
  const selected=[...data].sort((a,b)=>(b.marketCapUsd||0)-(a.marketCapUsd||0)).slice(0,60),max=Math.max(...selected.map(c=>c.marketCapUsd||0),1);
  return <div className="market-alt-scroll market-bubbles" aria-label="Piyasa baloncukları"><p className="market-alt-note">İlk 60 varlık · Çap: referans piyasa değeri · Renk: 24s değişim</p><div className="market-bubbles-wrap">{selected.map(c=>{const size=Math.round(82+Math.sqrt(Math.max(0,c.marketCapUsd||0)/max)*96);return <Link href={`/kripto/${c.slug}/`} key={c.id} className={'market-bubble '+color(c.effectiveChange)} style={{width:size,height:size}} aria-label={`${c.symbol} ${change(c.effectiveChange)} ${price(c.effectivePrice)}`}><CoinIcon symbol={c.symbol} name={c.name} imageUrl={c.imageUrl} size={size>125?32:24}/><strong>{c.symbol}</strong><span>{change(c.effectiveChange)}</span>{size>135&&<small>{price(c.effectivePrice)}</small>}</Link>})}</div></div>
 }
 return null;
}
