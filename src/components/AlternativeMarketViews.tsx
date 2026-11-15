'use client';
import Link from 'next/link';
import CoinIcon from './CoinIcon';
import type {CoinData} from '../lib/types';

type MarketCoin=CoinData&{effectivePrice:number;effectiveChange:number};
type Mode='bubbles';
const price=(n:number)=>n>=1?'$'+n.toLocaleString('tr-TR',{maximumFractionDigits:2}):'$'+n.toLocaleString('tr-TR',{maximumSignificantDigits:4});
const change=(n:number)=>(n>0?'+':'')+n.toFixed(2)+'%';
const color=(n:number)=>n>0?'is-up':n<0?'is-down':'is-neutral';
export default function AlternativeMarketViews({mode,coins}:{mode:Mode;coins:MarketCoin[]}){
 const data=coins.filter(c=>Number.isFinite(c.effectivePrice)&&c.effectivePrice>0&&Number.isFinite(c.effectiveChange));
 if(!data.length)return <div className="h-full grid place-items-center text-white/70 text-sm">Canlı fiyatlar bekleniyor…</div>;
 if(mode==='bubbles'){
  const selected=[...data].sort((a,b)=>(b.marketCapUsd||0)-(a.marketCapUsd||0)).slice(0,60),max=Math.max(...selected.map(c=>c.marketCapUsd||0),1);
  return <div className="market-alt-scroll market-bubbles" aria-label="Piyasa baloncukları"><p className="market-alt-note">İlk 60 varlık · Çap: referans piyasa değeri · Renk: 24s değişim</p><div className="market-bubbles-wrap">{selected.map(c=>{const size=Math.round(82+Math.sqrt(Math.max(0,c.marketCapUsd||0)/max)*96);return <Link href={`/kripto/${c.slug}/`} key={c.id} className={'market-bubble '+color(c.effectiveChange)} style={{width:size,height:size}} aria-label={`${c.symbol} ${change(c.effectiveChange)} ${price(c.effectivePrice)}`}><CoinIcon symbol={c.symbol} name={c.name} imageUrl={c.imageUrl} size={size>125?32:24}/><strong>{c.symbol}</strong><span>{change(c.effectiveChange)}</span>{size>135&&<small>{price(c.effectivePrice)}</small>}</Link>})}</div></div>
 }
 return null;
}
