let context:AudioContext|null=null;
export async function enableAlarmAudio(){
 const Audio=window.AudioContext||(window as any).webkitAudioContext;
 if(!Audio)throw new Error('Bu tarayıcı sesli alarmı desteklemiyor.');
 if(!context||context.state==='closed')context=new Audio();
 if(context!.state==='suspended')await context!.resume();
 if(context!.state!=='running')throw new Error('Ses açılamadı. Ses düğmesine tekrar basın.');
 return true;
}
export async function playAlarmAudio():Promise<boolean>{
 if(!context||context.state!=='running')return false;
 const ctx=context,start=ctx.currentTime;
 return new Promise(resolve=>{
  for(let i=0;i<3;i++){
   const oscillator=ctx.createOscillator(),gain=ctx.createGain(),at=start+i*0.28;
   oscillator.type='sine';oscillator.frequency.setValueAtTime(i===1?1100:880,at);
   gain.gain.setValueAtTime(0,at);gain.gain.linearRampToValueAtTime(0.12,at+0.02);gain.gain.exponentialRampToValueAtTime(0.001,at+0.2);
   oscillator.connect(gain);gain.connect(ctx.destination);oscillator.start(at);oscillator.stop(at+0.22);
   oscillator.onended=()=>{oscillator.disconnect();gain.disconnect();if(i===2)resolve(true)};
  }
 });
}
