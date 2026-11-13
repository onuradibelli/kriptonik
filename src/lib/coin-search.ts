export function coinMatches<T extends {slug:string;name:string;symbol:string}>(coins:readonly T[],query:string,excluded:string[]=[],limit=10):T[]{
 const normalize=(s:string)=>s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'');
 const q=normalize(query.trim());
 return coins.filter(c=>!excluded.includes(c.slug)&&(!q||[c.name,c.symbol,c.slug].some(s=>normalize(s).includes(q)))).map((coin,index)=>({coin,index,rank:normalize(coin.symbol)===q?0:normalize(coin.symbol).startsWith(q)?1:normalize(coin.name).startsWith(q)?2:3})).sort((a,b)=>a.rank-b.rank||a.index-b.index).slice(0,limit).map(r=>r.coin);
}
