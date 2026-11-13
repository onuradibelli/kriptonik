export type LiquidationBalance={longUsd:number;shortUsd:number;count?:number};
export type LiquidationMapItem=LiquidationBalance&{id:string;symbol:string;weight:number;members:number;grouped:boolean};
export type LiquidationMapMetric='total'|'long'|'short';
export function liquidationMapItems(symbols:Record<string,LiquidationBalance>,metric:LiquidationMapMetric='total',limit=60):LiquidationMapItem[]{
  const rows=Object.entries(symbols).filter(([,r])=>r&&typeof r.longUsd==='number'&&typeof r.shortUsd==='number'&&Number.isFinite(r.longUsd)&&Number.isFinite(r.shortUsd)&&r.longUsd>=0&&r.shortUsd>=0).map(([id,r])=>({...r,id,symbol:id.replace(/USDT$/,''),weight:metric==='long'?r.longUsd:metric==='short'?r.shortUsd:r.longUsd+r.shortUsd,members:1,grouped:false})).filter(r=>r.weight>0).sort((a,b)=>b.weight-a.weight||a.id.localeCompare(b.id));
  const cap=Math.max(2,Math.floor(limit)||60);
  if(rows.length<=cap)return rows;
  const tail=rows.slice(cap-1);
  return [...rows.slice(0,cap-1),{id:'__other__',symbol:'Diğer',longUsd:tail.reduce((s,r)=>s+r.longUsd,0),shortUsd:tail.reduce((s,r)=>s+r.shortUsd,0),count:tail.reduce((s,r)=>s+(r.count??0),0),weight:tail.reduce((s,r)=>s+r.weight,0),members:tail.length,grouped:true}];
}
export function liquidationMapColor(longUsd:number,shortUsd:number){
  const total=longUsd+shortUsd;
  const share=total>0?longUsd/total:0.5;
  if(Math.abs(share-0.5)<0.05)return '#526174';
  if(share>=0.5)return share>=0.8?'#118577':'#238f83';
  return share<=0.2?'#d92f50':'#bd405b';
}
export function groupLiquidationHistory<T extends {ts:number;longUsd:number;shortUsd:number;count:number}>(rows:T[],limit=96){
  const sorted=[...rows].sort((a,b)=>a.ts-b.ts),step=Math.max(1,Math.ceil(sorted.length/Math.max(1,limit)));
  const grouped:{ts:number;endTs:number;longUsd:number;shortUsd:number;count:number}[]=[];
  for(let i=0;i<sorted.length;i+=step){const part=sorted.slice(i,i+step);grouped.push({ts:part[0].ts,endTs:part.at(-1)!.ts,longUsd:part.reduce((s,r)=>s+r.longUsd,0),shortUsd:part.reduce((s,r)=>s+r.shortUsd,0),count:part.reduce((s,r)=>s+r.count,0)});}
  return grouped;
}
