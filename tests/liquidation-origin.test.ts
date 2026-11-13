import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {generateKeyPairSync,verify} from 'node:crypto';
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {once} from 'node:events';
import {startLocalServer} from '../services/liquidation-relay/server.mjs';

test('local origin persists queued events, serves signed snapshots and rejects forged ingestion',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'liq-origin-')),key=generateKeyPairSync('ed25519');const file=join(dir,'key.pem');writeFileSync(file,key.privateKey.export({type:'pkcs8',format:'pem'}));process.env.LIQ_SIGNING_FILE=file;
 const db=new DatabaseSync(':memory:');db.exec('CREATE TABLE queue(id TEXT PRIMARY KEY,venue TEXT,payload TEXT,created INTEGER,sent INTEGER DEFAULT 0)');
 const msg={e:'forceOrder',o:{s:'BTCUSDT',S:'SELL',z:'0.5',ap:'70000',T:Date.now(),st:1}};db.prepare('INSERT INTO queue VALUES(?,?,?,?,0)').run('event','Binance',JSON.stringify(msg),Date.now());
 const states={Binance:{connected:true},BybitLinear:{connected:false},BybitInverse:{connected:false}};const server=startLocalServer(db,states,'test-secret',0);await once(server,'listening');
 try{await new Promise(resolve=>setTimeout(resolve,1100));const address=server.address();if(!address||typeof address==='string')throw Error('no port');const url='http://127.0.0.1:'+address.port;
  const r=await fetch(url+'/snapshot?hours=24'),body=await r.text(),sig=Buffer.from(r.headers.get('x-kriptonik-signature')||'','base64');assert.equal(verify(null,Buffer.from(body),key.publicKey,sig),true);const j=JSON.parse(body);assert.equal(j.payload.total.longUsd,35000);assert.equal(j.payload.total.count,1);
  const bad=await fetch(url+'/internal/normalized',{method:'POST',headers:{'x-kriptonik-time':String(Date.now()),'x-kriptonik-mac':'0'.repeat(64)},body:JSON.stringify({events:[]})});assert.equal(bad.status,401);
 }finally{await new Promise<void>(resolve=>server.close(()=>resolve()));db.close();rmSync(dir,{recursive:true,force:true})}
});
