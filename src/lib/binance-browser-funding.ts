'use client';
import {useEffect,useState} from 'react';
import {BINANCE_MARK_STREAM,binanceMarkRows} from './binance-funding';
// One public stream per page, shared by all funding widgets. No account or key.
let socket:WebSocket|null=null,rows:any[]=[],retry:ReturnType<typeof setTimeout>|null=null,attempt=0;
const listeners=new Set<()=>void>();
function connect(){
 if(socket||!listeners.size)return;
 try{
  const ws=new WebSocket(BINANCE_MARK_STREAM);socket=ws;
  ws.onmessage=event=>{try{const valid=binanceMarkRows(JSON.parse(String(event.data)));if(valid.length){rows=[...new Map([...rows,...valid].filter(row=>Math.abs(Date.now()-Number(row.time))<120000).map(row=>[row.symbol,row])).values()];attempt=0;listeners.forEach(notify=>notify());}}catch{}};
  ws.onerror=()=>{try{ws.close()}catch{}};
  ws.onclose=()=>{if(socket!==ws)return;socket=null;if(listeners.size)retry=setTimeout(()=>{retry=null;connect()},Math.min(30000,1000*2**Math.min(attempt++,5)));};
 }catch{if(listeners.size)retry=setTimeout(()=>{retry=null;connect()},30000);}
}
export function useBinanceBrowserFunding(enabled:boolean){
 const [,render]=useState(0);
 useEffect(()=>{
  if(!enabled)return;
  const notify=()=>render(n=>n+1);listeners.add(notify);connect();
  const timer=setInterval(notify,15000);
  return()=>{listeners.delete(notify);clearInterval(timer);if(!listeners.size){if(retry)clearTimeout(retry);retry=null;const old=socket;socket=null;try{old?.close()}catch{}rows=[];}};
 },[enabled]);
 return enabled?rows.filter(row=>Math.abs(Date.now()-Number(row.time))<120000):[];
}
