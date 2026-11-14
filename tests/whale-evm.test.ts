import {test} from 'node:test';
import assert from 'node:assert/strict';
import {loadWhaleEvm} from '../src/lib/whale-evm.ts';

test('stablecoin logs use chain-specific decimals, reject small and removed events and expose failures',async()=>{
 const topic='0x'+'0'.repeat(24)+'a'.repeat(40),hash='0x'+'b'.repeat(64);
 const mock:typeof fetch=async(input,init)=>{const url=String(input),body=JSON.parse(String(init?.body));if(url.includes('arbitrum'))throw Error('unavailable');if(body.method==='eth_blockNumber')return Response.json({result:'0x100'});const eth=url.includes('ethereum'),address=eth?'0xdac17f958d2ee523a2206206994597c13d831ec7':'0x55d398326f99059ff775485246999027b3197955',decimals=eth?6n:18n;const log={transactionHash:hash,blockNumber:'0xff',logIndex:'0x1',address,topics:['transfer',topic,topic],data:'0x'+(600000n*10n**decimals).toString(16)};return Response.json({result:[log,{...log,logIndex:'0x2',removed:true},{...log,logIndex:'0x3',data:'0x1'}]})};
 const result=await loadWhaleEvm(mock);assert.equal(result.items.length,2);assert.deepEqual(result.items.map(x=>x.amount),[600000,600000]);assert.equal(result.networks.find(x=>x.chain==='Arbitrum')?.ok,false);assert.match(result.coverage,/eksiksiz/);
});
