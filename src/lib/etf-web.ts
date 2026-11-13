import {ETF_ASSETS,completeSum,etfSourceUrl} from './etf-data.ts';
import {numeric} from './market-sources.ts';
export function parseEtfWeb(html:string){
 const match=html.match(/<script\b[^>]*\bid="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
 if(!match)throw new Error('SoSoValue sayfa verisi bulunamadı');
 const props=JSON.parse(match[1])?.props?.pageProps;
 if(!Array.isArray(props?.summaryRows))throw new Error('ETF tablo şeması değişti');
 const map=new Map(props.summaryRows.map((r:any)=>[r.symbol,r]));
 const items=ETF_ASSETS.map(([symbol,name])=>{const r:any=map.get(symbol),date=String(r?.dataDate??'').slice(0,10);if(!/^\d{4}-\d{2}-\d{2}$/.test(date))throw new Error('ETF rapor tarihi yok');
  return {symbol,name,sourceUrl:etfSourceUrl(symbol),supported:true,etfCount:numeric(r.etfCount),status:r.updateStatus===2?'reported':'pending',date,netInflow1d:numeric(r.oneDayNetInflow),netInflow30d:numeric(r.thirtyDayNetInflow),cumNetInflowUsd:numeric(r.cumNetInflow),netAssetsUsd:numeric(r.netAssets),valueTradedUsd:numeric(r.valueTraded),windowStart:new Date(Date.parse(date+'T00:00:00Z')-29*86400000).toISOString().slice(0,10),observations:0};
 });
 const date=items.map(r=>r.date).sort().at(-1)!,same=items.filter(r=>r.date===date);
 if(same.length!==ETF_ASSETS.length||same.some(r=>r.netInflow1d===null))throw new Error('ETF ortak gün tablosu eksik');
 const latest=Date.parse(date+'T00:00:00Z');if(!Number.isFinite(latest)||latest>Date.now()+86400000||Date.now()-latest>10*86400000)throw new Error('ETF web raporu güncel değil');
 const reports=items.map(item=>{const historic=(props.historySeriesBySymbol?.[item.symbol]??[]).map((r:any)=>({date:String(r.dataDate??'').slice(0,10),netInflowUsd:numeric(r.totalNetInflow),netAssetsUsd:numeric(r.totalNetAssets),valueTradedUsd:numeric(r.totalVolume),cumNetInflowUsd:numeric(r.cumNetInflow),status:'reported'})).filter((r:any)=>/^\d{4}-\d{2}-\d{2}$/.test(r.date)&&r.date<item.date);return {symbol:item.symbol,items:[{date:item.date,netInflowUsd:item.netInflow1d,netAssetsUsd:item.netAssetsUsd,valueTradedUsd:item.valueTradedUsd,cumNetInflowUsd:item.cumNetInflowUsd,status:item.status},...historic.sort((a:any,b:any)=>b.date.localeCompare(a.date))].slice(0,30)}});
 return {reports,items,summary:{date,assetCount:same.length,netInflow1d:completeSum(same.map(r=>r.netInflow1d)),netInflow30d:completeSum(same.map(r=>r.netInflow30d)),netAssetsUsd:completeSum(same.map(r=>r.netAssetsUsd)),cumNetInflowUsd:completeSum(same.map(r=>r.cumNetInflowUsd)),valueTradedUsd:completeSum(same.map(r=>r.valueTradedUsd)),windowStart:same[0].windowStart,breakdown:same.map(r=>({symbol:r.symbol,netInflowUsd:r.netInflow1d})),pending:same.filter(r=>r.status==='pending').map(r=>r.symbol)},coverage:{listed:items.length,apiSupported:10,available:items.length,unsupported:[],unavailable:[]},reportMode:'web-latest'};
}
export async function loadEtfWeb(env:any){
 await env.LIQ_DB.prepare('CREATE TABLE IF NOT EXISTS public_data_cache(id TEXT PRIMARY KEY,payload TEXT,at INTEGER)').run();
 const old=await env.LIQ_DB.prepare('SELECT payload,at FROM public_data_cache WHERE id=?').bind('soso-web-v2').first();
 if(old?.payload&&Date.now()-Number(old.at)<300000)return JSON.parse(old.payload);
 const response=await fetch('https://sosovalue.com/tr/assets/etf/us-crypto-spot',{signal:AbortSignal.timeout(15000),headers:{Accept:'text/html','User-Agent':'Kriptonik-Data-Integration/1.0'}});
 if(!response.ok)throw new Error('SoSoValue web HTTP '+response.status);
 const result={...parseEtfWeb(await response.text()),source:'sosovalue-live',sourceKind:'public-web',updatedAt:new Date().toISOString()};
 await env.LIQ_DB.prepare('INSERT OR REPLACE INTO public_data_cache(id,payload,at) VALUES(?,?,?)').bind('soso-web-v2',JSON.stringify(result),Date.now()).run();return result;
}
