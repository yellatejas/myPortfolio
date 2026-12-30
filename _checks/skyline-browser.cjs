'use strict';
const assert=require('node:assert/strict'),{chromium,webkit}=require('playwright'),{createServer}=require('node:http'),{readFile,lstat,mkdir}=require('node:fs/promises'),{execFileSync}=require('node:child_process'),path=require('node:path');
const root=path.resolve(__dirname,'..'),base='/myPortfolio/',game=base+'projects/mini-games/skyline/',G=require('../projects/mini-games/skyline/flight-core.js');
const tracked=new Set(execFileSync('git',['ls-files','--cached','--others','--exclude-standard','-z'],{cwd:root,encoding:'utf8'}).split('\0').filter(Boolean));
const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'application/javascript; charset=utf-8','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.woff2':'font/woff2','.ico':'image/x-icon'};
const server=createServer(async(req,res)=>{try{const u=new URL(req.url,'http://localhost');if(req.method!=='GET'||!u.pathname.startsWith(base))return res.writeHead(404).end();let f=decodeURIComponent(u.pathname.slice(base.length));if(!f||f.endsWith('/'))f+='index.html';if(!tracked.has(f)||f.startsWith('.')||!mime[path.extname(f)])return res.writeHead(404).end();const full=path.join(root,f);if(!(await lstat(full)).isFile())return res.writeHead(404).end();res.writeHead(200,{'Content-Type':mime[path.extname(f)],'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(await readFile(full));}catch{res.writeHead(404).end();}});
const assets=['index.html','game.css','game.js','flight-core.js','flight-render.js','audio.js','icon.svg','assets/cover.webp','assets/jet.webp','assets/canyon.webp','assets/coast.webp','assets/aurora.webp','assets/night.webp'],allow=new Set(assets.map(n=>game+n)),shots=process.env.QA_SCREENSHOTS;
// The test observes the real arcade state through the loaded core module, never
// modifying it or calling the update routine. Every steering action is an
// ordinary mouse/keyboard/touch input delivered to the visible game.
function observe(){
 let core;Object.defineProperty(window,'SkylineCore',{configurable:true,get:()=>core,set:v=>{core={...v,make(...args){const s=v.make(...args);window.__flightQA=s;return s;}};}});
 const a=window.__audioQA={starts:0,stops:0,effects:0,duration:0,energy:0,looping:false,running:false};const C=window.AudioContext||window.webkitAudioContext;if(!C)return;const proto=C.prototype,makeSource=proto.createBufferSource,makeOsc=proto.createOscillator;
 proto.createBufferSource=function(){const n=makeSource.call(this),start=n.start,stop=n.stop,ctx=this;n.start=function(...args){a.starts++;a.duration=n.buffer?.duration||0;a.looping=n.loop;a.running=ctx.state==='running';const d=n.buffer?.getChannelData(0);if(d){let en=0;for(let i=0;i<d.length;i+=111)en+=d[i]*d[i];a.energy=en/(d.length/111);}return start.apply(this,args);};n.stop=function(...args){a.stops++;return stop.apply(this,args);};return n;};
 proto.createOscillator=function(){const n=makeOsc.call(this),start=n.start;n.start=function(...args){a.effects++;return start.apply(this,args);};return n;};
}
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;if(shots)await mkdir(shots,{recursive:true});
 const launchers=(process.env.QA_LOCAL_CHROMIUM? [['Chromium',chromium]]:[['Chromium',chromium],['WebKit',webkit]]).filter(([name])=>!process.env.QA_ENGINE||name===process.env.QA_ENGINE);
 try{for(const [engine,launcher] of launchers){
  const launchCfg={headless:true};
  if(process.env.QA_LOCAL_CHROMIUM){const lambda=require(process.env.QA_LOCAL_CHROMIUM);launchCfg.executablePath=await lambda.executablePath();launchCfg.args=lambda.args.filter(x=>x!=='--single-process');}
  const browser=await launcher.launch(launchCfg);
  try{for(const viewport of [{width:1365,height:900},{width:375,height:812}].filter(v=>!process.env.QA_PROFILE||(process.env.QA_PROFILE==='mobile'?v.width<500:v.width>=500))){
   const mobile=viewport.width<500,context=await browser.newContext({viewport,hasTouch:mobile,reducedMotion:'reduce',serviceWorkers:'block'}),errors=[],violations=[],failed=[],requests=[];let gameOnly=false;
   try{
    await context.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==origin||gameOnly&&!allow.has(u.pathname)){if(gameOnly)violations.push(u.href);return r.abort();}return r.continue();});
    const p=await context.newPage(),id=n=>p.locator('#'+n),click=loc=>mobile?loc.tap():loc.click(),text=async(n,v)=>assert.equal(await id(n).textContent(),v),state=()=>p.evaluate(()=>{const s=window.__flightQA;return s&&{mode:s.mode,status:s.status,rings:s.rings,score:s.score,z:s.z,t:s.t,zone:s.zone,x:s.x,y:s.y,shield:s.shield,boost:s.boost,boosting:s.boosting,bonuses:s.bonuses,repairs:s.repairs,misses:s.misses,speed:s.cfg.speed,r:s.cfg.r};});
    await p.addInitScript(observe);
    await p.goto(origin+base+'index.html');const shelf=p.locator('#shelf > li:not([data-scroll-copy]) a');const count=await shelf.count(),skyline=shelf.filter({hasText:'Skyline: Jet Trials'});assert(count>=16);assert.equal(await skyline.count(),1);assert.equal(await skyline.getAttribute('href'),'projects/mini-games/skyline/index.html');assert.match(await p.locator('a.plain.all').textContent(),new RegExp('All '+count+' games'));assert.match(await skyline.locator('.cover').evaluate(e=>getComputedStyle(e).backgroundImage),/skyline\/assets\/cover\.webp/);const links=await shelf.evaluateAll(es=>es.map(e=>e.getAttribute('href')));assert.equal(new Set(links).size,count);
    await p.goto(origin+base+'projects/mini-games/index.html');const gallery=p.locator('.project-card');assert.deepEqual(await gallery.evaluateAll(es=>es.map(e=>'projects/mini-games/'+e.getAttribute('href'))),links);assert.equal(await gallery.filter({hasText:'Skyline: Jet Trials'}).getAttribute('data-category'),'action');await click(p.locator('[data-filter="action"]'));await id('search').fill('skyline');await p.waitForFunction(()=>[...document.querySelectorAll('.project-card')].filter(e=>!e.hidden).length===1);
    gameOnly=true;p.on('request',r=>{const u=new URL(r.url());requests.push(u.href);if(u.origin!==origin||!allow.has(u.pathname))violations.push(u.href);});p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text());});p.on('requestfailed',r=>failed.push([r.url(),r.failure()?.errorText]));p.on('websocket',w=>violations.push(w.url()));
    const t=Date.now();await click(p.locator('.project-card:visible').first());await p.waitForURL(origin+game+'index.html');await p.waitForFunction(()=>document.getElementById('start').textContent==='START GUIDED FLIGHT',{},{timeout:12000});assert(Date.now()-t<12000);assert.equal(await p.locator('[data-level]').count(),12);assert.match(await p.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute('content'),/connect-src 'none'/);assert.deepEqual(await p.evaluate(()=>[window.__audioQA.starts,window.__audioQA.effects]),[0,0]);
    await p.waitForLoadState('networkidle');const preload=requests.length;for(const name of assets.filter(n=>n.endsWith('.webp')))assert(requests.some(x=>x.endsWith(name)),name+' preloaded');await context.setOffline(true);
    const tapAt=async(x,y)=>{const box=await id('screen').boundingBox(),span=Math.min(box.width*.41,box.height*.34),px=box.x+box.width*.5+x*span,py=box.y+box.height*.61+y*span;if(mobile)await p.touchscreen.tap(px,py);else await p.mouse.click(px,py);};
    const follow=async(check,timeout=85000,options={})=>{
     const stop=Date.now()+timeout;let prev=await state();
     while(Date.now()<stop){
      // Combine observation and pointer coordinate in a single browser read.
      // Avoid protocol round-trip lag that otherwise causes artificial misses
      // on faster routes, especially in touch emulation.
      const v=await p.evaluate(collectBonus=>{
       const s=window.__flightQA,bonus=collectBonus&&s.bonuses===0?s.items.find(e=>!e.done&&e.type==='bonus'&&e.z-s.z<8):null;
       const e=bonus||s.items.find(e=>!e.done&&e.type==='ring'),r=document.getElementById('screen').getBoundingClientRect(),span=Math.min(r.width*.41,r.height*.34),pt=e&&window.SkylineCore.at(e,s.t+Math.max(0,e.z-s.z)/s.cfg.speed);
       return {mode:s.mode,status:s.status,rings:s.rings,score:s.score,z:s.z,t:s.t,zone:s.zone,x:s.x,y:s.y,shield:s.shield,boost:s.boost,boosting:s.boosting,bonuses:s.bonuses,repairs:s.repairs,misses:s.misses,speed:s.cfg.speed,r:s.cfg.r,pt:pt&&{x:r.left+r.width*.5+pt.x*span,y:r.top+r.height*.61+pt.y*span}};
      },!!options.bonus);
      if(check(v))return v;if(v.status!=='play')return v;
      if(options.monotonic)assert(v.score>=prev.score&&v.rings>=prev.rings);
      if(v.pt){if(mobile)await p.touchscreen.tap(v.pt.x,v.pt.y);else await p.mouse.click(v.pt.x,v.pt.y);}
      if(v.mode==='practice'&&v.rings===3){if(mobile)await click(id('boost'));else await p.keyboard.down(' ');}
      else if(!mobile)await p.keyboard.up(' ');
      prev=v;await p.waitForTimeout(mobile?35:50);
     }throw Error('Flight follow timeout '+JSON.stringify(await state()));
    };
    // Help inside the arena and real introductory practice.
    await click(id('overlay-help'));assert(await id('help-dialog').evaluate(d=>d.open));await click(id('close'));
    const begin=Date.now();await click(id('start'));try{await p.waitForFunction(()=>window.__flightQA.rings===1,null,{timeout:12000});}catch(e){console.error('First ring diagnostics',await state(),await id('title').textContent(),await id('start').textContent(),await p.evaluate(()=>({visibility:document.visibilityState,focus:document.hasFocus(),qa:window.__audioQA})));if(shots)await p.screenshot({path:path.join(shots,'first-ring-failure.png'),fullPage:true});throw e;}assert(Date.now()-begin<20000);await p.waitForFunction(()=>document.getElementById('step-label').textContent==='STEP 2 / 5');
    await p.waitForFunction(()=>window.__audioQA.starts>0,null,{timeout:16000});const track=await p.evaluate(()=>window.__audioQA);assert(track.running&&track.looping&&track.duration===30&&track.energy>.006);
    // First move by actual keyboard (desktop) or touch; remaining steps guided.
    if(!mobile){await p.keyboard.down('ArrowRight');await p.waitForTimeout(290);await p.keyboard.up('ArrowRight');}else await tapAt(.5,0);
    await p.waitForFunction(()=>window.__flightQA.rings>=2,null,{timeout:15000});await p.waitForFunction(()=>window.__audioQA.effects>0,null,{timeout:5000});
    if(shots&&engine==='Chromium')await p.screenshot({path:path.join(shots,mobile?'mobile-academy.png':'desktop-academy.png'),fullPage:true});
    await click(id('pause'));const paused=await state();await p.waitForTimeout(350);assert.equal((await state()).z,paused.z);assert((await p.evaluate(()=>window.__audioQA.stops))>0);
    const fit=async()=>{await p.waitForFunction(()=>{const a=document.getElementById('arena'),r=a.getBoundingClientRect(),c=document.getElementById('screen').getBoundingClientRect();return document.body.classList.contains('focused')&&Math.abs(r.left)<3&&Math.abs(r.top)<3&&r.width>=innerWidth-3&&r.height>=innerHeight-12&&c.width>=r.width-12&&c.height>innerHeight*.65&&c.bottom<=innerHeight+2;},null,{timeout:6500});for(const n of ['.top','.hero','.route-deck','footer'])assert(!(await p.locator(n).isVisible()),n+' hidden');for(const n of ['full','help','pause','boost','music','sfx'])assert(await id(n).isVisible(),n+' visible');assert(await p.evaluate(()=>{const el=document.fullscreenElement||document.webkitFullscreenElement;return !el||el.id==='arena';}));};
    await click(id('full'));await fit();assert.equal((await state()).z,paused.z);await click(id('help'));assert(await id('help-dialog').evaluate(e=>e.open));await click(id('retry-audio'));await click(id('close'));await click(id('start'));
    const practice=await follow(v=>v.status!=='play',60000);assert.equal(practice.status,'won');assert.equal(practice.rings,5);await text('badge','ACADEMY COMPLETE');assert.equal(await p.evaluate(()=>localStorage.getItem('skyline.v1')),null);
    await click(id('start'));const first=await follow(v=>v.status!=='play');assert.equal(first.status,'won');assert(first.rings>=5);const campaign=await p.evaluate(()=>JSON.parse(localStorage.getItem('skyline.v1')));assert(campaign.courses[0].score>0&&campaign.courses[0].stars>0);
    if(shots&&engine==='Chromium')await p.screenshot({path:path.join(shots,mobile?'mobile-result.png':'desktop-result.png')});
    await click(id('full'));await p.waitForFunction(()=>!document.body.classList.contains('focused'));
    // A same-route replay resets score and preserves the saved best. Exercise
    // simulated background visibility and explicit resume without losing pose.
    await click(id('secondary'));assert.equal((await state()).score,0);await p.evaluate(()=>{Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'));});await text('badge','PAUSED');const hiddenState=await state();await p.waitForTimeout(400);assert.equal((await state()).z,hiddenState.z);await p.evaluate(()=>{delete document.hidden;});await click(id('start'));assert.equal((await state()).status,'play');assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage.getItem('skyline.v1'))),campaign);
    await id('arena').evaluate(a=>{Object.defineProperty(a,'requestFullscreen',{value:undefined,configurable:true});Object.defineProperty(a,'webkitRequestFullscreen',{value:undefined,configurable:true});});
    // All 12 route selectors are real; all 12 actual courses in Chromium
    // desktop, representative advanced course in the other browser profiles.
    const indices=engine==='Chromium'&&!mobile&&process.env.QA_QUICK!=='1'?[1,2,3,4,5,6,7,8,9,10,11]:[1,11];
    for(const i of indices){
     await click(p.locator('[data-level="'+i+'"]'));await click(id('start'));
     if(i===11){await click(id('full'));await fit();assert(!(await p.evaluate(()=>document.fullscreenElement)));if(mobile){await p.setViewportSize({width:812,height:375});await fit();assert(await p.evaluate(()=>{const b=document.getElementById('boost').getBoundingClientRect(),m=document.getElementById('music').getBoundingClientRect();return b.bottom<=innerHeight&&m.bottom<=innerHeight&&b.left>=m.right;}));if(shots&&engine==='Chromium')await p.screenshot({path:path.join(shots,'landscape-flight.png')});await p.setViewportSize(viewport);await fit();}if(shots&&engine==='Chromium')await p.screenshot({path:path.join(shots,mobile?'mobile-flight.png':'desktop-flight.png')});}
     const result=await follow(v=>v.status!=='play',100000,{bonus:i===1});assert.equal(result.status,'won',G.COURSES[i].name+' '+JSON.stringify(result));assert(result.rings>=Math.ceil(G.COURSES[i].count*G.COURSES[i].q));
     if(i===1)assert(result.bonuses>0,'optional gold pickup collected in real course');
     if(i===11){await p.keyboard.press('Escape');await p.waitForFunction(()=>!document.body.classList.contains('focused'));}
     console.log('PASS',engine,viewport.width,'course',i+1,result.rings,'rings');
    }
    const campaignBefore=await p.evaluate(()=>JSON.parse(localStorage.getItem('skyline.v1')).courses);
    // Daily real play and persistence. Separate Endless two-zone run uses
    // unchanged input and increasing pressure; end normally, retry.
    await click(p.locator('[data-mode="daily"]'));await click(id('start'));const daily=await follow(v=>v.status!=='play');assert.equal(daily.status,'won');assert((await p.evaluate(()=>JSON.parse(localStorage.getItem('skyline.v1')).daily.score))>0);
    await click(p.locator('[data-mode="endless"]'));await click(id('start'));const startEndless=await state(),zone=await follow(v=>v.zone>=3,120000,{monotonic:true});assert.equal(zone.zone,3);assert(zone.score>0&&zone.rings>=20&&zone.speed>startEndless.speed&&zone.r<startEndless.r&&zone.status==='play');
    await tapAt(-1,.82);await p.waitForFunction(()=>window.__flightQA.status!=='play',null,{timeout:65000});const ended=await state();assert.equal(ended.status,'lost');assert.match(await id('desc').textContent(),/shield/i);await text('result-middle-label','HIGHEST ZONE');const endRecord=await p.evaluate(()=>JSON.parse(localStorage.getItem('skyline.v1')).endless);assert(endRecord.zone>=3&&endRecord.score>=zone.score);assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage.getItem('skyline.v1')).courses),campaignBefore);
    await click(id('start'));const retry=await state();assert.equal(retry.zone,1);assert.equal(retry.score,0);assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage.getItem('skyline.v1')).endless),endRecord);
    // Independent audio toggles, retry, pause, persistence, offline isolation.
    await click(id('music'));assert.equal(await id('music').getAttribute('aria-pressed'),'false');assert.equal(await id('sfx').getAttribute('aria-pressed'),'true');await click(id('sfx'));assert.equal(await id('sfx').getAttribute('aria-pressed'),'false');
    const muted=await p.evaluate(()=>({...window.__audioQA}));await p.waitForTimeout(1800);assert.equal(await p.evaluate(()=>window.__audioQA.starts),muted.starts);assert.equal(await p.evaluate(()=>window.__audioQA.effects),muted.effects);
    await click(id('pause'));const stop=await state();await p.waitForTimeout(400);assert.equal((await state()).z,stop.z);
    // Default-motion actual play, separate from the reduced-motion sweep.
    // Measure real browser scheduling rather than claiming hardware FPS.
    await p.emulateMedia({reducedMotion:'no-preference'});await click(id('help'));await click(id('help-practice'));await p.waitForFunction(()=>window.__flightQA.rings>=1,null,{timeout:15000});
    const sample=await p.evaluate(()=>new Promise(resolve=>{let start=performance.now(),frames=0;function step(t){frames++;if(t-start<3000)requestAnimationFrame(step);else resolve({fps:Math.round(frames*1000/(t-start)*10)/10,frames,canvas:[document.getElementById('screen').width,document.getElementById('screen').height]});}requestAnimationFrame(step);}));
    assert(sample.frames>=3,'Default motion rendering must remain live');console.log('PERFORMANCE',engine,viewport.width,JSON.stringify(sample));await click(id('skip'));await p.emulateMedia({reducedMotion:'reduce'});
    assert.equal(requests.length,preload);assert.deepEqual(violations,[]);assert.deepEqual(errors,[]);assert.deepEqual(failed,[]);
    await context.setOffline(false);gameOnly=false;await p.reload({waitUntil:'domcontentloaded'});await p.waitForFunction(()=>document.getElementById('start').textContent==='START GUIDED FLIGHT');assert.equal(await id('music').getAttribute('aria-pressed'),'false');assert.equal(await id('sfx').getAttribute('aria-pressed'),'false');assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage.getItem('skyline.v1')).endless),endRecord);
    await click(id('secondary'));assert.equal((await state()).mode,'course');await click(id('help'));await click(id('help-practice'));await p.waitForFunction(()=>window.__flightQA.mode==='practice');assert(await id('skip').isVisible());await click(id('skip'));assert.equal((await state()).mode,'course');assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage.getItem('skyline.v1')).endless),endRecord);
    // In-game reset clears records, but not audio settings. Privacy clears both
    // when a separate game data key is present.
    p.once('dialog',d=>d.accept());await click(id('reset-records'));assert.equal(await p.evaluate(()=>localStorage.getItem('skyline.v1')),null);assert.equal(await id('music').getAttribute('aria-pressed'),'false');await p.evaluate(()=>localStorage.setItem('skyline.v1',JSON.stringify({v:1,courses:[],endless:{score:7,stars:0,zone:1}})));
    await p.evaluate(()=>localStorage.setItem('qa-other-game','keep'));await p.goto(origin+base+'privacy.html');await p.locator('#saved-game').selectOption('Skyline: Jet Trials');p.once('dialog',d=>d.accept());await click(id('reset'));assert.match(await id('reset-status').textContent(),/No saved data remains/);assert.equal(await p.evaluate(()=>localStorage.getItem('skyline.v1')),null);assert.equal(await p.evaluate(()=>localStorage.getItem('skyline.audio.v1')),null);assert.equal(await p.evaluate(()=>localStorage.getItem('qa-other-game')),'keep');
    console.log('PASS',engine,viewport.width+'px: current catalog, academy five actual steps, trial progression, daily, two uninterrupted Endless transitions, best/retry isolation, music and SFX, native/fallback fullscreen, landscape, privacy, offline with zero prohibited attempts');
   }catch(e){console.error(engine,viewport, 'diagnostics',errors,violations,failed);throw e;}finally{await context.close();}
  }}finally{await browser.close();}
 }}finally{server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
