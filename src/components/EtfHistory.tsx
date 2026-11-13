'use client';
import {useState} from 'react';
import {useSharedResource} from '../lib/useSharedResource';
import {ETF_ASSETS} from '../lib/etf-data';
import {formatLargeUsd} from '../lib/format';
import {downloadCsv} from '../lib/download';
export default function EtfHistory(){
 const [symbol,setSymbol]=useState('BTC');
 const {data,error,loading,isFresh}=useSharedResource<any>('/api/etf-flows?symbol='+symbol,300000);
 const rows=isFresh?data?.items??[]:[], unsupported=isFresh&&data?.status==='unsupported';
 return <section className="panel-card p-4 space-y-4 mt-6 rounded-2xl"><h2 className="text-xl font-bold">ETF rapor geçmişi</h2><div className="flex flex-wrap items-center gap-4"><label htmlFor="etf-history-asset">Varlık</label><select id="etf-history-asset" className="border border-[var(--border)] rounded-lg p-2 bg-[var(--background)]" value={symbol} onChange={e=>setSymbol(e.target.value)}>{ETF_ASSETS.map(([s,name])=><option key={s} value={s}>{s} · {name}</option>)}</select><button type="button" className="underline disabled:opacity-40 disabled:cursor-not-allowed" disabled={!rows.length||loading||!!error} onClick={()=>downloadCsv('etf-'+symbol+'.csv',[['Rapor günü','Net akış USD','Net varlık USD'],...rows.map(r=>[r.date,r.netInflowUsd??'',r.netAssetsUsd??''])])}>CSV indir</button></div>
 {loading?<p role="status">Yükleniyor…</p>:error?<p role="status">ETF kaynağına şu anda erişilemiyor. Eksik veriler sıfır olarak gösterilmez.</p>:unsupported?<p role="status">{symbol} bu SoSoValue API sürümünün kapsamında değil. <a className="underline" href={data.sourceUrl} target="_blank" rel="noopener noreferrer">Güncel SoSoValue web raporunu aç →</a></p>:<div className="overflow-x-auto"><table className="w-full text-sm"><caption className="sr-only">{symbol} günlük ETF raporları, USD</caption><thead><tr className="text-left"><th scope="col" className="py-2">Rapor günü</th><th scope="col">Net akış (USD)</th><th scope="col">Net varlık (USD)</th></tr></thead><tbody>{rows.map(r=><tr key={r.date} className="border-t border-[var(--border)]"><th scope="row" className="py-2 text-left font-normal">{r.date}</th><td>{formatLargeUsd(r.netInflowUsd)}{(r.netInflowUsd===null||r.status==='pending')&&<span className="text-xs text-amber-500"> · Bekleyen rapor</span>}</td><td>{formatLargeUsd(r.netAssetsUsd)}</td></tr>)}</tbody></table></div>}
 <p className="text-xs text-[var(--card-muted)]">En fazla 30 yayımlanmış rapor kaydı. Bekleyen son rapor sonradan revize edilebilir; eksik veri ve sıfır akış farklıdır. USD değerleri CSV dosyasında kısaltılmadan korunur.</p></section>;
}
