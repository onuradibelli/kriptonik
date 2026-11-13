export interface PriceAlarm {id:string;symbol:string;targetUsd:number;direction:'above'|'below';triggered?:boolean;triggeredAt?:number}
export function evaluatePriceAlarms(alarms:PriceAlarm[],price:(symbol:string)=>number|null|undefined,now=Date.now()){
 const fired:PriceAlarm[]=[];
 const next=alarms.map(a=>{
  const p=price(a.symbol);
  if(a.triggered||p==null||!Number.isFinite(p)||p<=0||!Number.isFinite(a.targetUsd)||a.targetUsd<=0)return a;
  if(a.direction==='above'?p>=a.targetUsd:p<=a.targetUsd){const result={...a,triggered:true,triggeredAt:now};fired.push(result);return result;}
  return a;
 });
 return {alarms:next,fired};
}
