'use strict';
const assert=require('node:assert/strict'),{chromium,webkit}=require('playwright'),{createServer}=require('node:http'),{readFile,lstat,mkdir}=require('node:fs/promises'),{execFileSync}=require('node:child_process'),path=require('node:path');
const root=path.resolve(__dirname,'..'),base='/myPortfolio/',game=base+'projects/mini-games/foldline/',G=require('../projects/mini-games/foldline/logic.js'),levels=require('../projects/mini-games/foldline/levels.js');
const tracked=new Set(execFileSync('git',['ls-files','--cached','--others','--exclude-standard','-z'],{cwd:root,encoding:'utf8'}).split('\0').filter(Boolean));
const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'application/javascript; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.jpeg':'image/jpeg','.ico':'image/x-icon','.woff2':'font/woff2'};
const server=createServer(async(req,res)=>{try{const u=new URL(req.url,'http://localhost');if(req.method!=='GET'||!u.pathname.startsWith(base))return res.writeHead(404).end();let f=decodeURIComponent(u.pathname.slice(base.length));if(!f||f.endsWith('/'))f+='index.html';if(!tracked.has(f)||f.startsWith('.')||!mime[path.extname(f)])return res.writeHead(404).end();const full=path.join(root,f);if(!(await lstat(full)).isFile())return res.writeHead(404).end();res.writeHead(200,{'Content-Type':mime[path.extname(f)],'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(await readFile(full));}catch{res.writeHead(404).end();}});
const allowed=new Set(['index.html','game.css','logic.js','levels.js','audio.js','game.js','cover.svg','icon.svg'].map(n=>game+n));
const shots=process.env.QA_SCREENSHOTS;
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;if(shots)await mkdir(shots,{recursive:true});
 try{for(const [engine,launcher] of [['Chromium',chromium],['WebKit',webkit]]){
  const browser=await launcher.launch({headless:true});
  try{for(const viewport of [{width:1365,height:900},{width:375,height:812}]){
   const mobile=viewport.width<500,context=await browser.newContext({viewport,hasTouch:mobile,reducedMotion:'reduce',serviceWorkers:'block'}),errors=[],external=[],failed=[],requests=[];let gameOnly=false;
   try{
    await context.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==origin||gameOnly&&!allowed.has(u.pathname)){if(gameOnly)external.push(u.href);return r.abort();}return r.continue();});
    const p=await context.newPage(),id=n=>p.locator('#'+n),click=loc=>mobile?loc.tap():loc.click(),tx=async(n,v)=>assert.equal(await id(n).textContent(),v),waitText=async(n,v)=>p.waitForFunction(([n,v])=>document.getElementById(n).textContent===v,[n,v],{timeout:8000});
    const gate=async g=>click(p.locator('[data-gate="'+g+'"]')),fold=async()=>click(id('commit'));
    const strike=async g=>{await gate(g);assert(await id('commit').isEnabled(),g+' must be valid');await fold();};
    await p.addInitScript(()=>{const stats=window.__audioQA={starts:0,stops:0,effects:0,duration:0,energy:0,running:false,looping:false};const C=window.AudioContext||window.webkitAudioContext;if(!C)return;const proto=C.prototype,makeSource=proto.createBufferSource,makeOsc=proto.createOscillator;
     proto.createBufferSource=function(){const node=makeSource.call(this),start=node.start,stop=node.stop,context=this;node.start=function(...args){stats.starts++;stats.duration=node.buffer?.duration||0;stats.looping=node.loop;stats.running=context.state==='running';const d=node.buffer?.getChannelData(0);if(d){let e=0;for(let i=0;i<d.length;i+=101)e+=d[i]*d[i];stats.energy=e/(d.length/101);}return start.apply(this,args);};node.stop=function(...args){stats.stops++;return stop.apply(this,args);};return node;};proto.createOscillator=function(){const node=makeOsc.call(this),start=node.start;node.start=function(...args){stats.effects++;return start.apply(this,args);};return node;};});
    // Catalog integration, filter and actual navigation; no data-copy duplicates.
    await p.goto(origin+base+'index.html');const home=p.locator('#shelf > li:not([data-scroll-copy]) a');assert.equal(await home.count(),16);assert.equal(await home.first().getAttribute('href'),'projects/mini-games/foldline/index.html');assert.match(await p.locator('a.plain.all').textContent(),/All 16 games/);assert.match(await home.first().locator('.cover').evaluate(e=>getComputedStyle(e).backgroundImage),/foldline\/cover\.svg/);
    const links=await home.evaluateAll(es=>es.map(e=>e.getAttribute('href')));assert.equal(new Set(links).size,16);
    await p.goto(origin+base+'projects/mini-games/index.html');const gallery=p.locator('.project-card');assert.deepEqual(await gallery.evaluateAll(es=>es.map(e=>'projects/mini-games/'+e.getAttribute('href'))),links);assert.equal(await gallery.first().getAttribute('data-category'),'learning');
    await click(p.locator('[data-filter="learning"]'));await id('search').fill('geometry');await p.waitForFunction(()=>[...document.querySelectorAll('.project-card')].filter(e=>!e.hidden).length===1);assert.equal(await p.locator('.project-card:visible').first().getAttribute('href'),'foldline/index.html');
    gameOnly=true;p.on('request',r=>{const u=new URL(r.url());requests.push(u.href);if(u.origin!==origin||!allowed.has(u.pathname))external.push(u.href);});p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text());});p.on('requestfailed',r=>failed.push([r.url(),r.failure()?.errorText]));p.on('websocket',w=>external.push(w.url()));
    const startTime=Date.now();await click(p.locator('.project-card:visible').first());await p.waitForURL(origin+game+'index.html');await p.locator('[data-level="23"]').waitFor();assert(Date.now()-startTime<6500,'First entry ready promptly');
    assert.equal(await p.locator('[data-level]').count(),24);assert.equal(await id('board').locator('rect').count()>80,true);assert(await id('tutorial-start').isVisible());assert.match(await p.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute('content'),/connect-src 'none'/);
    assert.deepEqual(await p.evaluate(()=>[window.__audioQA.starts,window.__audioQA.effects]),[0,0]);
    assert(await id('overlay-help').isVisible());await click(id('overlay-help'));assert(await id('help-dialog').evaluate(d=>d.open));await click(id('help-close'));
    if(shots&&engine==='Chromium')await p.screenshot({path:path.join(shots,mobile?'mobile-entry.png':'desktop-entry.png'),fullPage:true});
    await p.waitForLoadState('networkidle');await context.setOffline(true);const preload=requests.length;
    // Three guided, genuine tutorial boards: first move understandable immediately,
    // real reflection, wrong/blocked route, collect seal, finish without a record.
    const begin=Date.now();await click(id('tutorial-start'));await tx('lesson-number','LESSON 1 / 3');assert(await id('commit').isEnabled());assert.match(await id('lesson-copy').textContent(),/Press Flip shape/);
    await p.waitForFunction(()=>window.__audioQA.starts>0,null,{timeout:12000});const track=await p.evaluate(()=>window.__audioQA);assert(track.running&&track.looping&&track.duration===24&&track.energy>.006);
    const beforeFx=await p.evaluate(()=>window.__audioQA.effects);if(mobile)await fold();else{await id('board').focus();await p.keyboard.press('1');await p.keyboard.press('Enter');}await tx('overlay-tag','LESSON COMPLETE');assert(Date.now()-begin<20000,'Guided first move reachable within 20 seconds');await p.waitForFunction(n=>window.__audioQA.effects>n,beforeFx,{timeout:3000});
    await click(id('overlay-action'));await tx('lesson-number','LESSON 2 / 3');await strike('x3');await strike('d');await tx('overlay-tag','LESSON COMPLETE');await click(id('overlay-action'));await tx('lesson-number','LESSON 3 / 3');
    await gate('d');assert(await id('commit').isDisabled());assert.match(await id('landing').textContent(),/barrier/i);await tx('moves-left','∞');await strike('x4');await tx('seal-count','1 / 1');await strike('d');await tx('overlay-title','You are ready!');assert.equal(await p.evaluate(()=>localStorage.getItem('foldline.v1')),null);
    assert(await id('overlay-skip').isVisible());await click(id('overlay-secondary'));await tx('lesson-number','LESSON 3 / 3');await click(id('tutorial-exit'));await tx('stage-title','First Light');
    // Default campaign begins with the guided overlay. Every beginner move
    // highlights the appropriate actual gate or flip button, not a static hint.
    for(let i=0;i<8;i++){
     await tx('stage-title',levels[i].name);await tx('lesson-number','GUIDED LEVEL '+(i+1)+' / 8');await tx('moves-left','∞');
     assert(await id('coach').isVisible());
     if(i===3){ // Deliberately flip a different gate: guide adapts to real pose.
      await strike('y4');await click(id('undo'));assert(await id('commit').isEnabled());
      await click(id('tutorial-exit'));assert(!(await id('coach').isVisible()));await tx('moves-left','∞');await click(id('restart'));assert(await id('coach').isVisible());
     }
     if(i===5){await gate('d');assert(await id('commit').isDisabled());assert.equal(await p.locator('.gate.guide-pick').getAttribute('data-gate'),'x4');}
     for(let j=0;j<12&&!(await id('overlay').isVisible());j++){
      const target=p.locator('.guide-pick');assert.equal(await target.count(),1,'one clear next action');
      if(shots&&engine==='Chromium'&&i===3&&j===0)await p.screenshot({path:path.join(shots,mobile?'mobile-guided.png':'desktop-guided.png'),fullPage:true});
      await click(target);
     }
     await tx('overlay-tag','DOCK COMPLETE');assert.match(await id('result-stars').textContent(),/★★★/);
     assert.equal(await p.evaluate(i=>JSON.parse(localStorage.getItem('foldline.v1')).levels[i].stars,i),3);
     await click(id('overlay-action'));
    }
    await tx('stage-title',levels[8].name);assert(!(await id('coach').isVisible()));assert(!(await p.locator('.guide-pick').count()));
    // Real move/undo/hint/pause; budget, score and pose survive fullscreen transitions.
    await click(p.locator('[data-level="4"]'));await tx('stage-title',levels[4].name);
    await strike('x3');const marker=await id('board').getAttribute('aria-label');await click(id('undo'));assert.notEqual(await id('board').getAttribute('aria-label'),marker);await click(id('hint'));assert.equal(await p.locator('[data-gate="x3"]').getAttribute('aria-pressed'),'true');
    const starts=await p.evaluate(()=>window.__audioQA.starts);await click(id('pause'));await tx('overlay-tag','PAUSED');const paused=await id('moves-left').textContent(),stopCount=await p.evaluate(()=>window.__audioQA.stops);assert(stopCount>0);
    assert.equal(await id('fullscreen').evaluate(b=>b.closest('#arena')!==null),true);
    const fit=async()=>{await p.waitForFunction(()=>{const a=document.getElementById('arena'),box=a.getBoundingClientRect(),r=document.getElementById('board').getBoundingClientRect(),w=a.querySelector('.board-wrap').getBoundingClientRect();return document.body.classList.contains('focused')&&Math.abs(box.left)<3&&Math.abs(box.top)<3&&box.width>=innerWidth-3&&box.height>=innerHeight-12&&r.width>100&&Math.abs(r.width-r.height)<3&&Math.abs(r.width-Math.min(w.width,w.height))<6;},null,{timeout:6000});for(const s of ['.site-head','.hero','.mode-bar','.welcome-bar','.sidebar','footer'])assert(!(await p.locator(s).isVisible()),s+' hidden');for(const n of ['fullscreen','commit','music','sfx','help','pause'])assert(await id(n).isVisible(),n+' visible');assert(await p.evaluate(()=>{const n=document.fullscreenElement||document.webkitFullscreenElement;return !n||n.id==='arena';}));};
    const nativeSupported=await p.evaluate(()=>!!(document.fullscreenEnabled&&document.getElementById('arena').requestFullscreen));await click(id('fullscreen'));await fit();if(nativeSupported)assert.equal(await p.evaluate(()=>document.fullscreenElement?.id),'arena');await tx('moves-left',paused);await click(id('overlay-help'));assert(await id('help-dialog').evaluate(d=>d.open));await click(id('retry-audio'));assert.match(await id('audio-help-status').textContent(),/Audio retry requested/);await click(id('help-close'));await click(id('overlay-action'));await p.waitForFunction(n=>window.__audioQA.starts>n,starts,{timeout:6000});await strike('x3');await strike('d');await tx('overlay-tag','DOCK COMPLETE');await click(id('fullscreen'));await p.waitForFunction(()=>!document.body.classList.contains('focused'));assert(await p.locator('.sidebar').isVisible());
    await id('arena').evaluate(a=>{Object.defineProperty(a,'requestFullscreen',{value:undefined,configurable:true});Object.defineProperty(a,'webkitRequestFullscreen',{value:undefined,configurable:true});});
    await click(p.locator('[data-level="23"]'));await tx('stage-title',levels[23].name);await click(id('fullscreen'));await fit();assert.equal(await p.evaluate(()=>!!(document.fullscreenElement||document.webkitFullscreenElement)),false);
    if(mobile){await p.setViewportSize({width:812,height:375});await fit();try{await p.waitForFunction(()=>{const items=[...document.querySelector('.console').children].filter(e=>getComputedStyle(e).display!=='none');return items.every((e,i)=>!i||items[i-1].getBoundingClientRect().bottom<=e.getBoundingClientRect().top+1)&&document.getElementById('commit').getBoundingClientRect().bottom<=innerHeight&&document.getElementById('help').getBoundingClientRect().bottom<=innerHeight+1;},null,{timeout:4000});}catch(e){console.error('Landscape controls diagnostics',await p.evaluate(()=>({height:innerHeight,console:[...document.querySelector('.console').children].map(el=>({class:el.className,id:el.id,rect:el.getBoundingClientRect().toJSON()}))})));if(shots)await p.screenshot({path:path.join(shots,'landscape-failure.png')});throw e;}if(shots&&engine==='Chromium')await p.screenshot({path:path.join(shots,'landscape-expert.png')});await p.setViewportSize(viewport);await fit();}
    if(shots&&engine==='Chromium')await p.screenshot({path:path.join(shots,mobile?'mobile-expert.png':'desktop-expert.png')});
    const route=G.solve(levels[23]);for(const g of route)await strike(g);await tx('overlay-tag','DOCK COMPLETE');await tx('seal-count','2 / 2');assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('foldline.v1')).levels[23].stars),3);
    await p.keyboard.press('Escape');await p.waitForFunction(()=>!document.body.classList.contains('focused'));
    // All four lab tiers solve via actual hint + commit; campaign records remain
    // separate. Daily puzzle uses the exact UTC day and persists one result.
    const solveWithHints=async()=>{for(let i=0;i<16;i++){if(await id('overlay').isVisible())break;await click(id('hint'));assert(await id('commit').isEnabled());await fold();}await tx('overlay-tag','DOCK COMPLETE');};
    await click(p.locator('[data-mode="daily"]'));await tx('stage-title','Daily Signal');await solveWithHints();assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('foldline.v1')).daily.day),new Date().toISOString().slice(0,10));
    const beforeLab=await p.evaluate(()=>localStorage.getItem('foldline.v1'));await click(p.locator('[data-mode="lab"]'));assert.equal(await id('difficulty').inputValue(),'0');
    for(const tier of ['0','1','2','3']){await id('difficulty').selectOption(tier);await solveWithHints();}assert.equal(await p.evaluate(()=>localStorage.getItem('foldline.v1')),beforeLab);await click(id('remix'));assert(!(await id('overlay').isVisible()));
    // Independent toggles, audio recovery and offline persistence. No game requests
    // after preload, no errors, no external attempts, no trusted global score.
    await click(id('music'));assert.equal(await id('music').getAttribute('aria-pressed'),'false');assert.equal(await id('sfx').getAttribute('aria-pressed'),'true');
    await click(id('sfx'));assert.equal(await id('sfx').getAttribute('aria-pressed'),'false');const muted=await p.evaluate(()=>({...window.__audioQA}));await click(id('restart'));await click(id('hint'));await fold();await p.waitForTimeout(350);assert.equal(await p.evaluate(()=>window.__audioQA.starts),muted.starts);assert.equal(await p.evaluate(()=>window.__audioQA.effects),muted.effects);
    await click(id('help'));assert(await id('help-dialog').evaluate(d=>d.open));await click(id('retry-audio'));await click(id('help-close'));
    assert(await p.evaluate(w=>document.documentElement.scrollWidth<=w,viewport.width));assert.equal(requests.length,preload);assert.deepEqual(external,[]);assert.deepEqual(errors,[]);assert.deepEqual(failed,[]);
    await context.setOffline(false);gameOnly=false;await p.reload({waitUntil:'domcontentloaded'});await p.locator('[data-level="23"]').waitFor();assert.equal(await id('music').getAttribute('aria-pressed'),'false');assert.equal(await id('sfx').getAttribute('aria-pressed'),'false');assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('foldline.v1')).levels[23].stars),3);assert.deepEqual(await p.evaluate(()=>[window.__audioQA.starts,window.__audioQA.effects]),[0,0]);await click(id('overlay-action'));await tx('lesson-number','GUIDED LEVEL 1 / 8');assert(await id('coach').isVisible());assert(await id('commit').evaluate(e=>e.classList.contains('guide-pick')));
    await p.evaluate(()=>localStorage.setItem('qa-other-game','keep'));await p.goto(origin+base+'privacy.html');await p.locator('#saved-game').selectOption('Foldline: Signal Geometry');p.once('dialog',d=>d.accept());await click(id('reset'));assert.match(await id('reset-status').textContent(),/No saved data remains/);assert.equal(await p.evaluate(()=>localStorage.getItem('foldline.v1')),null);assert.equal(await p.evaluate(()=>localStorage.getItem('foldline.audio.v1')),null);assert.equal(await p.evaluate(()=>localStorage.getItem('qa-other-game')),'keep');
    console.log('PASS',engine,viewport.width+'px: 16-game integration, tutorial three boards/blocked/seals, real campaign/expert, daily, four Lab tiers, audio and cues, independent mute/persistence, arena native/fallback fullscreen, landscape, pause/undo/hints, privacy, offline and zero prohibited requests');
   }finally{await context.close();}
  }}finally{await browser.close();}
 }}finally{server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
