'use client';
import {useEffect,useMemo,useRef,useState,useCallback} from 'react';
import {Bell,Plus,Trash2,Wallet,Volume2,VolumeX,Download,Upload,RotateCcw,Pencil} from 'lucide-react';
import {downloadFile,downloadCsv} from '../lib/download';
import {useTickers} from '../context/TickerContext';
import {useLiveKurTr} from '../lib/useLiveKurTr';
import {formatUsd,formatTry,formatLargeUsd,formatPercent} from '../lib/format';
import {COINS_CLIENT_DATA as coins} from '../lib/coins-client';
import {evaluatePriceAlarms} from '../lib/price-alarms';
import type {PriceAlarm} from '../lib/price-alarms';
import {enableAlarmAudio,playAlarmAudio} from '../lib/alarm-audio';
import CoinSearch from './CoinSearch';
import CoinIcon from './CoinIcon';
interface Holding{id:string;slug:string;symbol:string;amount:number;costUsd:number}
interface Store{holdings:Holding[];alarms:PriceAlarm[];soundEnabled?:boolean}
const KEY='kriptonik-portfolio',EMPTY:Store={holdings:[],alarms:[],soundEnabled:false};
function validStore(j:any){return j&&Array.isArray(j.holdings)&&Array.isArray(j.alarms)&&j.holdings.every(h=>h&&coins.some(c=>c.slug===h.slug&&c.symbol===h.symbol)&&Number.isFinite(h.amount)&&h.amount>0&&Number.isFinite(h.costUsd)&&h.costUsd>=0)&&j.alarms.every(a=>a&&coins.some(c=>c.symbol===a.symbol)&&Number.isFinite(a.targetUsd)&&a.targetUsd>0&&['above','below'].includes(a.direction));}
const decimal=(s:string)=>Number(s.trim().replace(',','.'));
export default function PortfolioClient(){
 const {getTicker,isConnected}=useTickers(),{usdtTry}=useLiveKurTr();
 const [store,setStore]=useState<Store>(EMPTY),storeRef=useRef<Store>(EMPTY);
 const [mounted,setMounted]=useState(false),[notice,setNotice]=useState(''),[storageNotice,setStorageNotice]=useState('');
 const [permission,setPermission]=useState<string>('unsupported'),[audioReady,setAudioReady]=useState(false),[audioNotice,setAudioNotice]=useState('');
 const [alarmSlug,setAlarmSlug]=useState('bitcoin'),[target,setTarget]=useState(''),[direction,setDirection]=useState<'above'|'below'>('above');
 const [holdingSlug,setHoldingSlug]=useState('bitcoin'),[amount,setAmount]=useState(''),[cost,setCost]=useState(''),[editing,setEditing]=useState<string|null>(null);
 useEffect(()=>{
  try{const raw=localStorage.getItem(KEY);if(raw){const j=JSON.parse(raw);if(!validStore(j))throw new Error();const next={holdings:j.holdings,alarms:j.alarms,soundEnabled:j.soundEnabled===true};storeRef.current=next;setStore(next);}}
  catch{setStorageNotice('Yerel kayıt okunamadı. Varsa JSON yedeğinizi içe aktarabilirsiniz.');}
  if(typeof Notification!=='undefined')setPermission(Notification.permission);
  setMounted(true);
 },[]);
 const update=useCallback((next:Store|((prev:Store)=>Store))=>{
  const value=typeof next==='function'?next(storeRef.current):next;storeRef.current=value;setStore(value);
  try{localStorage.setItem(KEY,JSON.stringify(value));}catch{setStorageNotice('Tarayıcı kayda izin vermiyor. Bu oturumdaki değişiklikler sayfa kapanınca kaybolabilir.');}
 },[]);
 useEffect(()=>{
  if(!mounted)return;
  const check=()=>{
   const prev=storeRef.current,result=evaluatePriceAlarms(prev.alarms,s=>getTicker(s)?.price);
   if(!result.fired.length)return;
   update({...prev,alarms:result.alarms});
   setNotice(result.fired.map(a=>a.symbol).join(', ')+' fiyat alarmı tetiklendi.');
   for(const alarm of result.fired)if(typeof Notification!=='undefined'&&Notification.permission==='granted')try{new Notification('Kriptonik · '+alarm.symbol+' fiyat alarmı',{body:'Hedef '+formatUsd(alarm.targetUsd)+' · Güncel '+formatUsd(getTicker(alarm.symbol)?.price),icon:'/icon-192.png',tag:alarm.id});}catch{}
   if(prev.soundEnabled&&audioReady)void playAlarmAudio().then(ok=>setAudioNotice(ok?'Sesli uyarı tamamlandı.':'Ses çalınamadı. Sesi yeniden etkinleştirin.'));
  };
  check();const timer=setInterval(check,10000);return()=>clearInterval(timer);
 },[mounted,getTicker,update,audioReady]);
 const toggleAudio=async()=>{
  if(store.soundEnabled&&audioReady){update(prev=>({...prev,soundEnabled:false}));setAudioNotice('Sesli alarmlar kapalı.');return;}
  try{await enableAlarmAudio();setAudioReady(true);update(prev=>({...prev,soundEnabled:true}));setAudioNotice('Sesli alarmlar hazır. Sesi dene düğmesiyle kontrol edebilirsiniz.');}catch(e){setAudioNotice(e instanceof Error?e.message:'Ses açılamadı.');}
 };
 const testAudio=async()=>{try{await enableAlarmAudio();setAudioReady(true);setAudioNotice('Ses testi çalınıyor…');const ok=await playAlarmAudio();setAudioNotice(ok?'Ses testi tamamlandı.':'Ses testi başlatılamadı.');}catch{setAudioNotice('Ses başlatılamadı; tarayıcı ses ayarlarınızı kontrol edin.');}};
 const requestNotifications=async()=>{if(typeof Notification==='undefined')return;try{setPermission(await Notification.requestPermission());}catch{setNotice('Tarayıcı bildirim izni alınamadı. Ekran içi ve sesli uyarıları kullanabilirsiniz.');}};
 const addAlarm=()=>{const value=decimal(target),coin=coins.find(c=>c.slug===alarmSlug);if(!target.trim()||!Number.isFinite(value)||value<=0||!coin){setNotice('Geçerli bir varlık ve sıfırdan büyük hedef fiyat girin.');return;}update(prev=>({...prev,alarms:[...prev.alarms,{id:crypto.randomUUID(),symbol:coin.symbol,targetUsd:value,direction}]}));setTarget('');setNotice('Alarm kuruldu. Sekme açıkken güncel fiyatlar izlenir.');};
 const addHolding=()=>{const a=decimal(amount),c=decimal(cost),coin=coins.find(c=>c.slug===holdingSlug);if(!amount.trim()||!cost.trim()||!coin||!Number.isFinite(a)||a<=0||!Number.isFinite(c)||c<0){setNotice('Miktar sıfırdan büyük, ortalama maliyet sıfır veya daha büyük olmalı.');return;}const entry={id:editing??crypto.randomUUID(),slug:coin.slug,symbol:coin.symbol,amount:a,costUsd:c};update(prev=>({...prev,holdings:editing?prev.holdings.map(h=>h.id===editing?entry:h):[...prev.holdings,entry]}));setAmount('');setCost('');setEditing(null);};
 const stats=useMemo(()=>{const rows=store.holdings.map(h=>{const price=getTicker(h.symbol)?.price??null,value=price===null?null:h.amount*price;return {...h,price,value,pnl:value===null?null:value-h.amount*h.costUsd}});const totalCost=rows.reduce((s,r)=>s+r.amount*r.costUsd,0),incomplete=rows.some(r=>r.value===null),value=rows.reduce((s,r)=>s+(r.value??0),0);return {rows,totalCost,value:incomplete||!rows.length?null:value,pnl:incomplete||!rows.length?null:value-totalCost}},[store.holdings,getTicker]);
 const importBackup=async(file:File)=>{try{if(file.size>1000000)throw new Error();const j=JSON.parse(await file.text());if(!validStore(j))throw new Error();update(prev=>({...prev,holdings:[...prev.holdings,...j.holdings.map(h=>({...h,id:crypto.randomUUID()}))],alarms:[...prev.alarms,...j.alarms.map(a=>({...a,id:crypto.randomUUID()}))]}));setNotice('Yedek mevcut kayıtlara eklendi.');}catch{setNotice('Yedek okunamadı. Geçerli Kriptonik JSON dosyası seçin.');}};
 if(!mounted)return <div className="panel-card p-6 text-sm text-[var(--card-muted)]">Alarmlar ve portföy yükleniyor…</div>;
 const soundOn=!!store.soundEnabled&&audioReady;
 return <div className="space-y-6">
  {storageNotice&&<p role="status" className="rounded-xl border border-amber-500/30 p-3 text-sm">{storageNotice}</p>}
  <section className="panel-card tool-surface p-4 sm:p-6 space-y-5" aria-labelledby="price-alarms-title">
   <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 id="price-alarms-title" className="text-xl flex items-center gap-2"><Bell className="h-5 w-5 text-[#2962FF]"/>Fiyat Alarmları</h2><p className="text-xs text-[var(--card-muted)] mt-1">{store.alarms.filter(a=>!a.triggered).length} aktif alarm · {isConnected?'Güncel fiyat akışı bağlı':'Fiyat bağlantısı bekleniyor'}</p></div><div className="flex flex-wrap gap-2"><button type="button" onClick={()=>void toggleAudio()} className={soundOn?'tool-button-primary':''}>{soundOn?<Volume2 className="h-4 w-4"/>:<VolumeX className="h-4 w-4"/>}{soundOn?'Sesi kapat':'Sesi etkinleştir'}</button><button type="button" disabled={!soundOn} onClick={()=>void testAudio()}>Sesi dene</button>{permission==='default'&&<button type="button" onClick={()=>void requestNotifications()}>Tarayıcı bildirimini aç</button>}</div></div>
   <div className="grid sm:grid-cols-2 xl:grid-cols-[1.3fr_1fr_1fr_auto] gap-4 items-end"><CoinSearch value={alarmSlug} onChange={setAlarmSlug} label="Alarm varlığı"/><label>Hedef fiyat (USD)<input value={target} onChange={e=>setTarget(e.target.value)} inputMode="decimal" placeholder="Örn. 80000"/></label><div><span className="tool-label">Alarm koşulu</span><div className="flex gap-2">{(['above','below'] as const).map(d=><button type="button" key={d} aria-pressed={direction===d} onClick={()=>setDirection(d)} className="flex-1">{d==='above'?'Yükselirse ≥':'Düşerse ≤'}</button>)}</div></div><button type="button" className="tool-button-primary" onClick={addAlarm}><Plus className="h-4 w-4"/>Alarm kur</button></div>
   {notice&&<p role="status" className="rounded-xl border border-[#2962FF]/25 bg-[#2962FF]/5 p-3 text-sm">{notice}</p>}
   {audioNotice&&<p role="status" className="text-xs text-[var(--card-muted)]">{audioNotice}</p>}
   {store.alarms.length?<ul className="space-y-2">{store.alarms.map(a=><li key={a.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--card-subtle)] p-3"><span className="inline-flex items-center gap-2 text-sm"><CoinIcon symbol={a.symbol} size={26}/><strong>{a.symbol}</strong><span className="font-mono">{a.direction==='above'?'≥':'≤'} {formatUsd(a.targetUsd)}</span><span className={'rounded px-2 py-1 text-[10px] font-bold '+(a.triggered?'bg-[#00C087]/10 text-[#008267] dark:text-[#00E699]':'bg-[#2962FF]/10 text-[#2962FF]')}>{a.triggered?'Tetiklendi':'İzleniyor'}</span></span><span className="flex flex-wrap items-center gap-2 text-xs"><span className="font-mono text-[var(--card-muted)]">Güncel: {formatUsd(getTicker(a.symbol)?.price)}</span>{a.triggered&&<button type="button" onClick={()=>update(prev=>({...prev,alarms:prev.alarms.map(x=>x.id===a.id?{...x,triggered:false,triggeredAt:undefined}:x)}))}><RotateCcw className="h-3 w-3"/>Yeniden kur</button>}<button type="button" aria-label={a.symbol+' alarmını sil'} onClick={()=>update(prev=>({...prev,alarms:prev.alarms.filter(x=>x.id!==a.id)}))}><Trash2 className="h-3.5 w-3.5"/></button></span></li>)}</ul>:<div className="tool-empty">Henüz alarm yok. Varlığı arayın, hedef fiyatı ve koşulu belirleyin.</div>}
   <p className="text-xs leading-relaxed text-[var(--card-muted)]">Alarmlar bu sekme açıkken çalışır; hedefe ulaşınca bir kez tetiklenir. Ses için her yeni sayfa oturumunda Sesi etkinleştir düğmesine basın. Sessiz cihaz veya askıya alınan tarayıcı sesi engelleyebilir. Ekran içi uyarı için bildirim izni gerekmez.{permission==='denied'?' Tarayıcı bildirim izni kapalı.':permission==='unsupported'?' Bu tarayıcı masaüstü bildirimini desteklemiyor.':''}</p>
  </section>
  <section className="space-y-4" aria-labelledby="portfolio-title"><h2 id="portfolio-title" className="text-xl font-black flex gap-2 items-center"><Wallet className="h-5 w-5 text-[#00C087]"/>Portföy Takibi</h2><div className="grid sm:grid-cols-3 gap-3">{[['Toplam değer',stats.value],['Toplam maliyet',store.holdings.length?stats.totalCost:null],['Kâr / zarar',stats.pnl]].map(([label,value])=><div className="cockpit-card p-4" key={String(label)}><p className="text-xs text-[var(--card-muted)]">{label}</p><strong className="block mt-2 text-xl font-black font-mono">{formatLargeUsd(value as number|null)}</strong>{label==='Kâr / zarar'&&stats.pnl!==null&&stats.totalCost>0&&<span className="text-xs text-[var(--card-muted)]">{formatPercent(stats.pnl/stats.totalCost*100)}</span>}{label==='Toplam değer'&&stats.value!==null&&usdtTry!==null&&<span className="text-xs text-[var(--card-muted)]">{formatTry(stats.value*usdtTry)}</span>}</div>)}</div>
   <div className="panel-card tool-surface p-4 sm:p-6 space-y-5"><h3 className="font-bold">{editing?'Pozisyonu düzenle':'Pozisyon ekle'}</h3><div className="grid sm:grid-cols-2 xl:grid-cols-[1.3fr_1fr_1fr_auto] items-end gap-4"><CoinSearch value={holdingSlug} onChange={setHoldingSlug} label="Portföy varlığı"/><label>Miktar<input value={amount} onChange={e=>setAmount(e.target.value)} inputMode="decimal" placeholder="Örn. 0,25"/></label><label>Ortalama maliyet (USD)<input value={cost} onChange={e=>setCost(e.target.value)} inputMode="decimal" placeholder="Örn. 65000"/></label><button type="button" className="tool-button-primary" onClick={addHolding}><Plus className="h-4 w-4"/>{editing?'Değişiklikleri kaydet':'Pozisyon ekle'}</button></div>{editing&&<button type="button" onClick={()=>{setEditing(null);setAmount('');setCost('')}}>Düzenlemeyi iptal et</button>}
   {!stats.rows.length?<div className="tool-empty">Henüz pozisyon yok. Manuel miktar ve ortalama maliyet girerek takip edebilirsiniz.</div>:<div className="overflow-x-auto"><table className="w-full min-w-[650px] text-sm"><thead><tr>{['Varlık','Miktar','Ort. maliyet','Güncel fiyat','Değer','Kâr/zarar','İşlem'].map(s=><th scope="col" key={s}>{s}</th>)}</tr></thead><tbody>{stats.rows.map(h=><tr key={h.id} className="border-t border-[var(--border)]"><th scope="row"><span className="inline-flex items-center gap-2"><CoinIcon symbol={h.symbol} size={24}/>{h.symbol}</span></th><td>{h.amount.toLocaleString('tr-TR',{maximumFractionDigits:8})}</td><td>{formatLargeUsd(h.costUsd)}</td><td>{formatUsd(h.price)}</td><td>{formatLargeUsd(h.value)}</td><td className={h.pnl==null?'':h.pnl>=0?'text-[#008267] dark:text-[#00E699]':'text-[#FF3B56]'}>{formatLargeUsd(h.pnl)}</td><td><span className="inline-flex gap-1"><button type="button" aria-label={h.symbol+' pozisyonunu düzenle'} onClick={()=>{setEditing(h.id);setHoldingSlug(h.slug);setAmount(String(h.amount));setCost(String(h.costUsd))}}><Pencil className="h-3 w-3"/></button><button type="button" aria-label={h.symbol+' pozisyonunu sil'} onClick={()=>update(prev=>({...prev,holdings:prev.holdings.filter(x=>x.id!==h.id)}))}><Trash2 className="h-3 w-3"/></button></span></td></tr>)}</tbody></table></div>}</div>
  </section>
  <section className="panel-card p-4 space-y-3"><h2 className="font-bold text-sm">Cihazınızdaki veriler ve yedekler</h2><p className="text-xs text-[var(--card-muted)]">Portföy ve alarmlar yalnızca bu tarayıcıda saklanır. Cüzdan bağlantısı veya hesap gerekmez.</p><div className="flex flex-wrap gap-2"><button type="button" className="tool-button" onClick={()=>downloadFile('kriptonik-portfoy.json',JSON.stringify({version:1,...store},null,2),'application/json')}><Download className="h-4 w-4"/>JSON yedeği indir</button><button type="button" className="tool-button" onClick={()=>downloadCsv('kriptonik-portfoy.csv',[['Varlık','Miktar','Ortalama maliyet USD'],...store.holdings.map(h=>[h.symbol,h.amount,h.costUsd])])}>CSV indir</button><label className="tool-button"><Upload className="h-4 w-4"/>Yedekten ekle<input type="file" accept="application/json,.json" className="sr-only" onChange={e=>{if(e.target.files?.[0])void importBackup(e.target.files[0]);e.target.value=''}}/></label></div></section>
 </div>;
}
