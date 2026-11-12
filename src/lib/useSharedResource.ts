'use client';
import {useCallback,useEffect,useState} from 'react';
type Entry={data:any;error:string|null;at:number;attemptAt:number;pending:Promise<void>|null;listeners:Set<()=>void>};
const resources=new Map<string,Entry>();
function getEntry(url:string){if(!resources.has(url))resources.set(url,{data:null,error:null,at:0,attemptAt:0,pending:null,listeners:new Set()});return resources.get(url)!;}
async function load(url:string,entry:Entry,refreshMs:number,force=false){
 if(entry.pending)return entry.pending;
 if(!force&&Date.now()-entry.at<refreshMs)return;
 if(!force&&entry.error&&Date.now()-entry.attemptAt<15000)return;
 entry.attemptAt=Date.now();
 entry.pending=(async()=>{try{
  const response=await fetch(url,{cache:'no-store',headers:{Accept:'application/json'},signal:AbortSignal.timeout(20000)});
  if(!response.ok)throw new Error(`HTTP ${response.status}`);
  const data=await response.json();if(data.ok===false||data.error)throw new Error('Veri kaynağı yanıt vermedi');
  entry.data=data;entry.at=Date.now();entry.error=null;
 }catch(e){entry.error=e instanceof Error?e.message:'Bağlantı hatası';}finally{entry.pending=null;entry.listeners.forEach(fn=>fn());}})();
 return entry.pending;
}
export function useSharedResource<T>(url:string,refreshMs=60000){
 const entry=getEntry(url),[,render]=useState(0);
 const refresh=useCallback(()=>load(url,entry,refreshMs,true),[url,entry,refreshMs]);
 useEffect(()=>{let active=true;const notify=()=>{if(active)render(n=>n+1)};entry.listeners.add(notify);void load(url,entry,refreshMs);
 const timer=setInterval(()=>{if(!document.hidden)void load(url,entry,refreshMs);notify()},Math.min(refreshMs,15000));
 const visible=()=>{if(!document.hidden)void load(url,entry,refreshMs)};document.addEventListener('visibilitychange',visible);
 return()=>{active=false;entry.listeners.delete(notify);clearInterval(timer);document.removeEventListener('visibilitychange',visible)};
 },[url,refreshMs,entry]);
 return{data:entry.data as T|null,error:entry.error,loading:!entry.data&&!entry.error,isFresh:!!entry.at&&!entry.error&&Date.now()-entry.at<refreshMs*2.5,refresh};
}
