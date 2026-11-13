import {ensureLiquidationEvents,parseLiquidationMessage,storeLiquidationEvents,recordLiquidationSource} from './liquidation-events.ts';
// One durable collector keeps public streams open independently of site visitors.
export class LiquidationCollector{
 ctx:any;env:any;running=false;lastBootstrap=0;lastHeartbeat=0;booting:Promise<void>|null=null;connections=new Map<string,any>();queue:any[]=[];contracts=new Map<string,any>();
 constructor(ctx:any,env:any){this.ctx=ctx;this.env=env;}
 async fetch(request:Request){if(new URL(request.url).pathname==='/shutdown'){this.running=false;await this.ctx.storage.deleteAlarm();for(const c of this.connections.values())try{c.ws?.close()}catch{}this.connections.clear();return Response.json({stopped:true})}if(!this.booting)this.booting=this.start().finally(()=>{this.booting=null});this.ctx.waitUntil(this.booting);if(new URL(request.url).pathname==='/instruments'){await this.booting;const configs=await this.ctx.storage.get('configs')||[];const list=(id:string)=>{const c=configs.find((r:any)=>r.id===id);return(c?.messages||[]).flatMap((m:any)=>(m.args||[]).map((a:string)=>{const symbol=a.replace(/^allLiquidation\./,'');return{symbol,baseCoin:this.contracts.get(symbol)?.baseCoin}}))};return Response.json({ok:true,linear:list('bybit-linear'),inverse:list('bybit-inverse')})}return Response.json({started:true,sources:[...this.connections.entries()].map(([id,c])=>({id,status:c.status,lastMessage:c.lastMessage??null}))});}
 async start(){
  await ensureLiquidationEvents(this.env);if(this.running)return;await this.ctx.storage.setAlarm(Date.now()+20000);
  this.running=true;this.lastBootstrap=Date.now();
  const get=async(url:string)=>{const r=await fetch(url,{signal:AbortSignal.timeout(10000)});if(!r.ok)throw new Error('HTTP '+r.status);return r.json() as Promise<any>};
  const configs:any[]=[{id:'binance-um',venue:'Binance',product:'USDT-M',url:'wss://fstream.binance.com/market/ws/!forceOrder@arr'}, {id:'aster',venue:'Aster',product:'USDT-M',url:'wss://fstream.asterdex.com/ws/!forceOrder@arr'}, {id:'bitget',venue:'Bitget',product:'USDT-FUTURES',url:'wss://ws.bitget.com/v3/ws/public',messages:[{op:'subscribe',args:[{instType:'usdt-futures',topic:'liquidation'},{instType:'usdc-futures',topic:'liquidation'}]}],ping:'ping'}];
  try{const inst=await get('https://dapi.binance.com/dapi/v1/exchangeInfo');for(const r of inst.symbols||[])this.contracts.set(r.symbol,r);configs.push({id:'binance-cm',venue:'Binance',product:'COIN-M',url:'wss://dstream.binance.com/ws/!forceOrder@arr'});}catch(e){await this.status('binance-cm',{venue:'Binance',status:'unavailable',detail:'Sözleşme birimi doğrulanamadı: '+String(e).slice(0,80)})}
  for(const category of ['linear','inverse'])try{
   const symbols:string[]=[];let cursor='';for(let page=0;page<5;page++){const j=await get('https://api.bybit.com/v5/market/instruments-info?category='+category+'&limit=1000'+(cursor?'&cursor='+encodeURIComponent(cursor):''));if(j.retCode!==0)throw new Error(j.retMsg);for(const r of j.result?.list||[])if(r.status==='Trading'){symbols.push(r.symbol);this.contracts.set(r.symbol,r)};const next=j.result?.nextPageCursor;if(!next||next===cursor)break;cursor=next;}
   if(!symbols.length)throw new Error('Enstrüman listesi boş');const messages=[];for(let i=0;i<symbols.length;i+=10)messages.push({op:'subscribe',args:symbols.slice(i,i+10).map(s=>'allLiquidation.'+s)});configs.push({id:'bybit-'+category,venue:'Bybit',product:category,url:'wss://stream.bybit.com/v5/public/'+category,messages,ping:{op:'ping'},pairs:symbols.length});
  }catch(e){await this.status('bybit-'+category,{venue:'Bybit',status:'unavailable',detail:String(e).slice(0,120)})}
  try{for(const type of ['SWAP','FUTURES']){const j=await get('https://www.okx.com/api/v5/public/instruments?instType='+type);for(const r of j.data||[])this.contracts.set(r.instId,r);}configs.push({id:'okx',venue:'OKX',product:'SWAP',url:'wss://ws.okx.com:8443/ws/v5/public',messages:[{op:'subscribe',args:[{channel:'liquidation-orders',instType:'SWAP'},{channel:'liquidation-orders',instType:'FUTURES'}]}],ping:'ping'});}catch(e){await this.status('okx',{venue:'OKX',status:'unavailable',detail:String(e).slice(0,120)})}
  try{const j=await get('https://api.gateio.ws/api/v4/futures/usdt/contracts');const symbols=[];for(const r of j){if(!r.in_delisting){this.contracts.set(r.name,r);symbols.push(r.name)}}const messages=[];for(let i=0;i<symbols.length;i+=50)messages.push({time:Math.floor(Date.now()/1000),channel:'futures.public_liquidates',event:'subscribe',payload:symbols.slice(i,i+50)});configs.push({id:'gate-usdt',venue:'Gate',product:'USDT',url:'wss://fx-ws.gateio.ws/v4/ws/usdt',messages,ping:{channel:'futures.ping'},pairs:symbols.length});}catch(e){await this.status('gate-usdt',{venue:'Gate',status:'unavailable',detail:String(e).slice(0,120)})}
  try{const j=await get('https://indexer.dydx.trade/v4/perpetualMarkets');const symbols=Object.keys(j.markets||{});configs.push({id:'dydx',venue:'dYdX',product:'perpetual',url:'wss://indexer.dydx.trade/v4/ws',messages:symbols.map(id=>({type:'subscribe',channel:'v4_trades',id})),pairs:symbols.length});}catch(e){await this.status('dydx',{venue:'dYdX',status:'unavailable',detail:String(e).slice(0,120)})}
  try{const j=await get('https://mainnet.zklighter.elliot.ai/api/v1/orderBooks');const markets=(j.order_books||[]).filter((r:any)=>r.market_type==='perp'&&r.status==='active'&&Number.isInteger(r.market_id)&&r.symbol);if(!markets.length)throw new Error('Lighter aktif piyasaları bulunamadı');for(const r of markets)this.contracts.set('lighter:'+r.market_id,r);await this.env.LIQ_DB.prepare("DELETE FROM liquidation_source_status WHERE id LIKE 'lighter-%'").run();configs.push({id:'lighter',venue:'Lighter',product:'PERPETUAL',url:'wss://mainnet.zklighter.elliot.ai/stream',messages:markets.map((r:any)=>({type:'subscribe',channel:'trade/'+r.market_id})),pairs:markets.length});}catch(e){await this.status('lighter',{venue:'Lighter',status:'unavailable',detail:String(e).slice(0,120)})}
  await this.ctx.storage.put('configs',configs);for(const config of configs)this.ctx.waitUntil(this.open(config));
 }
 async status(id:string,state:any){await recordLiquidationSource(this.env,id,state)}
 async open(config:any){
  const old=this.connections.get(config.id);if(old?.status==='connected'||old?.status==='connecting')return;
  const state:any={...config,status:'connecting',attempt:(old?.attempt??0)+1,lastAttempt:Date.now()};this.connections.set(config.id,state);
  try{
   // Only bound the handshake: an AbortSignal.timeout left attached to the
   // response also closes an established WebSocket when the timer fires.
   const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),12000);let res:Response;
   try{res=await fetch(config.url.replace('wss:','https:'),{headers:{Upgrade:'websocket'},signal:controller.signal});}finally{clearTimeout(timer)}
   const ws=(res as any).webSocket;if(!ws)throw new Error('WebSocket HTTP '+res.status);
   state.ws=ws;state.status='connected';state.connectedAt=Date.now();
   ws.addEventListener('message',(event:any)=>{state.lastMessage=Date.now();try{if(String(event.data)==='pong')return;const msg=JSON.parse(String(event.data));if(config.venue==='Lighter'&&msg.type==='ping'){ws.send(JSON.stringify({type:'pong'}));return;}if(msg.success===false||msg.event==='error'||msg.error){state.detail=JSON.stringify(msg).slice(0,140);try{ws.close()}catch{}return;}const product=config.venue==='Bitget'?(msg.arg?.instType??config.product).toUpperCase():config.product;this.queue.push(...parseLiquidationMessage(config.venue,product,msg,this.contracts));if(this.queue.length>10000)this.ctx.waitUntil(this.flush());}catch{}});
   const closed=()=>{state.status='disconnected';this.ctx.waitUntil(this.status(config.id,{venue:config.venue,status:'disconnected',lastMessage:state.lastMessage,detail:state.detail??'Yeniden bağlantı planlandı'}))};ws.addEventListener('error',closed);ws.addEventListener('close',closed);ws.accept();
   if(config.venue==='Lighter'){
    // Lighter applies a shared per-IP message limit. A timer spreads the full
    // subscription over time without tying it to the request's waitUntil limit.
    let index=0;state.subscribed=0;const pump=()=>{if(ws.readyState!==1||index>=config.messages.length)return;try{ws.send(JSON.stringify(config.messages[index++]));state.subscribed=index;setTimeout(pump,350)}catch{try{ws.close()}catch{}}};pump();
   }else for(const message of config.messages||[]){if(ws.readyState!==1)break;ws.send(JSON.stringify(message));await new Promise(resolve=>setTimeout(resolve,150));}
   await this.status(config.id,{venue:config.venue,status:state.detail?'subscription-error':'connected',pairs:config.pairs??'all',connectedAt:state.connectedAt,detail:state.detail??null});
  }catch(e){state.status='unavailable';state.detail=String(e).slice(0,160);await this.status(config.id,{venue:config.venue,status:'unavailable',detail:state.detail})}
 }
 async flush(){if(!this.queue.length)return;const batch=this.queue;this.queue=[];try{await storeLiquidationEvents(this.env,batch)}catch(e){this.queue.unshift(...batch);throw e}}
 async alarm(){
  await this.ctx.storage.setAlarm(Date.now()+20000);
  if(this.running&&Date.now()-this.lastBootstrap>3600000){for(const c of this.connections.values())try{c.ws?.close()}catch{}this.connections.clear();this.running=false;}
  if(!this.running){await this.start();return;}
  const configs=await this.ctx.storage.get('configs')||[];
  const heartbeat=Date.now()-this.lastHeartbeat>=20000;
  for(const config of configs){const state=this.connections.get(config.id);if(state?.status==='connected'&&state.ws?.readyState===1){if(heartbeat){if(config.ping)try{state.ws.send(typeof config.ping==='string'?config.ping:JSON.stringify({...config.ping,time:Math.floor(Date.now()/1000)}))}catch{}this.ctx.waitUntil(this.status(config.id,{venue:config.venue,status:state.detail?'subscription-error':'connected',pairs:config.venue==='Lighter'?state.subscribed:(config.pairs??'all'),connectedAt:state.connectedAt,lastMessage:state.lastMessage??null,detail:state.detail??null}));}}else if(!state||Date.now()-state.lastAttempt>Math.min(300000,30000*2**Math.min(state.attempt,3)))this.ctx.waitUntil(this.open(config));}
  if(heartbeat)this.lastHeartbeat=Date.now();
  await this.flush();
 }
}
