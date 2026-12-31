/* Weightshift: Kinetic Gallery — original "Clockwork Gallery" score and sculpture cues.
   No samples, external requests, libraries, or recordings. */
(function(root,factory){
'use strict';
const api=factory();
if(typeof module==='object'&&module.exports)module.exports=api;else root.WeightshiftAudio=api;
})(typeof globalThis==='object'?globalThis:this,function(){
'use strict';
const STORE='weightshift.audio.v1',RATE=22050,BEAT=.60,BARS=20,LENGTH=RATE*BEAT*3*BARS,TAU=Math.PI*2;
const freq=n=>440*Math.pow(2,(n-69)/12);
function preferences(raw){
 try{if(typeof raw!=='string'||raw.length>1000)throw Error();const p=JSON.parse(raw);if(p&&p.v===1&&typeof p.music==='boolean'&&typeof p.effects==='boolean')return {v:1,music:p.music,effects:p.effects,silentPlayback:p.silentPlayback===true};}catch{}
 return {v:1,music:true,effects:true,silentPlayback:false};
}
// Clockwork Gallery: original 36-second, 100 BPM 3/4 chamber-electronic gallery loop.
// Glass keys, short wooden percussion, soft sustained tone and asymmetric melodic figures.
// All audio synthesized locally without recordings or melodic source references.
function* renderTrackSteps(){
 const left=new Float32Array(LENGTH),right=new Float32Array(LENGTH);
 let seed=0x64801c17;const noise=()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return(seed>>>0)/2147483648-1;};
 function mix(time,duration,pan,volume,wave){
  const n=Math.round(duration*RATE),start=Math.round(time*RATE),l=volume*Math.sqrt((1-pan)/2),r=volume*Math.sqrt((1+pan)/2);
  for(let j=0;j<n;j++){const i=(start+j+LENGTH)%LENGTH,v=wave(j/RATE,duration);left[i]+=v*l;right[i]+=v*r;}
 }
 function tone(n,time,duration,pan,amp,voice){
  const w=TAU*freq(n);mix(time,duration,pan,amp,(t,d)=>{
   const edge=Math.max(0,Math.min(1,t/.018,(d-t)/.085)),x=w*t;
   if(voice==='pad')return Math.max(0,Math.min(1,t/.24,(d-t)/.31))*(.70*Math.sin(x)+.18*Math.sin(x*1.003+.7)+.08*Math.sin(x*2));
   if(voice==='bass')return edge*Math.exp(-t*1.7)*(.84*Math.sin(x)+.12*Math.sin(x*2));
   if(voice==='glass')return edge*Math.exp(-t*4.7)*(.73*Math.sin(x+.23*Math.sin(x*2.01)*Math.exp(-t*9))+.18*Math.sin(x*2.01)+.07*Math.sin(x*3.03));
   return edge*Math.exp(-t*5.8)*(.8*Math.sin(x)+.13*Math.sin(x*2.04)*Math.exp(-t*5)+.05*Math.sin(x*3.9)*Math.exp(-t*8));
  });
 }
 // Purpose-written material; each measure uses its own voicing and syncopation.
 const C=[[41,53,57,60,67],[46,53,58,62,65],[43,55,58,62,67],[48,55,60,64,67],[38,53,57,62,65],
 [45,52,57,60,64],[46,53,58,62,69],[43,55,59,62,65],[41,53,57,60,69],[48,55,59,64,67],
 [46,53,58,62,65],[50,57,62,65,69],[43,55,58,62,67],[45,52,57,60,67],[48,55,60,64,69],
 [41,53,57,60,64],[46,53,57,62,65],[43,55,59,62,69],[48,55,60,64,67],[41,53,57,60,67]];
 const M=[[[.25,72],[1.75,77]],[[.5,74],[2,70]],[[0,79],[1.5,74]],[[.75,76],[2.25,79]],[[.5,77],[1.75,81]],
 [[.25,76],[2,72]],[[0,82],[1.25,77],[2.5,74]],[[.5,79],[2,71]],[[0,77],[1.75,84]],[[.75,79],[2.25,76]],
 [[.25,74],[1.5,77]],[[0,81],[2,77]],[[.5,79],[1.75,82]],[[.25,76],[2.5,81]],[[0,84],[1.5,79]],
 [[.75,77],[2.25,72]],[[0,74],[1.75,77]],[[.5,79],[2,74]],[[.25,76],[1.5,79]],[[0,77],[2.25,72]]];
 for(let bar=0;bar<BARS;bar++){
  const t=bar*BEAT*3,[bass,...chord]=C[bar];chord.forEach((n,j)=>tone(n,t-.12,2.00,(j-1.5)*.27,.018,'pad'));tone(bass,t,1.22,0,.072,'bass');
  const order=bar%3===0?[0,2,1,3,2]:bar%3===1?[1,3,0,2,3]:[2,0,3,1,0],beats=[0,.5,1.25,1.75,2.5];
  order.forEach((v,j)=>{tone(chord[v]+12,t+beats[j]*BEAT,.58,j%2?.36:-.38,.040,'wood');if(j%2===0)tone(chord[v]+12,t+beats[j]*BEAT+.23,.36,.61,.008,'glass');});
  M[bar].forEach(([b,n])=>tone(n,t+b*BEAT,.68,-.08,.037,'glass'));
  for(const b of [0,1.5,2.5]){let previous=0;mix(t+b*BEAT,.13,b===0?-.15:.27,b===0?.023:.013,(x,d)=>{const v=noise(),hi=v-previous;previous=v;return Math.max(0,Math.min(1,x/.007,(d-x)/.035))*Math.exp(-x*29)*(.66*hi+.22*Math.sin(TAU*165*x));});}yield;
 }
 let peak=0;for(let i=0;i<LENGTH;i++)peak=Math.max(peak,Math.abs(left[i]),Math.abs(right[i]));
 const sc=.72/Math.max(.01,peak);for(let i=0;i<LENGTH;i++){left[i]*=sc;right[i]*=sc;}return {rate:RATE,left,right};
}
function renderTrack(){const job=renderTrackSteps();let part=job.next();while(!part.done)part=job.next();return part.value;}
const cues={
 launch:[[392,587,.18,.07,'sine'],[587,784,.22,.07,'triangle',.12]],
 move:[[330,495,.085,.085,'triangle']],
 place:[[420,345,.10,.08,'sine'],[730,650,.09,.05,'triangle',.05]],
 invalid:[[220,165,.13,.065,'sine']],
 settle:[[523,659,.12,.07,'sine'],[659,784,.13,.08,'triangle',.10]],
 balance:[[392,392,.14,.09,'triangle'],[523,523,.20,.08,'sine',.11],[659,659,.22,.08,'sine',.23],[784,784,.32,.10,'triangle',.35]],
 success:[[440,440,.14,.09,'sine'],[659,659,.20,.08,'triangle',.10],[880,880,.22,.08,'sine',.23],[1046,1046,.35,.09,'triangle',.36]]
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
