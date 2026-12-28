(function(){
'use strict';
const G=globalThis.PrismBreak,$=id=>document.getElementById(id),board=$('board'),arena=$('game-arena'),ctx=board.getContext('2d');
if(!ctx){$('overlay-title').textContent='Canvas unavailable';$('overlay-copy').textContent='Try a browser with canvas support.';return;}
const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let backdrop=null;
let level=0,mode='campaign',expanded=false,fullTransition=false,state=G.make(),screen='intro',last=performance.now(),held=new Set(),particles=[],rings=[],trails=new Map(),toastUntil=0,storageOK=true,best=G.blank();
try{const raw=localStorage.getItem(G.STORE);if(raw!==null){const ok=G.safe(raw);if(ok)best=ok;else $('storage').textContent='Old records were invalid. Starting a clean session.';}}catch{storageOK=false;$('storage').textContent='Local storage unavailable; records remain in this tab.';}
const palette={g:['#2a95c3','#7ee7ff','#c4f6ff'],a:['#a76632','#ffca71','#fff2b7'],p:['#2c9c76','#83f4af','#cbffda'],b:['#b748d5','#f78dfb','#ffe0ff'],x:['#526078','#9daec6','#c7d1e0'],m:['#7353cf','#b79aff','#e2d9ff'],h:['#b72e52','#ff7290','#ffd0d8'],z:['#455eac','#8eafff','#d3d9ff'],c:['#8e3f9e','#eea0ff','#fff1fc']};
const powers={wide:['W','#8df1ff','WIDE PADDLE'],multi:['M','#c2a4ff','MULTIBALL'],shield:['S','#9bf4b6','SHIELD READY'],slow:['T','#ffde80','SLOW TIME'],heart:['♥','#ff92c1','EXTRA HEART'],phase:['P','#ffd0fc','PIERCING SHOT']};
const stars=Array.from({length:88},(_,i)=>({x:(i*193.618)%800,y:(i*83.171)%520,r:i%11===0?1.65:.6+i%5*.13,a:.25+(i%7)*.075}));
const set=(id,v)=>{const e=$(id),s=String(v);if(e.textContent!==s)e.textContent=s;};
const audio=globalThis.PrismAudio.create(window,p=>{
 for(const [id,key,label] of [['music-toggle','music','Music'],['sfx-toggle','effects','SFX']]){
  const button=$(id);button.setAttribute('aria-pressed',String(p[key]&&!p.unavailable));
  button.disabled=p.unavailable;set(id,label+(p.unavailable?' unavailable':p[key]?' on':' off'));
 }
});
$('music-toggle').addEventListener('click',()=>audio.toggle('music'));
$('sfx-toggle').addEventListener('click',()=>audio.toggle('effects'));

function rect(x,y,w,h,r=5){ctx.beginPath();if(typeof ctx.roundRect==='function'){ctx.roundRect(x,y,w,h,r);return;}r=Math.min(r,w/2,h/2);ctx.moveTo(x+r,y);ctx.lineTo(x+w-r,y);ctx.quadraticCurveTo(x+w,y,x+w,y+r);ctx.lineTo(x+w,y+h-r);ctx.quadraticCurveTo(x+w,y+h,x+w-r,y+h);ctx.lineTo(x+r,y+h);ctx.quadraticCurveTo(x,y+h,x,y+h-r);ctx.lineTo(x,y+r);ctx.quadraticCurveTo(x,y,x+r,y);ctx.closePath();}
function fill(x,y,w,h,r,c){rect(x,y,w,h,r);ctx.fillStyle=c;ctx.fill();}
function text(t,x,y,c='#ebf0ff',size=14,weight=700,align='center'){ctx.fillStyle=c;ctx.font=weight+' '+size+'px system-ui,sans-serif';ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillText(t,x,y);}
function soundlessToast(v){set('toast',v);$('toast').hidden=false;toastUntil=performance.now()+1800;}
function doneRecords(){const won=best.levels.filter(Boolean).length;set('campaign',String(won).padStart(2,'0')+' / '+G.STAGES.length);$('campaign-bar').value=won;set('stars',best.levels.reduce((n,r)=>n+(r?.stars||0),0)+' ★');}
function save(){best=G.save(best,state);if(storageOK)try{localStorage.setItem(G.STORE,JSON.stringify(best));}catch{storageOK=false;set('storage','Unable to save local records.');}stageButtons();doneRecords();}
function modeInfo(){const timed=mode!=='campaign',rec=best.modes[mode];$('mode-stats').hidden=!timed;$('stages').hidden=timed;
 set('journey-title',timed?'Challenge record':'15 stages');set('stage-description',timed?'Best run saved in this browser.':'Choose any stage. Clear it with hearts left to earn stars.');
 set('mode-stat-label',mode==='survival'?'BEST SURVIVAL':'BEST SCORE');set('mode-best',!rec?'—':mode==='survival'?rec.seconds+'s · '+rec.score:rec.score+' pts');
 set('mode-explain',mode==='survival'?'Survive 60 seconds. Falling bombs target your area; dodge them, keep the ball alive and try to score.':'Clear waves to earn 500 bonus points. Keep scoring until 60 seconds expire.');
 for(const b of document.querySelectorAll('[data-mode]'))b.setAttribute('aria-pressed',String(b.dataset.mode===mode));
}
function stageButtons(){modeInfo();const c=$('stages');c.replaceChildren();G.STAGES.forEach((s,i)=>{const b=document.createElement('button');b.type='button';b.dataset.stage=String(i);b.textContent=String(i+1).padStart(2,'0');b.setAttribute('aria-label','Stage '+(i+1)+': '+s.name);b.setAttribute('aria-pressed',String(!state.practice&&i===level));if(best.levels[i]){b.classList.add('won');const v=document.createElement('small');v.textContent='★'.repeat(best.levels[i].stars);b.append(v);}b.addEventListener('click',()=>selectStage(i));c.append(b);});}
function selectMode(m){if(!Object.hasOwn(G.MODES,m))return;audio.pause();mode=m;state=G.make(level,false,mode);screen='intro';resetFX();stageButtons();sync();}
function selectStage(i){if(!Number.isInteger(i)||i<0||i>=G.STAGES.length)return;level=i;selectMode('campaign');}
function resetFX(){held.clear();particles=[];rings=[];trails.clear();toastUntil=0;$('toast').hidden=true;}
function start(practice=false){audio.begin(true);last=performance.now();state=G.make(level,practice,mode);screen='game';resetFX();stageButtons();sync();if(!practice)G.launch(state);sync();if(!expanded)arena.scrollIntoView({block:'start'});board.focus({preventScroll:true});if(practice)soundlessToast('MOVE THE PADDLE LEFT OR RIGHT');}
function exitTraining(){selectMode(mode);$('tutorial').focus({preventScroll:true});}
function restart(){if(state.practice)start(true);else start(false);}
function pause(){if(screen==='game'){screen='paused';held.clear();audio.pause();sync();}}
function resume(){if(screen==='paused'){screen='game';audio.resume();last=performance.now();sync();board.focus({preventScroll:true});}}
function launch(){if(screen==='intro'){start(false);return;}if(screen==='paused'){resume();return;}if(screen==='game'){audio.resume();if(G.launch(state))soundlessToast('GO!');sync();}}
function active(){return screen==='game'&&(state.status==='play'||state.status==='ready');}
function overlay(tag,title,copy,stat,action,secondary){$('overlay').hidden=false;set('overlay-tag',tag);set('overlay-title',title);set('overlay-copy',copy);set('overlay-stat',stat);set('overlay-action',action);$('overlay-secondary').hidden=!secondary;if(secondary)set('overlay-secondary',secondary);}
function sync(){
 const stage=G.STAGES[state.level],practice=state.practice,timed=!practice&&state.mode!=='campaign';
 set('stage-tag',practice?'PRACTICE':timed?G.MODES[state.mode].label.toUpperCase():stage.tag);set('stage-name',practice?'Training':timed?'Wave '+state.wave+' · '+stage.name:stage.name);set('score',String(state.score).padStart(5,'0'));set('remaining',G.remaining(state));set('hearts',practice?'∞':'♥ '.repeat(Math.max(0,state.hearts)).trim()||'—');$('hearts').setAttribute('aria-label',practice?'Unlimited practice hearts':state.hearts+' hearts');set('stage-tip-tag',stage.name.toUpperCase());set('stage-tip',stage.tip);$('hud').classList.toggle('timed',timed);$('timer-panel').hidden=!timed;
 if(timed){const left=Math.max(0,state.limit-state.timeElapsed);set('timer',left.toFixed(1));$('timer-panel').classList.toggle('urgent',left<=10);}
 $('hearts').classList.toggle('damaged',!practice&&state.hazardGrace>0);
 set('start',mode==='campaign'?'Start stage '+(level+1)+' →':'Start '+G.MODES[mode].label+' →');set('tutorial',practice?'↻ Restart tutorial':'▸ Play tutorial');set('pause',screen==='paused'?'Resume':'Pause');$('pause').disabled=!['game','paused'].includes(screen);
 $('launch').disabled=!(screen==='intro'||screen==='game'&&state.balls.some(b=>b.docked)&&(!practice||state.lesson===2)||screen==='paused');set('launch',screen==='paused'?'Resume':state.balls.some(b=>b.docked)?'Launch ball':'Ball in play');
 $('left').disabled=$('right').disabled=!active();$('restart').disabled=false;
 $('coach').hidden=!practice||screen==='result';
 if(practice){const steps=[['Move your paddle','Drag left or right on the board, use arrow keys, or hold the ← → buttons.'],['Launch and hit the crystal','Press Launch ball (or Space). Bounce the ball to hit the giant training crystal. Missing is safe.'],['Catch a bonus','Move the paddle under the falling W. Catch it to earn a wider paddle.'],['Dodge the red bomb','Move the paddle away from the falling red bomb. Let it fall off the board. If it hits you, practice retries safely.'],['Training complete','You are ready for the crystal arcade.']];const l=steps[Math.min(4,state.lesson-1)];set('coach-step','TUTORIAL '+Math.min(4,state.lesson)+' / 4');set('coach-title',l[0]);set('coach-copy',l[1]);}
 const activeP=[];if(state.wide>0)activeP.push('Wide '+Math.ceil(state.wide)+'s');if(state.shield)activeP.push('Shield ready');if(state.slow>0)activeP.push('Slow '+Math.ceil(state.slow)+'s');if(state.phaseShot>0)activeP.push('Pierce '+Math.ceil(state.phaseShot)+'s');if(state.balls.length>1)activeP.push(state.balls.length+' balls');set('power-status',activeP.join(' · ')||'No active bonuses.');
 if(screen==='intro'&&timed){overlay(G.MODES[state.mode].label.toUpperCase(),state.mode==='rush'?'Race the reactor!':'Dodge the bomb rain!',state.mode==='rush'?'Chain crystal waves and score as many points as you can in 60 seconds.':'Survive 60 seconds of escalating bombs. Dodge red drops and keep your ball alive.','60 seconds · '+state.hearts+' hearts','Start challenge →','▸ Learn first');}
 else if(screen==='intro'){overlay('STAGE '+String(level+1).padStart(2,'0')+' · '+stage.name.toUpperCase(),'Ready to break?',stage.tip,state.hearts+' hearts · '+G.remaining(state)+' crystals','Launch stage →','▸ Learn first');}
 else if(screen==='paused')overlay('PAUSED','Take a breath','Your ball, hearts and bonuses are preserved.',timed?'Time is paused':'No time pressure','Resume game →',practice?'Exit tutorial':timed?'Restart challenge':'Restart stage');
 else if(screen==='result'){
  if(practice)overlay('TUTORIAL COMPLETE','You’ve got this!','Move, launch, catch bonuses and dodge bombs. Let’s play!','4 / 4 lessons completed',mode==='campaign'?'Play stage '+(level+1)+' →':'Play '+G.MODES[mode].label+' →','Replay tutorial');
  else if(timed){const won=state.status==='won';overlay(won?'TIME COMPLETE':'OUT OF HEARTS',state.mode==='survival'?(won?'Bomb run survived!':'Try the run again!'):'Reactor score',state.mode==='survival'?(won?'You survived the entire bomb storm.':'Dodge red drops and catch shield bonuses.'):'Chain more waves and power-ups to beat this score.',state.score+' pts · '+state.waves+' waves · '+Math.floor(state.timeElapsed)+'s','Play again →','▸ Learn first');}
  else if(state.status==='won')overlay('STAGE CLEARED','Brilliant!','All breakable crystals shattered. On to the next challenge.','★'.repeat(G.stars(state))+' · '+state.score+' points',level<G.STAGES.length-1?'Next stage →':'Play again →','Replay stage');
  else overlay('OUT OF HEARTS','Try again!','Keep the paddle under the ball. Aim from the edges to reach difficult crystals.',state.score+' points · '+G.remaining(state)+' crystals left','Retry stage →','▸ Learn first');
 }else $('overlay').hidden=true;
}
function overlayAction(){if(screen==='intro')start(false);else if(screen==='paused')resume();else if(screen==='result'){if(state.practice)start(false);else if(state.mode==='campaign'&&state.status==='won'&&level<G.STAGES.length-1){level++;start(false);}else start(false);}}
function secondaryAction(){if(screen==='paused'){if(state.practice)exitTraining();else restart();}else if(screen==='result'&&state.practice)start(true);else if(screen==='result'&&state.mode==='campaign'&&state.status==='won')restart();else start(true);}
function background(){
 if(backdrop)ctx.drawImage(backdrop,0,0);else{
 const g=ctx.createLinearGradient(0,0,0,G.H);g.addColorStop(0,'#152048');g.addColorStop(.46,'#0a1632');g.addColorStop(1,'#1d1740');ctx.fillStyle=g;ctx.fillRect(0,0,G.W,G.H);
 for(const s of stars){ctx.globalAlpha=s.a;ctx.fillStyle='#b9daff';ctx.beginPath();ctx.arc(s.x,s.y,s.r,0,Math.PI*2);ctx.fill();}ctx.globalAlpha=1;
 const haze=ctx.createRadialGradient(400,315,10,400,315,350);haze.addColorStop(0,'#204f7633');haze.addColorStop(1,'#0b102000');ctx.fillStyle=haze;ctx.fillRect(0,0,800,580);
 ctx.strokeStyle='#779cef16';ctx.lineWidth=1;for(let y=388;y<580;y+=28){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(800,y);ctx.stroke();}for(let x=-480;x<=1280;x+=88){ctx.beginPath();ctx.moveTo(400+(x-400)*.26,360);ctx.lineTo(x,580);ctx.stroke();}
 ctx.strokeStyle='#6bbfff55';ctx.lineWidth=2;ctx.strokeRect(2,2,796,576);backdrop=document.createElement('canvas');backdrop.width=G.W;backdrop.height=G.H;backdrop.getContext('2d').drawImage(board,0,0);}
 if(state.portalEnabled){for(const p of G.PORTALS){
  const glow=ctx.createRadialGradient(p.x,p.y,4,p.x,p.y,39);glow.addColorStop(0,'#533d9c');glow.addColorStop(.7,'#9b7afb55');glow.addColorStop(1,'#7954e300');ctx.fillStyle=glow;ctx.beginPath();ctx.arc(p.x,p.y,39,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle='#d3b5ff';ctx.lineWidth=3;ctx.beginPath();ctx.arc(p.x,p.y,21,0,Math.PI*2);ctx.stroke();ctx.strokeStyle='#8fc8ff';ctx.setLineDash([5,7]);ctx.beginPath();ctx.arc(p.x,p.y,28,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);text('↔',p.x,p.y,'#f1dcff',18,900);
 }}
 if(state.shield){ctx.strokeStyle='#9fffbf';ctx.lineWidth=4;ctx.shadowColor='#76ffac';ctx.shadowBlur=14;ctx.beginPath();ctx.moveTo(10,G.H-8);ctx.lineTo(G.W-10,G.H-8);ctx.stroke();ctx.shadowBlur=0;}
 if(state.practice&&state.lesson===1){ctx.strokeStyle='#8cf2ff85';ctx.setLineDash([8,7]);ctx.lineWidth=2;ctx.strokeRect(72,490,190,64);ctx.strokeRect(538,490,190,64);ctx.setLineDash([]);text('← MOVE HERE',167,473,'#a9f8ff',16);text('MOVE HERE →',635,473,'#a9f8ff',16);}
}
function crystalPath(g){ctx.beginPath();if(g.r){ctx.arc(g.cx,g.cy,g.r,0,Math.PI*2);}else{g.vertices.forEach((v,i)=>i?ctx.lineTo(v.x,v.y):ctx.moveTo(v.x,v.y));ctx.closePath();}}
function brick(br){
 const p=palette[br.kind]||palette.g,x=br.x,y=br.y,w=br.w,h=br.h,cx=x+w/2,cy=y+h/2,geo=G.geometry(br);
 const labelY=br.shape==='triangle'?cy+5:br.shape==='inverted'?cy-5:cy;
 if(br.kind==='z'&&br.solid===false){ctx.setLineDash([5,4]);ctx.strokeStyle='#b9b9ff80';ctx.lineWidth=2;crystalPath(geo);ctx.stroke();ctx.setLineDash([]);text('◌',cx,labelY,'#b9c9fa91',17,800);return;}
 ctx.save();ctx.shadowColor=p[1];ctx.shadowBlur=br.kind==='x'?0:reduced?3:8;
 const g=ctx.createLinearGradient(x,y,x+w*.2,y+h);g.addColorStop(0,p[1]);g.addColorStop(.5,p[0]);g.addColorStop(1,'#0b2347');ctx.fillStyle=g;crystalPath(geo);ctx.fill();ctx.shadowBlur=0;
 ctx.clip();
 if(geo.r){
  const shine=ctx.createRadialGradient(cx-7,cy-8,1,cx,cy,geo.r);shine.addColorStop(0,'#ffffffa0');shine.addColorStop(.52,'#ffffff18');shine.addColorStop(1,'#06142b65');ctx.fillStyle=shine;ctx.fillRect(x,y,w,h);
  ctx.strokeStyle='#ffffff55';ctx.lineWidth=1;ctx.beginPath();ctx.arc(cx-2,cy-2,geo.r*.7,Math.PI*1.0,Math.PI*1.65);ctx.stroke();
 }else{
  geo.vertices.forEach((a,i)=>{const b=geo.vertices[(i+1)%geo.vertices.length];ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.lineTo(cx+3,cy-3);ctx.closePath();ctx.fillStyle=['#ffffff29','#ffffff12','#000b2524','#000b2548','#ffffff19','#ffffff34','#ffffff25'][i%7];ctx.fill();ctx.strokeStyle='#ffffff18';ctx.lineWidth=.75;ctx.stroke();});
 }
 ctx.restore();crystalPath(geo);ctx.strokeStyle=p[2];ctx.lineWidth=1.2;ctx.stroke();
 if(br.kind==='a'){text(br.hp>1?'Ⅱ':'Ⅰ',cx,labelY,p[2],14,900);}
 if(br.kind==='p'){text('✦',cx,labelY,'#edfff1',18,900);}
 if(br.kind==='x'){text('▰',cx,labelY,'#b6c4d7',14,900);}
 if(br.kind==='b'){text('✷',cx,labelY,'#ffe0ff',20,900);}
 if(br.kind==='m'){text('↔',cx,labelY,'#f2e9ff',18,900);}
 if(br.kind==='h'){text('!',cx,labelY,'#fff0f4',19,950);}
 if(br.kind==='z'){text('◌',cx,labelY,'#e7edff',18,900);}
 if(br.kind==='c'){text('CORE '+br.hp,cx,labelY,'#fff1ff',10,950);}
}
function drawPaddle(){const p=state.paddle,x=p.x-p.w/2;ctx.shadowColor=state.wide>0?'#8df1ff':'#82baff';ctx.shadowBlur=18;const g=ctx.createLinearGradient(x,p.y,x,p.y+14);g.addColorStop(0,'#e5fbff');g.addColorStop(.40,'#9be9ff');g.addColorStop(1,'#389bc1');fill(x,p.y,p.w,14,7,g);ctx.shadowBlur=0;fill(x+5,p.y+3,Math.max(1,p.w-10),3,2,'#ffffffbd');fill(p.x-13,p.y+8,26,3,2,'#244a9c');if(state.balls.some(b=>b.docked)){ctx.strokeStyle='#bed9ff80';ctx.setLineDash([4,6]);ctx.beginPath();ctx.moveTo(p.x,p.y-25);ctx.lineTo(p.x+(state.practice?0:70),p.y-175);ctx.stroke();ctx.setLineDash([]);text('LAUNCH',p.x,p.y+33,'#b5dcff',11,800);}}
function drawBall(b){if(!reduced&&!b.docked){let list=trails.get(b)||[];list.push({x:b.x,y:b.y});if(list.length>10)list.shift();trails.set(b,list);list.forEach((p,i)=>{ctx.fillStyle='rgba(158,219,255,'+(.04+i*.028)+')';ctx.beginPath();ctx.arc(p.x,p.y,3+i*.42,0,Math.PI*2);ctx.fill();});}ctx.shadowColor=state.phaseShot>0?'#ff9cff':'#a7edff';ctx.shadowBlur=state.phaseShot>0?24:17;const g=ctx.createRadialGradient(b.x-2,b.y-3,1,b.x,b.y,11);g.addColorStop(0,'#fff');g.addColorStop(.6,state.phaseShot>0?'#ffe2ff':'#d8fbff');g.addColorStop(1,state.phaseShot>0?'#e58bff':'#79bcff');ctx.fillStyle=g;ctx.beginPath();ctx.arc(b.x,b.y,G.R,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;}
function drawDrop(d){if(d.kind==='bomb'){
 const pulse=.65+.35*Math.sin(state.elapsed*8+d.id);ctx.strokeStyle='#ff6285';ctx.globalAlpha=.55;ctx.setLineDash([4,7]);ctx.beginPath();ctx.moveTo(d.x,d.y+16);ctx.lineTo(d.x,G.PY);ctx.stroke();ctx.setLineDash([]);ctx.globalAlpha=1;
 ctx.shadowColor='#ff4269';ctx.shadowBlur=15+5*pulse;ctx.fillStyle='#ff496a';ctx.beginPath();ctx.arc(d.x,d.y,15,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;
 ctx.fillStyle='#5d172b';ctx.beginPath();ctx.arc(d.x,d.y,11,0,Math.PI*2);ctx.fill();text('!',d.x,d.y,'#fff1f4',17,950);ctx.strokeStyle='#ffabbb';ctx.lineWidth=2;ctx.beginPath();ctx.arc(d.x,d.y,15,0,Math.PI*2);ctx.stroke();return;
 }const p=powers[d.kind];ctx.shadowColor=p[1];ctx.shadowBlur=15;fill(d.x-15,d.y-13,30,26,7,p[1]);ctx.shadowBlur=0;text(p[0],d.x,d.y,'#12203b',15,900);ctx.strokeStyle='#ffffff90';rect(d.x-15,d.y-13,30,26,7);ctx.stroke();}
function effects(events){
 for(const e of events){audio.play(e);if(e.type==='break'||e.type==='armor'){const col=(palette[e.kind]||palette.a)[1];const n=e.type==='armor'?5:reduced?5:13;for(let i=0;i<n&&particles.length<220;i++){const a=(i/n)*Math.PI*2+e.x*.014;particles.push({x:e.x,y:e.y,vx:Math.cos(a)*(55+i*7),vy:Math.sin(a)*(55+i*7),life:.42+i*.012,max:.6,c:col,r:2+i%3});}if(rings.length<30)rings.push({x:e.x,y:e.y,r:8,life:.36,c:col});if(e.combo>=4&&e.combo%4===0)soundlessToast(e.combo+' CRYSTAL COMBO!');}
 else if(e.type==='power')soundlessToast(powers[e.kind][2]);else if(e.type==='life')soundlessToast('ONE HEART LOST · LAUNCH AGAIN');else if(e.type==='shield')soundlessToast('SHIELD SAVED YOUR BALL!');else if(e.type==='focus')soundlessToast('FINAL CRYSTAL · AIM ASSIST');else if(e.type==='practice-retry')soundlessToast('NO PENALTY · LAUNCH AGAIN');else if(e.type==='bomb-warning')soundlessToast('RED BOMB · DODGE!');
 else if(e.type==='bomb-hit'){soundlessToast('BOMB HIT · ONE HEART LOST');if(rings.length<30)rings.push({x:e.x,y:e.y,r:12,life:.5,c:'#ff6180'});}
 else if(e.type==='practice-bomb')soundlessToast('NO PENALTY · MOVE AWAY THIS TIME');
 else if(e.type==='portal'){soundlessToast('WARP PORTAL!');if(rings.length<30)rings.push({x:e.x,y:e.y,r:10,life:.5,c:'#c8a3ff'});}
 else if(e.type==='wave')soundlessToast('WAVE '+e.wave+' · +500 POINTS');
 else if(e.type==='lesson')soundlessToast(e.lesson===2?'GREAT! NOW LAUNCH':e.lesson===3?'NICE HIT! CATCH THE W':e.lesson===4?'BONUS CAUGHT! DODGE THE RED BOMB':'TUTORIAL COMPLETE');}
}
function drawEffects(dt){for(const p of particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=60*dt;p.life-=dt;ctx.globalAlpha=Math.max(0,p.life/p.max);fill(p.x,p.y,p.r,p.r,1,p.c);}ctx.globalAlpha=1;particles=particles.filter(p=>p.life>0);for(const r of rings){r.r+=90*dt;r.life-=dt;ctx.globalAlpha=Math.max(0,r.life/.36);ctx.strokeStyle=r.c;ctx.lineWidth=2;ctx.beginPath();ctx.arc(r.x,r.y,r.r,0,Math.PI*2);ctx.stroke();}ctx.globalAlpha=1;rings=rings.filter(r=>r.life>0);}
function render(dt){background();for(const b of state.bricks)if(b.alive)brick(b);for(const d of state.drops)drawDrop(d);drawPaddle();for(const b of state.balls)drawBall(b);for(const b of trails.keys())if(!state.balls.includes(b))trails.delete(b);drawEffects(dt);}
function frame(now){
 const realDt=Math.max(0,(now-last)/1000),dt=Math.min(.06,realDt);last=now;
 if(active()&&!fullTransition){const dir=(held.has('right')?1:0)-(held.has('left')?1:0);if(dir)G.move(state,state.paddle.x+dir*565*dt);G.step(state,dt,realDt);
  const e=state.events.splice(0);if(e.length)effects(e);
  if(['won','lost','tutorial-done'].includes(state.status)){screen='result';held.clear();audio.finish();if(state.status==='won'||state.mode!=='campaign'&&!state.practice)save();}
  sync();
 }
 if(toastUntil&&now>toastUntil){$('toast').hidden=true;toastUntil=0;}
 render(screen==='paused'?0:dt);requestAnimationFrame(frame);
}
function movePointer(e){if(!active())return;const r=board.getBoundingClientRect();G.move(state,(e.clientX-r.left)*G.W/r.width);sync();}
board.addEventListener('pointerdown',e=>{if(!active())return;board.setPointerCapture?.(e.pointerId);movePointer(e);});
board.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'||e.buttons||board.hasPointerCapture?.(e.pointerId))movePointer(e);});
board.addEventListener('pointerup',e=>{if(board.hasPointerCapture?.(e.pointerId))board.releasePointerCapture(e.pointerId);});
for(const side of ['left','right']){const b=$(side);b.addEventListener('pointerdown',e=>{if(!active())return;e.preventDefault();b.setPointerCapture?.(e.pointerId);held.add(side);G.move(state,state.paddle.x+(side==='right'?38:-38));});for(const event of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(event,()=>held.delete(side));b.addEventListener('click',e=>{if(e.detail===0&&active())G.move(state,state.paddle.x+(side==='right'?65:-65));});}
window.addEventListener('keydown',e=>{if($('help-dialog').open||['INPUT','TEXTAREA','SELECT'].includes(e.target?.tagName))return;const key=e.key.toLowerCase();if(['arrowleft','a','arrowright','d'].includes(key)){if(active()){e.preventDefault();held.add(key==='arrowright'||key==='d'?'right':'left');}return;}if(key===' '&&!e.repeat&&!['BUTTON','A'].includes(e.target?.tagName)){e.preventDefault();launch();}else if(key==='p'&&!e.repeat){e.preventDefault();screen==='paused'?resume():pause();}});
window.addEventListener('keyup',e=>{const key=e.key.toLowerCase();if(key==='arrowleft'||key==='a')held.delete('left');if(key==='arrowright'||key==='d')held.delete('right');});window.addEventListener('blur',()=>{held.clear();if(!fullTransition)pause();});document.addEventListener('visibilitychange',()=>{if(document.hidden&&!fullTransition)pause();});
function nativeFull(){return (document.fullscreenElement||document.webkitFullscreenElement)===arena;}
let returnScroll=0,wasNative=false;
function updateFull(on){
 if(on===expanded)return;
 expanded=on;held.clear();document.body.classList.toggle('expanded',on);
 const button=$('fullscreen');button.setAttribute('aria-pressed',String(on));button.setAttribute('aria-label',on?'Exit game fullscreen':'Enter game fullscreen');button.title=on?'Exit game fullscreen (Esc)':'Game fullscreen';
 if(on){if(active())board.focus({preventScroll:true});}
 else {wasNative=false;window.scrollTo(0,returnScroll);button.focus({preventScroll:true});}
 last=performance.now();
}
async function toggleFull(){
 if(fullTransition)return;
 fullTransition=true;held.clear();
 try{
  if(expanded){
   if(nativeFull()){const end=document.exitFullscreen||document.webkitExitFullscreen;if(end){try{await end.call(document);}catch{return;}}}
   if(!nativeFull())updateFull(false);
   return;
  }
  returnScroll=window.scrollY;
  const request=arena.requestFullscreen||arena.webkitRequestFullscreen;
  if(request){try{await request.call(arena);wasNative=nativeFull();if(wasNative){updateFull(true);return;}}catch{/* fit-to-window fallback */}}
  updateFull(true);
 }finally{fullTransition=false;last=performance.now();}
}
function onFullChange(){
 if(nativeFull()){wasNative=true;updateFull(true);}
 else if(wasNative){updateFull(false);}
}
document.addEventListener('fullscreenchange',onFullChange);document.addEventListener('webkitfullscreenchange',onFullChange);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&expanded&&!nativeFull()&&!$('help-dialog').open){e.preventDefault();updateFull(false);}});
$('fullscreen').addEventListener('click',toggleFull);
for(const b of document.querySelectorAll('[data-mode]'))b.addEventListener('click',()=>selectMode(b.dataset.mode));
$('tutorial').addEventListener('click',()=>start(true));$('start').addEventListener('click',()=>start(false));$('exit-tutorial').addEventListener('click',exitTraining);$('launch').addEventListener('click',launch);$('restart').addEventListener('click',restart);$('pause').addEventListener('click',()=>screen==='paused'?resume():pause());$('overlay-action').addEventListener('click',overlayAction);$('overlay-secondary').addEventListener('click',secondaryAction);
const openHelp=()=>{pause();if(!$('help-dialog').open)$('help-dialog').showModal();};$('help').addEventListener('click',openHelp);$('board-help').addEventListener('click',openHelp);$('help-close').addEventListener('click',()=>$('help-dialog').close());$('help-practice').addEventListener('click',()=>{$('help-dialog').close();start(true);});
$('reset-saves').addEventListener('click',()=>{if(!window.confirm('Clear only Prism Break campaign and challenge records in this browser?'))return;try{localStorage.removeItem(G.STORE);}catch{storageOK=false;}best=G.blank();stageButtons();doneRecords();set('storage','Prism Break records cleared.');});
stageButtons();doneRecords();sync();render(0);requestAnimationFrame(frame);
})();
