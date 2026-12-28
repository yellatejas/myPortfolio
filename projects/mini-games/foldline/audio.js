/* Foldline — original "Paper Constellations" soundtrack and synthesized game cues.
   No samples, external requests, libraries, or recordings. */
(function(root,factory){
'use strict';
const api=factory();
if(typeof module==='object'&&module.exports)module.exports=api;else root.FoldlineAudio=api;
})(typeof globalThis==='object'?globalThis:this,function(){
'use strict';
const STORE='foldline.audio.v1',RATE=22050,BEAT=.75,BARS=8,LENGTH=RATE*BEAT*4*BARS,TAU=Math.PI*2;
const freq=n=>440*Math.pow(2,(n-69)/12);
function preferences(raw){
 try{const p=JSON.parse(raw);if(p&&p.v===1&&typeof p.music==='boolean'&&typeof p.effects==='boolean')return {v:1,music:p.music,effects:p.effects,silentPlayback:p.silentPlayback===true};}catch{}
 return {v:1,music:true,effects:true,silentPlayback:false};
}
// Paper Constellations: an original 24-second, 80 BPM puzzle loop.
// Felt-like mallets, airy major-seventh pads, delicate bass and quiet ticks;
// composed for deliberate spatial thinking, with no samples or recordings.
function* renderTrackSteps(){
 const left=new Float32Array(LENGTH),right=new Float32Array(LENGTH);
 let seed=0x7ccb32f5;
 const noise=()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return (seed>>>0)/2147483648-1;};
 function mix(time,duration,pan,volume,wave){
  const n=Math.round(duration*RATE),start=Math.round(time*RATE),l=volume*Math.sqrt((1-pan)/2),r=volume*Math.sqrt((1+pan)/2);
  for(let j=0;j<n;j++){const i=(start+j+LENGTH)%LENGTH,v=wave(j/RATE,duration,j);left[i]+=v*l;right[i]+=v*r;}
 }
 function note(n,time,duration,pan,amp,voice){
  const w=TAU*freq(n);
  mix(time,duration,pan,amp,(t,d)=>{
   const x=w*t,edge=Math.min(1,t/.013,Math.max(0,(d-t)/.065));
   if(voice==='bass')return edge*Math.exp(-t*2.4)*(.74*Math.sin(x)+.18*Math.sin(x*2)+.06*Math.sin(x*3));
   if(voice==='pad')return Math.max(0,Math.min(1,t/.3,(d-t)/.36))*(.62*Math.sin(x)+.18*Math.sin(x*.998+.8)+.12*Math.sin(x*1.006+.4)+.08*Math.sin(x*2));
   if(voice==='lead')return edge*Math.exp(-t*2.6)*(.7*Math.sin(x+.23*Math.sin(x*2)*Math.exp(-t*5))+.17*Math.sin(x*2)+.06*Math.sin(x*3));
   return edge*Math.exp(-t*6.8)*(.7*Math.sin(x+.42*Math.sin(x*2.01)*Math.exp(-t*15))+.18*Math.sin(x*2.01)+.09*Math.sin(x*3.03));
  });
 }
 const chords=[
 [36,55,59,62,64],[33,57,60,64,67],[41,53,57,60,64],[43,55,59,62,69],
 [38,53,57,60,64],[40,55,59,62,67],[41,53,57,60,65],[43,55,59,62,67]
 ];
 const leads=[
 [[.5,74],[2,79]],[[.75,76],[2.5,72]],[[.25,77],[2.25,69]],[[1,74],[3,71]],
 [[.5,72],[1.75,77],[3,81]],[[.25,79],[2,76]],[[.75,72],[2.5,69]],[[.25,71],[2,74]]
 ];
 for(let bar=0;bar<BARS;bar++){
  const t=bar*4*BEAT,[bass,...chord]=chords[bar];
  chord.forEach((n,j)=>note(n,t-.09,3.12,(j-1.5)*.4,.022,'pad'));
  [[0,bass],[1.5,bass+7],[2.5,bass+12]].forEach(([b,n],j)=>note(n,t+b*BEAT,.48,0,j===0?.074:.048,'bass'));
  const order=bar%3===0?[0,2,1,3,0,1,3,2]:bar%3===1?[1,3,2,0,1,2,3,0]:[2,0,3,1,2,3,0,1];
  order.forEach((k,j)=>{const n=chord[k]+12,time=t+j*BEAT/2;note(n,time,.47,j%2?.48:-.48,j%4===0?.057:.039,'pluck');note(n,time+.46875,.43,j%2?-.7:.7,.017,'pluck');});
  leads[bar].forEach(([b,n])=>{note(n,t+b*BEAT,.72,0,.047,'lead');note(n,t+b*BEAT+.46875,.62,.5,.014,'lead');});
  for(const b of [0,2])mix(t+b*BEAT,.14,0,.045,(x,d)=>Math.min(1,x/.004,(d-x)/.018)*Math.exp(-x*25)*Math.sin(TAU*72*x));
  for(const b of [.5,1.5,2.5,3.5])mix(t+b*BEAT,.055,.28,.014,(x,d)=>Math.min(1,x/.005,(d-x)/.01)*Math.exp(-x*57)*noise());
  yield;
 }
 let peak=0;for(let i=0;i<LENGTH;i++)peak=Math.max(peak,Math.abs(left[i]),Math.abs(right[i]));
 const scale=.78/Math.max(peak,.01);for(let i=0;i<LENGTH;i++){left[i]*=scale;right[i]*=scale;}
 return {rate:RATE,left,right};
}
function renderTrack(){const job=renderTrackSteps();let part=job.next();while(!part.done)part=job.next();return part.value;}
const cues={
 select:[[415,465,.07,.055,'sine']],fold:[[330,495,.15,.10,'sine'],[495,660,.14,.065,'triangle',.04]],
 blocked:[[195,155,.17,.12,'triangle']],seal:[[523,659,.14,.13,'sine'],[659,988,.22,.10,'sine',.10]],
 undo:[[495,330,.15,.095,'sine']],hint:[[540,810,.14,.09,'sine']],
 success:[[392,392,.16,.12,'sine'],[523,523,.18,.13,'triangle',.13],[659,659,.20,.12,'triangle',.27],[784,784,.38,.14,'sine',.43]],
 failure:[[330,262,.20,.10,'sine'],[262,196,.25,.12,'triangle',.18]]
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
  if(preparing||buffer)return;preparing=true;
  const job=renderTrackSteps();
  function step(){
   try{
    const part=job.next();
    if(!part.done){host.setTimeout(step,0);return;}
    const song=part.value;buffer=ctx.createBuffer(2,song.left.length,song.rate);buffer.getChannelData(0).set(song.left);buffer.getChannelData(1).set(song.right);preparing=false;startSong();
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
    musicBus=ctx.createGain();fxBus=ctx.createGain();musicBus.gain.value=prefs.music ? .44 : 0;fxBus.gain.value=prefs.effects ? .65 : 0;musicBus.connect(limiter);fxBus.connect(limiter);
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
  if(which==='music'){gain(musicBus,prefs.music ? .44 : 0);if(prefs.music){unlock();startSong();}else stopSong();}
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
