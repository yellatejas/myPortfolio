/* Prism Break — original "Crystal Current" soundtrack and synthesized game cues.
   No samples, external requests, libraries, or recordings. */
(function(root,factory){
'use strict';
const api=factory();
if(typeof module==='object'&&module.exports)module.exports=api;else root.PrismAudio=api;
})(typeof globalThis==='object'?globalThis:this,function(){
'use strict';
const STORE='prism-break.audio.v1',RATE=22050,BEAT=.5,BARS=16,LENGTH=RATE*BEAT*4*BARS,TAU=Math.PI*2;
const freq=n=>440*Math.pow(2,(n-69)/12);
function preferences(raw){
 try{const p=JSON.parse(raw);if(p&&p.v===1&&typeof p.music==='boolean'&&typeof p.effects==='boolean')return {v:1,music:p.music,effects:p.effects};}catch{}
 return {v:1,music:true,effects:true};
}
// An original 16-bar electro/chill arcade composition: warm bass, floating
// extended chords, crystalline stereo plucks, syncopated lead and soft drums.
// All notes and tails are rendered into one seamless, circular local buffer.
function* renderTrackSteps(){
 const left=new Float32Array(LENGTH),right=new Float32Array(LENGTH);
 let seed=0x2adfd9a7;
 const noise=()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return (seed>>>0)/2147483648-1;};
 function mix(time,duration,pan,volume,wave){
  const n=Math.round(duration*RATE),start=Math.round(time*RATE),l=volume*Math.sqrt((1-pan)/2),r=volume*Math.sqrt((1+pan)/2);
  for(let j=0;j<n;j++){const i=(start+j+LENGTH)%LENGTH,v=wave(j/RATE,duration,j);left[i]+=v*l;right[i]+=v*r;}
 }
 function note(n,time,duration,pan,amp,voice){
  const w=TAU*freq(n);
  mix(time,duration,pan,amp,(t,d)=>{
   const x=w*t,edge=Math.min(1,t/.009,Math.max(0,(d-t)/.045));
   if(voice==='bass')return edge*Math.exp(-t*3.5)*(.78*Math.sin(x)+.17*Math.sin(2*x)+.05*Math.sin(3*x));
   if(voice==='pad')return Math.min(1,t/.15,(d-t)/.22)*(.64*Math.sin(x)+.23*Math.sin(x*1.003+.6)+.13*Math.sin(x*2+.4));
   if(voice==='lead')return edge*Math.exp(-t*3.7)*(.7*Math.sin(x+.36*Math.sin(x*2)*Math.exp(-t*6))+.17*Math.sin(x*2)+.08*Math.sin(x*3));
   return edge*Math.exp(-t*7)*(.78*Math.sin(x+.6*Math.sin(x*2)*Math.exp(-t*16))+.12*Math.sin(x*2.005)+.1*Math.sin(x*3.01));
  });
 }
 const kick=t=>Math.exp(-t*22)*Math.sin(TAU*(45*t+45*(1-Math.exp(-t*32))/32));
 function drums(t,bar){
  for(const b of (bar===15?[0,1.5,2.5,3]:[0,1.5,2,3.5]))mix(t+b*BEAT,.23,0,.17,(x,d)=>Math.min(1,x/.004,(d-x)/.018)*kick(x));
  for(const b of [1,3]){let last=0;mix(t+b*BEAT,.15,.05,.075,(x,d)=>{const n=noise(),hi=n-last;last=n;return Math.min(1,x/.004,(d-x)/.015)*Math.exp(-x*27)*(.6*hi+.2*Math.sin(TAU*176*x));});}
  for(let j=0;j<8;j++){let last=0;mix(t+j*BEAT/2,.085,j%2?.5:-.25,j%2?.026:.017,(x,d)=>{const n=noise(),hi=n-last;last=n;return Math.min(1,x/.003,(d-x)/.011)*Math.exp(-x*49)*hi;});}
 }
 const chords=[
  [38,53,57,60,64],[34,53,57,62,65],[41,53,57,60,64],[36,55,60,62,64],
  [38,53,57,60,64],[43,55,58,62,65],[34,53,57,62,65],[36,55,60,64,67],
  [38,53,57,60,64],[34,53,57,62,65],[41,53,57,60,64],[36,55,60,62,64],
  [43,55,58,62,65],[34,53,57,62,65],[45,55,60,64,69],[36,55,60,62,64]
 ];
 // Sparse original melodic phrases, rewritten over a changing harmonic bed.
 const leads=[
  [[.5,74],[1.25,69],[2.75,72]],[[.25,74],[1.75,77],[3.25,72]],
  [[.75,69],[2,76],[3,72]],[[.5,67],[1.5,74],[3,76]],
  [[0,77],[1.25,76],[2.5,69]],[[.5,70],[1.75,74],[3,77]],
  [[.75,81],[2,77],[3.25,74]],[[.25,76],[1.5,72],[2.75,67]],
  [[.5,74],[1.25,69],[2.75,76]],[[.25,77],[1.75,74],[3.25,69]],
  [[.75,72],[2,76],[3,81]],[[.5,79],[1.5,76],[3,72]],
  [[0,77],[1.25,74],[2.5,70]],[[.5,69],[1.75,74],[3,77]],
  [[.75,76],[2,81],[3.25,79]],[[.25,76],[1.5,74],[2.75,72]]
 ];
 for(let bar=0;bar<BARS;bar++){
  const t=bar*4*BEAT,[bass,...chord]=chords[bar];
  chord.forEach((n,j)=>note(n,t-.04,2.05,(j-1.5)*.28,.019,'pad'));
  const bassline=[bass,bass,bass+12,bass+7,bass,bass,bass+12,bass+7];
  bassline.forEach((n,j)=>note(n,t+j*BEAT/2,.245,0,j%2?.070:.105,'bass'));
  const order=bar%2?[0,2,3,1,2,0,3,2]:[0,2,1,3,0,3,1,2];
  order.forEach((k,j)=>{const n=chord[k]+12,time=t+j*BEAT/2;note(n,time,.36,j%2?.45:-.45,j%4===0?.064:.043,'pluck');note(n,time+.375,.30,j%2?-.65:.65,.014,'pluck');});
  leads[bar].forEach(([b,n])=>{note(n,t+b*BEAT,.54,0,.052,'lead');note(n,t+b*BEAT+.375,.42,.43,.013,'lead');});
  drums(t,bar);
  yield;
 }
 let peak=0;for(let i=0;i<LENGTH;i++)peak=Math.max(peak,Math.abs(left[i]),Math.abs(right[i]));
 const scale=.78/Math.max(peak,.01);for(let i=0;i<LENGTH;i++){left[i]*=scale;right[i]*=scale;}
 return {rate:RATE,left,right};
}
function renderTrack(){const job=renderTrackSteps();let part=job.next();while(!part.done)part=job.next();return part.value;}
const cues={
 launch:[[392,587,.11,.16,'triangle']],
 bounce:[[245,340,.065,.12,'triangle']],wall:[[400,330,.045,.055,'sine']],
 break:[[650,930,.09,.14,'sine'],[1047,1175,.11,.065,'triangle',.035]],
 armor:[[220,166,.12,.12,'triangle']],power:[[523,659,.13,.15,'sine'],[659,784,.14,.15,'sine',.08],[784,1047,.22,.13,'triangle',.17]],
 shield:[[660,440,.24,.15,'sine'],[880,660,.2,.075,'triangle',.05]],
 portal:[[310,1180,.25,.14,'sine'],[1240,440,.18,.08,'triangle',.10]],
 'bomb-warning':[[220,196,.13,.12,'triangle'],[220,196,.13,.12,'triangle',.19]],
 'bomb-hit':[[140,48,.30,.22,'triangle'],[310,95,.18,.09,'sine']],
 life:[[330,196,.28,.15,'sine']],
 wave:[[392,523,.14,.14,'triangle'],[523,659,.18,.13,'sine',.10],[659,784,.25,.13,'triangle',.21]],
 lesson:[[523,784,.14,.12,'sine'],[784,988,.17,.10,'sine',.10]],
 win:[[523,523,.18,.16,'triangle'],[659,659,.18,.15,'triangle',.13],[784,784,.18,.15,'triangle',.26],[1047,1047,.35,.16,'sine',.39]],
 lose:[[440,330,.22,.14,'sine'],[262,147,.34,.16,'triangle',.20]],
 focus:[[660,880,.13,.1,'sine']], 'practice-retry':[[330,440,.12,.095,'sine']], 'practice-bomb':[[210,160,.16,.10,'sine']]
};
function create(host,changed=()=>{}){
 let prefs=preferences(null),ctx=null,musicBus=null,fxBus=null,buffer=null,source=null,sourceGain=null,started=0,offset=0,playing=false,unavailable=false,preparing=false;
 let voices=0;const lastCue=new Map();
 try{prefs=preferences(host.localStorage.getItem(STORE));}catch{}
 const notify=()=>changed({...prefs,unavailable});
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
 function unlock(){
  if(unavailable||(!prefs.music&&!prefs.effects))return;
  try{
   if(!ctx){const C=host.AudioContext||host.webkitAudioContext;if(!C){unavailable=true;notify();return;}ctx=new C();
    const limiter=ctx.createDynamicsCompressor();limiter.threshold.value=-14;limiter.knee.value=12;limiter.ratio.value=4;limiter.attack.value=.004;limiter.release.value=.18;limiter.connect(ctx.destination);
    musicBus=ctx.createGain();fxBus=ctx.createGain();musicBus.gain.value=prefs.music ? .46 : 0;fxBus.gain.value=prefs.effects ? .65 : 0;musicBus.connect(limiter);fxBus.connect(limiter);
   }
   if(ctx.state==='running')startSong();
   else Promise.resolve(ctx.resume()).then(startSong).catch(()=>{}); // May require another user gesture.
  }catch{unavailable=true;notify();}
 }
 function begin(reset=false){if(reset)stopSong(true);playing=true;unlock();gain(fxBus,prefs.effects ? .65 : 0);startSong();}
 function pause(){playing=false;stopSong();gain(fxBus,0);}
 function resume(){playing=true;gain(fxBus,prefs.effects ? .65 : 0);unlock();startSong();}
 function finish(){playing=false;stopSong(true);}
 function toggle(which){
  if(which!=='music'&&which!=='effects')return;
  prefs={...prefs,[which]:!prefs[which]};store();
  if(which==='music'){gain(musicBus,prefs.music ? .46 : 0);if(prefs.music){unlock();startSong();}else stopSong();}
  else {gain(fxBus,prefs.effects ? .65 : 0);if(prefs.effects)unlock();}
 }
 function play(event){
  if(!prefs.effects||!ctx||ctx.state!=='running'||host.document.hidden)return;
  const type=event.type,parts=cues[type];if(!parts)return;
  const now=ctx.currentTime,limit=type==='break'?.045:type==='wall'?.13:.09;
  if(lastCue.has(type)&&now-lastCue.get(type)<limit)return;lastCue.set(type,now);
  for(const [a,b,d,amp,shape,delay=0] of parts){if(voices>=20)break;
   try{const t=now+delay,osc=ctx.createOscillator(),env=ctx.createGain();osc.type=shape;
   osc.frequency.setValueAtTime(a,t);osc.frequency.exponentialRampToValueAtTime(b,t+d);
   env.gain.setValueAtTime(.0001,t);env.gain.exponentialRampToValueAtTime(amp,t+.009);env.gain.exponentialRampToValueAtTime(.0001,t+d);
   osc.connect(env);env.connect(fxBus);voices++;osc.onended=()=>{voices--;osc.disconnect();env.disconnect();};osc.start(t);osc.stop(t+d+.015);
   }catch{break;}
  }
 }
 function snapshot(){return {...prefs,unavailable};}
 host.addEventListener('pagehide',()=>{pause();});
 notify();return {begin,pause,resume,finish,toggle,play,snapshot};
}
return {STORE,RATE,LENGTH,preferences,renderTrack,create};
});
