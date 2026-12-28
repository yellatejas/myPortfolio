'use strict';
// QA only: serves repository files over loopback, no deployment or external gameplay requests.
const assert=require('node:assert/strict'),{chromium,webkit}=require('playwright'),{createServer}=require('node:http'),{readFile,lstat,mkdir}=require('node:fs/promises'),{execFileSync}=require('node:child_process'),path=require('node:path');
const root=path.resolve(__dirname,'..'),base='/myPortfolio/',game=base+'projects/mini-games/prism-break/',tracked=new Set(execFileSync('git',['ls-files','--cached','--others','--exclude-standard','-z'],{cwd:root,encoding:'utf8'}).split('\0').filter(Boolean));
const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'application/javascript; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.ico':'image/x-icon'};
const server=createServer(async(req,res)=>{try{const u=new URL(req.url,'http://localhost');if(req.method!=='GET'||!u.pathname.startsWith(base))return res.writeHead(404).end();let f=decodeURIComponent(u.pathname.slice(base.length));if(!f||f.endsWith('/'))f+='index.html';if(!tracked.has(f)||f.startsWith('.')||!mime[path.extname(f)])return res.writeHead(404).end();const full=path.join(root,f);if(!(await lstat(full)).isFile())return res.writeHead(404).end();res.writeHead(200,{'Content-Type':mime[path.extname(f)],'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(await readFile(full));}catch{res.writeHead(404).end();}});
const accepted=new Set(['index.html','game.css','logic.js','game.js','audio.js','cover.webp','icon.svg'].map(x=>game+x));
const shots=process.env.QA_SCREENSHOTS;
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 if(shots)await mkdir(shots,{recursive:true});
 try{for(const [engine,launcher] of [['Chromium',chromium],['WebKit',webkit]]){
  const browser=await launcher.launch({headless:true});
  try{for(const viewport of [{width:1365,height:900},{width:375,height:812}]){
   const mobile=viewport.width<500,context=await browser.newContext({viewport,hasTouch:mobile,reducedMotion:'reduce',serviceWorkers:'block'}),errors=[],violations=[],failed=[],requests=[];let gameOnly=false;
   try{
    await context.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==origin||gameOnly&&!accepted.has(u.pathname)){if(gameOnly)violations.push(u.href);return r.abort();}return r.continue();});
    const p=await context.newPage(),id=n=>p.locator('#'+n),click=loc=>mobile?loc.tap():loc.click(),tx=async(n,v)=>assert.equal(await id(n).textContent(),v),wait=async(n,v)=>p.waitForFunction(([n,v])=>document.getElementById(n).textContent===v,[n,v],{timeout:15000});
    // Observe genuine Web Audio nodes without replacing synthesis or the audio graph.
    await p.addInitScript(()=>{
      const stats=window.__audioQA={starts:0,stops:0,effects:0,duration:0,energy:0,running:false};
      const C=window.AudioContext||window.webkitAudioContext;if(!C)return;
      const proto=C.prototype,makeSource=proto.createBufferSource,makeOsc=proto.createOscillator;
      proto.createBufferSource=function(){const node=makeSource.call(this),start=node.start,stop=node.stop,context=this;
       node.start=function(...args){stats.starts++;stats.duration=node.buffer?.duration||0;stats.running=context.state==='running';const d=node.buffer?.getChannelData(0);if(d){let e=0;for(let i=0;i<d.length;i+=101)e+=d[i]*d[i];stats.energy=e/(d.length/101);}return start.apply(this,args);};
       node.stop=function(...args){stats.stops++;return stop.apply(this,args);};return node;};
      proto.createOscillator=function(){const node=makeOsc.call(this),start=node.start;node.start=function(...args){stats.effects++;return start.apply(this,args);};return node;};
    });
    await p.goto(origin+base+'index.html');const homeLinks=await p.locator('#shelf > li:not([data-scroll-copy]) a').evaluateAll(es=>es.map(e=>e.getAttribute('href')));assert(homeLinks.length>=15);assert.match(await p.locator('a.plain.all').textContent(),new RegExp('All '+homeLinks.length+' games'));const prismCard=p.locator('#shelf > li:not([data-scroll-copy]) a[href="projects/mini-games/prism-break/index.html"]');assert.equal(await prismCard.count(),1);assert.match(await prismCard.locator('.cover').evaluate(e=>getComputedStyle(e).backgroundImage),/prism-break\/cover\.webp/);
    await p.goto(origin+base+'projects/mini-games/index.html');const galleryLinks=await p.locator('.project-card').evaluateAll(es=>es.map(e=>'projects/mini-games/'+e.getAttribute('href')));assert.deepEqual(galleryLinks,homeLinks);assert.equal(await p.locator('.project-card[href="prism-break/index.html"]').getAttribute('data-category'),'action');
    await p.locator('#search').fill('prism break');await p.waitForFunction(()=>[...document.querySelectorAll('.project-card')].filter(e=>!e.hidden).length===1);assert.equal(await p.locator('.project-card:visible').first().getAttribute('href'),'prism-break/index.html');
    gameOnly=true;p.on('request',r=>{const u=new URL(r.url());requests.push(u.href);if(u.origin!==origin||!accepted.has(u.pathname))violations.push(u.href);});p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text());});p.on('requestfailed',r=>failed.push([r.url(),r.failure()?.errorText]));p.on('websocket',w=>violations.push(w.url()));
    const started=Date.now();const res=await p.goto(origin+game+'index.html');assert.equal(res.status(),200);await p.locator('[data-stage="14"]').waitFor();try{await p.waitForFunction(()=>document.getElementById('board')?.getContext('2d')?.getImageData(10,10,1,1).data[3]===255,null,{timeout:6000,polling:50});}catch(e){console.error('Canvas readiness diagnostics',engine,viewport.width,{errors,failed,violations,visibility:await p.evaluate(()=>document.visibilityState)});throw e;}assert(Date.now()-started<6000,'Initial stage controls and rendered canvas readiness');assert.equal(await p.locator('[data-stage]').count(),15);
    assert.match(await p.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute('content'),/connect-src 'none'/);assert.equal(await id('board').evaluate(c=>c.getContext('2d').getImageData(10,10,1,1).data[3]),255);
    assert(await id('tutorial').isVisible());assert.equal(await id('music-toggle').getAttribute('aria-pressed'),'true');assert.equal(await id('sfx-toggle').getAttribute('aria-pressed'),'true');assert.deepEqual(await p.evaluate(()=>[window.__audioQA.starts,window.__audioQA.effects]),[0,0]);await click(id('help'));assert(await id('help-dialog').evaluate(e=>e.open));await click(id('help-close'));
    if(shots&&engine==='Chromium')await p.screenshot({path:path.join(shots,mobile?'mobile-entry.png':'desktop-entry.png'),fullPage:true});
    await p.waitForLoadState('networkidle');await context.setOffline(true);const preload=requests.length;
    // Practice uses actual pointer/keyboard movement, real ball collision and falling bonus.
    await click(id('tutorial'));await tx('coach-step','TUTORIAL 1 / 4');await p.waitForFunction(()=>window.__audioQA.starts>0,null,{timeout:12000});const firstTrack=await p.evaluate(()=>window.__audioQA);assert(firstTrack.running&&firstTrack.duration===32&&firstTrack.energy>.006,'Actual running non-silent 32-second music buffer');
    if(mobile){await id('board').scrollIntoViewIfNeeded();const box=await id('board').boundingBox();await p.touchscreen.tap(box.x+box.width*.18,box.y+box.height*.8);}
    else{await p.keyboard.down('ArrowLeft');await wait('coach-step','TUTORIAL 2 / 4');await p.keyboard.up('ArrowLeft');}
    await wait('coach-step','TUTORIAL 2 / 4');assert(await id('launch').isEnabled());
    if(shots&&engine==='Chromium')await p.screenshot({path:path.join(shots,mobile?'mobile-tutorial.png':'desktop-tutorial.png'),fullPage:true});
    await click(id('launch'));await wait('coach-step','TUTORIAL 3 / 4');assert(await p.evaluate(()=>window.__audioQA.effects>0),'Game interaction generated real oscillator sound');await wait('coach-step','TUTORIAL 4 / 4');
    await id('board').scrollIntoViewIfNeeded();{const box=await id('board').boundingBox();/* Stage 1 touch is on the left; WebKit may dispatch a compatibility mouse event after the pointer event, leaving the lesson-2 paddle left instead of centered. Dodge to the far right, away from either starting position. */if(mobile)await id('board').tap({position:{x:Math.floor(box.width*.90),y:Math.floor(box.height*.8)}});else await p.mouse.move(box.x+box.width*.90,box.y+box.height*.8);}
    try{await wait('overlay-tag','TUTORIAL COMPLETE');}catch(e){console.error('Tutorial dodge diagnostics',engine,viewport.width,{coach:await id('coach-step').textContent(),toast:await id('toast').textContent(),errors});if(shots)await p.screenshot({path:path.join(shots,engine+'-'+viewport.width+'-dodge-failure.png'),fullPage:true});throw e;}await tx('campaign','00 / 15');assert.equal(await p.evaluate(()=>localStorage.getItem('prism-break.v1')),null);
    assert(await p.evaluate(w=>document.documentElement.scrollWidth<=w,viewport.width),'Tutorial fits screen');
    await click(id('overlay-secondary'));await tx('coach-step','TUTORIAL 1 / 4');await click(id('exit-tutorial'));await tx('overlay-title','Ready to break?');
    await click(id('start'));await p.waitForFunction(()=>Number(document.getElementById('score').textContent)>0,null,{timeout:15000});assert(Number(await id('remaining').textContent())<17);
    if(shots&&engine==='Chromium')await p.screenshot({path:path.join(shots,mobile?'mobile-play.png':'desktop-play.png'),fullPage:true});
    await click(id('pause'));await tx('overlay-tag','PAUSED');const pausedAudio=await p.evaluate(()=>({...window.__audioQA}));assert(pausedAudio.stops>0,'Music stopped on pause');const score=await id('score').textContent();await p.waitForTimeout(350);await tx('score',score);await click(id('overlay-action'));await p.waitForFunction(n=>window.__audioQA.starts>n,pausedAudio.starts);
    await click(id('music-toggle'));assert.equal(await id('music-toggle').getAttribute('aria-pressed'),'false');assert.equal(await id('sfx-toggle').getAttribute('aria-pressed'),'true');
    await click(id('sfx-toggle'));assert.equal(await id('sfx-toggle').getAttribute('aria-pressed'),'false');const muted=await p.evaluate(()=>({...window.__audioQA}));
    await click(id('restart'));await p.waitForTimeout(1000);assert.equal(await p.evaluate(()=>window.__audioQA.starts),muted.starts);assert.equal(await p.evaluate(()=>window.__audioQA.effects),muted.effects);
    await click(id('music-toggle'));await p.waitForFunction(n=>window.__audioQA.starts>n,muted.starts);assert.equal(await id('sfx-toggle').getAttribute('aria-pressed'),'false');await click(id('sfx-toggle'));assert.equal(await id('sfx-toggle').getAttribute('aria-pressed'),'true');
    await click(id('help'));assert(await id('help-dialog').evaluate(e=>e.open));await click(id('help-close'));await tx('overlay-tag','PAUSED');
    // Select every stage, including the expert board, without writing practice records.
    for(let i=0;i<15;i++){await click(p.locator('[data-stage="'+i+'"]'));assert(await id('overlay').isVisible());}
    await click(id('start'));if(shots&&engine==='Chromium')await p.screenshot({path:path.join(shots,mobile?'mobile-expert.png':'desktop-expert.png'),fullPage:true});
    // Distinct challenge objectives. Countdown runs only during active play; fullscreen preserves state.
    await click(p.locator('[data-mode="rush"]'));await tx('overlay-tag','REACTOR RUSH');assert(await id('timer-panel').isVisible());await tx('timer','60.0');
    await click(id('start'));await p.waitForFunction(()=>Number(document.getElementById('timer').textContent)<59.5,null,{timeout:15000});
    await click(id('pause'));let time=await id('timer').textContent(),points=await id('score').textContent();
    assert(await id('fullscreen').evaluate(b=>b.closest('#game-arena')!==null),'Fullscreen icon belongs to actual playing window');
    const fit=async()=>{
      await p.waitForFunction(()=>{const a=document.getElementById('game-arena'),b=a.querySelector('canvas'),field=a.querySelector('.playfield'),r=a.getBoundingClientRect(),c=b.getBoundingClientRect(),f=field.getBoundingClientRect();
       return document.body.classList.contains('expanded')&&Math.abs(r.left)<3&&Math.abs(r.top)<3&&r.width>=innerWidth-3&&r.height>=innerHeight-12&&Math.abs(c.width/c.height-800/580)<.025&&Math.abs(c.width-Math.min(f.width,f.height*800/580))<5;
      },null,{timeout:10000});
      for(const selector of ['.top','.hero','.mode-select','.startbar','.sidebar','footer'])assert(!(await p.locator(selector).isVisible()),selector+' should be hidden');
      for(const name of ['fullscreen','timer-panel','pause','music-toggle','sfx-toggle','board-help','launch','left','right'])assert(await id(name).isVisible(),name+' remains available');
      const inside=await p.evaluate(()=>{const a=document.getElementById('game-arena').getBoundingClientRect();return [...document.querySelectorAll('#game-arena .hud,#game-arena .controls,#game-arena .control-note')].every(e=>{const r=e.getBoundingClientRect();return r.left>=a.left-2&&r.right<=a.right+2&&r.top>=a.top-2&&r.bottom<=a.bottom+2;});});assert(inside,'HUD, audio and touch controls fit game window');
    };
    await click(id('fullscreen'));await fit();assert.equal(await id('fullscreen').getAttribute('aria-pressed'),'true');
    assert(await p.evaluate(()=>{const target=document.fullscreenElement||document.webkitFullscreenElement;return !target||target.id==='game-arena';}),'Native fullscreen is the arena, never the page');
    await tx('timer',time);await tx('score',points);
    // Actual play in the enlarged arena: resume, timer continues, pointer/touch
    // is usable, and contextual help can be opened from native fullscreen.
    const beforeResume=Number(time);await click(id('overlay-action'));await p.waitForFunction(n=>Number(document.getElementById('timer').textContent)<n-.2,beforeResume,{timeout:5000});await fit();
    {const box=await id('board').boundingBox();if(mobile)await id('board').tap({position:{x:Math.round(box.width*.75),y:Math.round(box.height*.8)}});else await p.mouse.move(box.x+box.width*.75,box.y+box.height*.8);}
    if(shots&&engine==='Chromium')await p.screenshot({path:path.join(shots,mobile?'mobile-game-only-fullscreen.png':'desktop-game-only-fullscreen.png')});
    await click(id('board-help'));assert(await id('help-dialog').evaluate(d=>d.open));assert(await id('help-dialog').isVisible());await click(id('help-close'));await tx('overlay-tag','PAUSED');time=await id('timer').textContent();points=await id('score').textContent();
    await click(id('fullscreen'));await p.waitForFunction(()=>!document.body.classList.contains('expanded'));assert.equal(await id('fullscreen').getAttribute('aria-pressed'),'false');assert(await p.locator('.sidebar').isVisible()&&await p.locator('.mode-select').isVisible());await tx('timer',time);await tx('score',points);
    await id('game-arena').evaluate(a=>{Object.defineProperty(a,'requestFullscreen',{configurable:true,value:undefined});Object.defineProperty(a,'webkitRequestFullscreen',{configurable:true,value:undefined});});
    await click(id('fullscreen'));await fit();assert.equal(await p.evaluate(()=>!!(document.fullscreenElement||document.webkitFullscreenElement)),false);
    if(mobile){await p.setViewportSize({width:812,height:375});await fit();await tx('timer',time);if(shots&&engine==='Chromium')await p.screenshot({path:path.join(shots,'mobile-landscape-game-only-fullscreen.png')});await p.setViewportSize(viewport);await fit();}
    await p.keyboard.press('Escape');await p.waitForFunction(()=>!document.body.classList.contains('expanded'));await tx('timer',time);await tx('score',points);
    await id('game-arena').evaluate(a=>{delete a.requestFullscreen;delete a.webkitRequestFullscreen;});
    await click(p.locator('[data-mode="survival"]'));await tx('overlay-tag','BOMB RUN');await tx('timer','60.0');await click(id('start'));
    await p.waitForFunction(()=>document.getElementById('toast').textContent.includes('RED BOMB'),null,{timeout:15000});
    if(shots&&engine==='Chromium')await p.screenshot({path:path.join(shots,mobile?'mobile-bomb-run.png':'desktop-bomb-run.png'),fullPage:true});
    await click(id('board-help'));assert(await id('help-dialog').evaluate(d=>d.open));await click(id('help-close'));await tx('overlay-tag','PAUSED');
    assert(await p.evaluate(w=>document.documentElement.scrollWidth<=w,viewport.width),'Game fits actual viewport');
    assert.equal(requests.length,preload,'No runtime requests after offline preload');assert.deepEqual(violations,[]);assert.deepEqual(errors,[]);assert.deepEqual(failed,[]);
    // Actual deletion only touches this game; no real user data.
    const record={v:1,levels:Array(15).fill(null)};record.levels[0]={score:1000,stars:3};
    await click(id('music-toggle'));await click(id('sfx-toggle'));await p.evaluate(r=>{localStorage.setItem('prism-break.v1',JSON.stringify(r));localStorage.setItem('qa-other-game','keep');},record);
    await context.setOffline(false);gameOnly=false;await p.reload({waitUntil:'domcontentloaded'});await wait('campaign','01 / 15');assert.equal(await id('music-toggle').getAttribute('aria-pressed'),'false');assert.equal(await id('sfx-toggle').getAttribute('aria-pressed'),'false');
    p.once('dialog',d=>d.accept());await click(id('reset-saves'));await tx('campaign','00 / 15');assert.equal(await p.evaluate(()=>localStorage.getItem('qa-other-game')),'keep');
    await p.evaluate(r=>localStorage.setItem('prism-break.v1',JSON.stringify(r)),record);await p.goto(origin+base+'privacy.html');await p.locator('#saved-game').selectOption('Prism Break');p.once('dialog',d=>d.accept());await click(p.locator('#reset'));assert.match(await p.locator('#reset-status').textContent(),/No saved data remains/);assert.equal(await p.evaluate(()=>localStorage.getItem('prism-break.audio.v1')),null);assert.equal(await p.evaluate(()=>localStorage.getItem('prism-break.v1')),null);assert.equal(await p.evaluate(()=>localStorage.getItem('qa-other-game')),'keep');
    console.log('PASS',engine,viewport.width+'px: catalogue, 15 stages, four-step tutorial including bomb dodge, actual gameplay, Reactor Rush/Bomb Run, countdown, arena-only native/fallback fullscreen, landscape fit, pause/score preservation, original stereo music, real interaction SFX, separate mute/persistence, offline security, record/delete');
   }finally{await context.close();}
  }}finally{await browser.close();}
 }}finally{server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
