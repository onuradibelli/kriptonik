'use client';
import Link from 'next/link';
import {ArrowUpRight,TrendingDown,TrendingUp} from 'lucide-react';
import {useEtfOverview} from '../lib/useEtfOverview';
import {formatLargeUsd} from '../lib/format';

export default function EtfStatusCard(){
  const {summary,isLive,loading,reportMode}=useEtfOverview();
  const total=summary?.netInflow1d??null;
  const rows=summary?.breakdown??[];
  const magnitude=rows.reduce((sum,row)=>sum+Math.abs(row.netInflowUsd??0),0);
  const leaders=['BTC','ETH','SOL'].map(symbol=>rows.find(r=>r.symbol===symbol)).filter(Boolean);
  const positive=total!==null&&total>=0;
  const Trend=positive?TrendingUp:TrendingDown;
  const date=summary?.date?new Date(summary.date+'T12:00:00Z').toLocaleDateString('tr-TR',{day:'numeric',month:'short',timeZone:'UTC'}):'—';
  return <div className="cockpit-card p-4 space-y-3 flex flex-col" aria-label="Spot ETF net akış özeti">
    <div className="flex items-center justify-between gap-2 text-xs">
      <span className="font-semibold text-[var(--card-muted)]">Spot ETF Net Akış</span>
      <span className={'rounded px-2 py-0.5 font-mono text-[10px] sm:text-[11px] font-bold whitespace-nowrap '+(isLive?'bg-[#00E699]/15 text-[#00A86B] dark:text-[#00E699]':'bg-[var(--card-subtle)] text-[var(--card-muted)]')}>{isLive?'GÜNLÜK RAPOR':loading?'YÜKLENİYOR':'RAPOR YOK'}</span>
    </div>
    <div className="space-y-1">
      <div className={'text-2xl font-black font-mono flex items-center gap-1.5 '+(total===null?'text-[var(--card-muted)]':positive?'text-[#00A86B] dark:text-[#00E699]':'text-[#FF3B56]')}><Trend className="h-5 w-5 shrink-0"/>{total===null?'—':(total>0?'+':'')+formatLargeUsd(total)}</div>
      <p className="text-[11px] font-mono font-semibold text-[var(--card-muted)]" title="Kaynağın aynı tarihli son raporu; bekleyen bildirimler revize edilebilir.">SON RAPOR · {date} · {summary?.assetCount??0} varlık</p>
    </div>
    <div className="space-y-1.5">
      <div className="h-2 w-full rounded-full bg-[var(--border)] overflow-hidden flex gap-px" aria-hidden="true">{magnitude>0&&rows.map(row=><div key={row.symbol} className="h-full" style={{width:Math.abs(row.netInflowUsd??0)/magnitude*100+'%',backgroundColor:row.netInflowUsd!>=0?'#00C087':'#FF3B56'}} title={row.symbol+': '+formatLargeUsd(row.netInflowUsd)}/>)}</div>
      <div className="flex flex-wrap justify-between gap-x-2 gap-y-1 text-[10px] font-mono text-[var(--card-muted)]">{leaders.map(row=><span key={row!.symbol}>{row!.symbol}: <strong className={row!.netInflowUsd!>=0?'text-[#00A86B] dark:text-[#00E699]':'text-[#FF3B56]'}>{formatLargeUsd(row!.netInflowUsd)}</strong></span>)}</div>
    </div>
    <div className="pt-2 border-t border-[var(--border)] flex items-center justify-between gap-2 mt-auto text-[10px] font-mono"><span className="text-[var(--card-muted)]" title="Kaynak tablosunda listelenen varlıkların toplamı.">SoSoValue · {reportMode==='web-latest'?'Son tablo':'API raporu'}</span><Link href="/etf/" className="inline-flex items-center gap-1 font-bold text-[#2962FF] hover:opacity-80">Raporlar <ArrowUpRight className="h-3 w-3"/></Link></div>
  </div>;
}
