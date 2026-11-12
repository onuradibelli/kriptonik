export interface PnlInput {entry:number;exit:number;capital:number;leverage:number;feePercent:number;direction:'LONG'|'SHORT'}
export function calculatePnl({entry,exit,capital,leverage,feePercent,direction}:PnlInput){
 if(![entry,exit,capital,leverage,feePercent].every(Number.isFinite)||entry<=0||exit<=0||capital<=0||leverage<1||leverage>100||feePercent<0||feePercent>10)return null;
 const notional=capital*leverage,quantity=notional/entry,gross=(exit-entry)*quantity*(direction==='LONG'?1:-1),fees=(notional+quantity*exit)*feePercent/100;
 const net=gross-fees;
 if(![notional,quantity,gross,fees,net].every(Number.isFinite))return null;
 return{notional,quantity,gross,fees,net,roi:net/capital*100,balance:Math.max(0,capital+net),exhausted:leverage>1&&net<=-capital};
}
export function isolatedLiquidation(entry:number,leverage:number,direction:'LONG'|'SHORT',maintenance=0.005){
 if(![entry,leverage,maintenance].every(Number.isFinite)||entry<=0||leverage<1||leverage>100||maintenance<0||maintenance>=1/leverage)return null;
 const price=direction==='LONG'?entry*(1-1/leverage)/(1-maintenance):entry*(1+1/leverage)/(1+maintenance);
 return Number.isFinite(price)?price:null;
}
export function calculateDca(buys:Array<{amount:number;price:number}>,target:number){
 if(!buys.length||!Number.isFinite(target)||target<=0||buys.some(x=>!Number.isFinite(x.amount)||!Number.isFinite(x.price)||x.amount<=0||x.price<=0))return null;
 const quantity=buys.reduce((s,x)=>s+x.amount,0),cost=buys.reduce((s,x)=>s+x.amount*x.price,0),profit=quantity*target-cost;
 if(![quantity,cost,profit].every(Number.isFinite)||quantity<=0||cost<=0)return null;
 return{quantity,cost,average:cost/quantity,profit,roi:profit/cost*100};
}
export function calculateRoundTrip(capital:number,buy:number,sell:number,buyFeePct:number,sellFeePct:number){
 if(![capital,buy,sell,buyFeePct,sellFeePct].every(Number.isFinite)||capital<=0||buy<=0||sell<=0||buyFeePct<0||buyFeePct>10||sellFeePct<0||sellFeePct>10)return null;
 const buyFee=capital*buyFeePct/100,quantity=(capital-buyFee)/buy,grossSale=quantity*sell,sellFee=grossSale*sellFeePct/100,proceeds=grossSale-sellFee;
 if(![buyFee,quantity,grossSale,sellFee,proceeds].every(Number.isFinite))return null;
 return{buyFee,quantity,grossSale,sellFee,proceeds,profit:proceeds-capital,roi:(proceeds/capital-1)*100};
}
