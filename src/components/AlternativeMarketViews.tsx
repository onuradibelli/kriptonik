'use client';
import Link from 'next/link';
import CoinIcon from './CoinIcon';
import type {CoinData} from '../lib/types';

type MarketCoin=CoinData&{effectivePrice:number;effectiveChange:number};
type Mode='bubbles'|'momentum'|'balance';
const price=(n:number)=>n>=1?'$'+n.toLocaleString('tr-TR',{maximumFractionDigits:2}):'$'+n.toLocaleString('tr-TR',{maximumSignificantDigits:4});
const change=(n:number)=>(n>0?'+':'')+n.toFixed(2)+'%';
const valid=(coins:MarketCoin[])=>coins.filter(c=>Number.isFinite(c.effectivePrice)&&c.effectivePrice>0&&Number.isFinite(c.effectiveChange));
export default function AlternativeMarketViews({mode,coins}:{mode:Mode;coins:MarketCoin[]}){
 const data=valid(coins);
 if(!data.length)return <div className="h-full grid place-items-center text-white/70 text-sm">Canlı fiyatlar bekleniyor…</div>;
 if(mode==='bubbles'){
  const selected=[...data].sort((a,b)=>(b.marketCapUsd||0)-(a.marketCapUsd||0)).slice(0,60),max=Math.max(...selected.map(c=>c.marketCapUsd||0),1);
  return <div className="market-alt-scroll market-bubbles" aria-label="Piyasa baloncukları"><p className="market-alt-note">İlk 60 varlık · Çap: referans piyasa değeri · Renk: 24s değişim</p><div className="market-bubbles-wrap">{selected.map(c=>{const size=Math.round(82+Math.sqrt(Math.max(0,c.marketCapUsd||0)/max)*96);return <Link href={`/kripto/${c.slug}/`} key={c.id} className={'market-bubble '+(c.effectiveChange>0?'is-up':c.effectiveChange<0?'is-down':'is-neutral')} style={{width:size,height:size}} aria-label={`${c.symbol} ${change(c.effectiveChange)} ${price(c.effectivePrice)}`}><CoinIcon symbol={c.symbol} name={c.name} imageUrl={c.imageUrl} size={size>125?32:24}/><strong>{c.symbol}</strong><span>{change(c.effectiveChange)}</span>{size>135&&<small>{price(c.effectivePrice)}</small>}</Link>})}</div></div>
 }
 if(mode==='momentum'){
  const selected=[...data].sort((a,b)=>Math.abs(b.effectiveChange)-Math.abs(a.effectiveChange)).slice(0,50),max=Math.max(...selected.map(c=>Math.abs(c.effectiveChange)),1);
  return <div className="market-alt-scroll market-rank" aria-label="Fiyat hareketi sıralaması"><p className="market-alt-note">En güçlü 50 hareket · Çubuklar en büyük mutlak değişime göre ölçeklenir</p>{selected.map((c,i)=><Link href={`/kripto/${c.slug}/`} key={c.id} className="market-rank-row"><span className="market-rank-name"><small>{String(i+1).padStart(2,'0')}</small><CoinIcon symbol={c.symbol} name={c.name} imageUrl={c.imageUrl} size={25}/><strong>{c.symbol}</strong></span><span className="market-rank-track"><span className={c.effectiveChange>=0?'is-up':'is-down'} style={{width:`${Math.max(2,Math.abs(c.effectiveChange)/max*100)}%`}}/></span><span className={c.effectiveChange>=0?'market-positive':'market-negative'}>{change(c.effectiveChange)}</span><span className="market-rank-price">{price(c.effectivePrice)}</span></Link>)}</div>
 }
 const up=data.filter(c=>c.effectiveChange>0).sort((a,b)=>b.effectiveChange-a.effectiveChange),down=data.filter(c=>c.effectiveChange<0).sort((a,b)=>a.effectiveChange-b.effectiveChange);
 return <div className="market-alt-scroll market-balance" aria-label="Yükselen ve düşen dengesi"><p className="market-alt-note">Yükselen {up.length} · Düşen {down.length} · Değişmeyen {data.length-up.length-down.length} · 24 saat</p><div className="market-balance-columns">{[{title:'Yükselenler',items:up,positive:true},{title:'Düşenler',items:down,positive:false}].map(g=><section key={g.title}><h3 className={g.positive?'market-positive':'market-negative'}>{g.title} <small>{g.items.length}</small></h3>{g.items.slice(0,50).map(c=><Link href={`/kripto/${c.slug}/`} key={c.id} className="market-balance-row"><span><CoinIcon symbol={c.symbol} name={c.name} imageUrl={c.imageUrl} size={25}/><strong>{c.symbol}</strong></span><span className={g.positive?'market-positive':'market-negative'}>{change(c.effectiveChange)}</span></Link>)}{!g.items.length&&<p className="market-alt-note">Bu grupta veri yok.</p>}</section>)}</div></div>
}
