import {loadWhaleEvm} from './lib/whale-evm.ts';

// Persistent cursors advance only after a successful RPC response and transaction.
export function startWhaleCollector(db){
 db.exec('CREATE TABLE IF NOT EXISTS whale_cursors(chain TEXT PRIMARY KEY, block INTEGER NOT NULL, head INTEGER NOT NULL, checked INTEGER NOT NULL, ok INTEGER NOT NULL); CREATE TABLE IF NOT EXISTS whale_events(id TEXT PRIMARY KEY, chain TEXT NOT NULL, block INTEGER NOT NULL, payload TEXT NOT NULL, seen INTEGER NOT NULL); CREATE INDEX IF NOT EXISTS whale_by_chain_block ON whale_events(chain,block);');
 let busy=false;
 async function scan(){if(busy)return;busy=true;try{
  const cursorRows=db.prepare('SELECT chain,block FROM whale_cursors').all();const cursors=Object.fromEntries(cursorRows.map(x=>[x.chain,x.block]));
  const result=await loadWhaleEvm(fetch,cursors);const now=Date.now();
  for(const n of result.networks){
   if(!n.ok||n.from===undefined||n.to===undefined||n.head===undefined){db.prepare('UPDATE whale_cursors SET ok=0,checked=? WHERE chain=?').run(now,n.chain);continue;}
   db.exec('BEGIN');try{db.prepare('DELETE FROM whale_events WHERE chain=? AND block>=? AND block<=?').run(n.chain,n.from,n.to);
    const put=db.prepare('INSERT OR REPLACE INTO whale_events(id,chain,block,payload,seen) VALUES(?,?,?,?,?)');for(const item of result.items.filter(x=>x.chain===n.chain))put.run(item.id,item.chain,item.block,JSON.stringify(item),now);
    db.prepare('INSERT INTO whale_cursors(chain,block,head,checked,ok) VALUES(?,?,?,?,1) ON CONFLICT(chain) DO UPDATE SET block=excluded.block,head=excluded.head,checked=excluded.checked,ok=1').run(n.chain,n.to,n.head,now);db.exec('COMMIT');
   }catch(e){db.exec('ROLLBACK');throw e;}
  }
  db.prepare('DELETE FROM whale_events WHERE seen<?').run(now-24*3600000);
 }catch(e){console.error('whale scan',String(e))}finally{busy=false}}
 scan();const timer=setInterval(scan,10000);
 return {close:()=>clearInterval(timer),snapshot(){const now=Date.now();const status=db.prepare('SELECT chain,block,head,checked,ok FROM whale_cursors').all();const networks=['Ethereum','BNB Chain','Arbitrum'].map(chain=>{const x=status.find(r=>r.chain===chain);return {chain,ok:!!x?.ok&&now-x.checked<90000,checkedAt:x?.checked??null,processedBlock:x?.block??null,headBlock:x?.head??null,lagBlocks:x?Math.max(0,x.head-x.block):null}});return {updatedAt:new Date(now).toISOString(),networks,items:db.prepare('SELECT payload FROM whale_events ORDER BY seen DESC,block DESC LIMIT 250').all().map(x=>JSON.parse(x.payload)),coverage:'Sunucuda sürekli blok takibi; başlangıç ve kesinti boşlukları, RPC limitleri ve zincir yeniden düzenlemeleri nedeniyle eksiksizlik garanti değildir.'}}};
}
