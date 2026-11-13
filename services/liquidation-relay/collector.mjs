import {DatabaseSync} from 'node:sqlite';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';

// A durable outgoing queue: only public, exchange-origin USDT-M liquidations
// are relayed. Coin-M requires verified contract metadata and is excluded.
const endpoint=process.env.LIQ_INGEST_URL||'https://kriptonik.com/api/internal/liquidation-ingest';
const secret=readFileSync(process.env.LIQ_SECRET_FILE||'/etc/kriptonik-liquidation/token','utf8').trim();
if(!secret||!endpoint.startsWith('https://'))throw new Error('Collector requires a token and HTTPS endpoint');
const db=new DatabaseSync(process.env.LIQ_DATABASE||'/var/lib/kriptonik-liquidation/events.sqlite');
db.exec('PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS queue(id TEXT PRIMARY KEY,venue TEXT NOT NULL,payload TEXT NOT NULL,created INTEGER NOT NULL,sent INTEGER NOT NULL DEFAULT 0); CREATE INDEX IF NOT EXISTS queue_pending ON queue(sent,created);');
const insert=db.prepare('INSERT OR IGNORE INTO queue(id,venue,payload,created) VALUES(?,?,?,?)');
const pending=db.prepare('SELECT id,venue,payload FROM queue WHERE sent=0 ORDER BY created LIMIT 100');
const mark=db.prepare('UPDATE queue SET sent=1 WHERE id=?');
const states={Binance:{connected:false},Aster:{connected:false}};
const streams={Binance:'wss://fstream.binance.com/market/ws/!forceOrder@arr',Aster:'wss://fstream.asterdex.com/ws/!forceOrder@arr'};
function connect(venue){
 const state=states[venue];let socket;try{socket=new WebSocket(streams[venue])}catch{setTimeout(()=>connect(venue),30000);return}
 let retried=false;const retry=()=>{state.connected=false;if(!retried){retried=true;setTimeout(()=>connect(venue),30000)}};
 socket.addEventListener('open',()=>{state.connected=true;console.log(venue+' stream connected')});
 socket.addEventListener('close',retry);socket.addEventListener('error',retry);
 socket.addEventListener('message',({data})=>{try{const message=JSON.parse(String(data)),o=message?.o;if(message.e!=='forceOrder'||!o||!/^[A-Z0-9]{2,40}USDT$/.test(o.s)||Number(o.z)<=0||(venue==='Binance'&&Number(message.st??o.st??1)!==1))return;const id=createHash('sha256').update([venue,o.s,o.S,o.T,o.z,o.ap].join(':')).digest('hex');insert.run(id,venue,JSON.stringify(message),Date.now())}catch(e){console.error('stream message',venue,String(e))}});
}
let sending=false,lastHeartbeat=0;
async function flush(){if(sending)return;sending=true;try{const rows=pending.all(),heartbeat=Date.now()-lastHeartbeat>=60000;if(!rows.length&&!heartbeat)return;const messages=rows.map(r=>({venue:r.venue,message:JSON.parse(r.payload)}));const response=await fetch(endpoint,{method:'POST',headers:{'Authorization':'Bearer '+secret,'Content-Type':'application/json'},body:JSON.stringify({messages,sources:heartbeat?states:undefined}),signal:AbortSignal.timeout(15000)});if(!response.ok)throw new Error('ingest HTTP '+response.status);const result=await response.json();if(!result.ok)throw new Error('ingest rejected');db.exec('BEGIN');try{for(const row of rows)mark.run(row.id);db.exec('COMMIT')}catch(e){db.exec('ROLLBACK');throw e}if(heartbeat)lastHeartbeat=Date.now();if(rows.length)console.log('relayed',rows.length,'accepted',result.accepted)}catch(e){console.error('relay error',String(e))}finally{sending=false}}
for(const venue of Object.keys(streams))connect(venue);
setInterval(flush,5000);setInterval(()=>db.prepare('DELETE FROM queue WHERE sent=1 AND created<?').run(Date.now()-49*3600000),3600000);flush();
process.on('SIGTERM',()=>{db.close();process.exit(0)});
