'use strict';
// CI-only browser validation; serves tracked repository files over loopback.
const assert = require('node:assert/strict');
const {chromium, webkit} = require('playwright');
const {createServer} = require('node:http');
const {readFile, lstat} = require('node:fs/promises');
const {execFileSync} = require('node:child_process');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const base = '/myPortfolio/';
const game = base + 'projects/mini-games/grid-courier/';
const G = require('../projects/mini-games/grid-courier/logic.js');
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
const allowed = new Set(['index.html','game.css','logic.js','game.js','thumbnail.svg'].map(n=>game+n));
(async () => {
  await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
  const origin='http://127.0.0.1:'+server.address().port;
  try {
    for (const [engine, launcher] of [['Chromium', chromium], ['WebKit', webkit]]) {
      const browser = await launcher.launch({headless:true});
      try {
        for (const viewport of [{width:1280,height:800},{width:375,height:812}]) {
          const mobile = viewport.width<500;
          const ctx = await browser.newContext({viewport,hasTouch:mobile,serviceWorkers:'block'});
          try {
            const page = await ctx.newPage();
            const errors=[], violations=[], requests=[], failed=[];
            let gaming=false;
            await ctx.route('**/*', route => {
              const u=new URL(route.request().url());
              if (u.origin!==origin || gaming && !allowed.has(u.pathname)) {
                if (gaming) violations.push(u.href);
                return route.abort();
              }
              return route.continue();
            });
            page.on('request', r => { if(gaming) { const u=new URL(r.url()); requests.push(u.href);if(u.origin!==origin||!allowed.has(u.pathname)) violations.push(u.href); } });
            page.on('pageerror', e=>{if(gaming)errors.push(e.message)});
            page.on('console', m=>{if(gaming&&m.type()==='error')errors.push(m.text())});
            page.on('websocket', ws=>{if(gaming)violations.push(ws.url())});
            page.on('requestfailed', r=>{if(gaming)failed.push([r.url(),r.failure()?.errorText])});
            await page.goto(origin+base+'index.html');
            const homeLink=page.locator('#shelf a').first();
            assert.equal(await homeLink.getAttribute('href'),'projects/mini-games/grid-courier/index.html');
            await page.goto(origin+base+'projects/mini-games/index.html');
            const galleryLink=page.locator('.project-card').first();
            assert.equal(await galleryLink.getAttribute('href'),'grid-courier/index.html');
            assert.equal(await galleryLink.getAttribute('data-category'),'puzzles');
            // Open a fresh page for network and console checks, excluding gallery resources.
            await page.close();
            const play=await ctx.newPage();
            gaming=true;
            play.on('request', r => {const u=new URL(r.url());requests.push(u.href);if(u.origin!==origin||!allowed.has(u.pathname))violations.push(u.href)});
            play.on('pageerror', e=>errors.push(e.message));
            play.on('console', m=>{if(m.type()==='error')errors.push(m.text())});
            play.on('websocket', ws=>violations.push(ws.url()));
            play.on('requestfailed', r=>failed.push([r.url(),r.failure()?.errorText]));
            const response=await play.goto(origin+game+'index.html');
            assert.equal(response.status(),200);
            await play.locator('.cell').last().waitFor();
            assert.equal(await play.locator('.cell').count(),36);
            assert.equal(await play.locator('#target').textContent(),'10');
            await play.getByRole('button',{name:'Move up'}).click();
            assert.equal(await play.locator('#moves').textContent(),'0');
            await play.getByRole('button',{name:'Show hint'}).click();
            assert.equal(await play.locator('.cell.hint').count(),1);
            await play.getByRole('button',{name:'Restart'}).click();
            assert.equal(await play.locator('.cell.hint').count(),0);
            await ctx.setOffline(true);
            const loaded=requests.length;
            for(let level=0;level<3;level++){
              if(level>0)await play.locator('#level').selectOption(String(level));
              const s=G.create(level);
              assert.equal(await play.locator('#target').textContent(),String(s.optimal));
              for(const d of G.route(s.map,s.player,s.goal)){
                if(mobile)await play.locator('[data-dir="'+d+'"]').tap();
                else {await play.locator('h1').click();await play.keyboard.press('Arrow'+d[0].toUpperCase()+d.slice(1));}
              }
              assert.match(await play.locator('#score').textContent(),/100 \/ 100/);
              assert.equal(await play.locator('button[data-dir]:disabled').count(),4);
              await play.getByRole('button',{name:'Restart'}).click();
              assert.equal(await play.locator('#moves').textContent(),'0');
            }
            assert.equal(await play.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'Horizontal overflow');
            assert.equal(requests.length,loaded,'Network requests during offline play');
            assert.deepEqual(violations,[]);assert.deepEqual(errors,[]);assert.deepEqual(failed,[]);
            console.log('PASS',engine,viewport.width+'px:', 'three levels, '+(mobile?'touch emulation':'keyboard')+', offline, no forbidden requests or browser errors');
          } finally { await ctx.close(); }
        }
      } finally { await browser.close(); }
    }
  } finally { server.close(); }
})().catch(error=>{console.error(error);process.exitCode=1});
