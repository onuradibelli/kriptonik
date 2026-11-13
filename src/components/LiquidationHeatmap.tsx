"use client";
import React,{useState} from 'react';
import {CoinData} from '../lib/types';
import {useRealLiquidation24h} from '../lib/useRealLiquidation24h';
import {formatLargeUsd} from '../lib/format';
import DataFreshness from './DataFreshness';
import {usePathname} from 'next/navigation';
export default function LiquidationHeatmap({coin,singleCoin=false}:{coin:CoinData;singleCoin?:boolean}){
 const [hours,setHours]=useState(24);const path=usePathname();
 const single=singleCoin||path?.startsWith('/likidasyon/')&&path.split('/').filter(Boolean).length>1||path?.startsWith('/kripto/');
 const data=useRealLiquidation24h(120000,hours);
 const rows=Object.entries(data.symbols).filter(([symbol])=>!single||symbol===coin.binanceSymbol).sort((a,b)=>(b[1].longUsd+b[1].shortUsd)-(a[1].longUsd+a[1].shortUsd));
 const total=rows.reduce((s,[,r])=>s+r.longUsd+r.shortUsd,0);
 return <section className="panel-card p-4 space-y-4"><div className="flex flex-wrap justify-between gap-3"><h2 className="text-lg font-bold">{single?coin.symbol+' ':''}Gerçekleşmiş Tasfiyeler</h2><DataFreshness updatedAt={data.updatedAt} isLive={data.isLive} label="İzlenen kayıtlar"/></div>
 <div className="flex gap-2">{[1,4,12,24].map(h=><button key={h} aria-pressed={h===hours} onClick={()=>setHours(h)} className="rounded-lg border px-3 py-2">{h} saat</button>)}</div>
 <p className="text-sm">İzlenen {rows.length} varlık · {hours} saat · {data.hasData&&rows.length?formatLargeUsd(total):'Veri bekleniyor'}</p>
 {!rows.length?<p role="status">{data.loading?'Kayıtlar yükleniyor…':data.error?'Kaynağa erişilemedi. Yeniden denenecek.':'Bu kapsamda kayıt bulunamadı. Bu durum sıfır piyasa tasfiyesi anlamına gelmez.'}</p>:<div className="grid sm:grid-cols-2 gap-3">{rows.map(([symbol,r])=><div key={symbol} className="rounded-xl border p-3"><strong>{symbol.replace('USDT','')} · {formatLargeUsd(r.longUsd+r.shortUsd)}</strong><div className="flex h-2 my-2 rounded overflow-hidden"><div className="bg-emerald-500" style={{width:(r.longUsd+r.shortUsd>0?100*r.longUsd/(r.longUsd+r.shortUsd):0)+'%'}}/><div className="bg-rose-500 flex-1"/></div><p className="text-xs">Long {formatLargeUsd(r.longUsd)} · Short {formatLargeUsd(r.shortUsd)} · {r.count} kayıt</p></div>)}</div>}
 <p className="text-xs text-[var(--card-muted)]">Kaynak: izlenen OKX kayıtları ve kısa Binance/Bybit örneklemeleri. Sürekli, eksiksiz piyasa kapsamı değildir. Dönem toplama zamanına göredir. Bu görünüm gerçekleşmiş olayları gösterir; gelecekteki likidasyon fiyatlarını veya emir defterini göstermez. Sabit model dağılımı kullanılmaz.</p></section>
}
