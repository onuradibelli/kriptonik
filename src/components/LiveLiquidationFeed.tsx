'use client';
import React,{useEffect,useMemo,useRef,useState} from 'react';
import {Activity,Volume2,VolumeX} from 'lucide-react';
import {formatLargeUsd} from '../lib/format';
import {useSharedResource} from '../lib/useSharedResource';

type Event={id:string;venue:string;symbol:string;side:'long'|'short';usd:number;ts:number};
const field='rounded-lg border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] px-2.5 py-2 text-xs outline-none focus:border-[#2962FF]';
const money=[0,1000,10000,50000,100000,1000000];
function label(amount:number){return amount?formatLargeUsd(amount):'Tümü'}

export default function LiveLiquidationFeed(){
 const resource=useSharedResource<any>('/api/liquidation-recent',5000);
 const recent:Event[]=useMemo(()=>resource.isFresh?resource.data?.items??[]:[],[resource.isFresh,resource.data]);
 const sources:any[]=useMemo(()=>resource.isFresh?resource.data?.sources??[]:[],[resource.isFresh,resource.data]);
 const [limit,setLimit]=useState(25),[min,setMin]=useState(0),[side,setSide]=useState('all'),[venue,setVenue]=useState('all'),[query,setQuery]=useState('');
 const [sound,setSound]=useState(false),[threshold,setThreshold]=useState(100000),[newIds,setNewIds]=useState<Set<string>>(new Set());
 const seen=useRef<Set<string>|null>(null),audio=useRef<AudioContext|null>(null),lastBeep=useRef(0);
 const venues=useMemo(()=>Array.from(new Set([...sources.map(s=>s.venue),...recent.map(e=>e.venue)].filter(Boolean))).sort(),[sources,recent]);
 const rows=useMemo(()=>recent.filter(e=>(venue==='all'||e.venue===venue)&&(side==='all'||e.side===side)&&e.usd>=min&&(!query||e.symbol.toUpperCase().includes(query.trim().toUpperCase()))).slice(0,limit),[recent,venue,side,min,query,limit]);
 useEffect(()=>{
  if(!resource.isFresh||!resource.data?.items)return;
  const events:Event[]=resource.data.items,ids=new Set(events.map(e=>e.id));
  if(seen.current){const added=events.filter(e=>!seen.current!.has(e.id));setNewIds(new Set(added.map(e=>e.id)));
   if(sound&&audio.current&&added.some(e=>e.usd>=threshold&&Date.now()-e.ts<=60000)&&Date.now()-lastBeep.current>3000){try{const ctx=audio.current,osc=ctx.createOscillator(),gain=ctx.createGain();osc.type='sine';osc.frequency.value=740;gain.gain.setValueAtTime(0.0001,ctx.currentTime);gain.gain.exponentialRampToValueAtTime(0.12,ctx.currentTime+0.02);gain.gain.exponentialRampToValueAtTime(0.0001,ctx.currentTime+0.28);osc.connect(gain);gain.connect(ctx.destination);osc.start();osc.stop(ctx.currentTime+0.3);lastBeep.current=Date.now()}catch{}}
  }
  seen.current=ids;
 },[resource.data,resource.isFresh,sound,threshold]);
 const toggleSound=async()=>{if(sound){setSound(false);return}try{const Ctor=window.AudioContext||(window as any).webkitAudioContext;if(!Ctor)return;const ctx=audio.current??new Ctor();audio.current=ctx;await ctx.resume();setSound(true)}catch{setSound(false)}};
 useEffect(()=>()=>{void audio.current?.close()},[]);
 const active=Array.from(new Set(sources.filter(s=>['connected','available'].includes(s.status)&&Date.now()-s.checkedAt<180000).map(s=>s.venue))).sort();
 return <section className="panel-card p-4 sm:p-6 space-y-4" aria-labelledby="live-liquidation-heading">
  <div className="flex flex-wrap justify-between gap-3 border-b border-[var(--border)] pb-4"><div><h2 id="live-liquidation-heading" className="flex items-center gap-2 text-lg font-black"><Activity className="h-5 w-5 text-[#FF3B56]"/>Canlı Likidasyon Akışı</h2><p className="text-xs text-[var(--card-muted)] mt-1">Son bir saatin en yeni 250 kaydı · 5 saniyede yenilenir · Alınan olaylar</p><p className="text-[11px] text-[var(--card-muted)] mt-2">Erişilebilir kaynaklar: {active.join(' · ')||'Kontrol ediliyor'}</p></div><span className="self-start rounded-lg border border-[#00C087]/30 bg-[#00C087]/10 px-3 py-1 text-xs font-bold text-[#00A86B] dark:text-[#00E699]">{resource.error?'BAĞLANTI HATASI':resource.loading?'BAĞLANIYOR':'CANLI · '+recent.length+' kayıt'}</span></div>
  <div className="flex flex-wrap gap-2 items-end"><label className="text-[11px] text-[var(--card-muted)]">Coin ara<input aria-label="Akışta coin ara" value={query} onChange={e=>setQuery(e.target.value)} placeholder="BTC, ETH…" className={'block w-32 mt-1 '+field}/></label><label className="text-[11px] text-[var(--card-muted)]">Borsa<select aria-label="Borsa seç" value={venue} onChange={e=>setVenue(e.target.value)} className={'block mt-1 '+field}><option value="all">Tüm borsalar</option>{venues.map(v=><option key={v} value={v}>{v}</option>)}</select></label><label className="text-[11px] text-[var(--card-muted)]">Yön<select aria-label="Yön seç" value={side} onChange={e=>setSide(e.target.value)} className={'block mt-1 '+field}><option value="all">Tüm yönler</option><option value="long">Uzun</option><option value="short">Kısa</option></select></label><label className="text-[11px] text-[var(--card-muted)]">En az<select aria-label="Asgari tutar" value={min} onChange={e=>setMin(Number(e.target.value))} className={'block mt-1 '+field}>{money.map(v=><option key={v} value={v}>{label(v)}</option>)}</select></label><label className="text-[11px] text-[var(--card-muted)]">Göster<select aria-label="Gösterilecek kayıt sayısı" value={limit} onChange={e=>setLimit(Number(e.target.value))} className={'block mt-1 '+field}>{[10,25,50,100,250].map(v=><option key={v} value={v}>{v} kayıt</option>)}</select></label></div>
  <div className="flex flex-wrap gap-2 items-center text-xs"><button type="button" onClick={toggleSound} aria-pressed={sound} className={'inline-flex gap-2 items-center rounded-lg border px-3 py-2 font-semibold '+(sound?'border-[#00C087] text-[#00A86B] dark:text-[#00E699]':'border-[var(--border)] text-[var(--card-muted)]')}>{sound?<Volume2 className="w-4 h-4"/>:<VolumeX className="w-4 h-4"/>}{sound?'Ses açık':'Sesli uyarıyı aç'}</button><label className="text-[var(--card-muted)]">Uyarı eşiği <select aria-label="Sesli uyarı eşiği" value={threshold} onChange={e=>setThreshold(Number(e.target.value))} className={field}>{money.filter(Boolean).map(v=><option key={v} value={v}>{label(v)} ve üzeri</option>)}</select></label><span className="text-[var(--card-muted)]">Ses, son 60 saniyedeki yeni olaylar için çalar.</span></div>
  {!rows.length?<div role="status" className="rounded-xl border border-dashed border-[var(--border)] p-8 text-center text-xs text-[var(--card-muted)]">{resource.error?'Akışa erişilemiyor; tekrar denenecek.':resource.loading?'Kayıtlar yükleniyor…':'Bu filtrelerle eşleşen kayıt bulunamadı.'}</div>:<div className="overflow-x-auto"><table className="w-full text-xs font-mono"><thead><tr className="border-b border-[var(--border)] text-left text-[var(--card-muted)]"><th className="py-2 pr-3">Saat</th><th className="pr-3">Varlık</th><th className="pr-3">Borsa</th><th className="pr-3 text-right">Tutar</th><th className="text-right">Yön</th></tr></thead><tbody>{rows.map(e=><tr key={e.id} className={'border-b border-[var(--border)]/50 '+(newIds.has(e.id)?'liq-enter ':'')+(e.usd>=threshold?'liq-large ':'')}><td className="py-2.5 pr-3 text-[var(--card-muted)]">{new Date(e.ts).toLocaleTimeString('tr-TR')}</td><td className="pr-3 font-bold">{e.symbol.replace(/USDT$/,'')}</td><td className="pr-3"><span className="rounded-md border border-[var(--border)] bg-[var(--background)] px-2 py-1">{e.venue}</span></td><td className="pr-3 text-right font-bold">{formatLargeUsd(e.usd)}</td><td className={'text-right font-bold '+(e.side==='long'?'text-[#00A86B] dark:text-[#00E699]':'text-[#FF3B56]')}>{e.side==='long'?'Uzun':'Kısa'}</td></tr>)}</tbody></table></div>}
  <p className="text-[11px] text-[var(--card-muted)]">Akış, alınan en yeni olaylardan oluşur; filtreler haritanın hesaplamasını değiştirmez. Sağlayıcılar bazı olayları sınırlayabilir.</p>
 </section>;
}
