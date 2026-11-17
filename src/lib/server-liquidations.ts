const ORIGIN='https://141-147-19-24.sslip.io';
// Public verification key; the corresponding signing key stays on the server.
const PUBLIC_KEY='MCowBQYDK2VwAyEAt4P/rywfmttb29spymRdKVVL6qhEaFp6Fndd1pUz9vk=';
const cache=new Map<string,{at:number,data:any}>(),pending=new Map<string,Promise<any>>();
let keyPromise:Promise<CryptoKey>|null=null;
export async function loadServerLiquidations(path:'snapshot'|'recent'|'history'|'whale',hours=24){
 const h=Math.max(1,Math.min(24,Math.floor(hours)||24)),name=path+(path==='snapshot'?'?hours='+h:'');const old=cache.get(name);if(old&&Date.now()-old.at<3000)return old.data;
 if(pending.has(name))return pending.get(name)!;
 const job=(async()=>{const response=await fetch(ORIGIN+'/'+name,{signal:AbortSignal.timeout(8000),headers:{Accept:'application/json'}});if(!response.ok)throw new Error('Server unavailable');const signature=response.headers.get('x-kriptonik-signature');if(!signature)throw new Error('Missing signature');const body=await response.text();
  if(!keyPromise){const bytes=Uint8Array.from(atob(PUBLIC_KEY),c=>c.charCodeAt(0));keyPromise=crypto.subtle.importKey('spki',bytes,{name:'Ed25519'},false,['verify'])}
  const sig=Uint8Array.from(atob(signature),c=>c.charCodeAt(0));if(!await crypto.subtle.verify('Ed25519',await keyPromise,sig,new TextEncoder().encode(body)))throw new Error('Invalid signature');const parsed=JSON.parse(body);if(!Number.isFinite(parsed.issuedAt)||Math.abs(Date.now()-parsed.issuedAt)>120000||!parsed.payload||typeof parsed.payload!=='object')throw new Error('Stale or invalid server data');cache.set(name,{at:Date.now(),data:parsed.payload});return parsed.payload;
 })().finally(()=>pending.delete(name));pending.set(name,job);return job;
}
