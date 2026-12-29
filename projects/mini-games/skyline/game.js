(function(){
'use strict';
const G=globalThis.SkylineCore,R=globalThis.SkylineRender,A=globalThis.SkylineAudio,$=id=>document.getElementById(id),arena=$('arena'),canvas=$('screen'),flight=$('flight'),renderer=R.make(canvas),dialog=$('help-dialog');
let index=0,mode='course',status='welcome',s=G.make(G.COURSES[0]),keys=new Set(),target=null,boostPointer=null,boostUntil=0,steerPointer=null,last=0,hudTime=0,toastUntil=0,focused=false,wasNative=false,changingFull=false,raf=0,ready=false,initial=true,day='',scrollBefore=0,endlessSeed=0,wasBoosting=false,storageOK=true,book=G.clean(null);
try{book=G.clean(localStorage.getItem(G.STORE));}catch{storageOK=false;}
const set=(id,text)=>{const e=$(id);if(e.textContent!==String(text))e.textContent=String(text);};
const names=['Easy first rings','Gold bonuses','Dodge barriers','Moving rings','Speed bonus','Shield pickups','Aurora weave','Narrower rings','Speed bonus','Moving barriers','Precision sprint','Ultimate route'];
const tips=['Stay near the center of each green ring.','Gold diamonds add 250 points and refill boost. They are optional.','Avoid orange barriers. Teal plus signs restore a shield.','Line up with moving rings as they approach.','Use boost to finish early for a 500-point speed bonus.','Collect teal plus signs to repair shields.','Watch ring movement and keep your streak.','Smaller moving rings reward precise steering.','Boost for a speed bonus while weaving through narrow gates.','Avoid moving orange barriers and use optional gold diamonds.','A faster, narrower sprint with bonus energy.','The final challenge mixes moving rings, hazards and sprint bonuses.'];
const lessons=[
 ['Let the first ring come to you','Stay centered. The glowing ring will pass over your jet.'],
 ['Bank right','Move right with the arrow key or drag your jet toward the white target.'],
 ['Bank left and climb','Move left and up. Align with the target; the ring waits for you.'],
 ['Try a burst of boost','Align with the center, then hold Space or the glowing Boost button.'],
 ['Make the final turn','Move right and down to finish. You have unlimited time.']
];
if(!storageOK)set('storage','Browser storage is unavailable; flight records will be session-only.');
function writeBook(){if(storageOK)try{localStorage.setItem(G.STORE,JSON.stringify(book));}catch{storageOK=false;set('storage','Saving is unavailable; records remain in this tab.');}}
const audio=A.create(window,p=>{
 for(const [id,key,label] of [['music','music','Music'],['sfx','effects','SFX']]){const b=$(id);b.disabled=p.unavailable;b.setAttribute('aria-pressed',String(p[key]&&!p.unavailable));set(id,label+(p.unavailable?' unavailable':p[key]?' on':' off'));}
 $('audio-retry').hidden=!p.blocked||p.unavailable;$('silent-audio').hidden=!p.silentSupported;$('silent-audio').setAttribute('aria-pressed',String(p.silentPlayback));set('silent-audio','Play in Silent Mode: '+(p.silentPlayback?'on':'off'));
});
function resize(){renderer.resize(flight.clientWidth,flight.clientHeight,devicePixelRatio);renderer.paint(s);}
new ResizeObserver(resize).observe(flight);
function clearInput(){keys.clear();target=null;boostPointer=null;boostUntil=0;steerPointer=null;wasBoosting=false;}
function ui(){
 set('course',s.cfg.name.toUpperCase());set('mode',mode==='course'?'TRIAL '+String(index+1).padStart(2,'0')+' / 12':mode==='practice'?'FLIGHT ACADEMY':mode==='endless'?'ENDLESS · ZONE '+s.zone:'DAILY FLIGHT');
 set('score',String(s.score).padStart(6,'0'));
 set('ring-label',mode==='practice'?'LESSONS':mode==='endless'?'RINGS':'RINGS / GOAL');
 set('rings',s.rings+' / '+(mode==='endless'?'∞':mode==='practice'?5:Math.ceil(s.cfg.count*s.cfg.q)));
 set('shield','◆ '.repeat(Math.max(0,s.shield))+'◇ '.repeat(3-Math.max(0,s.shield)));$('shield').setAttribute('aria-label',s.shield+' of 3 shields');
 set('chain','COMBO ×'+s.combo);$('energy').value=s.boost;set('guide',mode==='endless'?'THREE MISSES COST A SHIELD':mode==='practice'?'RINGS WAIT FOR YOU':mode==='course'&&index===1?'GOLD = BONUS ENERGY':mode==='course'&&index===2?'ORANGE = AVOID · TEAL + = REPAIR':'ARROWS / WASD OR DRAG TO STEER');
 const isPlay=status==='play';$('pause').disabled=!isPlay&&status!=='paused';$('pause').setAttribute('aria-label',status==='paused'?'Resume flight':'Pause flight');
 set('pause',status==='paused'?'▶':'Ⅱ');$('boost').disabled=!isPlay;
 $('boost').classList.toggle('guide-boost',isPlay&&mode==='practice'&&s.rings===3);
 $('training').hidden=!isPlay||mode!=='practice'||s.rings>=lessons.length;
 if(mode==='practice'&&s.rings<lessons.length){set('step-label','STEP '+(s.rings+1)+' / 5');set('step-title',lessons[s.rings][0]);set('step-copy',lessons[s.rings][1]);}
}
const today=()=>new Date().toISOString().slice(0,10);
function configure(){
 day=today();const cfg=mode==='daily'?G.daily(day):mode==='endless'?{...G.COURSES[4],name:'Endless Flight',seed:endlessSeed||G.hash(day+'endless'),count:14,r:.37,q:0,speed:19,spacing:27}:mode==='practice'?G.PRACTICE:G.COURSES[index];
 s=G.make(cfg,mode);renderer.reset();clearInput();hudTime=0;ui();renderer.paint(s);
}
function currentRecord(){return mode==='course'?book.courses[index]:mode==='daily'?(book.daily?.day===day?book.daily:null):mode==='endless'?book.endless:null;}
function refreshRecords(){
 const cleared=book.courses.filter(v=>v&&v.stars>0).length,stars=book.courses.reduce((n,r)=>n+(r?.stars||0),0);
 set('medal-total',stars+' / 36 ★');set('completed-total',cleared+' of 12 trials cleared');
 set('daily-best',book.daily?.day===today()?'Best '+book.daily.score.toLocaleString()+' points':'A fresh course every day');
 set('endless-best',book.endless?'Best '+book.endless.score.toLocaleString()+' · Zone '+book.endless.zone:'One continuous high-score run');
 for(const b of document.querySelectorAll('[data-level]')){const i=Number(b.dataset.level),r=book.courses[i];b.querySelector('strong').textContent=r?.stars?'★'.repeat(r.stars):'☆';b.setAttribute('aria-label','Trial '+(i+1)+', '+G.COURSES[i].name+(r?', best '+r.score+' points, '+r.stars+' stars':''));}
}
function modeUI(){
 for(const b of document.querySelectorAll('.mode')){const on=b.dataset.mode===mode;b.classList.toggle('selected',on);b.setAttribute('aria-pressed',String(on));}
 for(const b of document.querySelectorAll('[data-level]')){const on=b.dataset.level===String(index)&&mode==='course';b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on));}
 refreshRecords();
}
let primaryAction=()=>{},secondaryAction=()=>{};
function overlay(badge,title,desc,action,secondary,onPrimary,onSecondary,results=false){
 $('overlay').hidden=false;set('badge',badge);set('title',title);set('desc',desc);set('start',action);set('secondary',secondary||'');$('secondary').hidden=!secondary;$('start').disabled=!ready;$('secondary').disabled=!ready;primaryAction=onPrimary;secondaryAction=onSecondary;$('results').hidden=!results;$('stars').hidden=true;
}
function stopFrame(){if(raf)cancelAnimationFrame(raf);raf=0;}
function schedule(){if(status!=='play'||raf)return;last=performance.now();raf=requestAnimationFrame(frame);}
function welcome(m=mode,first=false){
 stopFrame();audio.pause();initial=first;status='welcome';mode=m;configure();modeUI();
 if(!ready){overlay('SKYLINE','Loading flight art…','Preparing the scenery, jet, and rings for offline play.','LOADING…',null,()=>{},()=>{});return;}
 if(first){overlay('SKYLINE · FLIGHT ACADEMY','Ready to fly?','Learn the controls in five safe steps, then race the first trial. No timer or penalties.','START GUIDED FLIGHT','SKIP TO FIRST TRIAL',()=>startPractice(),()=>launch('course'));return;}
 const title=mode==='course'?G.COURSES[index].name:mode==='daily'?'Daily Flight':'Endless Flight';
 const desc=mode==='course'?'Fly through at least '+Math.ceil(s.cfg.count*s.cfg.q)+' of '+s.cfg.count+' rings. '+tips[index]:mode==='daily'?'A fresh route each UTC day. Get at least '+Math.ceil(s.cfg.count*s.cfg.q)+' rings and beat today’s best.':'Keep flying as each zone gets faster and narrower. Three consecutive missed rings drain one shield.';
 const best=currentRecord();overlay('SKYLINE · '+(mode==='course'?G.PALETTES[s.cfg.region].name.toUpperCase():mode.toUpperCase()),title,desc+(best?' Best: '+best.score.toLocaleString()+' points.':''),'START FLIGHT',mode==='course'?'GUIDED PRACTICE':null,()=>launch(mode),()=>startPractice());
}
function bringIntoView(){if(!focused)arena.scrollIntoView({block:'start',behavior:'auto'});}
function launch(m=mode){if(!ready)return;stopFrame();initial=false;mode=m;status='play';configure();modeUI();$('overlay').hidden=true;toastUntil=s.t+3;set('toast','FLY THROUGH THE GLOWING RINGS');audio.begin(true);audio.play('launch');ui();renderer.paint(s);bringIntoView();canvas.focus({preventScroll:true});schedule();}
function startPractice(){launch('practice');}
function exitPractice(){index=0;welcome('course');bringIntoView();}
function pause(){
 if(status!=='play')return;status='paused';stopFrame();clearInput();audio.pause();ui();renderer.paint(s);
 overlay('PAUSED','Flight paused','Take your time. Your score and route are kept.','RESUME FLIGHT',mode==='practice'?'EXIT PRACTICE':'RESTART',resume,()=>mode==='practice'?exitPractice():launch(mode));
}
function resume(){if(status!=='paused'||dialog.open)return;status='play';$('overlay').hidden=true;clearInput();audio.resume();ui();canvas.focus({preventScroll:true});schedule();}
function finish(){
 stopFrame();status='ended';clearInput();audio.play(s.status==='won'?'success':'failure');audio.finish();ui();renderer.paint(s);
 if(mode==='practice'){overlay('ACADEMY COMPLETE','You are ready!','You steered both ways, climbed, descended, and used boost. Now try First Flight.','PLAY FIRST TRIAL','PRACTICE AGAIN',()=>{index=0;launch('course');},()=>startPractice());return;}
 const r=G.record(book,mode,index,day,s);book=r.book;writeBook();refreshRecords();
 const st=G.stars(s),best=currentRecord(),middle=mode==='endless'?'HIGHEST ZONE':'RINGS';let desc='';
 if(mode==='endless')desc=s.endReason||'Flight ended.';
 else if(s.status==='won')desc='Route complete. '+s.perfect+' perfect centers · best streak '+s.bestCombo+'.';
 else if(s.status==='retry')desc='You caught '+s.rings+' rings. Aim for '+Math.ceil(s.cfg.count*s.cfg.q)+' to clear this trial.';
 else desc=s.endReason||'Your shield ran out.';
 if(r.personal)desc+=' New personal best!';
 const next=s.status==='won'&&mode==='course'&&index<G.COURSES.length-1;
 overlay(r.personal?'NEW PERSONAL BEST':s.status==='won'?'FLIGHT COMPLETE':'FLIGHT ENDED',s.status==='won'?'Horizon reached!':mode==='endless'?'Run complete':s.status==='retry'?'One more run?':'Shield depleted',desc,next?'NEXT TRIAL':'FLY AGAIN',next?'REPLAY TRIAL':'BACK TO TRIALS',()=>{if(next)index++;launch(mode);},()=>{if(next)launch(mode);else{index=0;welcome('course');}},true);
 set('result-score',s.score.toLocaleString());set('result-middle-label',middle);set('result-middle',mode==='endless'?s.zone:s.rings+' / '+s.cfg.count);set('result-best',best?.score.toLocaleString()||'0');if(st&&mode!=='endless'){$('stars').hidden=false;set('stars','★'.repeat(st)+'☆'.repeat(3-st));}
}
function frame(now){
 raf=0;if(status!=='play')return;const dt=Math.min(.20,Math.max(0,(now-last)/1000));last=now;
 const x=Number(keys.has('ArrowRight')||keys.has('d'))-Number(keys.has('ArrowLeft')||keys.has('a')),y=Number(keys.has('ArrowDown')||keys.has('s'))-Number(keys.has('ArrowUp')||keys.has('w'));
 const events=[];let remaining=dt;while(remaining>1e-6&&s.status==='play'){const step=Math.min(.05,remaining);G.update(s,{x,y,...(x||y?{}:target),boost:boostPointer!==null||s.t<boostUntil||keys.has(' ')},step);events.push(...s.events);remaining-=step;}
 if(s.boosting&&!wasBoosting)audio.play('boost');wasBoosting=s.boosting;
 for(const ev of events){
  if(ev.name!=='miss'&&ev.name!=='signal')renderer.burst(s,ev.name);audio.play(ev.name);
  set('toast',({perfect:'PERFECT · STREAK ×'+s.combo,ring:'RING CLEARED · ×'+s.combo,miss:'MISSED RING · KEEP GOING',hit:'SHIELD HIT',near:'NEAR MISS +55',bonus:'GOLD BONUS +250',repair:'SHIELD RESTORED',sprint:'SPEED BONUS +500',signal:'THREE MISSES · SHIELD LOST',zone:'ZONE '+s.zone+' · SPEED RISING'})[ev.name]||'KEEP FLYING');toastUntil=s.t+1.5;
 }
 hudTime+=dt;if(hudTime>=.075||events.length){hudTime=0;ui();if(s.t>toastUntil)set('toast',s.boosting?'BOOST ACTIVE':'AIM FOR THE NEXT RING');}
 renderer.paint(s,dt);if(s.status!=='play'){finish();return;}raf=requestAnimationFrame(frame);
}
function pointer(e){const r=canvas.getBoundingClientRect();target=renderer.inputPoint(e.clientX-r.left,e.clientY-r.top);}
canvas.addEventListener('pointerdown',e=>{if(status!=='play'||steerPointer!==null)return;steerPointer=e.pointerId;pointer(e);try{canvas.setPointerCapture(e.pointerId);}catch{}});
canvas.addEventListener('pointermove',e=>{if(status==='play'&&steerPointer===e.pointerId)pointer(e);});
canvas.addEventListener('pointerup',e=>{if(steerPointer===e.pointerId)steerPointer=null;});
for(const n of ['pointercancel','lostpointercapture'])canvas.addEventListener(n,e=>{if(steerPointer===e.pointerId){steerPointer=null;target=null;}});
$('boost').addEventListener('pointerdown',e=>{if(status==='play'&&boostPointer===null){boostPointer=e.pointerId;boostUntil=s.t+.48;try{$('boost').setPointerCapture(e.pointerId);}catch{}}});
$('boost').addEventListener('pointerup',e=>{if(boostPointer===e.pointerId)boostPointer=null;});
for(const n of ['pointercancel','lostpointercapture'])$('boost').addEventListener(n,e=>{if(boostPointer===e.pointerId){boostPointer=null;boostUntil=0;}});
$('boost').addEventListener('click',e=>{if(status==='play'&&e.detail===0)boostUntil=s.t+.48;});
window.addEventListener('keydown',e=>{
 const k=e.key.length===1?e.key.toLowerCase():e.key;if(e.ctrlKey||e.metaKey||e.altKey||dialog.open||e.repeat&&k==='p')return;
 if(k==='p'){e.preventDefault();status==='play'?pause():status==='paused'&&resume();return;}
 if(k==='Escape'&&focused&&!nativeFull()){e.preventDefault();applyFull(false);return;}
 if(status==='play'&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','w','a','s','d',' '].includes(k)&&!(k===' '&&e.target?.tagName==='BUTTON'&&e.target!==$('boost'))){e.preventDefault();keys.add(k);if(k!==' ')target=null;}
});
window.addEventListener('keyup',e=>keys.delete(e.key.length===1?e.key.toLowerCase():e.key));
window.addEventListener('blur',()=>clearInput());document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
$('start').addEventListener('click',()=>{if(ready)primaryAction();});$('secondary').addEventListener('click',()=>{if(ready)secondaryAction();});$('skip').addEventListener('click',exitPractice);$('practice').addEventListener('click',startPractice);
$('pause').addEventListener('click',()=>status==='play'?pause():status==='paused'&&resume());
function openHelp(){if(dialog.open)return;if(status==='play')pause();dialog.showModal();}
for(const id of ['help','help-top','overlay-help'])$(id).addEventListener('click',openHelp);
$('close').addEventListener('click',()=>dialog.close());$('help-practice').addEventListener('click',()=>{dialog.close();startPractice();});
$('music').addEventListener('click',()=>audio.toggle('music'));$('sfx').addEventListener('click',()=>audio.toggle('effects'));$('audio-retry').addEventListener('click',()=>audio.retry());$('retry-audio').addEventListener('click',()=>{audio.retry();set('audio-status','Audio retry requested. Return to the flight to check sound.');});$('silent-audio').addEventListener('click',()=>audio.toggle('silentPlayback'));
function applyFull(v){
 if(focused===v)return;focused=v;arena.classList.toggle('focused',v);document.body.classList.toggle('focused',v);$('full').setAttribute('aria-pressed',String(v));$('full').setAttribute('aria-label',v?'Exit game fullscreen':'Enter game fullscreen');$('full').title=v?'Exit game fullscreen (Esc)':'Game fullscreen';clearInput();if(!v){wasNative=false;window.scrollTo(0,scrollBefore);$('full').focus({preventScroll:true});}resize();
}
function nativeFull(){return(document.fullscreenElement||document.webkitFullscreenElement)===arena;}
$('full').addEventListener('click',async()=>{
 if(changingFull)return;changingFull=true;try{
  if(focused){if(nativeFull()){const ex=document.exitFullscreen||document.webkitExitFullscreen;if(ex)try{await ex.call(document);}catch{return;}}if(!nativeFull())applyFull(false);return;}
  scrollBefore=window.scrollY;const req=arena.requestFullscreen||arena.webkitRequestFullscreen;if(req)try{await req.call(arena);wasNative=nativeFull();if(wasNative){applyFull(true);return;}}catch{}
  applyFull(true);
 }finally{changingFull=false;}
});
const fullChanged=()=>{if(nativeFull()){wasNative=true;applyFull(true);}else if(wasNative)applyFull(false);};document.addEventListener('fullscreenchange',fullChanged);document.addEventListener('webkitfullscreenchange',fullChanged);
for(const b of document.querySelectorAll('[data-mode]'))b.addEventListener('click',()=>{if(!ready)return;if(b.dataset.mode==='endless')endlessSeed=G.hash(today()+'skyline');welcome(b.dataset.mode);bringIntoView();$('start').focus({preventScroll:true});});
for(let region=0;region<4;region++){const group=document.createElement('section');group.className='region region-'+region;const head=document.createElement('div');head.className='region-title';const label=document.createElement('small');label.textContent='SKYWAY '+(region+1);const title=document.createElement('b');title.textContent=G.PALETTES[region].name;head.append(label,title);group.append(head);
 for(let i=region*3;i<region*3+3;i++){const b=document.createElement('button');b.type='button';b.dataset.level=String(i);const n=document.createElement('b');n.textContent=String(i+1).padStart(2,'0')+' · '+G.COURSES[i].name;const copy=document.createElement('span');copy.textContent=names[i];const stars=document.createElement('strong');stars.textContent='☆';b.append(n,copy,stars);b.addEventListener('click',()=>{if(!ready)return;index=i;welcome('course');bringIntoView();$('start').focus({preventScroll:true});});group.append(b);}
 $('map').append(group);
}
$('reset-records').addEventListener('click',()=>{if(!confirm('Clear only your Skyline flight records in this browser?'))return;book=G.clean(null);try{localStorage.removeItem(G.STORE);}catch{storageOK=false;}refreshRecords();set('storage','Skyline flight records cleared. Sound preferences kept.');if(status==='welcome')welcome(mode==='practice'?'course':mode,initial);});
modeUI();resize();welcome('course',true);
renderer.preload.then(ok=>{if(!ok){set('title','Flight art could not load');set('desc','Reload the page while connected to prepare the local assets. No flight has started.');set('start','RELOAD REQUIRED');return;}ready=true;welcome('course',true);});
})();
