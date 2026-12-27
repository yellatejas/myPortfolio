'use strict';
// Browser QA only, not part of published gameplay. Serve tracked repository files on loopback.
const assert = require('node:assert/strict');
const {chromium,webkit} = require('playwright');
const {createServer} = require('node:http');
const {readFile,lstat,mkdir} = require('node:fs/promises');
const {execFileSync} = require('node:child_process');
const path=require('node:path');
const root=path.resolve(__dirname,'..'),base='/myPortfolio/',game=base+'projects/mini-games/after-the-storm/';
const files=new Set(execFileSync('git',['ls-files','-z'],{cwd:root,encoding:'utf8'}).split('\0').filter(Boolean));
const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'application/javascript; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.woff2':'font/woff2','.ico':'image/x-icon'};
const server=createServer(async(req,res)=>{try{
  const url=new URL(req.url,'http://localhost');
  if(req.method!=='GET'||!url.pathname.startsWith(base))return res.writeHead(404).end();
  let name=decodeURIComponent(url.pathname.slice(base.length));if(!name||name.endsWith('/'))name+='index.html';
  if(!files.has(name)||name.startsWith('.')||!mime[path.extname(name)])return res.writeHead(404).end();
  const f=path.join(root,name);if(!(await lstat(f)).isFile())return res.writeHead(404).end();
  res.writeHead(200,{'Content-Type':mime[path.extname(name)],'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(await readFile(f));
}catch{res.writeHead(404).end();}});
const allowed=new Set(['index.html','game.css','logic.js','game.js','icon.svg','cover.webp'].map(n=>game+n));
const screenshots=process.env.QA_SCREENSHOTS;
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const origin='http://127.0.0.1:'+server.address().port;
 if(screenshots)await mkdir(screenshots,{recursive:true});
 try{
 for(const [engine,launcher] of [['Chromium',chromium],['WebKit',webkit]]){
  const browser=await launcher.launch({headless:true});
  try{
   for(const viewport of [{width:1365,height:900},{width:375,height:812}]){
    const mobile=viewport.width<500;const ctx=await browser.newContext({viewport,hasTouch:mobile,serviceWorkers:'block',reducedMotion:'reduce'});
    try{
      const nav=await ctx.newPage(),violations=[],errors=[],failed=[],requests=[];
      let gameOnly=false;
      await ctx.route('**/*',route=>{const u=new URL(route.request().url());if(u.origin!==origin||gameOnly&&!allowed.has(u.pathname)){if(gameOnly)violations.push(u.href);return route.abort();}return route.continue();});
      await nav.goto(origin+base+'index.html');assert.equal(await nav.locator('#shelf a').first().getAttribute('href'),'projects/mini-games/after-the-storm/index.html');
      assert.match(await nav.locator('#shelf a').first().locator('.cover').evaluate(el=>getComputedStyle(el).backgroundImage),/after-the-storm\/cover\.webp/);
      assert.equal(await nav.locator('#shelf a').count(),15);assert.match(await nav.locator('a.plain.all').textContent(),/All 15 games/);
      await nav.goto(origin+base+'projects/mini-games/index.html');
      assert.equal(await nav.locator('.project-card').first().getAttribute('href'),'after-the-storm/index.html');
      assert.equal(await nav.locator('.project-card').first().getAttribute('data-category'),'puzzles');
      assert.equal(await nav.locator('.project-card').count(),15);
      assert.match(await nav.locator('.project-card .cover').first().evaluate(el=>getComputedStyle(el).backgroundImage),/after-the-storm\/cover\.webp/);
      await nav.locator('#search').fill('after the storm');
      await nav.waitForFunction(()=>[...document.querySelectorAll('.project-card')].filter(el=>!el.hidden).length===1);
      assert.equal(await nav.locator('.project-card:visible').count(),1);await nav.locator('#search').fill('');
      await nav.locator('[data-filter="puzzles"]').click();assert.equal(await nav.locator('.project-card').first().isVisible(),true);await nav.locator('[data-filter="all"]').click();
      await nav.close();
      const page=await ctx.newPage();gameOnly=true;
      page.on('request',r=>{const u=new URL(r.url());requests.push(u.href);if(u.origin!==origin||!allowed.has(u.pathname))violations.push(u.href);});
      page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});page.on('websocket',ws=>violations.push(ws.url()));page.on('requestfailed',r=>failed.push([r.url(),r.failure()?.errorText]));
      let started=Date.now();const response=await page.goto(origin+game+'index.html');assert.equal(response.status(),200);await page.locator('.building').first().waitFor();assert.ok(Date.now()-started<6000,'initial page readiness');
      assert.match(await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute('content'),/connect-src 'none'/);
      assert.equal(await page.locator('#mission option').count(),12);assert.equal(await page.locator('.district-row').count(),3);
      assert.equal(await page.locator('#brief-title').textContent(),'First Light');assert.equal(await page.locator('#forecast .forecast-card').count(),3);
      // Test invalid saved records with clean reload while connected.
      await page.evaluate(()=>localStorage.setItem('after-the-storm.v1','{invalid'));
      await page.reload();await page.locator('.building').first().waitFor();assert.match(await page.locator('#storage-note').textContent(),/invalid/);
      const click=loc=>mobile?loc.tap():loc.click(),route=(name,side)=>click(page.getByRole('button',{name:name+': '+side,exact:true}));
      const launch=()=>click(page.getByRole('button',{name:/Begin restoration|Try again|Replay sector/}));
      const commit=()=>click(page.getByRole('button',{name:/Commit turn/}));
      const restart=()=>click(page.getByRole('button',{name:/Restart/}));
      const ess=async()=>{await route('Clinic','West');await route('Water pump','West');};
      await click(page.getByRole('button',{name:/Field manual/}));assert.equal(await page.locator('#manual-dialog').evaluate(d=>d.open),true);await click(page.getByRole('button',{name:'Ready to dispatch'}));
      if(screenshots&&engine==='Chromium')await page.screenshot({path:path.join(screenshots,mobile?'mobile-brief.png':'desktop-brief.png'),fullPage:true});
      await page.waitForLoadState('networkidle');await ctx.setOffline(true);const loaded=requests.length;
      // Tempting starter mistake: light market on turn one, then fail to cover the forecast shortage.
      await launch();await ess();await route('Market','East');
      assert.equal(await page.locator('#next-battery').textContent(),'1 / 3');await commit();assert.equal(await page.locator('#battery').textContent(),'1 / 3');
      await ess();assert.match(await page.locator('#validation').textContent(),/Energy shortfall/);await commit();assert.equal(await page.locator('#brief-tag').textContent(),'MISSION INCOMPLETE');
      // A legal full game, with real map, keyboard, and touch interactions.
      await launch();
      if(mobile){await click(page.locator('#map-buildings .building').first());await route('Water pump','West');}
      else{await page.keyboard.press('1');await page.keyboard.press('2');}
      assert.equal(await page.locator('#next-battery').textContent(),'2 / 3');
      if(screenshots&&engine==='Chromium')await page.screenshot({path:path.join(screenshots,mobile?'mobile-play.png':'desktop-play.png'),fullPage:true});
      await commit();assert.equal(await page.locator('#battery').textContent(),'2 / 3');await ess();await commit();assert.equal(await page.locator('#battery').textContent(),'0 / 3');
      await ess();await route('Market','East');await commit();assert.equal(await page.locator('#brief-title').textContent(),'GOLD recovery');assert.equal(await page.locator('#score').textContent(),'2');assert.equal(await page.locator('#campaign').textContent(),'01 / 12');
      assert.match(await page.evaluate(()=>localStorage.getItem('after-the-storm.v1')),/"points":2,"medal":3/);
      await click(page.getByRole('button',{name:/Next sector/}));assert.equal(await page.locator('#sector-name').textContent(),'Switchyard');
      // Select and initialize every authored scenario in real browser.
      for(let i=0;i<12;i++){await page.locator('#mission').selectOption(String(i));await launch();assert.ok(await page.locator('.building').count()>=3);assert.ok(await page.locator('.forecast-card').count()>=3);assert.match(await page.locator('#turn-counter').textContent(),/^01 \/ /);await restart();}
      // A relay creates capacity, not energy; second turn needs the charge.
      await page.locator('#mission').selectOption('3');await launch();await ess();await route('Radio tower','East');await commit();
      await ess();await route('Radio tower','East');assert.match(await page.locator('#validation').textContent(),/West feeder overloaded/);await click(page.getByRole('button',{name:'+2 West',exact:true}));assert.match(await page.locator('#validation').textContent(),/Plan ready/);await commit();assert.equal(await page.locator('#relay-count').textContent(),'0 charges');await restart();
      // Route closures must be reflected in actual disabled controls.
      await page.locator('#mission').selectOption('8');await launch();await ess();await route('Radio tower','East');await commit();assert.equal(await page.getByRole('button',{name:'Clinic: West',exact:true}).isDisabled(),true);await restart();
      // Expert board, manual hint, and clear action.
      await page.locator('#mission').selectOption('11');await launch();assert.equal(await page.locator('.building').count(),8);await click(page.getByRole('button',{name:'Hint'}));assert.equal(await page.locator('#hint-text').isVisible(),true);await route('Clinic','West');await click(page.getByRole('button',{name:'Clear routes'}));assert.equal(await page.getByRole('button',{name:'Clinic: Off',exact:true}).getAttribute('aria-pressed'),'true');
      if(screenshots&&engine==='Chromium')await page.screenshot({path:path.join(screenshots,mobile?'mobile-expert.png':'desktop-expert.png'),fullPage:true});
      await restart();await page.locator('#mission').selectOption('0');await page.locator('#mode').selectOption('blitz');await launch();
      await page.waitForFunction(()=>Number(document.getElementById('clock-value').textContent)<29.8,{},{timeout:3000});
      await click(page.getByRole('button',{name:'Pause'}));const stopped=await page.locator('#clock-value').textContent();await page.waitForTimeout(400);assert.equal(await page.locator('#clock-value').textContent(),stopped);await click(page.getByRole('button',{name:/Resume operation/}));
      if(engine==='Chromium'&&!mobile){await page.waitForFunction(()=>document.getElementById('clock').classList.contains('urgent'),{},{timeout:23000});await page.waitForFunction(()=>document.getElementById('brief-tag').textContent==='MISSION INCOMPLETE',{},{timeout:13000});assert.match(await page.locator('#brief-copy').textContent(),/time expired/i);assert.equal(await page.locator('#clock-value').textContent(),'0.0');}
      else{await ess();await commit();assert.ok(Number(await page.locator('#clock-value').textContent())>29);}
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
      assert.equal(requests.length,loaded,'No additional runtime requests after offline transition');assert.deepEqual(violations,[]);assert.deepEqual(errors,[]);assert.deepEqual(failed,[]);
      // Reload on loopback to verify bounded save and game-specific data deletion.
      await ctx.setOffline(false);await page.reload();await page.locator('#mission').waitFor();assert.equal(await page.locator('#campaign').textContent(),'01 / 12');assert.match(await page.locator('#best-medal').textContent(),/GOLD/);
      await page.evaluate(()=>localStorage.setItem('qa-other-game-sentinel','keep'));gameOnly=false;
      await page.goto(origin+base+'privacy.html');await page.locator('#saved-game').selectOption('After the Storm');page.once('dialog',d=>d.accept());await click(page.getByRole('button',{name:/Remove data/}));assert.match(await page.locator('#reset-status').textContent(),/No saved data remains/);
      assert.equal(await page.evaluate(()=>localStorage.getItem('after-the-storm.v1')),null);assert.equal(await page.evaluate(()=>localStorage.getItem('qa-other-game-sentinel')),'keep');
      console.log('PASS',engine,viewport.width+'px: catalog/cover/search/filter, 12 sectors, losing/winning choices, relay, route closures, hints, Strategy/Blitz, pause/reset, saved records and isolated deletion, offline gameplay and zero unauthorized requests',mobile?'touch-emulated controls':'keyboard and mouse');
    }finally{await ctx.close();}
   }
  }finally{await browser.close();}
 }
 }finally{server.close();}
})().catch(error=>{console.error(error);process.exitCode=1});
