// Authenticated transport only; the Linux collector remains the source of
// storage and interpretation. No exchange data or token is put in a URL.
export async function lighterProxy(request:Request,env:any,ctx:any):Promise<Response>{
 if(request.headers.get('Upgrade')?.toLowerCase()!=='websocket'||!env.LIQ_INGEST_SECRET)return new Response('Unavailable',{status:426});
 const pair=new (globalThis as any).WebSocketPair(),client=pair[0],server=pair[1];server.accept();let upstream:any=null,authorized=false,opening:Promise<void>|null=null;
 const close=()=>{try{server.close(1000,'closed')}catch{}try{upstream?.close(1000,'closed')}catch{}};
 const timeout=setTimeout(()=>{if(!authorized)close()},10000);
 server.addEventListener('message',(event:any)=>{ctx.waitUntil((async()=>{try{
  if(!opening){let j:any;try{j=JSON.parse(String(event.data))}catch{close();return}if(j?.type!=='auth'||typeof j.token!=='string'){close();return}
   opening=(async()=>{const enc=new TextEncoder(),[a,b]=await Promise.all([crypto.subtle.digest('SHA-256',enc.encode(j.token)),crypto.subtle.digest('SHA-256',enc.encode(env.LIQ_INGEST_SECRET))]);let diff=0;const aa=new Uint8Array(a),bb=new Uint8Array(b);for(let i=0;i<aa.length;i++)diff|=aa[i]^bb[i];if(diff){close();return}const response=await fetch('https://mainnet.zklighter.elliot.ai/stream',{headers:{Upgrade:'websocket'}});upstream=(response as any).webSocket;if(!upstream){close();return}upstream.accept();upstream.addEventListener('message',(e:any)=>{try{server.send(e.data)}catch{close()}});upstream.addEventListener('close',close);upstream.addEventListener('error',close);authorized=true;clearTimeout(timeout);server.send(JSON.stringify({type:'proxy-authenticated'}));})();await opening;return;
  }
  await opening;if(authorized&&upstream?.readyState===1&&String(event.data).length<=200000)upstream.send(event.data);
 }catch{close()}})());});server.addEventListener('close',close);server.addEventListener('error',close);
 return new Response(null,{status:101,webSocket:client} as any);
}
