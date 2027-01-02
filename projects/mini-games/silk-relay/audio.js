/* Silk Relay: Rooftop Rush — original "Lantern Drift" score and flight cues.
   No samples, external requests, libraries, or recordings. */
(function(root,factory){
'use strict';
const api=factory();
if(typeof module==='object'&&module.exports)module.exports=api;else root.SilkAudio=api;
})(typeof globalThis==='object'?globalThis:this,function(){
'use strict';
const STORE='silk.audio.v1',RATE=22050,BEAT=.50,BARS=16,LENGTH=RATE*BEAT*4*BARS,TAU=Math.PI*2;
const freq=n=>440*Math.pow(2,(n-69)/12);
function preferences(raw){
 try{if(typeof raw!=='string'||raw.length>1000)throw Error();const p=JSON.parse(raw);if(p&&p.v===1&&typeof p.music==='boolean'&&typeof p.effects==='boolean')return {v:1,music:p.music,effects:p.effects,silentPlayback:p.silentPlayback===true};}catch{}
 return {v:1,music:true,effects:true,silentPlayback:false};
}
// Lantern Drift: original 32-second, 120 BPM 4/4 festival-electronic loop.
// Plucked silk bells, round bass, airy pads, syncopated wood and drum accents.
function* renderTrackSteps(){
 const left=new Float32Array(LENGTH),right=new Float32Array(LENGTH);
 let seed=0x52a1ec4d;const noise=()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return(seed>>>0)/2147483648-1;};
 function mix(time,duration,pan,volume,wave){
  const n=Math.round(duration*RATE),start=Math.round(time*RATE),l=volume*Math.sqrt((1-pan)/2),r=volume*Math.sqrt((1+pan)/2);
  for(let j=0;j<n;j++){const i=(start+j+LENGTH)%LENGTH,v=wave(j/RATE,duration);left[i]+=v*l;right[i]+=v*r;}
 }
 function tone(n,time,duration,pan,amp,voice){
  const w=TAU*freq(n);mix(time,duration,pan,amp,(t,d)=>{
   const edge=Math.max(0,Math.min(1,t/.012,(d-t)/.075)),x=w*t;
   if(voice==='pad')return Math.max(0,Math.min(1,t/.19,(d-t)/.25))*(.64*Math.sin(x)+.2*Math.sin(x*1.005+.8)+.12*Math.sin(x*2));
   if(voice==='bass')return edge*Math.exp(-t*2.2)*(.87*Math.sin(x)+.1*Math.sin(x*2));
   return edge*Math.exp(-t*5.0)*(.68*Math.sin(x+.35*Math.sin(x*2.02)*Math.exp(-t*7))+.21*Math.sin(x*2.01)*Math.exp(-t*4)+.07*Math.sin(x*3.04)*Math.exp(-t*7));
  });
 }
 const C=[[50,57,62,65,69],[46,53,60,65,69],[48,55,60,64,67],[45,57,60,64,71],[50,57,62,65,72],[53,60,65,69,74],[43,55,62,65,69],[45,57,61,64,69],[46,53,60,65,69],[48,55,60,64,70],[50,57,62,65,69],[53,60,65,69,72],[43,55,62,65,70],[46,53,58,65,69],[45,57,61,64,72],[50,57,62,65,69]];
 const M=[[[.5,74],[1.25,77],[3,81]],[[.25,72],[2,77],[3.5,69]],[[.75,76],[2.25,79],[3.5,76]],[[0,73],[1.75,76],[3,69]],[[.5,74],[1.5,81],[2.75,84]],[[.25,77],[2,79],[3.25,72]],[[.5,74],[1.5,77],[3,79]],[[0,76],[2.5,73],[3.25,69]],[[1,77],[2,81],[3.5,82]],[[.5,79],[1.75,76],[3,72]],[[.25,74],[1.25,81],[3.25,77]],[[.5,84],[2,81],[3.5,79]],[[1,77],[2.25,82],[3.5,74]],[[0,77],[1.5,72],[3,69]],[[.5,73],[2,76],[3.5,81]],[[0,74],[1.25,77],[2.75,69]]];
 for(let bar=0;bar<BARS;bar++){
  const t=bar*BEAT*4,[bass,...chord]=C[bar];chord.forEach((n,j)=>tone(n,t-.08,2.14,(j-1.5)*.29,.014,'pad'));
  for(const b of [0,1.5,2,3.5])tone(b===3.5?bass+12:bass,t+b*BEAT,.34,0,.060,'bass');
  const order=bar%2?[1,3,2,0,2,3]:[0,2,1,3,2,1],beats=[0,.75,1.5,2.25,3,3.5];
  order.forEach((v,j)=>tone(chord[v]+12,t+beats[j]*BEAT,.40,j%2?.45:-.4,.027,'pluck'));
  M[bar].forEach(([b,n])=>{tone(n,t+b*BEAT,.53,-.12,.044,'pluck');tone(n,t+b*BEAT+.17,.29,.58,.007,'pluck');});
  for(const b of [0,2])mix(t+b*BEAT,.20,0,.095,(x,d)=>Math.sin(TAU*(75*x-40*x*x))*Math.exp(-x*24)*Math.min(1,x/.004));
  for(const b of [.5,1,1.5,2.5,3,3.5]){let old=0;mix(t+b*BEAT,.08,b%1?.45:-.30,.019,(x,d)=>{const v=noise(),hi=v-old;old=v;return Math.min(1,x/.004)*Math.exp(-x*48)*hi;});}yield;
 }
 let peak=0;for(let i=0;i<LENGTH;i++)peak=Math.max(peak,Math.abs(left[i]),Math.abs(right[i]));
 const sc=.72/Math.max(.01,peak);for(let i=0;i<LENGTH;i++){left[i]*=sc;right[i]*=sc;}return {rate:RATE,left,right};
}
function renderTrack(){const job=renderTrackSteps();let part=job.next();while(!part.done)part=job.next();return part.value;}
const cues={
 launch:[[440,880,.18,.065,'sine'],[660,1046,.23,.07,'triangle',.08]],
 catch:[[440,587,.15,.07,'triangle'],[660,784,.19,.07,'sine',.09]],
 perfect:[[587,784,.16,.07,'sine'],[784,1046,.21,.08,'triangle',.09],[1175,1318,.26,.04,'sine',.21]],
 miss:[[246,148,.19,.07,'triangle']],
 landing:[[660,523,.09,.04,'sine'],[784,659,.11,.04,'triangle',.05]],
 success:[[392,392,.15,.08,'sine'],[587,587,.20,.08,'triangle',.09],[784,784,.23,.08,'sine',.21],[1175,1175,.38,.075,'triangle',.34]]
};
function create(host,changed=()=>{}){
 let prefs=preferences(null),ctx=null,limiter=null,musicBus=null,fxBus=null,buffer=null,source=null,sourceGain=null,started=0,offset=0,playing=false,unavailable=false,preparing=false,blocked=false,sessionSet=false;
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
  if(preparing||buffer||!ctx)return;
  if(typeof host.SilkTrack!=='string'&&host.document.readyState!=='complete'){host.addEventListener('load',startSong,{once:true});return;}
  preparing=true;const owner=ctx;
  // The original procedural score is rendered at build time and bundled as
  // a compact local MP3 byte string. Decode its bytes asynchronously rather
  // than synthesizing 32 seconds of music on the first gameplay frames.
  try{
   const data=host.SilkTrack;if(typeof data!=='string'||data.length>1600000)throw Error('Missing bundled score');
   const binary=host.atob(data),bytes=new Uint8Array(binary.length);
   for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);
   owner.decodeAudioData(bytes.buffer,part=>{
    if(ctx!==owner)return;
    buffer=part;preparing=false;startSong();
   },()=>{if(ctx===owner){preparing=false;unavailable=true;notify();}});
  }catch{preparing=false;unavailable=true;notify();}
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
  ctx=null;preparing=false;limiter=null;musicBus=null;fxBus=null;voices=0;lastCue.clear();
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
    musicBus=ctx.createGain();fxBus=ctx.createGain();musicBus.gain.value=prefs.music ? .34 : 0;fxBus.gain.value=prefs.effects ? .65 : 0;musicBus.connect(limiter);fxBus.connect(limiter);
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
  if(which==='music'){gain(musicBus,prefs.music ? .34 : 0);if(prefs.music){unlock();startSong();}else stopSong();}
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
