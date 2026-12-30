(function(){
'use strict';
const G=globalThis.WildframeCore,A=globalThis.WildframeAudio,$=id=>document.getElementById(id),canvas=$('screen'),view=$('view'),arena=$('arena'),ctx=canvas.getContext('2d',{alpha:true});
const STORE='wildframe.v1',date=()=>new Date().toISOString().slice(0,10),motionPref=matchMedia('(prefers-reduced-motion: reduce)');
const bg=new Map(),sprites=new Map();
for(const region of G.HABITATS){const im=new Image();im.src='assets/'+region.id+'.webp';bg.set(region.id,im);}
for(const sp of G.SPECIES){const im=new Image();im.src='assets/'+sp.id+'.webp';sprites.set(sp.id,im);}
const cover=new Image();cover.src='assets/cover.webp';
let saved=G.fresh();try{const raw=localStorage.getItem(STORE);if(raw&&raw.length<18000)saved=G.sanitize(JSON.parse(raw));}catch{}
let state=G.make(G.PRACTICE,'practice'),ready=false,run='welcome',selectedMode='campaign',index=0,region=0,activeDaily=date(),w=1,h=1,dpr=1,budget=Math.min(1.5,devicePixelRatio||1),raf=0,last=0,measure=0,frames=0,flash=0,aim=null,pointerId=null,keys=new Set(),full=false,rewardUntil=0,focusBeep=false,photos=[],action=()=>{},altAction=()=>{};
const text=(id,v)=>{const el=$(id);if(el.textContent!==String(v))el.textContent=String(v);};
const pressed=(id,v)=>$(id).setAttribute('aria-pressed',String(!!v));
const sound=A.create(window,p=>{pressed('music',p.music);pressed('sfx',p.effects);$('music').title=p.music?'Mute music':'Enable music';$('sfx').title=p.effects?'Mute sound effects':'Enable sound effects';$('silent-option').hidden=!p.silentSupported;pressed('silent-option',p.silentPlayback);if(p.blocked&&run==='play')text('toast','Tap Help → Retry audio if needed.');});
function save(){try{localStorage.setItem(STORE,JSON.stringify(saved));}catch{}}
function clearInput(){aim=null;keys.clear();if(pointerId!==null){try{if(canvas.hasPointerCapture(pointerId))canvas.releasePointerCapture(pointerId);}catch{}pointerId=null;}}
function resize(){
 w=view.clientWidth;h=view.clientHeight;if(!w||!h)return;
 dpr=Math.min(devicePixelRatio||1,budget,Math.sqrt(1900000/(w*h)));canvas.width=Math.max(1,Math.round(w*dpr));canvas.height=Math.max(1,Math.round(h*dpr));
 ctx.setTransform(dpr,0,0,dpr,0,0);paint();
}
new ResizeObserver(resize).observe(view);
function backdrop(c){const im=bg.get(G.HABITATS[state.cfg.region].id);if(im?.naturalWidth){const f=Math.max(w/im.naturalWidth,h/im.naturalHeight),x=(w-im.naturalWidth*f)/2,y=(h-im.naturalHeight*f)/2;c.drawImage(im,x,y,im.naturalWidth*f,im.naturalHeight*f);}else{c.fillStyle='#284952';c.fillRect(0,0,w,h);}}
function animalDimensions(a){const sp=G.SPECIES[a.species],im=sprites.get(sp.id),dw=Math.min(w*.43,Math.min(w,h)*sp.width*1.46),dh=im?.naturalWidth?dw*im.naturalHeight/im.naturalWidth:dw;
 return {x:a.x*w,y:a.y*h,dw,dh,sp,im};}
function drawAnimals(c,markers=true){
 const moving=!motionPref.matches;
 for(const a of state.animals){if(!a.visible)continue;const {x,y,dw,dh,sp,im}=animalDimensions(a);if(!im?.naturalWidth)continue;
  // Soft contact shadows for terrestrial species. Aerial specimens are not grounded.
  if(![2,10,11].includes(a.species)){c.save();c.fillStyle='rgba(6,24,18,.18)';c.beginPath();c.ellipse(x,y+dh*.45,dw*.38,Math.max(2,dw*.055),0,0,Math.PI*2);c.fill();c.restore();}
  c.save();c.translate(x,y);
  if(moving){
   const wave=Math.sin(state.t*2+a.phase);if([2,10].includes(a.species)){c.rotate(wave*.04);c.scale(1,1+Math.sin(state.t*4.1)*.045);}
   else if(a.species===1&&a.rare){const strike=Math.max(0,Math.sin((state.t%1.35)*Math.PI/1.35));c.rotate(.22*strike);c.translate(dw*.025,dh*.06*strike);}
   else if(![0,4,11].includes(a.species))c.translate(0,wave*Math.min(2.2,dw*.016));
  }
  c.drawImage(im,-dw/2,-dh/2,dw,dh);c.restore();
  if(markers&&(a.rare||a.preparing)){
   c.save();c.strokeStyle=a.rare?'#ffe49a':'#f6cf85a8';c.lineWidth=2;const r=Math.max(11,Math.min(w,h)*.024);
   c.beginPath();c.arc(x,y-dh*.5-r*.9,r,0,Math.PI*2);c.stroke();if(a.rare){c.fillStyle='#fff3b4';c.beginPath();c.arc(x,y-dh*.5-r*.9,3,0,Math.PI*2);c.fill();}c.restore();
  }
 }
}
function drawAmbience(c){
 if(motionPref.matches||budget<.9)return;const region=state.cfg.region;
 c.strokeStyle=region===0?'#fff4cd20':region===3?'#dbffb816':'#fff3d519';c.lineWidth=1;
 for(let j=0;j<13;j++){const x=((j*97.1+state.t*(region===0?4:12))%w+w)%w,y=h*(.52+j%5*.08);c.beginPath();if(region===0){c.moveTo(x,y);c.lineTo(x+w*.03,y);}else{c.moveTo(x,y);c.lineTo(x+3,y+1);}c.stroke();}
}
function paint(){if(!w||!h)return;ctx.clearRect(0,0,w,h);drawAmbience(ctx);drawAnimals(ctx);const x=state.x*w,y=state.y*h,span=Math.max(46,Math.min(w,h)*.19),locked=state.focus>=.88,active=G.current(state),color=locked?'#adffcf':active?'#ffe5a4':'#ecf5dc';
 ctx.strokeStyle='#e9f8ee42';ctx.lineWidth=1;ctx.strokeRect(w*.04,h*.065,w*.92,h*.865);
 // Four viewfinder brackets and focus ring. Clear at small screen sizes.
 for(const [dx,dy] of [[-1,-1],[1,-1],[-1,1],[1,1]]){ctx.strokeStyle=color;ctx.lineWidth=locked?3:2.2;ctx.beginPath();ctx.moveTo(x+dx*span*.5,y+dy*span*.18);ctx.lineTo(x+dx*span*.5,y+dy*span*.5);ctx.lineTo(x+dx*span*.18,y+dy*span*.5);ctx.stroke();}
 ctx.strokeStyle='#eaf5e94b';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(x,y,span*.37,0,Math.PI*2);ctx.stroke();
 ctx.beginPath();ctx.arc(x,y,span*.37,-Math.PI/2,-Math.PI/2+Math.PI*2*state.focus);ctx.strokeStyle=color;ctx.lineWidth=3.4;ctx.stroke();ctx.beginPath();ctx.arc(x,y,2.8,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();
 if(locked){ctx.lineWidth=1.4;ctx.strokeStyle='#adffcf88';ctx.strokeRect(x-span*.56,y-span*.56,span*1.12,span*1.12);}
 if(flash>0){if(motionPref.matches){ctx.strokeStyle='#d1ffe1';ctx.lineWidth=5;ctx.strokeRect(3,3,w-6,h-6);}else{ctx.fillStyle='rgba(244,255,233,'+(flash*.33)+')';ctx.fillRect(0,0,w,h);}}
}
function setScene(){view.dataset.region=G.HABITATS[state.cfg.region].id;resize();}
let goalKey='';function goals(){
 const key=state.mode+'|'+state.step+'|'+state.discovered.join(',')+'|'+state.perfect.join(',')+'|'+state.behaviors.join(',');
 if(goalKey===key)return;goalKey=key;const list=$('objective-progress');list.replaceChildren();
 if(state.mode==='practice'){const i=Math.min(state.step,2),sp=G.SPECIES[i];text('lesson','LESSON '+(i+1)+' / 3');text('target-name',sp.name);text('clue',sp.clue+' Center the frame, wait for green focus, then take a photo.');return;}
 text('lesson',state.mode==='daily'?'DAILY QUEST':state.mode==='explore'?'FREE EXPLORE':'FIELD ASSIGNMENT');
 text('target-name',state.cfg.name);text('clue',state.cfg.desc);
 for(const i of state.cfg.target){const sp=G.SPECIES[i],found=state.discovered.includes(sp.id),perfect=state.perfect.includes(sp.id),rare=state.behaviors.includes(sp.id),el=document.createElement('span');el.className='task'+(found?' done':'');el.textContent=(found?'✓ ':'○ ')+sp.name+(perfect?' ✦':'')+(rare?' ◉':'');list.append(el);}
 if(state.cfg.perfect){const a=document.createElement('span');a.className='task';a.textContent='Perfect: '+state.cfg.target.filter(i=>state.perfect.includes(G.SPECIES[i].id)).length+' / '+state.cfg.perfect;list.append(a);}if(state.cfg.moments){const a=document.createElement('span');a.className='task';a.textContent='Moments: '+state.cfg.target.filter(i=>state.behaviors.includes(G.SPECIES[i].id)).length+' / '+state.cfg.moments;list.append(a);}
}
function ui(){
 const practice=state.mode==='practice',open=state.mode==='explore',time=state.cfg.seconds?Math.max(0,Math.ceil(state.cfg.seconds-state.t)):null,active=G.current(state);
 text('mode',practice?'CAMERA SCHOOL':open?'FREE EXPLORE':state.mode==='daily'?'DAILY QUEST':'EXPEDITION '+(index+1)+' / 12');
 text('mission',state.cfg.name);text('score',String(state.score).padStart(4,'0'));text('count',state.cfg.target.filter(i=>state.discovered.includes(G.SPECIES[i].id)).length+' / '+state.cfg.target.length);text('shots',state.cfg.shots?Math.max(0,state.cfg.shots-state.shots)+' left':'∞');text('timer',time===null?'∞':time+'s');$('timer').classList.toggle('urgent',time!==null&&time<=12);
 const pct=Math.round(state.focus*100);text('focus','FOCUS '+pct+'%');text('focus-chip',pct>=88?'✓ LOCKED':'FOCUS '+pct+'%');if($('meter').value!==pct)$('meter').value=pct;
 const locked=state.focus>=.88;if(locked&&!focusBeep&&run==='play')sound.play('focus');focusBeep=locked;
 text('cue',active?.rare?'◉ RARE MOMENT NOW!':active?.preparing?'◌ Watch for a moment…':locked?'✓ Ready — take photo':active?'Hold lens centered':'Aim with touch or arrows');
 $('submit').hidden=run!=='play'||!(practice||open||G.complete(state));text('submit',practice?'SKIP':open?'FINISH':'SUBMIT');
 if(run==='play')$('shutter').disabled=false;goals();
}
function cropPhoto(pic){
 const obj=state.animals.find(a=>a.species===pic.species),dims=obj?animalDimensions(obj):{dw:Math.min(w,h)*.25,dh:Math.min(w,h)*.25};
 const crop=document.createElement('canvas');crop.width=300;crop.height=180;
 // Keep an entire tall subject inside the photo and hold the same scenery alignment.
 let sw=Math.min(w,Math.max(dims.dw*1.55,dims.dh*2.05,w*.26)),sh=sw*.6;if(sh>h){sh=h;sw=sh/.6;}
 const px=G.clamp(pic.x*w-sw/2,0,Math.max(0,w-sw)),py=G.clamp(pic.y*h-sh/2,0,Math.max(0,h-sh)),c=crop.getContext('2d');
 c.save();c.scale(300/sw,180/sh);c.translate(-px,-py);backdrop(c);drawAnimals(c,false);c.restore();return crop;
}
function addPhoto(out){
 const pic=out.pic,photo=cropPhoto(pic);photos.push({pic,photo,fact:out.fact});while(photos.length>12)photos.shift();
 const rc=$('reward-photo').getContext('2d');rc.clearRect(0,0,300,180);rc.drawImage(photo,0,0);
 text('reward-badge',out.pic.rare?'◉ BEHAVIOR STAMP':out.pic.perfect?'✦ PERFECT FRAME':out.pic.first?'NEW DISCOVERY':'PHOTO CAPTURED');
 text('reward-title',pic.name+' · +'+pic.points);text('reward-fact',out.fact);$('reward').hidden=false;rewardUntil=state.t+4.3;
}
function capture(){
 if(run!=='play')return;
 const out=G.capture(state);if(!out.attempted)return;flash=out.ok?1:.2;sound.play('shutter');if(out.ok){addPhoto(out);sound.play(out.pic.rare?'rare':out.pic.perfect?'perfect':'discovery');if(state.mode!=='practice'){saved=G.record(saved,state,index,activeDaily);save();}}else sound.play('miss');
 text('toast',out.text);ui();paint();if(state.status!=='play')finish();
}
function cancel(){if(raf)cancelAnimationFrame(raf);raf=0;}
function schedule(){if(run!=='play'||raf)return;last=performance.now();measure=last;frames=0;raf=requestAnimationFrame(frame);}
function frame(now){raf=0;if(run!=='play')return;
 const dx=Number(keys.has('ArrowRight')||keys.has('d'))-Number(keys.has('ArrowLeft')||keys.has('a')),dy=Number(keys.has('ArrowDown')||keys.has('s'))-Number(keys.has('ArrowUp')||keys.has('w'));let dt=Math.min(.20,Math.max(0,(now-last)/1000));last=now;
 while(dt>0){const step=Math.min(.05,dt);G.update(state,{dx,dy,...(dx||dy?{}:aim||{})},step);flash=Math.max(0,flash-step*3.1);dt-=step;}
 if(rewardUntil&&state.t>=rewardUntil){$('reward').hidden=true;rewardUntil=0;}
 ui();paint();if(state.status!=='play'){finish();return;}
 if(++frames&&now-measure>1800){const fps=frames*1000/(now-measure);let newBudget=budget;if(fps<32)newBudget=Math.max(.65,budget*.80);else if(fps>54&&budget<Math.min(1.5,devicePixelRatio||1))newBudget=Math.min(1.5,devicePixelRatio||1,budget+.12);if(Math.abs(newBudget-budget)>.07){budget=newBudget;resize();}frames=0;measure=now;}
 raf=requestAnimationFrame(frame);
}
function overlay(badge,title,desc,main,alt,a,b=()=>{},results=false){$('overlay').hidden=false;text('badge',badge);text('title',title);text('desc',desc);text('start',main);text('secondary',alt||'');$('secondary').hidden=!alt;$('result-stats').hidden=!results;$('result-photos').hidden=!results||photos.length===0;action=a;altAction=b;}
function showReady(mode=selectedMode){
 cancel();clearInput();sound.pause();run='welcome';$('reward').hidden=true;$('shutter').disabled=$('pause').disabled=true;goalKey='';state=G.make(mode==='practice'?G.PRACTICE:mode==='daily'?G.daily(activeDaily):mode==='explore'?G.explore(region):G.EXPEDITIONS[index],mode);photos=[];setScene();ui();
 if(mode==='practice')overlay('CAMERA SCHOOL • FREE PRACTICE','A world worth noticing.','Aim, wait for green focus, then capture three wildlife species. Learn at your own pace. No timer or film limit.','START CAMERA SCHOOL','SKIP TO FIRST EXPEDITION',()=>begin('practice'),()=>{selectedMode='campaign';index=0;begin('campaign');});
 else if(mode==='explore')overlay('FREE EXPLORE • '+G.HABITATS[region].tag,'Explore '+G.HABITATS[region].name,'No clock. No film limit. Discover and photograph wildlife at your own pace.','START EXPLORING','CAMERA SCHOOL',()=>begin('explore'),()=>showReady('practice'));
 else overlay((mode==='daily'?'DAILY QUEST • '+activeDaily:'ASSIGNMENT '+String(index+1).padStart(2,'0'))+' • '+G.HABITATS[state.cfg.region].tag,state.cfg.name,state.cfg.desc+' '+state.cfg.seconds+' seconds · '+state.cfg.shots+' shots.','START EXPEDITION','CAMERA SCHOOL',()=>begin(mode),()=>showReady('practice'));
 updateDeck();
}
function begin(mode){
 if(!ready)return;cancel();clearInput();state=G.make(mode==='practice'?G.PRACTICE:mode==='daily'?G.daily(activeDaily):mode==='explore'?G.explore(region):G.EXPEDITIONS[index],mode);run='play';goalKey='';focusBeep=false;rewardUntil=0;flash=0;photos=[];$('reward').hidden=true;$('overlay').hidden=true;$('pause').disabled=false;$('shutter').disabled=false;text('toast','Aim · Focus · Capture');setScene();ui();canvas.focus({preventScroll:true});sound.begin(true);sound.play('launch');schedule();updateDeck();
}
function resultImages(){
 const gallery=$('result-photos');gallery.replaceChildren();for(const o of [...photos].reverse().slice(0,6)){const fig=document.createElement('figure'),c=document.createElement('canvas');c.width=300;c.height=180;c.getContext('2d').drawImage(o.photo,0,0);const caption=document.createElement('figcaption');caption.textContent=(o.pic.rare?'◉ ':o.pic.perfect?'✦ ':'')+o.pic.name;fig.append(c,caption);gallery.append(fig);}
 const stats=$('result-stats');stats.replaceChildren();for(const t of [state.score+' pts',state.discovered.length+' species',state.perfect.length+' perfect',state.behaviors.length+' moments',state.mode==='campaign'||state.mode==='daily'?('★'.repeat(G.stars(state))+'☆'.repeat(3-G.stars(state))):''])if(t){const s=document.createElement('span');s.textContent=t;stats.append(s);}
}
function finish(){
 cancel();clearInput();run='ended';$('reward').hidden=true;$('pause').disabled=$('shutter').disabled=true;$('submit').hidden=true;const won=state.status==='won',mode=state.mode;
 sound.play(won?'success':'failure');sound.finish();if(mode!=='practice'){saved=G.record(saved,state,index,activeDaily);save();updateDeck();updateJournal();}
 resultImages();
 if(mode==='practice')overlay('CAMERA SCHOOL COMPLETE','Beautiful discoveries!','You’ve learned to aim, focus, and capture. Now try a real expedition.','PLAY FIRST EXPEDITION','PRACTICE AGAIN',()=>{selectedMode='campaign';index=0;begin('campaign');},()=>begin('practice'),true);
 else if(won){const next=mode==='campaign'&&index<11;overlay('ASSIGNMENT COMPLETE',mode==='explore'?'Your field journal grows.':'Wonderful work!',state.reason+'. '+(state.behaviors.length?'You caught a special natural moment.':'Revisit the habitat to catch optional rare moments.'),next?'NEXT ASSIGNMENT':'PLAY AGAIN',next?'REPLAY':'CHOOSE ANOTHER',()=>{if(next)index++;begin(mode);},()=>next?begin(mode):showReady(mode),true);}
 else overlay('EXPEDITION ENDED','Try another frame.',state.reason+'. You kept your discoveries. Focus on the remaining goals next time.','TRY AGAIN','CAMERA SCHOOL',()=>begin(mode),()=>showReady('practice'),true);
}
function pause(){
 if(run!=='play')return;cancel();clearInput();run='paused';sound.pause();$('shutter').disabled=true;$('pause').disabled=true;$('submit').hidden=true;
 overlay('FIELD JOURNAL SAFE','Expedition paused','Your progress, camera and time are saved for this run.','RESUME','RESTART',resume,()=>begin(state.mode));
}
function resume(){if(run!=='paused')return;run='play';clearInput();$('overlay').hidden=true;$('pause').disabled=$('shutter').disabled=false;canvas.focus({preventScroll:true});sound.resume();ui();schedule();}
function mapDeck(){
 const map=$('map');map.replaceChildren();const explore=$('explore-options');explore.replaceChildren();
 for(let r=0;r<4;r++){const habitat=G.HABITATS[r],card=document.createElement('section');card.className='region';card.dataset.region=habitat.id;
 const band=document.createElement('div');band.className='region-banner';const name=document.createElement('strong');name.textContent=habitat.name;band.append(name);const routes=document.createElement('div');routes.className='routes';
 for(let i=r*3;i<r*3+3;i++){const cfg=G.EXPEDITIONS[i],btn=document.createElement('button');btn.type='button';btn.dataset.level=i;btn.setAttribute('aria-label','Assignment '+(i+1)+': '+cfg.name);btn.setAttribute('aria-pressed','false');const title=document.createElement('span'),rating=document.createElement('span'),desc=document.createElement('small');title.textContent=String(i+1).padStart(2,'0')+' · '+cfg.name;rating.className='rating';desc.textContent=cfg.desc;btn.append(title,rating,desc);btn.addEventListener('click',()=>{index=i;selectedMode='campaign';showReady('campaign');arena.scrollIntoView({block:'start',behavior:'instant'});});routes.append(btn);}
 card.append(band,routes);map.append(card);const e=document.createElement('button');e.className='explore-card';e.dataset.region=habitat.id;e.dataset.explore=r;e.textContent=habitat.name;e.addEventListener('click',()=>{region=r;selectedMode='explore';showReady('explore');arena.scrollIntoView({block:'start',behavior:'instant'});});explore.append(e);}
}
function updateDeck(){
 document.querySelectorAll('[data-level]').forEach(btn=>{const i=Number(btn.dataset.level),star=saved.campaign[i]?.stars||0;btn.setAttribute('aria-pressed',String(selectedMode==='campaign'&&i===index&&state.mode!=='practice'));btn.querySelector('.rating').textContent='★'.repeat(star)+'☆'.repeat(3-star);});
 document.querySelectorAll('[data-mode]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.mode===selectedMode&&state.mode!=='practice')));
 document.querySelectorAll('[data-explore]').forEach(btn=>btn.setAttribute('aria-pressed',String(Number(btn.dataset.explore)===region&&selectedMode==='explore')));
 $('map').hidden=selectedMode!=='campaign';$('explore-options').hidden=selectedMode!=='explore';
}
function updateJournal(){
 const found=Object.keys(saved.journal).length,total=Object.values(saved.campaign).reduce((a,v)=>a+v.stars,0);text('journal-total',found+' / 12');text('total-found',found+' / 12 species');text('total-stars',total+' / 36 stars');const grid=$('field-grid');grid.replaceChildren();
 G.SPECIES.forEach((sp,i)=>{const item=saved.journal[sp.id],card=document.createElement('article'),art=document.createElement('div'),title=document.createElement('b'),meta=document.createElement('small');card.className='field-card'+(item?'':' unknown');art.className='portrait';
 if(item){const im=sprites.get(sp.id),thumb=document.createElement('canvas');thumb.width=120;thumb.height=72;thumb.setAttribute('aria-label',sp.name);if(im?.naturalWidth){const k=Math.min(120/im.naturalWidth,72/im.naturalHeight),dw=im.naturalWidth*k,dh=im.naturalHeight*k;thumb.getContext('2d').drawImage(im,(120-dw)/2,(72-dh)/2,dw,dh);}art.append(thumb);title.textContent=sp.name;meta.textContent=(item.perfect?'✦ Perfect ':'')+(item.behavior?'◉ Moment':'');const p=document.createElement('p');p.textContent=sp.fact;card.append(art,title,meta,p);}else{const mark=document.createElement('span');mark.textContent='?';art.append(mark);title.textContent='Undiscovered';meta.textContent=G.HABITATS[Math.floor(i/3)].name;card.append(art,title,meta);}grid.append(card);});
}
function aimAt(e){const r=canvas.getBoundingClientRect();if(!r.width||!r.height)return;aim={x:G.clamp((e.clientX-r.left)/r.width,0,1),y:G.clamp((e.clientY-r.top)/r.height,0,1)};}
canvas.addEventListener('pointerdown',e=>{if(run!=='play'||pointerId!==null)return;pointerId=e.pointerId;aimAt(e);try{canvas.setPointerCapture(e.pointerId);}catch{}});
canvas.addEventListener('pointermove',e=>{if(run==='play'&&(e.pointerType==='mouse'||e.pointerId===pointerId))aimAt(e);});
canvas.addEventListener('pointerup',e=>{if(e.pointerId!==pointerId)return;pointerId=null;try{canvas.releasePointerCapture(e.pointerId);}catch{}});
canvas.addEventListener('pointercancel',e=>{if(e.pointerId===pointerId){pointerId=null;aim=null;}});
canvas.addEventListener('lostpointercapture',e=>{if(e.pointerId===pointerId){pointerId=null;aim=null;}});
window.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey||$('help-dialog').open)return;
 const k=e.key.length===1?e.key.toLowerCase():e.key;
 if(k==='Escape'&&full){exitFull();return;}
 if(run!=='play')return;if(k==='p'){pause();return;}
 if(k===' '&&e.target?.tagName!=='BUTTON'){e.preventDefault();if(!e.repeat)capture();return;}
 if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','a','d','w','s'].includes(k)){e.preventDefault();aim=null;keys.add(k);}
});
window.addEventListener('keyup',e=>keys.delete(e.key.length===1?e.key.toLowerCase():e.key));window.addEventListener('blur',clearInput);
document.addEventListener('visibilitychange',()=>{if(document.hidden){clearInput();pause();}});
window.addEventListener('pagehide',()=>{clearInput();pause();});
function setFull(v){full=v;arena.classList.toggle('focused',v);document.body.classList.toggle('focused',v);pressed('fullscreen',v);$('fullscreen').setAttribute('aria-label',v?'Exit game fullscreen':'Enter game fullscreen');clearInput();resize();}
async function enterFull(){setFull(true);const request=arena.requestFullscreen||arena.webkitRequestFullscreen;try{if(request)await request.call(arena);}catch{/* immersive CSS fallback */}resize();}
async function exitFull(){try{const exit=document.exitFullscreen||document.webkitExitFullscreen;if((document.fullscreenElement||document.webkitFullscreenElement)===arena&&exit)await exit.call(document);}catch{}setFull(false);}
const fullChange=()=>{const el=document.fullscreenElement||document.webkitFullscreenElement;if(el===arena)setFull(true);else if(full)setFull(false);};
document.addEventListener('fullscreenchange',fullChange);document.addEventListener('webkitfullscreenchange',fullChange);
$('fullscreen').addEventListener('click',()=>full?exitFull():enterFull());
function showHelp(){if(run==='play')pause();$('help-dialog').showModal();}
for(const id of ['help','help-top','overlay-help'])$(id).addEventListener('click',showHelp);
$('close').addEventListener('click',()=>$('help-dialog').close());
$('help-practice').addEventListener('click',()=>{$('help-dialog').close();begin('practice');});
$('retry-audio').addEventListener('click',()=>sound.retry());
$('silent-option').addEventListener('click',()=>sound.toggle('silentPlayback'));
$('music').addEventListener('click',()=>sound.toggle('music'));$('sfx').addEventListener('click',()=>sound.toggle('effects'));
$('shutter').addEventListener('click',capture);$('pause').addEventListener('click',pause);
$('submit').addEventListener('click',()=>{if(run!=='play')return;if(state.mode==='practice'){selectedMode='campaign';index=0;showReady('campaign');return;}if(G.submit(state))finish();});
$('start').addEventListener('click',()=>action());$('secondary').addEventListener('click',()=>altAction());
$('practice').addEventListener('click',()=>{showReady('practice');arena.scrollIntoView({block:'start'});});
document.querySelectorAll('[data-mode]').forEach(btn=>btn.addEventListener('click',()=>{selectedMode=btn.dataset.mode;activeDaily=date();showReady(selectedMode);arena.scrollIntoView({block:'start'});}));
$('clear-records').addEventListener('click',()=>{if(!window.confirm('Clear locally saved wildlife stamps and scores? Music settings will stay as they are.'))return;saved=G.fresh();try{localStorage.removeItem(STORE);}catch{}updateJournal();updateDeck();});
mapDeck();updateJournal();updateDeck();
function loaded(im){return new Promise(resolve=>{if(im.complete)return resolve(im.naturalWidth>0);im.addEventListener('load',()=>resolve(true),{once:true});im.addEventListener('error',()=>resolve(false),{once:true});});}
Promise.all([...bg.values(),...sprites.values(),cover].map(loaded)).then(ok=>{
 if(!ok.every(Boolean)){text('title','Wildlife did not load');text('desc','Reload the page while online to prepare the local habitat art.');return;}
 ready=true;$('start').disabled=false;showReady('practice');
});resize();
})();
