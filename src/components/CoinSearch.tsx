'use client';
import {useId,useState} from 'react';
import {Search,ChevronDown} from 'lucide-react';
import {COINS_CLIENT_DATA as coins} from '../lib/coins-client';
import {coinMatches} from '../lib/coin-search';
import CoinIcon from './CoinIcon';
export default function CoinSearch({value,onChange,label,exclude=[]}:{value:string;onChange:(slug:string)=>void;label:string;exclude?:string[]}){
 const id=useId(),selected=coins.find(c=>c.slug===value),[query,setQuery]=useState(''),[open,setOpen]=useState(false),[active,setActive]=useState(0);
 const matches=coinMatches(coins,query,exclude);
 const choose=(slug:string)=>{onChange(slug);setOpen(false);setQuery('');setActive(0)};
 return <div className="relative min-w-0"><label htmlFor={id} className="tool-label">{label}</label><div className="relative"><Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--card-muted)] pointer-events-none"/><input id={id} role="combobox" aria-expanded={open} aria-controls={id+'-list'} aria-autocomplete="list" aria-activedescendant={open&&matches[active]?id+'-'+active:undefined} autoComplete="off" placeholder="Coin adı veya sembol yaz…" value={open?query:selected?`${selected.name} (${selected.symbol})`:''} onFocus={()=>{setOpen(true);setQuery('');setActive(0)}} onBlur={()=>{setOpen(false);setQuery('')}} onChange={e=>{setQuery(e.target.value);setOpen(true);setActive(0)}} onKeyDown={e=>{
  if(e.key==='ArrowDown'){e.preventDefault();setOpen(true);setActive(a=>Math.min(a+1,Math.max(0,matches.length-1)))}
  if(e.key==='ArrowUp'){e.preventDefault();setActive(a=>Math.max(0,a-1))}
  if(e.key==='Enter'&&open){e.preventDefault();if(matches[active])choose(matches[active].slug)}
  if(e.key==='Escape'){setOpen(false);setQuery('')}
 }} className="tool-input !pl-10 !pr-8"/><ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--card-muted)] pointer-events-none"/></div>
 {open&&<div id={id+'-list'} role="listbox" aria-label={label+' sonuçları'} className="absolute z-40 mt-2 max-h-72 w-full overflow-y-auto rounded-xl border border-[var(--border)] bg-[var(--card)] shadow-xl p-1">{matches.length?matches.map((c,i)=><button type="button" role="option" id={id+'-'+i} key={c.slug} aria-selected={i===active} onPointerDown={e=>e.preventDefault()} onPointerMove={()=>setActive(i)} onClick={()=>choose(c.slug)} className={'coin-search-option flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm '+(i===active?'bg-[#2962FF]/10 text-[#2962FF]':'text-[var(--foreground)]')}><CoinIcon symbol={c.symbol} size={24}/><span className="min-w-0 flex-1 truncate font-semibold">{c.name}</span><span className="font-mono text-xs text-[var(--card-muted)]">{c.symbol}</span></button>):<p role="status" className="p-3 text-xs text-[var(--card-muted)]">Sonuç bulunamadı. Coin adı veya sembolünü deneyin.</p>}</div>}
 </div>;
}
