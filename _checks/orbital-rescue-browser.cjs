'use strict';
// CI-only browser validation; serves tracked repository files over loopback.
const assert = require('node:assert/strict');
const {chromium, webkit} = require('playwright');
const {createServer} = require('node:http');
const {readFile, lstat, mkdir} = require('node:fs/promises');
const {execFileSync} = require('node:child_process');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const base = '/myPortfolio/';
const game = base + 'projects/mini-games/orbital-rescue/';
const G = require('../projects/mini-games/orbital-rescue/logic.js');
const screenshots=process.env.QA_SCREENSHOTS;
const files = new Set(execFileSync('git', ['ls-files', '-z'], {cwd:root, encoding:'utf8'}).split('\0').filter(Boolean));
const mime = {'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'application/javascript; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.woff2':'font/woff2','.ico':'image/x-icon'};
const server = createServer(async (req,res) => {
  try {
    const url = new URL(req.url,'http://localhost');
    if (req.method !== 'GET' || !url.pathname.startsWith(base)) return res.writeHead(404).end();
    let name = decodeURIComponent(url.pathname.slice(base.length));
    if (!name || name.endsWith('/')) name += 'index.html';
    if (!files.has(name) || name.startsWith('.') || !mime[path.extname(name)]) return res.writeHead(404).end();
    const f = path.join(root,name);
    if (!(await lstat(f)).isFile()) return res.writeHead(404).end();
    res.writeHead(200, {'Content-Type':mime[path.extname(name)], 'Cache-Control':'no-store', 'X-Content-Type-Options':'nosniff'});
    res.end(await readFile(f));
  } catch { res.writeHead(404).end(); }
});
const allowed = new Set(['index.html','game.css','logic.js','game.js','audio.js','thumbnail.svg'].map(n=>game+n));
async function assertFocused(page,nativeRequired=false){
  assert.equal(await page.locator('#fullscreen').getAttribute('aria-pressed'),'true');
  assert.equal(await page.locator('#fullscreen').getAttribute('aria-label'),'Exit game fullscreen');
  for(const selector of ['.topbar','.hero','.command','.bottom','footer'])assert.equal(await page.locator(selector).isVisible(),false,selector+' hidden in game fullscreen');
  const geometry=await page.evaluate(()=>{
    const panel=document.getElementById('flight-panel'),bounds=panel.getBoundingClientRect(),canvas=document.getElementById('space').getBoundingClientRect();
    const native=document.fullscreenElement||document.webkitFullscreenElement;
    const fit=Array.from(panel.querySelectorAll('#fullscreen,#time,#music,#sound,#help,#pause,#restart,[data-key]')).every(el=>{const r=el.getBoundingClientRect();return r.width>0&&r.height>0&&r.left>=-2&&r.top>=-2&&r.right<=innerWidth+2&&r.bottom<=innerHeight+2;});
    return {native:native?.id||null,panel:[bounds.x,bounds.y,bounds.width,bounds.height],canvas:[canvas.x,canvas.y,canvas.width,canvas.height],fit,viewport:[innerWidth,innerHeight]};
  });
  if(nativeRequired)assert.equal(geometry.native,'flight-panel');
  else assert.ok(geometry.native===null||geometry.native==='flight-panel','No whole-document fullscreen: '+JSON.stringify(geometry));
  assert.ok(geometry.fit,JSON.stringify(geometry));
  assert.ok(Math.abs(geometry.panel[0])<=2&&Math.abs(geometry.panel[1])<=2&&Math.abs(geometry.panel[2]-geometry.viewport[0])<=2&&Math.abs(geometry.panel[3]-geometry.viewport[1])<=2,JSON.stringify(geometry));
  assert.ok(geometry.canvas[2]>150&&geometry.canvas[3]>75,JSON.stringify(geometry));
  assert.ok(Math.abs(geometry.canvas[2]/geometry.canvas[3]-16/9)<.02,JSON.stringify(geometry));
}
async function coordinates(page,x,y) {
  return page.locator('#space').evaluate((canvas,[x,y])=>{const r=canvas.getBoundingClientRect(),scale=Math.min(r.width/960,r.height/540);return {x:r.left+(r.width-960*scale)/2+x*scale,y:r.top+(r.height-540*scale)/2+y*scale};},[x,y]);
}
async function holdAt(page,target,until,touch) {
  await page.locator('#space').scrollIntoViewIfNeeded();
  const p=await coordinates(page,...target);
  const hit=await page.evaluate(({x,y})=>{const e=document.elementFromPoint(x,y);return {id:e?.id,tag:e?.tagName,x,y,w:innerWidth,h:innerHeight};},p);
  assert.equal(hit.id,'space',JSON.stringify(hit));
  if(touch){await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:p.x,y:p.y,id:1}]});}
  else {await page.mouse.move(p.x,p.y);await page.mouse.down();}
  try {await until();} catch(e){console.error('Flight diagnostic',await page.evaluate(()=>({cargo:document.getElementById('cargo').textContent,remaining:document.getElementById('time').textContent,status:document.getElementById('status').textContent,speed:document.getElementById('speed').textContent})));throw e;} finally {if(touch)await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});else await page.mouse.up();}
}
(async () => {
  await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
  const origin='http://127.0.0.1:'+server.address().port;
  if(screenshots)await mkdir(screenshots,{recursive:true});
  try {
    for(const [engine,launcher] of [['Chromium',chromium],['WebKit',webkit]]){
      const browser=await launcher.launch({headless:true});
      try{
        for(const viewport of [{width:1365,height:900},{width:375,height:812}]){
          const mobile=viewport.width<500, ctx=await browser.newContext({viewport,hasTouch:mobile,serviceWorkers:'block',reducedMotion:'reduce'});
          try{
            const nav=await ctx.newPage(), violations=[],errors=[],failed=[],requests=[];
            let gameOnly=false;
            await ctx.route('**/*',route=>{const u=new URL(route.request().url());if(u.origin!==origin||gameOnly&&!allowed.has(u.pathname)){if(gameOnly)violations.push(u.href);return route.abort();}return route.continue();});
            await nav.goto(origin+base+'index.html');assert.equal(await nav.locator('#shelf > li:not([data-scroll-copy]) a[href="projects/mini-games/orbital-rescue/index.html"]').getAttribute('href'),'projects/mini-games/orbital-rescue/index.html');assert.match(await nav.locator('#shelf > li:not([data-scroll-copy]) a[href="projects/mini-games/orbital-rescue/index.html"]').locator('.cover').evaluate(el=>getComputedStyle(el).backgroundImage),/orbital-rescue\/cover\.webp/);
            await nav.goto(origin+base+'projects/mini-games/index.html');assert.equal(await nav.locator('.project-card[href="orbital-rescue/index.html"]').getAttribute('href'),'orbital-rescue/index.html');assert.equal(await nav.locator('.project-card[href="orbital-rescue/index.html"]').getAttribute('data-category'),'action');
            await nav.close();
            const page=await ctx.newPage();gameOnly=true;
            page.on('request',r=>{const u=new URL(r.url());requests.push(u.href);if(u.origin!==origin||!allowed.has(u.pathname))violations.push(u.href)});
            page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});page.on('websocket',ws=>violations.push(ws.url()));page.on('requestfailed',r=>failed.push([r.url(),r.failure()?.errorText]));
            // Observe actual Web Audio starts/stops and effect nodes, not a
            // mock audio graph. These checks work with offline gameplay.
            await page.addInitScript(()=>{
              const stats=window.__audioQA={starts:0,stops:0,effects:0,duration:0,energy:0,running:false,looping:false};
              const C=window.AudioContext||window.webkitAudioContext;if(!C)return;
              const proto=C.prototype,makeSource=proto.createBufferSource,makeOsc=proto.createOscillator;
              proto.createBufferSource=function(){const node=makeSource.call(this),start=node.start,stop=node.stop,context=this;
                node.start=function(...args){stats.starts++;stats.duration=node.buffer?.duration||0;stats.running=context.state==='running';stats.looping=node.loop;const data=node.buffer?.getChannelData(0);if(data){let e=0;for(let i=0;i<data.length;i+=101)e+=data[i]*data[i];stats.energy=e/(data.length/101);}return start.apply(this,args);};
                node.stop=function(...args){stats.stops++;return stop.apply(this,args);};return node;};
              proto.createOscillator=function(){const node=makeOsc.call(this),start=node.start;node.start=function(...args){stats.effects++;return start.apply(this,args);};return node;};
            });
            const response=await page.goto(origin+game+'index.html');assert.equal(response.status(),200);await page.locator('.mission').last().waitFor();
            assert.equal(await page.locator('.mission').count(),20);assert.equal(await page.locator('.ship').count(),3);
            assert.equal(await page.locator('#overlay-title').textContent(),'First Light');assert.equal(await page.locator('#music').getAttribute('aria-pressed'),'true');assert.equal(await page.locator('#sound').getAttribute('aria-pressed'),'true');assert.deepEqual(await page.evaluate(()=>[window.__audioQA.starts,window.__audioQA.effects]),[0,0]);
            assert.equal(await page.locator('#space').evaluate(c=>c.getContext('2d').getImageData(10,10,1,1).data[3]),255);
            const click=locator=>mobile?locator.tap():locator.click();
            if(screenshots&&engine==='Chromium')await page.screenshot({path:path.join(screenshots,mobile?'mobile-briefing.png':'desktop-briefing.png'),fullPage:true});
            await click(page.getByRole('button',{name:/Flight manual/}));assert.equal(await page.locator('#manual').evaluate(d=>d.open),true);await click(page.getByRole('button',{name:'Ready to fly'}));assert.equal(await page.locator('#manual').evaluate(d=>d.open),false);
            await click(page.locator('[data-mission="4"]'));assert.equal(await page.locator('#overlay-title').textContent(),'Twin Shadows');await click(page.locator('[data-ship="2"]'));await page.locator('#difficulty').selectOption('2');assert.match(await page.locator('#mode-desc').textContent(),/scarce fuel/);assert.equal(await page.locator('#time').textContent(),'30.0');
            await click(page.locator('[data-mission="19"]'));assert.equal(await page.locator('#overlay-title').textContent(),'Last Transmission');assert.match(await page.locator('#mission-intel').textContent(),/45 DEBRIS.*4 GRAVITY WELLS.*4 HEAT ZONES.*6 DRIFTING PODS.*2 TIME HEARTS/);assert.equal(await page.locator('#time').textContent(),'30.0');
            await click(page.locator('[data-mission="0"]'));await click(page.locator('[data-ship="0"]'));await page.locator('#difficulty').selectOption('1');
            await page.waitForLoadState('networkidle');await ctx.setOffline(true);const loaded=requests.length;
            await click(page.getByRole('button',{name:/Launch mission/}));await page.locator('#overlay').waitFor({state:'hidden'});
            assert.equal(await page.locator('[data-mission="1"]').isDisabled(),true);await page.waitForFunction(()=>Number(document.getElementById('time').textContent)<29.9,{},{timeout:2500});assert.ok(Number(await page.locator('#time').textContent())>27);
            await page.waitForFunction(()=>window.__audioQA.starts>0,{},{timeout:12000});
            const track=await page.evaluate(()=>window.__audioQA);assert(track.running&&track.looping&&track.duration===30&&track.energy>.006,'Genuine running non-silent 30 second audio loop');
            if(!mobile){
              await page.keyboard.down('ArrowRight');await page.waitForTimeout(420);await page.keyboard.up('ArrowRight');
              assert.ok(Number((await page.locator('#speed').textContent()).split(' ')[1])>0,'Keyboard thrust');
              await page.keyboard.down('Space');await page.waitForTimeout(650);await page.keyboard.up('Space');
              await page.keyboard.press('p');
            }else{await click(page.getByRole('button',{name:'Pause'}));}
            await page.locator('#overlay-title').waitFor();assert.equal(await page.locator('#overlay-title').textContent(),'Flight paused');let paused=await page.locator('#time').textContent();const firstPause=await page.evaluate(()=>({...window.__audioQA}));assert(firstPause.stops>0,'Pause stopped the music');await page.waitForTimeout(350);assert.equal(await page.locator('#time').textContent(),paused);
            // Mute controls act independently, a muted launch stays silent,
            // and music can resume during active flight with sound effects off.
            await click(page.locator('#music'));assert.equal(await page.locator('#music').getAttribute('aria-pressed'),'false');assert.equal(await page.locator('#sound').getAttribute('aria-pressed'),'true');
            await click(page.locator('#sound'));const muted=await page.evaluate(()=>({...window.__audioQA}));await click(page.locator('#launch'));await page.waitForTimeout(600);assert.equal(await page.evaluate(()=>window.__audioQA.starts),muted.starts);assert.equal(await page.evaluate(()=>window.__audioQA.effects),muted.effects);
            await click(page.locator('#music'));await page.waitForFunction(n=>window.__audioQA.starts>n,muted.starts);assert.equal(await page.locator('#sound').getAttribute('aria-pressed'),'false');await click(page.locator('#sound'));assert.equal(await page.locator('#sound').getAttribute('aria-pressed'),'true');
            await click(page.locator('#pause'));assert.equal(await page.locator('#overlay-title').textContent(),'Flight paused');paused=await page.locator('#time').textContent();
            // Fullscreen belongs to the flight panel, never documentElement.
            assert.equal(await page.locator('#flight-panel #fullscreen').count(),1);
            const nativeSupported=await page.evaluate(()=>!!(document.fullscreenEnabled&&document.getElementById('flight-panel').requestFullscreen));
            await click(page.locator('#fullscreen'));await page.waitForFunction(()=>document.body.classList.contains('flight-focused'));
            await assertFocused(page,nativeSupported);assert.equal(await page.locator('#time').textContent(),paused);
            if(screenshots&&engine==='Chromium')await page.screenshot({path:path.join(screenshots,mobile?'mobile-game-fullscreen.png':'desktop-game-fullscreen.png')});
            await click(page.getByRole('button',{name:/Flight manual/}));assert.equal(await page.locator('#manual').evaluate(d=>d.open),true);await click(page.locator('#retry-audio'));assert.match(await page.locator('#audio-help-status').textContent(),/Audio retry requested/);await click(page.getByRole('button',{name:'Ready to fly'}));assert.equal(await page.locator('#manual').evaluate(d=>d.open),false);
            await click(page.locator('#fullscreen'));await page.waitForFunction(()=>!document.body.classList.contains('flight-focused'));assert.equal(await page.locator('#fullscreen').getAttribute('aria-pressed'),'false');assert.equal(await page.locator('#time').textContent(),paused);assert.ok(await page.locator('.command').isVisible());
            await page.evaluate(()=>{const el=document.getElementById('flight-panel');Object.defineProperty(el,'requestFullscreen',{value:undefined,configurable:true});Object.defineProperty(el,'webkitRequestFullscreen',{value:undefined,configurable:true});});
            await click(page.locator('#fullscreen'));await page.waitForFunction(()=>document.body.classList.contains('flight-focused'));await assertFocused(page);assert.equal(await page.evaluate(()=>!!(document.fullscreenElement||document.webkitFullscreenElement)),false);
            if(mobile){await page.setViewportSize({width:812,height:375});await assertFocused(page);assert.equal(await page.locator('#time').textContent(),paused);if(screenshots&&engine==='Chromium')await page.screenshot({path:path.join(screenshots,'landscape-game-fullscreen.png')});await page.setViewportSize(viewport);await assertFocused(page);}
            await page.keyboard.press('Escape');await page.waitForFunction(()=>!document.body.classList.contains('flight-focused'));assert.equal(await page.locator('#time').textContent(),paused);assert.equal(await page.locator('#overlay-title').textContent(),'Flight paused');

            await click(page.getByRole('button',{name:'Restart'}));assert.equal(await page.locator('#overlay-title').textContent(),'First Light');
            await click(page.getByRole('button',{name:/Launch mission/}));await page.locator('#overlay').waitFor({state:'hidden'});
            await click(page.locator('#fullscreen'));await page.waitForFunction(()=>document.body.classList.contains('flight-focused'));await assertFocused(page);
            await page.waitForFunction(()=>Number(document.getElementById('time').textContent)<29.9,{},{timeout:2500});

            const touch=mobile&&engine==='Chromium'?await ctx.newCDPSession(page):null;
            // Chromium mobile uses real touch start/end via the emulated input device; WebKit mobile uses tap controls plus mouse pointer steering.
            const fxBefore=await page.evaluate(()=>window.__audioQA.effects);await holdAt(page,[375,180],()=>page.waitForFunction(()=>document.getElementById('cargo').textContent==='1 / 2',{},{timeout:11000}),touch);await page.waitForFunction(n=>window.__audioQA.effects>n,fxBefore,{timeout:3000});
            if(screenshots&&engine==='Chromium')await page.screenshot({path:path.join(screenshots,mobile?'mobile-flight.png':'desktop-flight.png'),fullPage:true});
            await holdAt(page,[740,340],()=>page.waitForFunction(()=>document.getElementById('cargo').textContent==='2 / 2',{},{timeout:11000}),touch);
            await holdAt(page,[100,270],()=>page.waitForFunction(()=>document.getElementById('overlay-tag').textContent==='MISSION COMPLETE',{},{timeout:13000}),touch);
            await click(page.locator('#fullscreen'));await page.waitForFunction(()=>!document.body.classList.contains('flight-focused'));await page.evaluate(()=>{const el=document.getElementById('flight-panel');delete el.requestFullscreen;delete el.webkitRequestFullscreen;});
            assert.match(await page.locator('#overlay-title').textContent(),/Rescue successful/);assert.notEqual(await page.locator('#points').textContent(),'0');assert.equal(await page.locator('#next').isVisible(),true);assert.equal(await page.locator('#campaign-medals').textContent(),'1 / 20 sectors cleared');
            await click(page.getByRole('button',{name:/Next sector/}));assert.equal(await page.locator('#overlay-title').textContent(),'Debris Drift');
            // Exercise a real on-screen time heart in expert sector 15 while offline; a near-dock detour keeps the control check deterministic.
            await click(page.locator('[data-mission="14"]'));assert.equal(await page.locator('#overlay-title').textContent(),'Runaway Signals');assert.match(await page.locator('#mission-intel').textContent(),/1 TIME HEART/);
            await click(page.getByRole('button',{name:/Launch mission/}));await page.locator('#overlay').waitFor({state:'hidden'});
            await holdAt(page,[200,265],()=>page.waitForFunction(()=>document.getElementById('time-bonus').textContent.includes('+5s'),{},{timeout:12000}),touch);
            assert.equal(await page.locator('#time-bar').evaluate(el=>el.max),35);
            assert.match(await page.locator('#time-bonus').textContent(),/\+5s.*1\/1/);
            assert.ok(Number(await page.locator('#time').textContent())>22);
            if(screenshots&&engine==='Chromium')await page.screenshot({path:path.join(screenshots,mobile?'mobile-time-heart.png':'desktop-time-heart.png'),fullPage:true});
            await click(page.getByRole('button',{name:'Restart'}));assert.equal(await page.locator('#time').textContent(),'30.0');assert.equal(await page.locator('#time-bar').evaluate(el=>el.max),30);assert.match(await page.locator('#time-bonus').textContent(),/\+0s.*0\/1/);
            assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
            if(engine==='Chromium'&&!mobile){
              await click(page.locator('[data-mission="19"]'));
              if(screenshots)await page.screenshot({path:path.join(screenshots,'final-sector-briefing.png'),fullPage:true});
              await page.getByRole('button',{name:/Launch mission/}).click();
              await page.keyboard.down('ArrowUp');await page.waitForTimeout(600);await page.keyboard.up('ArrowUp');
              await page.waitForFunction(()=>Number(document.getElementById('time').textContent)<29.7,{},{timeout:3000});
              assert.ok(Number((await page.locator('#speed').textContent()).split(' ')[1])>0);
              if(screenshots)await page.screenshot({path:path.join(screenshots,'final-sector-flight.png'),fullPage:true});
              await page.getByRole('button',{name:'Restart'}).click();
              await click(page.locator('[data-mission="0"]'));await page.getByRole('button',{name:/Launch mission/}).click();
              const start=Date.now();await page.waitForFunction(()=>document.getElementById('clock-hud').classList.contains('urgent'),{},{timeout:23000});
              if(screenshots)await page.screenshot({path:path.join(screenshots,'urgent-countdown.png'),fullPage:true});
              await page.waitForFunction(()=>document.getElementById('overlay-tag').textContent==='MISSION INCOMPLETE',{},{timeout:14000});
              assert.equal(await page.locator('#time').textContent(),'0.0');assert.match(await page.locator('#overlay-copy').textContent(),/Time expired/);assert.ok(Date.now()-start>=29000&&Date.now()-start<36500,'30 second real countdown');
              console.log('PASS Chromium desktop: real-time 30-second countdown, urgent warning and timeout');
            }
            assert.equal(requests.length,loaded,'Unexpected offline network request');assert.deepEqual(violations,[]);assert.deepEqual(errors,[]);assert.deepEqual(failed,[]);
            await click(page.locator('#music'));await click(page.locator('#sound'));assert.equal(await page.locator('#music').getAttribute('aria-pressed'),'false');assert.equal(await page.locator('#sound').getAttribute('aria-pressed'),'false');
            await page.evaluate(()=>localStorage.setItem('qa-other-game','keep'));await ctx.setOffline(false);gameOnly=false;
            await page.reload({waitUntil:'domcontentloaded'});await page.locator('.mission').last().waitFor();assert.equal(await page.locator('#music').getAttribute('aria-pressed'),'false');assert.equal(await page.locator('#sound').getAttribute('aria-pressed'),'false');assert.deepEqual(await page.evaluate(()=>[window.__audioQA.starts,window.__audioQA.effects]),[0,0]);
            await page.goto(origin+base+'privacy.html');await page.locator('#saved-game').selectOption('Orbital Rescue');page.once('dialog',d=>d.accept());await click(page.locator('#reset'));assert.match(await page.locator('#reset-status').textContent(),/No saved data remains/);assert.equal(await page.evaluate(()=>localStorage.getItem('orbital-rescue.audio.v1')),null);assert.equal(await page.evaluate(()=>localStorage.getItem('qa-other-game')),'keep');
            console.log('PASS',engine,viewport.width+'px: flight UI, mission/ship selection, manual, pause/restart, native and fallback playfield-only fullscreen, mobile orientation/fit, full first mission in fullscreen, 20 sectors, expert selection, time-heart pickup +5s and reset, campaign progress, 30-second clock, score/next sector, real looping audio and rescue SFX, independent mute/persistence and privacy deletion, retry, offline, no browser errors or forbidden requests',mobile?(touch?'touch-emulated flight':'touch tap controls + pointer flight'):'keyboard and pointer controls');
          }finally{await ctx.close();}
        }
      }finally{await browser.close();}
    }
  }finally{server.close();}
})().catch(error=>{console.error(error);process.exitCode=1});
