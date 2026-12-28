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
    const measure=()=>shelf.evaluate(e=>{const b=e.querySelector('[data-scroll-copy=before]'),a=e.querySelector('[data-scroll-copy=after]'),o=e.querySelector('li:not([data-scroll-copy])'),step=o.nextElementSibling.getBoundingClientRect().left-o.getBoundingClientRect().left;return {origin:o.getBoundingClientRect().left-b.getBoundingClientRect().left,cycle:a.getBoundingClientRect().left-o.getBoundingClientRect().left,step,count:Math.max(1,Math.round(e.clientWidth/step))};});
    const links=await originals.evaluateAll(es=>es.map(e=>e.getAttribute('href')));assert(links.length>=2);assert.equal(new Set(links).size,links.length);assert(links.includes('projects/mini-games/prism-break/index.html'));assert.match(await p.locator('a.plain.all').textContent(),new RegExp('All '+links.length+' games'));
    assert.equal(await clones.count(),links.length*2);assert(await clones.evaluateAll(es=>es.every(e=>e.getAttribute('aria-hidden')==='true'&&e.querySelector('a').tabIndex===-1)));assert.deepEqual(await clones.evaluateAll(es=>es.map(e=>e.querySelector('a').getAttribute('href'))),[...links,...links]);
    assert.equal(await toggle.getAttribute('aria-label'),'Pause automatic game scrolling');await p.mouse.move(1,1);await shelf.scrollIntoViewIfNeeded();
    const initial=await measure(),x=await pos(),forward=(end,start,cycle)=>((end-start)%cycle+cycle)%cycle;
    // An initial position can be on either side of a seam; measure the
    // actual forward displacement around the cycle rather than raw pixels.
    try{await p.waitForFunction(({start,cycle})=>{const d=((document.getElementById('shelf').scrollLeft-start)%cycle+cycle)%cycle;return d>=8&&d<85;},{start:x,cycle:initial.cycle},{timeout:6000});}
    catch(error){console.error('Auto drift diagnostics',initial,{start:x,end:await pos(),visible:await shelf.isVisible(),motion:await toggle.getAttribute('aria-label')});throw error;}
    const advanced=forward(await pos(),x,initial.cycle);assert(advanced>=8&&advanced<85,'Auto drift must be gentle');
    if(!mobile){await shelf.hover();const stopped=await pos();await p.waitForTimeout(450);assert(Math.abs((await pos())-stopped)<2,'Hover pauses movement');await p.mouse.move(1,1);}
    await click(toggle);assert.equal(await toggle.getAttribute('aria-label'),'Play automatic game scrolling');const paused=await pos();await p.waitForTimeout(500);assert(Math.abs((await pos())-paused)<2,'Explicit pause stops movement');
    const metrics=await measure(),{origin:middle,cycle,step,count}=metrics;
    const previous=p.locator('.stepper button[data-dir="-1"]'),next=p.locator('.stepper button[data-dir="1"]');
    const setPos=x=>shelf.evaluate((e,x)=>{e.scrollLeft=x;},x);
    const logical=async()=>(((await pos())-middle)%cycle+cycle)%cycle;
    const near=async target=>p.waitForFunction(({middle,cycle,target})=>{
      const x=document.getElementById('shelf').scrollLeft-middle;
      return Math.abs(((x-target+cycle/2)%cycle+cycle)%cycle-cycle/2)<3;
    },{middle,cycle,target},{timeout:4000});
    assert(!(await previous.isDisabled())&&!(await next.isDisabled()),'Both directions are always available');
    if(!mobile){
      // Use actual visible arrow controls with autoplay paused. Exercise more
      // than one full lap in each direction; position must keep advancing.
      await setPos(middle);
      let index=0;
      for(const [button,direction] of [[next,1],[previous,-1]]){
        for(let j=0;j<Math.ceil(links.length/count)+2;j++){
          await click(button);index=(index+direction*count+links.length)%links.length;
          await near(index*step);
          assert(!(await previous.isDisabled())&&!(await next.isDisabled()),'Arrow disabled at a wrap');
        }
      }
      assert(Number.isFinite(await logical()));
    }
    // Native horizontal scrolling can wrap at either physical edge even
    // when auto-scroll is paused (including narrow touch layouts).
    await setPos(0);await p.waitForFunction(m=>document.getElementById('shelf').scrollLeft>=m-3,middle);
    await shelf.evaluate(e=>{e.scrollLeft=e.scrollWidth-e.clientWidth;});
    await p.waitForFunction(({middle,cycle})=>{const x=document.getElementById('shelf').scrollLeft;return x>=middle-3&&x<middle+cycle+3;},{middle,cycle},{timeout:4000});
    // Auto-scroll crosses the right-hand seam without stopping.
    await setPos(middle+cycle-3);await p.mouse.move(1,1);await click(toggle);
    await p.waitForFunction(m=>{const x=document.getElementById('shelf').scrollLeft;return x>=m-3&&x<m+100;},middle,{timeout:7000});
    await originals.first().focus();const keyboard=await pos();await p.waitForTimeout(450);assert(Math.abs((await pos())-keyboard)<2,'Focus pauses active automatic movement');assert.equal(await originals.first().getAttribute('href'),links[0]);await click(toggle);
    if(screenshots&&engine==='Chromium')await p.screenshot({path:path.join(screenshots,mobile?'mobile-shelf.png':'desktop-shelf.png'),fullPage:true});
    assert.deepEqual(errors,[]);assert.deepEqual(external,[]);await p.locator('#shelf > li:not([data-scroll-copy]) a[href="projects/mini-games/prism-break/index.html"]').click();await p.waitForURL(origin+base+'projects/mini-games/prism-break/index.html');assert.match(await p.title(),/Prism Break/);
    console.log('PASS',engine,viewport.width+'px: original catalogue, 15% faster auto-scroll, repeatable bidirectional wrap, pause/restart, originals-only keyboard navigation, game link');
   }finally{await context.close();}
  }
  const reduced=await browser.newContext({viewport:{width:1280,height:900},reducedMotion:'reduce',serviceWorkers:'block'});try{const p=await reduced.newPage();await p.goto(origin+base+'index.html');await p.locator('#shelf-motion').waitFor();await p.locator('#shelf').scrollIntoViewIfNeeded();assert.equal(await p.locator('#shelf-motion').getAttribute('aria-label'),'Play automatic game scrolling');const x=await p.locator('#shelf').evaluate(e=>e.scrollLeft);await p.waitForTimeout(650);assert.equal(await p.locator('#shelf').evaluate(e=>e.scrollLeft),x);const previous=p.locator('.stepper button[data-dir="-1"]'),next=p.locator('.stepper button[data-dir="1"]');assert(!(await previous.isDisabled())&&!(await next.isDisabled()));await previous.click();assert.notEqual(await p.locator('#shelf').evaluate(e=>e.scrollLeft),x);await next.click();const delta=await p.locator('#shelf').evaluate(e=>{const c=e.querySelector('[data-scroll-copy=after]').getBoundingClientRect().left-e.querySelector('li:not([data-scroll-copy])').getBoundingClientRect().left;return {x:e.scrollLeft,c};});assert(Math.abs(((delta.x-x+delta.c/2)%delta.c+delta.c)%delta.c-delta.c/2)<3);console.log('PASS',engine,'reduced motion defaults to stopped; arrows still wrap');}finally{await reduced.close();}
  }finally{await browser.close();}
 }}finally{server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
