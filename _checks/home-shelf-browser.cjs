'use strict';
// Read-only QA against tracked local repository files, not a production deployment.
const assert=require('node:assert/strict'),{chromium,webkit}=require('playwright'),{createServer}=require('node:http'),{readFile,lstat,mkdir}=require('node:fs/promises'),{execFileSync}=require('node:child_process'),path=require('node:path');
const root=path.resolve(__dirname,'..'),base='/myPortfolio/',tracked=new Set(execFileSync('git',['ls-files','--cached','--others','--exclude-standard','-z'],{cwd:root,encoding:'utf8'}).split('\0').filter(Boolean));
const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'application/javascript; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.jpeg':'image/jpeg','.ico':'image/x-icon','.woff2':'font/woff2','.ttf':'font/ttf','.woff':'font/woff'};
const server=createServer(async(req,res)=>{try{const u=new URL(req.url,'http://localhost');if(req.method!=='GET'||!u.pathname.startsWith(base))return res.writeHead(404).end();let f=decodeURIComponent(u.pathname.slice(base.length));if(!f||f.endsWith('/'))f+='index.html';if(!tracked.has(f)||f.startsWith('.')||!mime[path.extname(f)])return res.writeHead(404).end();const full=path.join(root,f);if(!(await lstat(full)).isFile())return res.writeHead(404).end();res.writeHead(200,{'Content-Type':mime[path.extname(f)],'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(await readFile(full));}catch{res.writeHead(404).end();}});
const screenshots=process.env.QA_SCREENSHOTS;
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 if(screenshots)await mkdir(screenshots,{recursive:true});
 try{for(const [engine,launcher] of [['Chromium',chromium],['WebKit',webkit]]){
  const browser=await launcher.launch({headless:true});
  try{for(const viewport of [{width:1365,height:900},{width:375,height:812}]){
   const mobile=viewport.width<500,context=await browser.newContext({viewport,hasTouch:mobile,reducedMotion:'no-preference',serviceWorkers:'block'}),errors=[],external=[];
   try{
    await context.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==origin){external.push(u.href);return r.abort();}return r.continue();});
    const p=await context.newPage(),shelf=p.locator('#shelf'),toggle=p.locator('#shelf-motion'),pos=()=>shelf.evaluate(e=>e.scrollLeft),click=e=>mobile?e.tap():e.click();
    p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
    await p.goto(origin+base+'index.html');await toggle.waitFor();
    const originals=p.locator('#shelf > li:not([data-scroll-copy]) a'),clones=p.locator('#shelf > li[data-scroll-copy]');
    const links=await originals.evaluateAll(es=>es.map(e=>e.getAttribute('href')));assert(links.length>=2);assert.equal(new Set(links).size,links.length);assert(links.includes('projects/mini-games/prism-break/index.html'));assert.match(await p.locator('a.plain.all').textContent(),new RegExp('All '+links.length+' games'));
    assert.equal(await clones.count(),Math.min(links.length,4));assert(await clones.evaluateAll(es=>es.every(e=>e.getAttribute('aria-hidden')==='true'&&e.querySelector('a').tabIndex===-1)));assert.deepEqual(await clones.evaluateAll(es=>es.map(e=>e.querySelector('a').getAttribute('href'))),links.slice(0,Math.min(links.length,4)));
    assert.equal(await toggle.getAttribute('aria-label'),'Pause automatic game scrolling');await p.mouse.move(1,1);await shelf.scrollIntoViewIfNeeded();
    const x=await pos();await p.waitForFunction(start=>document.getElementById('shelf').scrollLeft>=start+8,x,{timeout:6000});const advanced=(await pos())-x;assert(advanced>=8&&advanced<85,'Auto drift must be gentle');
    if(!mobile){await shelf.hover();const stopped=await pos();await p.waitForTimeout(450);assert(Math.abs((await pos())-stopped)<2,'Hover pauses movement');await p.mouse.move(1,1);}
    await click(toggle);assert.equal(await toggle.getAttribute('aria-label'),'Play automatic game scrolling');const paused=await pos();await p.waitForTimeout(500);assert(Math.abs((await pos())-paused)<2,'Explicit pause stops movement');
    if(!mobile){await click(p.locator('.stepper button[data-dir="1"]'));await p.waitForFunction(x=>document.getElementById('shelf').scrollLeft>x+60,paused,{timeout:6000});await p.waitForTimeout(500);}
    // Accelerated wrap setup uses the real scroll element. Movement across the
    // seam must return to its matching first-card position, not expose blanks.
    const cycle=await shelf.evaluate(e=>e.querySelector('[data-scroll-copy]').getBoundingClientRect().left-e.firstElementChild.getBoundingClientRect().left);
    await shelf.evaluate((e,n)=>{e.scrollLeft=n-3;},cycle);await p.mouse.move(1,1);await click(toggle);await p.waitForFunction(()=>document.getElementById('shelf').scrollLeft<100,null,{timeout:7000});
    await originals.first().focus();const keyboard=await pos();await p.waitForTimeout(450);assert(Math.abs((await pos())-keyboard)<2,'Focus pauses active automatic movement');assert.equal(await originals.first().getAttribute('href'),links[0]);await click(toggle);
    if(screenshots&&engine==='Chromium')await p.screenshot({path:path.join(screenshots,mobile?'mobile-shelf.png':'desktop-shelf.png'),fullPage:true});
    assert.deepEqual(errors,[]);assert.deepEqual(external,[]);await p.locator('#shelf > li:not([data-scroll-copy]) a[href="projects/mini-games/prism-break/index.html"]').click();await p.waitForURL(origin+base+'projects/mini-games/prism-break/index.html');assert.match(await p.title(),/Prism Break/);
    console.log('PASS',engine,viewport.width+'px: original catalogue, slow auto-scroll, seamless wrap, pause/restart, originals-only keyboard navigation, game link');
   }finally{await context.close();}
  }
  const reduced=await browser.newContext({viewport:{width:1280,height:900},reducedMotion:'reduce',serviceWorkers:'block'});try{const p=await reduced.newPage();await p.goto(origin+base+'index.html');await p.locator('#shelf-motion').waitFor();await p.locator('#shelf').scrollIntoViewIfNeeded();assert.equal(await p.locator('#shelf-motion').getAttribute('aria-label'),'Play automatic game scrolling');const x=await p.locator('#shelf').evaluate(e=>e.scrollLeft);await p.waitForTimeout(650);assert.equal(await p.locator('#shelf').evaluate(e=>e.scrollLeft),x);console.log('PASS',engine,'reduced motion defaults to stopped');}finally{await reduced.close();}
  }finally{await browser.close();}
 }}finally{server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
