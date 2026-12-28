(function(){
'use strict';
const G=globalThis.Foldline,levels=globalThis.FoldlineLevels,$=id=>document.getElementById(id),arena=$('arena'),board=$('board');
if(!G||!levels||!globalThis.FoldlineAudio){return;}
const actNames=['01 · Mirrors','02 · Key signals','03 · Locked routes','04 · Constellations'];
const guidedCount=8;
const simpleGate=id=>id[0]==='x'?'Flip left ↔ right':id[0]==='y'?'Flip up ↕ down':id==='d'?'Flip across rising diagonal':id==='a'?'Flip across falling diagonal':id==='r'?'Turn right 90°':'Turn left 90°';
const gateLabel=id=>simpleGate(id)+(level.gates.filter(g=>g[0]===id[0]).length>1?' · '+id[1]:'');
const guideWhy=id=>id[0]==='x'?'The purple vertical line flips your shape left/right.':id[0]==='y'?'The horizontal line flips your shape up/down.':id==='d'||id==='a'?'The diagonal line flips your shape across it.':'The purple circle marks the center of the turn.';
const actionName=id=>id==='r'||id==='l'?'Turn shape':'Flip shape';
let guideSkipped=false,guideRoute=null;
const beginner=()=>lesson<0&&mode==='campaign'&&index<guidedCount;
const guided=()=>!guideSkipped&&(lesson>=0||beginner());
const unlimited=()=>lesson>=0||beginner();
function nextGuide(){
 if(!guided()||run.status!=='play')return null;
 const key=G.stateKey(run.p,run.mask);if(guideRoute?.key!==key)guideRoute={key,gate:G.solve(level,run)?.[0]??null};
 return guideRoute.gate;
}
const C={cyan:'#7ce8d2',gold:'#ffdb8b',violet:'#c8a3ff',red:'#f27c88',muted:'#8ca1c5'};
let mode='campaign',index=0,lesson=-1,level=levels[0],run=G.makeRun(level),selected=level.gates[0],screen='welcome',focusMode=false,changingFull=false,wasNative=false,scrollBefore=0,storageOK=true,records=G.clean(null,levels.length),day=new Date().toISOString().slice(0,10),labSeed=Date.now()>>>0;
try{records=G.clean(localStorage.getItem(G.STORE),levels.length);}catch{storageOK=false;$('storage').textContent='Local storage is unavailable. Records are session-only.';}
const set=(id,t)=>{const e=$(id),v=String(t);if(e.textContent!==v)e.textContent=v;};
const audio=globalThis.FoldlineAudio.create(window,p=>{
 for(const [id,key,label] of [['music','music','Music'],['sfx','effects','SFX']]){const b=$(id);b.setAttribute('aria-pressed',String(p[key]&&!p.unavailable));b.disabled=p.unavailable;set(id,label+(p.unavailable?' unavailable':p[key]?' on':' off'));}
 $('audio-retry').hidden=!p.blocked||p.unavailable;$('silent-audio').hidden=!p.silentSupported;$('silent-audio').setAttribute('aria-pressed',String(p.silentPlayback));set('silent-audio','Play in Silent Mode: '+(p.silentPlayback?'on':'off'));
});
const svgNS='http://www.w3.org/2000/svg';
function el(name,attrs={},text){const e=document.createElementNS(svgNS,name);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));if(text!==undefined)e.textContent=String(text);return e;}
const X=x=>68+x*48,Y=y=>452-y*48;
const add=(parent,name,attrs,text)=>{const e=el(name,attrs,text);parent.append(e);return e;};
function drawTile(parent,p,attrs){return add(parent,'rect',{x:X(p[0])-21,y:Y(p[1])-21,width:42,height:42,rx:8,...attrs});}
function diamond(parent,p,color,fill='none',size=10){const x=X(p[0]),y=Y(p[1]);add(parent,'path',{d:'M'+x+' '+(y-size)+'L'+(x+size)+' '+y+'L'+x+' '+(y+size)+'L'+(x-size)+' '+y+'Z',fill,stroke:color,'stroke-width':2});}
function drawGate(parent,id,on){
 const col=on?C.violet:'#8ca1c5',o=on?.95:.28,sw=on?3:1.4,dash=on?'8 6':'5 8';
 if(id==='r'||id==='l'){add(parent,'circle',{cx:X(4),cy:Y(4),r:30,fill:'none',stroke:col,'stroke-width':sw,'stroke-dasharray':dash,opacity:o});add(parent,'text',{x:X(4),y:Y(4)+8,'font-size':25,'text-anchor':'middle',fill:col,opacity:o},id==='r'?'↻':'↺');return;}
 let x1,y1,x2,y2;
 if(id[0]==='x'){x1=x2=X(Number(id[1]));y1=44;y2=476;}
 else if(id[0]==='y'){y1=y2=Y(Number(id[1]));x1=44;x2=476;}
 else if(id==='d'){x1=44;y1=476;x2=476;y2=44;}else{x1=44;y1=44;x2=476;y2=476;}
 add(parent,'line',{x1,y1,x2,y2,stroke:col,'stroke-width':sw,'stroke-dasharray':dash,opacity:o,'stroke-linecap':'round'});
}
function draw(){
 const frag=document.createDocumentFragment();add(frag,'rect',{x:36,y:36,width:448,height:448,rx:15,fill:'#121f37',stroke:'#536989','stroke-width':1.5});
 for(let y=0;y<9;y++)for(let x=0;x<9;x++)add(frag,'rect',{x:X(x)-23,y:Y(y)-23,width:46,height:46,rx:4,fill:(x+y)%2?'#192943':'#17263e',stroke:'#283c56','stroke-width':.8});
 if(!guided())for(let i=0;i<9;i++){add(frag,'text',{x:X(i),y:505,fill:'#a8bbd2','font-size':12,'text-anchor':'middle'},i);add(frag,'text',{x:22,y:Y(i)+4,fill:'#a8bbd2','font-size':12,'text-anchor':'middle'},i);}
 if(!guided()){add(frag,'text',{x:488,y:505,fill:C.cyan,'font-size':12,'font-weight':800},'x →');add(frag,'text',{x:8,y:29,fill:C.cyan,'font-size':12,'font-weight':800},'y ↑');}else{add(frag,'text',{x:36,y:25,fill:C.cyan,'font-size':15,'font-weight':850},'TEAL SHAPE → GOLD OUTLINE');}
 for(const id of level.gates)if(id!==selected)drawGate(frag,id,false);
 for(const p of level.blocks){drawTile(frag,p,{fill:'#562b49',stroke:'#b95573','stroke-width':2});const [x,y]=p;add(frag,'path',{d:'M'+(X(x)-13)+' '+(Y(y)-13)+'l26 26m0-26-26 26',stroke:'#f48394','stroke-width':2.2,opacity:.8});}
 for(let i=0;i<level.seals.length;i++){const p=level.seals[i],used=!!(run.mask&(1<<i)),x=X(p[0]),y=Y(p[1]);add(frag,'circle',{cx:x,cy:y,r:17,fill:used?'#124b4b':'#1c5865',stroke:used?'#82c9ba':'#85f0ed','stroke-width':2.3,'stroke-dasharray':used?'4 3':'none'});add(frag,'text',{x,y:y+5,'font-size':18,'font-weight':800,fill:used?'#83d3c4':'#98ffff','text-anchor':'middle'},used?'✓':'✦');}
 if(selected)drawGate(frag,selected,true);
 for(const p of level.target)drawTile(frag,p,{fill:'#ffdb8b0c',stroke:C.gold,'stroke-width':2.7,'stroke-dasharray':'6 4'});
 diamond(frag,level.target[0],C.gold,'#5c513b',11);
 const preview=selected&&screen==='play'?G.preview(level,run,selected):null;
 if(preview?.p)for(const p of preview.p){if(!G.inBoard(p))continue;drawTile(frag,p,{fill:preview.valid?'#c8a3ff16':'#f27c8823',stroke:preview.valid?C.violet:C.red,'stroke-width':2.4,'stroke-dasharray':'4 4'});}
 if(preview?.p&&G.inBoard(preview.p[0]))diamond(frag,preview.p[0],preview.valid?C.violet:C.red,'#594a86',8);
 for(const p of run.p){drawTile(frag,p,{fill:'#237e85',stroke:C.cyan,'stroke-width':2.2});add(frag,'path',{d:'M'+(X(p[0])-17)+' '+(Y(p[1])+13)+'l30 -30v30z',fill:'#5cd8c025'});}
 diamond(frag,run.p[0],'#e9fff7','#e7fdf6',9);
 // Redraw the gold outlines last, so an overlapping cell remains legible.
 for(const p of level.target)drawTile(frag,p,{fill:'none',stroke:C.gold,'stroke-width':2.4,'stroke-dasharray':'6 4'});
 diamond(frag,level.target[0],C.gold,'none',14);
 board.replaceChildren(frag);
 const marker=run.p[0],goal=level.target[0];board.setAttribute('aria-label','Coordinate grid. Marked stencil at ('+marker.join(', ')+'); dock marker at ('+goal.join(', ')+'). '+level.blocks.length+' barriers, '+level.seals.length+' seals.');
}
function save(){if(storageOK)try{localStorage.setItem(G.STORE,JSON.stringify(records));}catch{storageOK=false;set('storage','Unable to save records; they remain in this tab.');}}
function stats(){const won=records.levels.filter(Boolean),total=won.reduce((n,r)=>n+r.stars,0);set('total-stars',total+' / 72');set('total-cleared',won.length+' of 24 puzzles solved');$('campaign-progress').value=won.length;set('level-stars',(records.levels[index]?.stars||0)+' ★');}
function refreshLevelButtons(){
 const frag=document.createDocumentFragment();
 for(let act=0;act<4;act++){const group=document.createElement('div');group.className='act';const h=document.createElement('h3');h.textContent=actNames[act];group.append(h);const grid=document.createElement('div');grid.className='act-grid';
 // Acts 1/2/3/4 contain 8, 6, 5, and 5 puzzles respectively.
 const limits=[0,8,14,19,24];
 for(let i=limits[act];i<limits[act+1];i++){const b=document.createElement('button');b.type='button';b.className='level'+(records.levels[i]?' done':'');b.dataset.level=String(i);b.setAttribute('aria-pressed',String(mode==='campaign'&&lesson<0&&index===i));b.setAttribute('aria-label','Puzzle '+(i+1)+': '+levels[i].name+(records.levels[i]?', '+records.levels[i].stars+' stars':''));b.textContent=String(i+1).padStart(2,'0');if(records.levels[i]){const small=document.createElement('small');small.textContent='★'.repeat(records.levels[i].stars);b.append(small);}b.addEventListener('click',()=>{mode='campaign';index=i;startLevel(levels[i]);});grid.append(b);}group.append(grid);frag.append(group);
 }$('level-grid').replaceChildren(frag);stats();
}
function modeUI(){
 for(const b of document.querySelectorAll('[data-mode]'))b.setAttribute('aria-pressed',String(b.dataset.mode===mode&&lesson<0));
 $('campaign-panel').hidden=mode!=='campaign'||lesson>=0;$('challenge-panel').hidden=mode==='campaign'||lesson>=0;
 $('lab-label').hidden=mode!=='lab';$('remix').hidden=mode!=='lab';set('challenge-title',mode==='daily'?'Daily Signal':'Endless Lab');
 if(mode==='daily'){set('challenge-description','One reproducible puzzle each UTC day. '+day+' · Find the shortest route.');const r=records.daily?.day===day?records.daily:null;set('challenge-record',r?'Today: '+r.stars+' ★ / '+r.moves+' folds':'No solution recorded today.');}
 else if(mode==='lab'){set('challenge-description','Remix a new solvable board at any time.');set('challenge-record','Lab boards are practice: campaign records stay separate.');}
}
function gatesUI(){
 const frag=document.createDocumentFragment();level.gates.forEach((id,i)=>{const b=document.createElement('button');b.type='button';b.className='gate';b.dataset.gate=id;b.setAttribute('aria-label',(i+1)+': '+gateLabel(id));const icon=document.createElement('span');icon.className='gate-symbol';icon.textContent=G.gates[id][0];const name=document.createElement('span');name.textContent=gateLabel(id);const key=document.createElement('span');key.className='gate-key';key.textContent=String(i+1);b.append(icon,name,key);b.addEventListener('click',()=>select(id));frag.append(b);});$('gates').replaceChildren(frag);
}
function status(msg){set('feedback',msg);}
function sync(){
 const live=screen==='play',tutorial=lesson>=0,guide=guided(),next=nextGuide();
 arena.classList.toggle('guided',guide);
 set('stage-tag',tutorial?'TUTORIAL':beginner()?'GUIDED LEVEL '+(index+1):mode==='daily'?'DAILY SIGNAL':mode==='lab'?'ENDLESS LAB':'ACT '+(level.tier+1)+' / 4');
 set('stage-title',level.name);set('moves-left',unlimited()?'∞':Math.max(0,level.budget-run.moves));set('par',unlimited()?'—':level.par);set('seal-count',run.mask.toString(2).split('1').length-1+' / '+level.seals.length);
 $('pause').disabled=!['play','paused'].includes(screen);set('pause',screen==='paused'?'Resume':'Pause');
 $('coach').hidden=!guide||screen!=='play';
 if(guide){
  set('lesson-number',tutorial?'LESSON '+(lesson+1)+' / 3':'GUIDED LEVEL '+(index+1)+' / '+guidedCount);
  set('lesson-title',next?(selected===next?'Step '+(run.moves+1)+': make the move':'Step '+(run.moves+1)+': choose the highlighted gate'):'Try undo to find a route');
  set('lesson-copy',next?(selected===next?(level.seals.length&&G.preview(level,run,next).mask!==run.mask?'Land the white diamond on the teal star. ':guideWhy(next)+' ')+'Press '+actionName(next)+' when ready.':'Tap “'+gateLabel(next)+'”, then '+actionName(next)+'.'):'Undo your last move or restart. There is no move limit.');
  set('tutorial-exit',tutorial?'Skip / exit':'Hide guide');
 }
 $('legend-seals').hidden=!level.seals.length;$('legend-barriers').hidden=!level.blocks.length;
 $('math-panel').hidden=guide;

 const n=selected?G.preview(level,run,selected):null;
 for(const b of $('gates').querySelectorAll('button')){b.disabled=!live;b.setAttribute('aria-pressed',String(selected===b.dataset.gate));b.classList.toggle('illegal',!G.preview(level,run,b.dataset.gate).valid);b.classList.toggle('guide-pick',guide&&live&&b.dataset.gate===next&&selected!==next);}
 $('commit').disabled=!live||!n?.valid;set('commit',actionName(selected)+' →');$('commit').classList.toggle('guide-pick',guide&&live&&next===selected);
 $('undo').disabled=!live||!run.history.length;$('hint').disabled=!live;$('restart').disabled=screen==='welcome';
 if(selected){set('formula',guide?simpleGate(selected):G.gates[selected][2]);const marker=run.p[0],dst=n?.p?.[0];set('coordinate',dst?'Marked corner: ('+marker.join(', ')+') → ('+dst.join(', ')+')':'');set('landing',n?.reason||'');$('landing').classList.toggle('blocked',!n?.valid);set('math-title',selected==='r'||selected==='l'?'Rotation':'Reflection');set('math-copy',G.gates[selected][2]+' Distances and angles are preserved.');}
 draw();modeUI();
}
function overlay(tag,title,copy,detail,action,secondary,stars){$('overlay').hidden=false;set('overlay-tag',tag);set('overlay-title',title);set('overlay-copy',copy);set('overlay-detail',detail||'');set('overlay-action',action);set('overlay-secondary',secondary||'');$('overlay-secondary').hidden=!secondary;$('overlay-skip').hidden=lesson<0;$('result-stars').hidden=!stars;if(stars)set('result-stars','★'.repeat(stars)+'☆'.repeat(3-stars));}
function startLevel(l){level=l;run=G.makeRun(l);guideSkipped=false;guideRoute=null;selected=l.gates[0];screen='play';$('overlay').hidden=true;audio.begin(true);gatesUI();refreshLevelButtons();status('Match the teal shape to the gold outline.');sync();if(!focusMode)arena.scrollIntoView({block:'start',behavior:'auto'});}
function tutorialStart(i=0){lesson=i;startLevel(G.TUTORIAL[i]);}
function exitTutorial(){if(lesson<0){guideSkipped=true;sync();return;}lesson=-1;startLevel(currentModeLevel());}
function currentModeLevel(){
 if(mode==='daily')return dailyLevel();
 if(mode==='lab')return labLevel(false);
 return levels[index];
}
function dailyLevel(){const seed=G.dateSeed(day),l=G.generate(seed,0,'Daily Signal');return l||G.generate(1,0,'Daily Signal');}
function labLevel(remix){if(remix)labSeed=(labSeed+0x9e3779b9)>>>0;const tier=Number($('difficulty').value);return G.generate(labSeed,tier,'Lab '+(labSeed%10000).toString().padStart(4,'0'))||G.generate(1,tier,'Lab remix');}
function select(id){if(screen!=='play'||!level.gates.includes(id))return;selected=id;const n=G.preview(level,run,id);audio.play(n.valid?'select':'blocked');status(n.valid?'Preview the purple outline, then '+actionName(id).toLowerCase()+'.':n.reason);sync();}
function commit(){
 if(screen!=='play')return;
 const res=G.step(level,run,selected,unlimited());if(!res.ok){audio.play('blocked');status(res.reason);return;}audio.play(res.reason==='Seal collected!'?'seal':'fold');board.classList.remove('flash');void board.getBoundingClientRect();board.classList.add('flash');
 status(res.reason==='Seal collected!'?'Seal collected! The dock unlocks after every seal.':'Move '+run.moves+' · keep matching the gold outline.');
 if(run.status==='won')finish();else if(run.status==='lost'){screen='lost';audio.play('failure');audio.finish();overlay('OUT OF MOVES','Try a new route','Your stencil has not reached the dock yet. Undo the last move or reset the board.','Every correct landing gets you closer.','Restart puzzle','Undo last fold');}
 sync();
}
function finish(){
 screen='won';const mark=G.stars(level,run);audio.play('success');audio.finish();
 if(lesson>=0){overlay('LESSON COMPLETE',lesson===2?'You are ready!':'Great reflection!','You matched the marked shape, not just its position.',lesson===2?'Practice never changes your campaign record.':'Next lesson adds a new decision.',lesson===2?'Start adventure →':'Next lesson →','Replay lesson',lesson===2?3:0);return;}
 const rec={moves:run.moves,stars:mark};if(mode==='campaign'){records.levels[index]=G.better(records.levels[index],rec);save();}
 else if(mode==='daily'){const old=records.daily?.day===day?records.daily:null;records.daily={day,...G.better(old,rec)};save();}
 refreshLevelButtons();overlay('DOCK COMPLETE','You matched the shape!',run.moves+' move'+(run.moves===1?'':'s')+' · best route '+level.par+' · '+run.hints+' hint'+(run.hints===1?'':'s'),mark===3?'Perfect route!': 'Try fewer moves to earn more stars.',mode==='campaign'&&index<levels.length-1?'Next puzzle →':mode==='lab'?'New puzzle →':'Play again →','Replay puzzle',mark);
}
function undo(){if(!G.undo(run))return;screen='play';$('overlay').hidden=true;audio.resume();audio.play('undo');status('Undo restored the stencil and collected seals.');sync();}
function hint(){if(screen!=='play')return;const id=G.hint(level,run,unlimited());if(id){selected=id;audio.play('hint');status('Hint: choose '+gateLabel(id)+' then '+actionName(id).toLowerCase()+'.');}else{status('No route fits the remaining folds. Undo or restart.');audio.play('blocked');}sync();}
function restart(){if(screen==='welcome')return;startLevel(level);}
function pause(){if(screen!=='play')return;screen='paused';audio.pause();overlay('PAUSED','Take your time','Your stencil, seals and folds are preserved.','There is no time limit.','Resume puzzle →','Restart puzzle');sync();}
function resume(){if(screen!=='paused')return;screen='play';$('overlay').hidden=true;audio.resume();sync();}
function overlayAction(){
 if(screen==='welcome'){lesson=-1;mode='campaign';startLevel(levels[index]);}
 else if(screen==='paused')resume();
 else if(screen==='lost')restart();
 else if(screen==='won'){
  if(lesson>=0){if(lesson<2)tutorialStart(lesson+1);else{lesson=-1;mode='campaign';index=0;startLevel(levels[0]);}}
  else if(mode==='campaign'&&index<levels.length-1){index++;startLevel(levels[index]);}
  else if(mode==='lab')startLevel(labLevel(true));else restart();
 }
}
function overlaySecondary(){if(screen==='welcome')tutorialStart();else if(screen==='lost')undo();else restart();}
function setMode(m){if(!['campaign','daily','lab'].includes(m))return;lesson=-1;mode=m;startLevel(currentModeLevel());}
function openHelp(){if(!$('help-dialog').open){if(screen==='play')audio.pause();$('help-dialog').showModal();}}
function nativeFull(){return(document.fullscreenElement||document.webkitFullscreenElement)===arena;}
function applyFull(on){if(focusMode===on)return;focusMode=on;document.body.classList.toggle('focused',on);arena.classList.toggle('focused',on);const b=$('fullscreen');b.setAttribute('aria-pressed',String(on));b.setAttribute('aria-label',on?'Exit game fullscreen':'Enter game fullscreen');b.title=on?'Exit game fullscreen (Esc)':'Game fullscreen';if(!on){wasNative=false;window.scrollTo(0,scrollBefore);b.focus({preventScroll:true});}}
async function fullscreen(){if(changingFull)return;changingFull=true;try{if(focusMode){if(nativeFull()){const exit=document.exitFullscreen||document.webkitExitFullscreen;if(exit)try{await exit.call(document);}catch{return;}}if(!nativeFull())applyFull(false);return;}scrollBefore=window.scrollY;const req=arena.requestFullscreen||arena.webkitRequestFullscreen;if(req)try{await req.call(arena);wasNative=nativeFull();if(wasNative){applyFull(true);return;}}catch{}applyFull(true);}finally{changingFull=false;}}
const fullChange=()=>{if(nativeFull()){wasNative=true;applyFull(true);}else if(wasNative)applyFull(false);};
document.addEventListener('fullscreenchange',fullChange);document.addEventListener('webkitfullscreenchange',fullChange);
document.addEventListener('visibilitychange',()=>{if(document.hidden&&screen==='play')pause();});
window.addEventListener('keydown',e=>{if($('help-dialog').open||['INPUT','SELECT','TEXTAREA'].includes(e.target?.tagName)||e.ctrlKey||e.metaKey||e.altKey||e.repeat)return;if(e.key==='Escape'&&focusMode&&!nativeFull()){e.preventDefault();applyFull(false);return;}const k=e.key.toLowerCase();if(k==='p'){e.preventDefault();screen==='paused'?resume():pause();return;}if(screen!=='play')return;if(/^[1-5]$/.test(k)){const id=level.gates[Number(k)-1];if(id){e.preventDefault();select(id);board.focus({preventScroll:true});}}else if(k==='enter'&&(!['BUTTON','A'].includes(e.target?.tagName)||e.target?.dataset.gate===selected)){e.preventDefault();commit();}else if(k==='u'){e.preventDefault();undo();}else if(k==='h'){e.preventDefault();hint();}else if(k==='r'){e.preventDefault();restart();}});
for(const b of document.querySelectorAll('[data-mode]'))b.addEventListener('click',()=>setMode(b.dataset.mode));
$('tutorial-start').addEventListener('click',()=>tutorialStart());$('tutorial-exit').addEventListener('click',exitTutorial);$('commit').addEventListener('click',commit);$('undo').addEventListener('click',undo);$('hint').addEventListener('click',hint);$('restart').addEventListener('click',restart);$('pause').addEventListener('click',()=>screen==='paused'?resume():pause());$('overlay-action').addEventListener('click',overlayAction);$('overlay-secondary').addEventListener('click',overlaySecondary);$('overlay-skip').addEventListener('click',exitTutorial);$('fullscreen').addEventListener('click',fullscreen);$('music').addEventListener('click',()=>audio.toggle('music'));$('sfx').addEventListener('click',()=>audio.toggle('effects'));$('audio-retry').addEventListener('click',()=>audio.retry());$('retry-audio').addEventListener('click',()=>{audio.retry();set('audio-help-status','Audio retry requested. Return to the puzzle to check sound.');});$('silent-audio').addEventListener('click',()=>audio.toggle('silentPlayback'));
$('help-top').addEventListener('click',openHelp);$('overlay-help').addEventListener('click',openHelp);$('help').addEventListener('click',openHelp);$('help-close').addEventListener('click',()=>$('help-dialog').close());$('help-tutorial').addEventListener('click',()=>{$('help-dialog').close();tutorialStart();});$('help-dialog').addEventListener('close',()=>{if(screen==='play')audio.resume();});
$('difficulty').addEventListener('change',()=>{if(mode==='lab')startLevel(labLevel(true));});$('remix').addEventListener('click',()=>{if(mode==='lab')startLevel(labLevel(true));});
$('reset-records').addEventListener('click',()=>{if(!confirm('Clear only your Foldline puzzle records in this browser?'))return;records=G.clean(null,levels.length);try{localStorage.removeItem(G.STORE);}catch{storageOK=false;}refreshLevelButtons();modeUI();set('storage','Foldline puzzle records cleared. Audio preferences kept.');});
gatesUI();refreshLevelButtons();sync();
})();
