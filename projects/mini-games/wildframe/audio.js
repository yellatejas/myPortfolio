/* Wildframe: Nature Quest — original "Quiet Horizons" soundtrack and synthesized camera cues.
   No samples, external requests, libraries, or recordings. */
(function(root,factory){
'use strict';
const api=factory();
if(typeof module==='object'&&module.exports)module.exports=api;else root.WildframeAudio=api;
})(typeof globalThis==='object'?globalThis:this,function(){
'use strict';
const STORE='wildframe.audio.v1',RATE=22050,BEAT=.75,BARS=12,LENGTH=RATE*BEAT*4*BARS,TAU=Math.PI*2;
const freq=n=>440*Math.pow(2,(n-69)/12);
function preferences(raw){
 try{if(typeof raw!=='string'||raw.length>1000)throw Error();const p=JSON.parse(raw);if(p&&p.v===1&&typeof p.music==='boolean'&&typeof p.effects==='boolean')return {v:1,music:p.music,effects:p.effects,silentPlayback:p.silentPlayback===true};}catch{}
 return {v:1,music:true,effects:true,silentPlayback:false};
}
// Quiet Horizons: original 36-second 80 BPM ambient field-adventure loop.
function* renderTrackSteps(){
 const left=new Float32Array(LENGTH),right=new Float32Array(LENGTH);
 let seed=0x71ce29ad;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return (seed>>>0)/2147483648-1;};
 function mix(time,duration,pan,volume,wave){
  const n=Math.round(duration*RATE),start=Math.round(time*RATE),l=volume*Math.sqrt((1-pan)/2),r=volume*Math.sqrt((1+pan)/2);
  for(let j=0;j<n;j++){const i=(start+j+LENGTH)%LENGTH,v=wave(j/RATE,duration);left[i]+=v*l;right[i]+=v*r;}
 }
 function tone(n,time,duration,pan,amp,voice){
  const w=TAU*freq(n);
  mix(time,duration,pan,amp,(t,d)=>{
   const x=w*t,fade=Math.min(1,t/.018,Math.max(0,(d-t)/.14)),slow=Math.max(0,Math.min(1,t/.47,(d-t)/.66));
   if(voice==='pad')return slow*(.62*Math.sin(x)+.21*Math.sin(x*.997+.7)+.14*Math.sin(x*1.004)+.08*Math.sin(x*2));
   if(voice==='bass')return slow*(.84*Math.sin(x)+.12*Math.sin(x*2));
   if(voice==='flute')return Math.min(1,t/.11,(d-t)/.16)*(.83*Math.sin(x+.04*Math.sin(t*24))+.12*Math.sin(x*2)+.035*Math.sin(x*3));
   return fade*Math.exp(-t*3.7)*(.69*Math.sin(x)+.21*Math.sin(x*2)*Math.exp(-t*1.4)+.08*Math.sin(x*3.01)*Math.exp(-t*3));
  });
 }
 const chords=[[43,55,59,62,66],[47,54,59,62,66],[40,55,60,64,67],[45,57,60,64,67],
 [43,55,59,62,69],[48,55,60,64,67],[45,57,60,64,69],[38,54,57,62,66],
 [40,55,59,64,67],[48,55,60,64,71],[45,57,62,64,69],[38,54,57,62,69]];
 const melody=[[[.5,74],[2.2,76]],[[1,78],[2.75,74]],[[.25,72],[2.5,76]],[[1.25,81],[3,76]],
 [[.5,79],[2.7,74]],[[1,76],[2.8,72]],[[0,76],[1.5,81],[3,79]],[[1,78],[2.9,74]],
 [[.25,71],[2.25,76]],[[.75,79],[2.5,76]],[[.75,74],[2.8,81]],[[1,78],[3,74]]];
 for(let bar=0;bar<BARS;bar++){
  const time=bar*BEAT*4,[bass,...chord]=chords[bar];
  chord.forEach((n,i)=>tone(n,time-.25,3.48,(i-1.5)*.27,.026,'pad'));
  tone(bass,time,2.94,0,.075,'bass');tone(bass+12,time+BEAT*2,1.38,-.2,.026,'bass');
  const order=bar%2?[1,0,3,2,1,2]:[0,2,1,3,2,0],beat=[0,.75,1.5,2.25,3,3.5];
  order.forEach((k,j)=>{tone(chord[k]+12,time+beat[j]*BEAT,.88,j%2?.43:-.43,.048,'pluck');tone(chord[k]+12,time+beat[j]*BEAT+.32,.75,j%2?-.7:.7,.012,'pluck');});
  melody[bar].forEach(([b,n])=>tone(n,time+b*BEAT,.88,.13,.032,'flute'));
  let last=0;for(const b of [0,2.5])mix(time+b*BEAT,.24,-.25,.012,(t,d)=>{const q=rnd(),hi=q-last;last=q;return Math.max(0,Math.min(1,t/.01,(d-t)/.07))*Math.exp(-t*12)*hi;});
  yield;
 }
 let peak=0;for(let i=0;i<LENGTH;i++)peak=Math.max(peak,Math.abs(left[i]),Math.abs(right[i]));
 const scale=.72/Math.max(.01,peak);for(let i=0;i<LENGTH;i++){left[i]*=scale;right[i]*=scale;}
 return {rate:RATE,left,right};
}
function renderTrack(){const job=renderTrackSteps();let part=job.next();while(!part.done)part=job.next();return part.value;}
const cues={
 launch:[[392,587,.18,.09,'sine'],[587,784,.20,.08,'triangle',.12]],
 focus:[[610,790,.10,.055,'sine']],
 shutter:[[175,75,.07,.14,'triangle'],[900,420,.045,.10,'square',.045]],
 miss:[[330,240,.16,.055,'sine']],
 discovery:[[440,660,.15,.1,'triangle'],[660,880,.22,.08,'sine',.11]],
 perfect:[[523,784,.12,.08,'sine'],[784,1046,.19,.09,'triangle',.09]],
 rare:[[440,660,.16,.08,'sine'],[660,880,.13,.11,'sine',.12],[880,1320,.24,.07,'triangle',.23]],
 success:[[392,392,.14,.09,'triangle'],[523,523,.18,.09,'sine',.12],[659,659,.20,.08,'sine',.25],[784,784,.30,.09,'triangle',.38]],
 failure:[[330,294,.20,.07,'sine'],[294,220,.23,.06,'triangle',.19]]
};
function create(host,changed=()=>{}){
 let prefs=preferences(null),ctx=null,limiter=null,musicBus=null,fxBus=null,buffer=null,trackData=null,source=null,sourceGain=null,started=0,offset=0,playing=false,unavailable=false,preparing=false,blocked=false,sessionSet=false;
 let voices=0;const lastCue=new Map();
 try{prefs=preferences(host.localStorage.getItem(STORE));}catch{}
 const silentSupported=!!(host.navigator?.audioSession&&'type' in host.navigator.audioSession);
 const snapshot=()=>({...prefs,unavailable,blocked,silentSupported});
 const notify=()=>changed(snapshot());
 function setBlocked(value){if(blocked!==value){blocked=value;notify();}}
 // Respect the device's Silent Mode as normal. Playback routing that can
 // override it is available only through an intentional opt-in in Help.
 function applySession(on){
  if(!silentSupported)return;
  try{if(on&&prefs.silentPlayback&&(prefs.music||prefs.effects)){host.navigator.audioSession.type='playback';sessionSet=true;}
   else if(sessionSet){host.navigator.audioSession.type='auto';sessionSet=false;}}
  catch{/* Older or restricted browsers keep their normal audio routing. */}
 }
 function store(){try{host.localStorage.setItem(STORE,JSON.stringify(prefs));}catch{}notify();}
 function gain(bus,value){if(!bus||!ctx)return;const t=ctx.currentTime;bus.gain.cancelScheduledValues(t);bus.gain.setTargetAtTime(value,t,.018);}
 function stopSong(reset=false){
  if(source){
   offset=buffer?(offset+Math.max(0,ctx.currentTime-started))%buffer.duration:0;
   const old=source,env=sourceGain,t=ctx.currentTime;source=null;sourceGain=null;
   try{env.gain.setTargetAtTime(.0001,t,.009);old.stop(t+.035);}catch{old.disconnect();env.disconnect();}
  }
  if(reset)offset=0;
 }
 function prepare(){
  if(preparing||buffer)return;if(trackData&&ctx){try{buffer=ctx.createBuffer(2,trackData.left.length,trackData.rate);buffer.getChannelData(0).set(trackData.left);buffer.getChannelData(1).set(trackData.right);trackData=null;startSong();return;}catch{trackData=null;}}preparing=true;
  const job=renderTrackSteps();
  function step(){
   try{
    const part=job.next();
    if(!part.done){host.setTimeout(step,0);return;}
    const song=part.value;if(!ctx){trackData=song;preparing=false;return;}buffer=ctx.createBuffer(2,song.left.length,song.rate);buffer.getChannelData(0).set(song.left);buffer.getChannelData(1).set(song.right);preparing=false;startSong();
   }catch{preparing=false;unavailable=true;notify();}
  }
  host.setTimeout(step,0);
 }
 function startSong(){
  if(!playing||!prefs.music||source||!ctx||ctx.state!=='running'||host.document.hidden)return;
  try{
   if(!buffer){prepare();return;}
   const node=ctx.createBufferSource(),env=ctx.createGain(),t=ctx.currentTime;
   node.buffer=buffer;node.loop=true;env.gain.value=.0001;env.gain.setTargetAtTime(1,t,.017);node.connect(env);env.connect(musicBus);
   node.onended=()=>{node.disconnect();env.disconnect();};
   source=node;sourceGain=env;started=t;node.start(0,offset%buffer.duration);
  }catch{unavailable=true;stopSong();notify();}
 }
 function discard(){
  const old=ctx;stopSong();
  if(limiter)try{limiter.disconnect();}catch{}
  ctx=null;limiter=null;musicBus=null;fxBus=null;voices=0;lastCue.clear();
  if(old)try{Promise.resolve(old.close()).catch(()=>{});}catch{}
 }
 function unlock(){
  if(unavailable||(!prefs.music&&!prefs.effects))return;
  const C=host.AudioContext||host.webkitAudioContext;if(!C){unavailable=true;notify();return;}
  applySession(playing);
  try{
   // Mobile Safari may leave an interrupted Web Audio context after a call or
   // after switching apps. A new context is created only inside a user gesture.
   if(ctx&&(ctx.state==='interrupted'||ctx.state==='closed'))discard();
   if(!ctx){ctx=new C();const current=ctx;
    limiter=ctx.createDynamicsCompressor();limiter.threshold.value=-14;limiter.knee.value=12;limiter.ratio.value=4;limiter.attack.value=.004;limiter.release.value=.18;limiter.connect(ctx.destination);
    musicBus=ctx.createGain();fxBus=ctx.createGain();musicBus.gain.value=prefs.music ? .37 : 0;fxBus.gain.value=prefs.effects ? .65 : 0;musicBus.connect(limiter);fxBus.connect(limiter);
    current.addEventListener?.('statechange',()=>{if(ctx!==current)return;if(current.state==='running'){setBlocked(false);startSong();}else if(playing)setBlocked(true);});
   }
   const current=ctx;
   if(ctx.state==='running'){setBlocked(false);startSong();}
   else {
    setBlocked(playing);
    Promise.resolve(ctx.resume()).then(()=>{if(ctx===current){setBlocked(current.state!=='running'&&playing);startSong();}}).catch(()=>{if(ctx===current)setBlocked(playing);});
   }
  }catch{if(!ctx)applySession(false);setBlocked(playing);}
 }
 function begin(reset=false){if(reset)stopSong(true);playing=true;unlock();gain(fxBus,prefs.effects ? .65 : 0);startSong();}
 function pause(){playing=false;stopSong();gain(fxBus,0);setBlocked(false);applySession(false);}
 function resume(){playing=true;gain(fxBus,prefs.effects ? .65 : 0);unlock();startSong();}
 function finish(){playing=false;stopSong(true);setBlocked(false);if(sessionSet&&host.setTimeout)host.setTimeout(()=>{if(!playing)applySession(false);},850);else applySession(false);}
 function retry(){if(!prefs.music&&!prefs.effects)return;unavailable=false;discard();unlock();startSong();}
 function toggle(which){
  if(!['music','effects','silentPlayback'].includes(which))return;
  if(which==='silentPlayback'&&!silentSupported)return;
  prefs={...prefs,[which]:!prefs[which]};store();applySession(playing);
  if(which==='silentPlayback')return;
  if(which==='music'){gain(musicBus,prefs.music ? .37 : 0);if(prefs.music){unlock();startSong();}else stopSong();}
  else {gain(fxBus,prefs.effects ? .65 : 0);if(prefs.effects)unlock();}
  if(!prefs.music&&!prefs.effects)setBlocked(false);
 }
 function play(event){
  if(!prefs.effects||!ctx||ctx.state!=='running'||host.document.hidden)return;
  const type=typeof event==='string'?event:event.type,parts=cues[type];if(!parts)return;
  const now=ctx.currentTime,limit=type==='break'?.045:type==='wall'?.13:.09;
  if(lastCue.has(type)&&now-lastCue.get(type)<limit)return;lastCue.set(type,now);
  for(const [a,b,d,amp,shape,delay=0] of parts){if(voices>=20)break;
   try{const owner=ctx,t=now+delay,osc=ctx.createOscillator(),env=ctx.createGain();osc.type=shape;
   osc.frequency.setValueAtTime(a,t);osc.frequency.exponentialRampToValueAtTime(b,t+d);
   env.gain.setValueAtTime(.0001,t);env.gain.exponentialRampToValueAtTime(amp,t+.009);env.gain.exponentialRampToValueAtTime(.0001,t+d);
   osc.connect(env);env.connect(fxBus);voices++;osc.onended=()=>{if(ctx===owner)voices=Math.max(0,voices-1);osc.disconnect();env.disconnect();};osc.start(t);osc.stop(t+d+.015);
   }catch{break;}
  }
 }
 host.addEventListener('pagehide',()=>{pause();});
 notify();return {begin,pause,resume,finish,toggle,retry,play,snapshot};
}
return {STORE,RATE,LENGTH,preferences,renderTrack,create};
});
