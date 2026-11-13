import {marketJson,numeric,positive,isUsdtSymbol} from './market-sources.ts';
export const BINANCE_MARK_STREAM='wss://fstream.binance.com/market/ws/!markPrice@arr';
export function binanceMarkRows(payload:any,now=Date.now()){
 const list=Array.isArray(payload)?payload:Array.isArray(payload?.data)?payload.data:[];
 return list.filter(r=>r?.e==='markPriceUpdate'&&isUsdtSymbol(r.s)&&(r.st===undefined||Number(r.st)===1)&&numeric(r.r)!==null&&positive(r.p)!==null&&positive(r.E)!==null&&Math.abs(now-Number(r.E))<120000).map(r=>({symbol:r.s,markPrice:Number(r.p),lastFundingRate:Number(r.r),nextFundingTime:positive(r.T),time:Number(r.E)}));
}
export function binanceFundingSnapshot(timeout=4500):Promise<any[]>{
 return new Promise((resolve,reject)=>{
  let socket:WebSocket|undefined,finished=false;const collected=new Map<string,any>();
  const timer=setTimeout(()=>finish(null),timeout);
  function finish(rows:any[]|null){if(finished)return;finished=true;clearTimeout(timer);try{socket?.close()}catch{}if(rows?.length)resolve(rows);else reject(new Error('Binance mark-price akışı alınamadı'));}
  const listen=(ws:WebSocket)=>{
   socket=ws;
   if(finished){try{(ws as any).accept?.();ws.close()}catch{}return;}
   ws.addEventListener('message',event=>{try{const rows=binanceMarkRows(JSON.parse(String(event.data)));for(const row of rows)collected.set(row.symbol,row);if(collected.has('BTCUSDT'))finish([...collected.values()])}catch{}});
   ws.addEventListener('error',()=>finish(null));ws.addEventListener('close',()=>finish(null));
   (ws as any).accept?.();
  };
  if(typeof (globalThis as any).WebSocketPair!=='undefined'){
   // Workers' Upgrade API also supports the project's older compatibility date.
   fetch(BINANCE_MARK_STREAM.replace('wss:','https:'),{headers:{Upgrade:'websocket'},signal:AbortSignal.timeout(timeout)}).then(response=>{const ws=(response as any).webSocket;if(!ws)throw new Error('Upgrade reddedildi');listen(ws)}).catch(()=>finish(null));
  }else try{listen(new WebSocket(BINANCE_MARK_STREAM))}catch{finish(null)}
 });
}
let cached:{items:any[];transport:string;updatedAt:number}|null=null,pending:Promise<NonNullable<typeof cached>>|null=null;
export async function loadBinanceFunding(){
 if(cached&&Date.now()-cached.updatedAt<30000)return cached;
 if(pending)return pending;
 pending=(async()=>{
  try{
   const raw=await marketJson('https://fapi.binance.com/fapi/v1/premiumIndex',{signal:AbortSignal.timeout(5000)});
   const items=(Array.isArray(raw)?raw:[raw]).filter(r=>isUsdtSymbol(r?.symbol)&&numeric(r.lastFundingRate)!==null&&positive(r.markPrice)!==null&&positive(r.time)!==null&&Math.abs(Date.now()-Number(r.time))<120000);
   if(!items.length)throw new Error('Geçerli Binance fonlama kaydı yok');
   return cached={items,transport:'rest',updatedAt:Date.now()};
  }catch{
   const items=await binanceFundingSnapshot();
   return cached={items,transport:'websocket',updatedAt:Date.now()};
  }
 })();
 try{return await pending}finally{pending=null;}
}
