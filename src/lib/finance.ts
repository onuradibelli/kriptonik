export function fundingProjection(capital:number,spread:number,intervalHours=8,days=365){
 if(!Number.isFinite(capital)||capital<=0||!Number.isFinite(spread)||spread<0||!Number.isFinite(intervalHours)||intervalHours<=0||!Number.isFinite(days)||days<0)return null;
 return capital/2*spread*(24/intervalHours)*days;
}
export function bybitLiquidation(item:{S?:string;s?:string;v?:string;p?:string;T?:number}){
 const usd=Number(item.v)*Number(item.p);
 if(!item.s||!['Buy','Sell'].includes(item.S||'')||!Number.isFinite(usd)||usd<=0)return null;
 return {symbol:item.s,side:item.S==='Buy'?'long' as const:'short' as const,usd,ts:item.T};
}
export function portfolioTotal(rows:Array<{value:number|null;cost:number}>){return rows.length&&rows.every(r=>r.value!==null)?rows.reduce((n,r)=>n+r.value!-r.cost,0):null}
export function binanceLiquidation(order:{s?:string;S?:string;q?:string;z?:string;ap?:string;p?:string;T?:number}) {
 const qty=Number(order.z ?? order.q),price=Number(order.ap || order.p);
 if(!order.s||!['SELL','BUY'].includes(order.S||'')||!Number.isFinite(qty)||!Number.isFinite(price)||qty<=0||price<=0)return null;
 return {symbol:order.s,side:order.S==='SELL'?'long' as const:'short' as const,usd:qty*price,ts:order.T};
}
export function okxUsdtContract(row:{instFamily?:string;settleCcy?:string;ctValCcy?:string;ctVal?:string}) {
 const base=row.instFamily?.split('-')[0],ctVal=Number(row.ctVal);
 return row.settleCcy==='USDT'&&row.ctValCcy===base&&Number.isFinite(ctVal)&&ctVal>0?ctVal:null;
}
