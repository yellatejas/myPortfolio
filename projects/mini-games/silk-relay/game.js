(()=>{'use strict';
const $=id=>document.getElementById(id),arena=$('arena'),stage=$('stage'),view=$('view'),images=[...stage.querySelectorAll('.scenery img')],reduced=matchMedia('(prefers-reduced-motion: reduce)');
const TAU=2*Math.PI,H=480,spacing=460;

let W=960,s=Relay.make(),state='ready',overlayKind='ready',raf=0,last=0,world=-1,modeDay='',records=Relay.records(null),trail=[],burst=[],lastX=0,frameEMA=16,resizeFrame=0,activeImage=images[0],lastUI='',lastParallax='',lastStation=-1,lastTrack='';
try{records=Relay.records(localStorage.getItem(Relay.STORE));}catch{}
const audio=SilkAudio.create(window,p=>{$('music').setAttribute('aria-pressed',String(p.music));$('sound').setAttribute('aria-pressed',String(p.effects));$('silent').hidden=!p.silentSupported;$('silent').textContent='PLAY IN SILENT MODE: '+(p.silentPlayback?'ON':'OFF');$('audio-retry').textContent=p.blocked?'TAP TO ENABLE AUDIO':'RETRY AUDIO';});
function fillRoutes(){const selected=$('route').value;$('route').replaceChildren();Relay.names.forEach((name,i)=>{const o=document.createElement('option');o.value=String(i);o.textContent=String(i+1).padStart(2,'0')+' · '+name+(records.campaign[i].medal?'  '+'★'.repeat(records.campaign[i].medal):'');$('route').append(o);});if(/^\d{1,2}$/.test(selected)&&Number(selected)<12)$('route').value=selected;}
fillRoutes();
function setWorld(n){n=Math.floor(n/3)%4;if(n===world)return;world=n;images.forEach((img,i)=>img.classList.toggle('active',i===world));activeImage=images[world];lastParallax='';$('world').textContent=Relay.worlds[world].toUpperCase();}
function layout(){const width=stage.clientWidth,height=stage.clientHeight;if(!width||!height)return;W=Math.max(510,Math.min(1600,H*width/height));set(view,'viewBox','0 0 '+W.toFixed(2)+' '+H);draw();}
function scheduleLayout(){if(resizeFrame)return;resizeFrame=requestAnimationFrame(()=>{resizeFrame=0;layout();});}
new ResizeObserver(scheduleLayout).observe(stage);
const station=i=>({x:300+i*spacing,y:112+Math.sin(i*1.19+.3)*26,r:196+Math.cos(i*1.43+.8)*14});
const point=(a,theta)=>({x:a.x+Math.sin(theta)*a.r,y:a.y+Math.cos(theta)*a.r});
const smooth=t=>t*t*(3-2*t);
function location(){const i=s.catches-(s.status==='transfer'?1:0),a=station(i),b=station(i+1);if(s.status==='transfer'){const t=s.flight,p=point(a,s.launchAngle),q=point(b,Math.sin(-.8)*.99),k=1-t,m={x:(p.x+q.x)/2+12,y:Math.min(p.y,q.y)-194};return {i,a,b,x:k*k*p.x+2*k*t*m.x+t*t*q.x,y:k*k*p.y+2*k*t*m.y+t*t*q.y,theta:s.launchAngle*(1-t)+Math.sin(-.8)*.99*t,camera:a.x+spacing*smooth(t)-W*.38};}
 const theta=Relay.angle(s),p=point(a,theta);return{i,a,b,x:p.x,y:p.y,theta,camera:a.x-W*.38};}
const node={};for(const id of ['scene-world','lantern-prev','lantern-now','lantern-next','lantern-far','timing-track','guide-outer','guide-inner','zone-outline','zone-main','zone-stripe','zone-center','target-diamond','bonus-diamond','trail-line','silk-outline','silk-main','silk-core','performer','catch-glow','sparkles','next-arrow'])node[id]=$(id);
const num=n=>n.toFixed(2),xy=(x,y)=>num(x)+' '+num(y);
function set(el,name,value){if(el.getAttribute(name)!==String(value))el.setAttribute(name,String(value));}
function move(el,x,y,rotation=0){set(el,'transform','translate('+xy(x,y)+')'+(rotation?' rotate('+num(rotation)+')':''));}
function visible(el,yes){set(el,'visibility',yes?'visible':'hidden');}
function arcPath(a,start,end){const p=point(a,start),q=point(a,end);return 'M'+xy(p.x,p.y)+' A'+num(a.r)+' '+num(a.r)+' 0 0 0 '+xy(q.x,q.y);}
const sparks=[];for(let i=0;i<30;i++){const el=document.createElementNS('http://www.w3.org/2000/svg','path');set(el,'fill',i%2?'#ffdf95':'#a4f8df');set(el,'visibility','hidden');node.sparkles.append(el);sparks.push(el);}
function draw(){
 const loc=location(),{i,a,b,x,y,camera}=loc,q=Relay.target(s),flying=s.status==='transfer',inZone=Relay.zone(s),precise=Relay.perfect(s);
 move(node['scene-world'],-camera,0);
 if(activeImage&&!reduced.matches){const ox=frameEMA<23?Math.sin((i+(flying?s.flight:0))*.32)*3.4:0;const transform='translateX('+ox.toFixed(2)+'%)';if(transform!==lastParallax){activeImage.style.transform=transform;lastParallax=transform;}}
 if(i!==lastStation){lastStation=i;const prev=station(Math.max(0,i-1)),far=station(i+2);visible(node['lantern-prev'],i>0);move(node['lantern-prev'],prev.x,prev.y);move(node['lantern-now'],a.x,a.y);move(node['lantern-next'],b.x,b.y);move(node['lantern-far'],far.x,far.y);}
 visible(node['timing-track'],!flying);if(!flying){
  const trackKey=i+'|'+q.center.toFixed(3)+'|'+q.width+'|'+q.bonus;
  if(trackKey!==lastTrack){lastTrack=trackKey;const guide=arcPath(a,-.99,.99),zone=arcPath(a,q.center-q.width,q.center+q.width);
  set(node['guide-outer'],'d',guide);set(node['guide-inner'],'d',guide);set(node['zone-outline'],'d',zone);set(node['zone-main'],'d',zone);set(node['zone-stripe'],'d',zone);
  set(node['zone-center'],'d',arcPath(a,q.center-q.width*.36,q.center+q.width*.36));
  const d=point(a,q.center);move(node['target-diamond'],d.x,d.y);visible(node['bonus-diamond'],!!q.bonus);}
  set(node['zone-main'],'stroke',inZone?'#fff1af':'#ffd075');
 }
 const showTrail=!reduced.matches&&frameEMA<31&&trail.length>1;visible(node['trail-line'],showTrail);if(showTrail)set(node['trail-line'],'d',trail.map((p,i)=>(i?' L':'M')+xy(p.x,p.y)).join(''));
 const line=flying?'M'+xy(x,y-18)+' C'+xy(x-60,y+20)+' '+xy(x-100,y-14)+' '+xy(x-140,y+5):'M'+xy(a.x,a.y+14)+' Q'+xy((a.x+x)/2+Math.sin(s.phase*2)*12,(a.y+y)/2-10)+' '+xy(x,y-25);
 for(const k of ['silk-outline','silk-main','silk-core'])set(node[k],'d',line);
 set(node['silk-main'],'stroke',flying?'#e8a5f3':inZone?'#a4f8df':'#eac3f5');set(node['silk-main'],'stroke-width',flying?10:6);
 move(node.performer,x,y,(-loc.theta*.48+(flying?.17:0))*180/Math.PI);
 visible(node['catch-glow'],inZone);set(node['catch-glow'],'stroke',precise?'#d9ffdc':'#ffd98c');
 for(let k=0;k<sparks.length;k++){const p=burst[k],el=sparks[k],show=!!p&&!reduced.matches&&frameEMA<31;visible(el,show);if(show){move(el,p.x,p.y);set(el,'opacity',Math.min(1,p.life*2).toFixed(2));set(el,'d','M0 '+(-p.r)+' L'+p.r*.7+' 0 0 '+p.r+' '+(-p.r*.7)+' 0Z');}}
 visible(node['next-arrow'],b.x-camera>W-40&&s.status!=='won');move(node['next-arrow'],W-5,135);
}
function updateUI(force=false){const active=state==='playing',good=active&&Relay.zone(s),precise=good&&Relay.perfect(s),dir=Relay.direction(s),flying=s.status==='transfer',sig=[state,s.status,s.index,s.round,s.score,s.hearts,s.combo,s.catches,s.anchor,s.feedback>0?s.last:'',good,precise,dir].join('|');if(!force&&sig===lastUI)return;lastUI=sig;
 $('mode').textContent=s.mode==='tutorial'?'FLIGHT SCHOOL':s.mode==='endless'?'ENDLESS · TERRACE '+(s.round+1):s.mode==='daily'?'DAILY RELAY':'CAMPAIGN';$('route-name').textContent=s.mode==='tutorial'?'Lantern Walk':Relay.names[s.index];$('score').textContent=s.score.toLocaleString('en-US');$('progress').textContent=s.mode==='endless'?String(s.catches):Math.min(s.catches,s.course.length)+'/'+s.course.length;$('combo').textContent='×'+s.combo;$('hearts').textContent='♥'.repeat(s.hearts)+'♡'.repeat(3-s.hearts);$('hearts').setAttribute('aria-label',s.hearts+' of 3 hearts');
 $('challenge').textContent=s.mode==='tutorial'?'TRAINING • NO PENALTY':Relay.target(s).pulse?'WIND PULSE • CHANGING RHYTHM':s.index>=5?'DRIFTING ARCS • '+(Relay.target(s).bonus?'BONUS DIAMOND':'FOLLOW THE ARC'):Relay.target(s).bonus?'GOLD BONUS LANTERN':'TIMING CHALLENGE';
 $('step-label').textContent=s.mode==='tutorial'?'LESSON '+Math.min(3,s.anchor+1)+' / 3':s.mode==='endless'?'TERRACE '+(s.round+1)+' · '+Math.min(s.anchor+1,s.course.length)+' / '+s.course.length:'LANTERN '+Math.min(s.anchor+1,s.course.length)+' / '+s.course.length;
 const instruction=s.mode==='tutorial'?Relay.target(s).title:Relay.target(s).title;$('message').textContent=flying?'Flying to the next lantern…':instruction;
 $('submessage').textContent=s.mode==='tutorial'?'Wait until RELEASE glows. No penalty in school.':s.hearts<3&&s.mode!=='tutorial'?'Three perfect catches in a row restore a heart.':s.index>=5?'Watch the moving stripe. Center diamond = perfect.':'Tap in the striped arc. Center diamond = perfect.';
 $('feedback').textContent=s.feedback>0?s.last:'';$('feedback').classList.toggle('show',s.feedback>0);
 $('direction').textContent=flying?'✦ IN FLIGHT':dir?'⇢ SWING RIGHT':'⇠ SWING LEFT';$('zone-label').textContent=flying?'CATCHING NEXT':precise?'✧ PERFECT WINDOW':good?'✓ RELEASE NOW':'WATCH THE ARC';
 const button=$('release');button.classList.toggle('ready',good);button.classList.toggle('perfect',precise);button.disabled=!active||flying;button.dataset.timing=precise?'perfect':good?'good':flying?'flight':'wait';button.querySelector('small').textContent=flying?'AUTO CATCH':precise?'PERFECT · NOW':good?'NOW!':'TAP / SPACE';
 setWorld(s.index);
}
function particles(loc,kind){if(reduced.matches)return;const n=kind==='perfect'?20:10;for(let i=0;i<n;i++){const a=i/n*TAU;burst.push({x:loc.x,y:loc.y,vx:Math.cos(a)*(42+(i%5)*20),vy:Math.sin(a)*(45+i%4*25)-56,life:.45+(i%4)*.11,r:3+i%3,color:i%2?'#ffdf95':'#a4f8df'});}if(burst.length>70)burst.splice(0,burst.length-70);}
function tick(now){raf=0;if(state!=='playing'||document.hidden)return;const raw=last?now-last:16;last=now;const dt=Math.min(.065,Math.max(.001,raw/1000));frameEMA=frameEMA*.96+Math.min(140,raw)*.04;

 const prior=s.status;Relay.step(s,dt);const loc=location();
 if(!reduced.matches){trail.push({x:loc.x,y:loc.y});if(trail.length>14)trail.shift();if(Math.abs(loc.x-lastX)>250)trail=[];lastX=loc.x;for(const p of burst){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=60*dt;p.life-=dt;}burst=burst.filter(p=>p.life>0);}
 if(prior==='transfer'&&s.status==='swing')audio.play('landing');
 updateUI();draw();
 if(s.status==='won'||s.status==='lost'){finish();return;}
 raf=requestAnimationFrame(tick);
}
function run(){if(raf||state!=='playing'||document.hidden)return;last=0;raf=requestAnimationFrame(tick);}
function halt(){if(raf)cancelAnimationFrame(raf);raf=0;last=0;}
function start(mode,index){halt();const today=new Date();modeDay=Relay.dateKey(today);s=Relay.make(mode,mode==='daily'?Relay.daily(today):index);trail=[];burst=[];lastX=0;lastStation=-1;lastTrack='';state='playing';frameEMA=16;hideOverlay();audio.begin(true);audio.play('launch');layout();updateUI(true);if(!isFull()&&arena.getBoundingClientRect().bottom>innerHeight)arena.scrollIntoView({block:'start',behavior:'instant'});$('release').focus({preventScroll:true});run();}
function trigger(){if(state!=='playing'||document.hidden||s.status!=='swing')return;audio.resume();const loc=location(),cue=Relay.release(s);if(cue==='ignored')return;audio.play(cue);if(cue!=='miss')particles(loc,cue);else trail=[];updateUI(true);draw();if(s.status==='lost')finish();}
function finish(){halt();state='results';if(s.status==='won')audio.play('success');audio.finish();const before=JSON.stringify(records);records=Relay.save(records,s,modeDay);if(before!==JSON.stringify(records)){try{localStorage.setItem(Relay.STORE,JSON.stringify(records));}catch{}fillRoutes();}
 const medals=Relay.medal(s),school=s.mode==='tutorial',won=s.status==='won';const title=school?'You’re ready to fly!':won?'Festival complete!':'One more relay?';const desc=school?'You caught all three lanterns! Try Route 1 for your first medal.':s.score.toLocaleString('en-US')+' points · '+s.catches+' catches · '+s.perfects+' perfect'+(medals?' · '+'★'.repeat(medals)+'☆'.repeat(3-medals):'')+'.';
 showOverlay('results',title,desc,school?'PLAY ROUTE 1':won&&s.mode==='campaign'&&s.index<11?'NEXT ROUTE':'PLAY AGAIN',school?'REPLAY SCHOOL':'REPLAY ROUTE');
}
function showOverlay(kind,title,desc,primary,secondary){overlayKind=kind;$('overlay').hidden=false;$('overlay-kicker').textContent=kind==='ready'?'WELCOME TO THE FESTIVAL':kind==='results'?'YOUR RELAY RESULTS':kind==='help'?'HOW TO PLAY':'TAKE A BREATHER';$('overlay-title').textContent=title;$('overlay-text').textContent=desc;$('help-details').hidden=kind!=='help';$('overlay-help').hidden=kind==='help';$('primary').textContent=primary;$('secondary').textContent=secondary;$('primary').focus({preventScroll:true});}
function hideOverlay(){$('overlay').hidden=true;overlayKind='';}
function pause(kind='pause'){if(state==='playing'){halt();audio.pause();state='paused';}if(kind==='help'){showOverlay('help','Find your rhythm','Swing automatically. Release only in the striped arc while moving RIGHT. Catch the next lantern automatically.','BACK TO GAME','RESTART ROUTE');}else if(state==='paused'){showOverlay('pause','Relay paused','Your hearts, score, and swing position are safe.','RESUME','RESTART ROUTE');}updateUI(true);}
function resume(){if(state==='paused'){state='playing';hideOverlay();audio.resume();updateUI(true);$('release').focus({preventScroll:true});run();}else if(state==='ready'){showReady();}else if(state==='results'){finish();}}
function showReady(){state='ready';showOverlay('ready','Ready to fly?','Swing automatically. Tap RELEASE when the acrobat crosses the bright striped arc while moving right. Catch every lantern to clear the route.','START FLIGHT SCHOOL','SKIP TO ROUTE 1');}
$('primary').addEventListener('click',()=>{if(overlayKind==='ready')start('tutorial',0);else if(overlayKind==='pause'||overlayKind==='help')resume();else if(overlayKind==='results'){if(s.mode==='tutorial')start('campaign',0);else if(s.mode==='campaign'&&s.status==='won'&&s.index<11){$('route').value=String(s.index+1);start('campaign',s.index+1);}else start(s.mode,s.mode==='endless'?0:s.index);}});
$('overlay-help').addEventListener('click',()=>pause('help'));
$('secondary').addEventListener('click',()=>{if(overlayKind==='ready')start('campaign',0);else start(s.mode,s.mode==='endless'?0:s.index);});
$('campaign').addEventListener('click',()=>start('campaign',Number($('route').value)));
$('school').addEventListener('click',()=>start('tutorial',0));
$('daily').addEventListener('click',()=>start('daily',Relay.daily(new Date())));
$('endless').addEventListener('click',()=>start('endless',0));
// Timing games respond on first contact, not the synthesized click after a
// touch release. Keyboard/assistive activation still uses the native button.
$('release').addEventListener('pointerdown',e=>{if(e.isPrimary&&e.button===0){e.preventDefault();trigger();}});
$('release').addEventListener('click',e=>{if(e.detail===0)trigger();});$('reset').addEventListener('click',()=>start(s.mode,s.mode==='endless'?0:s.index));$('pause').addEventListener('click',()=>{if(state==='playing')pause();else if(state==='paused')resume();});$('help').addEventListener('click',()=>pause('help'));
$('music').addEventListener('click',()=>audio.toggle('music'));$('sound').addEventListener('click',()=>audio.toggle('effects'));$('silent').addEventListener('click',()=>audio.toggle('silentPlayback'));$('audio-retry').addEventListener('click',()=>audio.retry());
$('clear').addEventListener('click',()=>{if(confirm('Delete Silk Relay’s saved scores and medals from this browser?')){try{localStorage.removeItem(Relay.STORE);if(localStorage.getItem(Relay.STORE)!==null)throw Error();records=Relay.records(null);fillRoutes();$('clear').textContent='RECORDS CLEARED';}catch{$('clear').textContent='UNABLE TO CONFIRM REMOVAL';}}});
function isFull(){return document.fullscreenElement===arena||arena.classList.contains('immersive');}
function updateFull(){const full=isFull();$('full').setAttribute('aria-label',full?'Exit game fullscreen':'Enter game fullscreen');$('full').setAttribute('aria-pressed',String(full));scheduleLayout();}
function setFallback(yes){arena.classList.toggle('immersive',yes);document.body.classList.toggle('immersive',yes);updateFull();}
async function fullscreen(){if(isFull()){if(document.fullscreenElement===arena){try{await document.exitFullscreen();}catch{}}else setFallback(false);return;}if(arena.requestFullscreen){try{await arena.requestFullscreen();if(document.fullscreenElement===arena)return;}catch{}}setFallback(true);}
$('full').addEventListener('click',fullscreen);document.addEventListener('fullscreenchange',updateFull);
window.addEventListener('keydown',e=>{if(e.key==='Escape'){if(arena.classList.contains('immersive')){e.preventDefault();setFallback(false);}else if(state==='paused'){e.preventDefault();resume();}else if(state==='playing'&&!document.fullscreenElement)pause();return;}if(e.key==='Tab'&&!$('overlay').hidden){const list=[...$('overlay').querySelectorAll('button:not([hidden])')].filter(b=>b.offsetParent!==null);if(!list.length)return;const first=list[0],final=list[list.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();final.focus();}else if(!e.shiftKey&&document.activeElement===final){e.preventDefault();first.focus();}return;}if(e.code==='Space'&&state==='playing'&&!e.altKey&&!e.ctrlKey&&!e.metaKey){const el=e.target;if(el=== $('release')||!['BUTTON','SELECT','INPUT','A'].includes(el.tagName)){e.preventDefault();if(!e.repeat)trigger();}}});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&state==='playing')pause();});window.addEventListener('pagehide',()=>{halt();audio.pause();});reduced.addEventListener?.('change',()=>{trail=[];burst=[];if(reduced.matches)images.forEach(im=>im.style.transform='');draw();});
showReady();setWorld(0);layout();updateUI(true);
})();
