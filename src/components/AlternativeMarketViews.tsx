'use client';
import Link from 'next/link';
import CoinIcon from './CoinIcon';
import type {CoinData} from '../lib/types';

type MarketCoin=CoinData&{effectivePrice:number;effectiveChange:number};
type Mode='bubbles'|'honeycomb'|'orbit';
const price=(n:number)=>n>=1?'$'+n.toLocaleString('tr-TR',{maximumFractionDigits:2}):'$'+n.toLocaleString('tr-TR',{maximumSignificantDigits:4});
const change=(n:number)=>(n>0?'+':'')+n.toFixed(2)+'%';
const color=(n:number)=>n>0?'is-up':n<0?'is-down':'is-neutral';
export default function AlternativeMarketViews({mode,coins}:{mode:Mode;coins:MarketCoin[]}){
 const data=coins.filter(c=>Number.isFinite(c.effectivePrice)&&c.effectivePrice>0&&Number.isFinite(c.effectiveChange));
 if(!data.length)return <div className="h-full grid place-items-center text-white/70 text-sm">Canlı fiyatlar bekleniyor…</div>;
 const ranked=[...data].sort((a,b)=>(a.marketCapRank||Infinity)-(b.marketCapRank||Infinity));
 if(mode==='bubbles'){
  const selected=[...data].sort((a,b)=>(b.marketCapUsd||0)-(a.marketCapUsd||0)).slice(0,60),max=Math.max(...selected.map(c=>c.marketCapUsd||0),1);
  return <div className="market-alt-scroll market-bubbles" aria-label="Piyasa baloncukları"><p className="market-alt-note">İlk 60 varlık · Çap: referans piyasa değeri · Renk: 24s değişim</p><div className="market-bubbles-wrap">{selected.map(c=>{const size=Math.round(82+Math.sqrt(Math.max(0,c.marketCapUsd||0)/max)*96);return <Link href={`/kripto/${c.slug}/`} key={c.id} className={'market-bubble '+color(c.effectiveChange)} style={{width:size,height:size}} aria-label={`${c.symbol} ${change(c.effectiveChange)} ${price(c.effectivePrice)}`}><CoinIcon symbol={c.symbol} name={c.name} imageUrl={c.imageUrl} size={size>125?32:24}/><strong>{c.symbol}</strong><span>{change(c.effectiveChange)}</span>{size>135&&<small>{price(c.effectivePrice)}</small>}</Link>})}</div></div>
 }
 if(mode==='honeycomb')return <div className="market-alt-scroll market-honeycomb" aria-label="Petek piyasa görünümü"><p className="market-alt-note">Petek · Eşit boyutlu hücreler · Sıralama: referans piyasa değeri · Renk: 24 saatlik değişim</p><div className="market-honeycomb-grid">{ranked.map(c=><Link key={c.id} href={`/kripto/${c.slug}/`} className={'market-hex '+color(c.effectiveChange)} aria-label={`${c.name} ${price(c.effectivePrice)} ${change(c.effectiveChange)}`}><span className="market-hex-inner"><CoinIcon symbol={c.symbol} name={c.name} imageUrl={c.imageUrl} size={26}/><strong>{c.symbol}</strong><span>{price(c.effectivePrice)}</span><b>{change(c.effectiveChange)}</b></span></Link>)}</div></div>;
 const featured=ranked.slice(0,12),remaining=ranked.slice(12);
 return <div className="market-alt-scroll market-orbit" aria-label="Yörünge piyasa görünümü"><p className="market-alt-note">Yörünge · İlk 12 varlık referans piyasa sırasına göre · Diğerleri aşağıda · Renk: 24 saatlik değişim</p><div className="market-orbit-stage"><div className="market-orbit-ring ring-inner"/><div className="market-orbit-ring ring-outer"/><div className="market-orbit-center"><span>KRIPTONIK</span><strong>PİYASA</strong><small>24 SAAT</small></div>{featured.map((c,i)=>{const inner=i<4,index=inner?i:i-4,count=inner?4:8,angle=(index/count)*Math.PI*2-Math.PI/2+(inner?Math.PI/4:0),radius=inner?25:40;return <Link key={c.id} href={`/kripto/${c.slug}/`} className={'market-orbit-coin '+color(c.effectiveChange)} style={{left:`${50+radius*Math.cos(angle)}%`,top:`${50+radius*Math.sin(angle)}%`}} aria-label={`${c.name} ${price(c.effectivePrice)} ${change(c.effectiveChange)}`}><strong>{c.symbol}</strong><span>{change(c.effectiveChange)}</span><small>{price(c.effectivePrice)}</small></Link>})}</div>{remaining.length>0&&<div className="market-orbit-more"><p className="market-alt-note">Diğer varlıklar ({remaining.length})</p><div className="market-orbit-list">{remaining.map(c=><Link key={c.id} href={`/kripto/${c.slug}/`} className={'market-orbit-list-item '+color(c.effectiveChange)}><strong>{c.symbol}</strong><span>{price(c.effectivePrice)}</span><b>{change(c.effectiveChange)}</b></Link>)}</div></div>}</div>;
}
