// Bounded, best-effort public RPC snapshot. This is not a continuous indexer.
type RpcLog={transactionHash:string;blockNumber:string;logIndex:string;address:string;topics:string[];data:string;removed?:boolean};
const TOPIC='0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef';
const NETWORKS=[
 {name:'Ethereum',urls:['https://ethereum-rpc.publicnode.com','https://eth.drpc.org'],explorer:'https://etherscan.io/tx/',blocks:20,tokens:[['USDT','0xdac17f958d2ee523a2206206994597c13d831ec7',6],['USDC','0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48',6]]},
 {name:'BNB Chain',urls:['https://bsc-rpc.publicnode.com','https://bsc.drpc.org'],explorer:'https://bscscan.com/tx/',blocks:20,tokens:[['USDT','0x55d398326f99059ff775485246999027b3197955',18],['USDC','0x8ac76a51cc950d9822d68b83fe1ad97b32cd580d',18]]},
 {name:'Arbitrum',urls:['https://arbitrum-one-rpc.publicnode.com','https://arbitrum.drpc.org'],explorer:'https://arbiscan.io/tx/',blocks:20,tokens:[['USDT','0xfd086bc7cd5c481dcc9c85ebe478a1c0b69fcbb9',6],['USDC','0xaf88d065e77c8cc2239327c5edb3a432268e5831',6]]}
] as const;
export async function loadWhaleEvm(fetcher:typeof fetch=fetch){
 const results=await Promise.all(NETWORKS.map(async network=>{try{
  const rpc=async(method:string,params:any[])=>{for(const endpoint of network.urls){try{const res=await fetcher(endpoint,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method,params}),signal:AbortSignal.timeout(4500)});if(!res.ok)continue;const j:any=await res.json();if(!j.error&&j.result)return j.result}catch{}}throw Error('RPC yanıtı alınamadı')};
  const latest=BigInt(await rpc('eth_blockNumber',[]));const from=latest-BigInt(network.blocks-1);const logs:RpcLog[]=await rpc('eth_getLogs',[{fromBlock:'0x'+from.toString(16),toBlock:'0x'+latest.toString(16),address:network.tokens.map(t=>t[1]),topics:[TOPIC]}]);if(!Array.isArray(logs))throw Error('Geçersiz günlükler');
  const items=logs.flatMap(log=>{try{const token=network.tokens.find(t=>t[1]===log.address.toLowerCase());if(!token||log.removed||!/^0x[0-9a-f]{64}$/i.test(log.transactionHash)||log.topics?.length<3||!/^0x[0-9a-f]+$/i.test(log.data))return [];const amount=Number(BigInt(log.data))/10**token[2];if(!Number.isFinite(amount)||amount<500000)return [];return [{id:network.name+':'+log.transactionHash+':'+log.logIndex,chain:network.name,symbol:token[0],amount,block:Number(BigInt(log.blockNumber)),hash:log.transactionHash,from:'0x'+log.topics[1].slice(-40),to:'0x'+log.topics[2].slice(-40),url:network.explorer+log.transactionHash}]}catch{return []}});
  return {chain:network.name,ok:true,from:Number(from),to:Number(latest),items};
 }catch{return {chain:network.name,ok:false,items:[]}}}));
 return {updatedAt:new Date().toISOString(),networks:results.map(({items,...status})=>status),items:results.flatMap(x=>x.items).sort((a,b)=>b.amount-a.amount).slice(0,100),coverage:'Her yenilemede son 20 blok örneklenir; sürekli veya eksiksiz zincir taraması değildir. Tutarlar token adedidir; USDT/USDC dolar değeri varsayılmaz.'};
}
