'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),G=require('./logic.js'),fs=require('node:fs'),path=require('node:path');
const reflect=x=>{let z=((x-G.R)%(2*(G.W-2*G.R))+2*(G.W-2*G.R))%(2*(G.W-2*G.R));return z>G.W-2*G.R?G.W-G.R-(z-(G.W-2*G.R)):G.R+z;};
for(let i=0;i<G.STAGES.length;i++)test('stage '+(i+1)+' clears with deterministic paddle play and realistic collisions',()=>{
 const s=G.make(i);let seed=i+13,aimOffset=0,lastB=null;
 const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 for(let f=0;f<180*120&&s.status!=='won'&&s.status!=='lost';f++){
  if(s.status==='ready'){G.move(s,110+rand()*580);G.launch(s);}
  const down=s.balls.filter(b=>!b.docked&&b.vy>0).sort((a,b)=>(G.PY-a.y)/a.vy-(G.PY-b.y)/b.vy)[0];
  if(down){const x=reflect(down.x+down.vx*Math.max(0,(G.PY-G.R-down.y)/down.vy));
   if(lastB!==down){lastB=down;const targets=s.bricks.filter(b=>b.alive&&b.kind!=='x');const t=targets[Math.floor(rand()*targets.length)];const angle=t?Math.atan2(t.x+t.w/2-x,G.PY-t.y):0;aimOffset=Math.max(-.9,Math.min(.9,angle/1.12+(rand()-.5)*.18));}
   G.move(s,x-aimOffset*s.paddle.w/2);
  }else lastB=null;
  G.step(s,1/120);s.events.length=0;
  assert(s.balls.length<=G.MAX_BALLS&&s.drops.length<=G.MAX_DROPS&&s.hearts<=5);
 }
 assert.equal(s.status,'won');assert.equal(G.remaining(s),0);assert(s.score>0&&s.hearts>0);
});
test('15 authored stages have valid layouts, distinct names and progressive speeds',()=>{assert.equal(G.STAGES.length,15);assert.equal(new Set(G.STAGES.map(s=>s.name)).size,15);G.STAGES.forEach((s,i)=>{assert(s.rows.every(r=>r.length===9&&/^[gapbxmhzc.]+$/.test(r)));assert(G.remaining(G.make(i))>0);if(i)assert(s.speed>G.STAGES[i-1].speed)});});
test('tutorial uses physics, progresses move → real hit → catch → dodge, no records',()=>{const s=G.make(0,true);assert.equal(s.lesson,1);assert.equal(G.launch(s),false);G.move(s,200);assert.equal(s.lesson,2);assert(G.launch(s));for(let i=0;i<300&&s.lesson===2;i++)G.step(s,1/120);assert.equal(s.lesson,3);assert.equal(s.drops.length,1);G.move(s,s.drops[0].x);for(let i=0;i<600&&s.lesson===3;i++)G.step(s,1/120);assert.equal(s.lesson,4);assert.equal(s.drops[0].kind,'bomb');G.move(s,s.drops[0].x>G.W/2?110:690);for(let i=0;i<600&&s.lesson===4;i++)G.step(s,1/120);assert.equal(s.status,'tutorial-done');assert.equal(s.lesson,5);assert.equal(G.save(G.blank(),s).levels.filter(Boolean).length,0);});
test('practice misses do not cost hearts; bonus respawns',()=>{const s=G.make(0,true);G.move(s,200);G.launch(s);const b=s.balls[0];b.x=10;b.y=G.H+17;b.vy=285;G.step(s,1/120);assert.equal(s.hearts,4);assert(s.balls[0].docked);s.lesson=3;s.balls=[];s.drops=[];G.step(s,1/120);assert.equal(s.drops.length,1);});
test('bad inputs are ignored and paddle is bounded',()=>{const s=G.make(-1);assert.equal(s.level,0);G.move(s,Infinity);assert.equal(s.paddle.x,G.W/2);G.move(s,-1000);assert.equal(s.paddle.x,s.paddle.w/2+8);G.move(s,10000);assert.equal(s.paddle.x,G.W-s.paddle.w/2-8);assert.equal(s.balls[0].x,s.paddle.x);G.step(s,NaN);assert.equal(s.elapsed,0);});
test('armor needs two hits, steel is indestructible, and burst chains',()=>{const s=G.make(8),a=s.bricks.find(b=>b.kind==='a'),x=s.bricks.find(b=>b.kind==='x');G.breakBrick(s,a);assert(a.alive&&a.hp===1);G.breakBrick(s,a);assert(!a.alive);G.breakBrick(s,x);assert(x.alive);const b=G.make(5),burst=b.bricks.find(c=>c.kind==='b'),before=G.remaining(b);G.breakBrick(b,burst);assert(G.remaining(b)<before-1);});
test('a ball that leaves the screen costs one heart, then docks; game over at zero',()=>{const s=G.make(0);s.hearts=2;G.launch(s);s.balls[0].y=G.H+25;G.step(s,1/120);assert.equal(s.hearts,1);assert.equal(s.status,'ready');assert(s.balls[0].docked);G.launch(s);s.balls[0].y=G.H+25;G.step(s,1/120);assert.equal(s.status,'lost');assert.equal(s.hearts,0);});
test('shield saves a missed ball once; extra hearts bounded',()=>{const s=G.make(0);G.launch(s);G.activate(s,'shield');s.balls[0].y=G.H+10;s.balls[0].vy=60;G.step(s,1/120);assert(!s.shield);assert(s.balls[0].vy<0);assert.equal(s.hearts,4);for(let i=0;i<8;i++)G.activate(s,'heart');assert.equal(s.hearts,5);});
test('wide and slow durations are bounded; multiball caps at 3',()=>{const s=G.make(7);G.launch(s);G.activate(s,'wide');assert.equal(s.wide,12);assert.equal(s.paddle.w,s.baseW+56);G.activate(s,'slow');assert.equal(s.slow,10);G.activate(s,'multi');G.activate(s,'multi');assert.equal(s.balls.length,3);assert(s.balls.every(b=>Number.isFinite(b.vx)&&Number.isFinite(b.vy)));for(let i=0;i<30;i++)G.drop(s,100,150,'wide');assert.equal(s.drops.length,G.MAX_DROPS);});
test('record schema rejects malformed, oversized and unbounded saves',()=>{assert.equal(G.safe('{}'),null);assert.equal(G.safe('x'.repeat(5001)),null);const r=G.blank();r.levels[0]={score:1e9,stars:3};assert.equal(G.safe(JSON.stringify(r)),null);r.levels[0]={score:500,stars:2,extra:'ignored'};assert.deepEqual(G.safe(JSON.stringify(r)).levels[0],{score:500,stars:2});});
test('won record is local, bounded, and replay cannot lower it',()=>{const s=G.make(0);s.status='won';s.score=500;s.hearts=4;let r=G.save(G.blank(),s);assert.deepEqual(r.levels[0],{score:500,stars:3});s.score=50;s.hearts=1;r=G.save(r,s);assert.deepEqual(r.levels[0],{score:500,stars:3});s.practice=true;s.level=1;assert.equal(G.save(r,s).levels[1],null);});
test('local-only runtime and CSP; no dynamic code, outside requests, or inline event handlers',()=>{const source=['index.html','game.js','logic.js','game.css'].map(f=>fs.readFileSync(path.join(__dirname,f),'utf8')).join('\n');assert.match(source,/connect-src 'none'/);assert.doesNotMatch(source,/\b(?:fetch|XMLHttpRequest|WebSocket|EventSource)\s*\(|navigator\.sendBeacon|https?:\/\/|\beval\s*\(|\bnew\s+Function|<[^>]+\son\w+=/);});

test('red crystals release harmful bombs and three-hit cores release a warning drop on each crack',()=>{const s=G.make(0),b=s.bricks.find(x=>x.kind==='h');G.breakBrick(s,b);assert.equal(s.drops[0].kind,'bomb');const c=G.make(7),core=c.bricks.find(x=>x.kind==='c');assert.equal(core.hp,3);G.breakBrick(c,core);assert.equal(core.hp,2);assert.equal(c.drops[0].kind,'bomb');G.breakBrick(c,core);assert.equal(core.hp,1);G.breakBrick(c,core);assert(!core.alive);});
test('bomb catch costs one heart, dodge is harmless, shield protects, clustered bombs are bounded',()=>{const s=G.make(0);G.launch(s);const before=s.hearts;G.drop(s,s.paddle.x,G.PY-18,'bomb');G.step(s,.08);assert.equal(s.hearts,before-1);G.drop(s,s.paddle.x,G.PY-18,'bomb');G.step(s,.08);assert.equal(s.hearts,before-1);G.activate(s,'shield');G.drop(s,s.paddle.x,G.PY-18,'bomb');G.step(s,.08);assert.equal(s.hearts,before-1);assert(!s.shield);G.move(s,100);G.drop(s,650,G.PY-18,'bomb');for(let i=0;i<100;i++)G.step(s,.008);assert.equal(s.hearts,before-1);});
test('moving rows shift coherently and phase crystals alternate solid/faded',()=>{const s=G.make(4);G.launch(s);const br=s.bricks.find(b=>b.kind==='z');const phases=new Set([br.solid]);for(let i=0;i<360;i++){G.step(s,1/120);phases.add(br.solid);}assert.equal(phases.size,2);const a=G.make(0);G.launch(a);const row=a.bricks.filter(b=>b.moving),diff=row[1].x-row[0].x;for(let i=0;i<60;i++)G.step(a,1/120);assert.notEqual(row[0].x,row[0].baseX);assert(Math.abs((row[1].x-row[0].x)-diff)<.01);});
test('portal warp relocates the ball and cooldown prevents immediate re-entry',()=>{const s=G.make(3);G.launch(s);const b=s.balls[0];b.x=G.PORTALS[0].x;b.y=G.PORTALS[0].y;b.vx=40;b.vy=-180;G.step(s,1/120);assert(Math.abs(b.x-G.PORTALS[1].x)<2);assert(b.portalCooldown>0);assert(b.vx<0);G.step(s,1/120);assert(b.x>500);});
test('piercing shot hits a glass brick without reflecting, steel still blocks',()=>{const s=G.make(0);G.launch(s);G.activate(s,'phase');const br=s.bricks.find(b=>b.kind==='g'&&!b.moving);const b=s.balls[0];b.x=br.x+br.w/2;b.y=br.y+br.h+G.R+.3;b.vy=-300;b.vx=0;G.step(s,1/120);assert(!br.alive);assert(b.vy<0);const v=G.make(4);G.launch(v);G.activate(v,'phase');const x=v.bricks.find(b=>b.kind==='x'),ball=v.balls[0];ball.x=x.x+x.w/2;ball.y=x.y+x.h+G.R+.3;ball.vy=-300;ball.vx=0;G.step(v,1/120);assert(x.alive&&ball.vy>0);});
test('rush has timed escalating waves, +500 score and timer continues while docked',()=>{const s=G.make(0,false,'rush');assert.equal(s.limit,60);G.launch(s);for(const b of s.bricks)if(b.kind!=='x')G.breakBrick(s,b,true);const old=s.score;G.step(s,1/120);assert.equal(s.wave,2);assert.equal(s.waves,1);assert(s.score>=old+500);assert(G.remaining(s)>0);s.status='ready';G.dock(s);const before=s.timeElapsed;G.step(s,.03,1);assert(s.timeElapsed>=before+1);s.timeElapsed=59.99;G.step(s,.02,.02);assert.equal(s.status,'won');assert.equal(s.timeElapsed,60);assert.equal(G.save(G.blank(),s).modes.rush.score,s.score);});
test('bomb run auto-spawns escalating bombs and has a 60 second survival result',()=>{const s=G.make(0,false,'survival');G.launch(s);s.hazardNext=0;G.step(s,.02,.02);assert(s.drops.some(x=>x.kind==='bomb'));assert(s.hazardNext>0);s.timeElapsed=59.99;G.step(s,.02,.02);assert.equal(s.status,'won');assert.equal(G.save(G.blank(),s).modes.survival.seconds,60);});
test('old campaign-only saves migrate, modes are bounded and practice never modifies records',()=>{const old={v:1,levels:Array(15).fill(null)};old.levels[0]={score:300,stars:2};const r=G.safe(JSON.stringify(old));assert.equal(r.v,2);assert.equal(r.levels[0].stars,2);assert.equal(r.modes.rush,null);r.modes.rush={score:1000001,waves:1,seconds:1};assert.equal(G.safe(JSON.stringify(r)),null);const valid=G.blank();const s=G.make(0,true,'survival');assert.equal(s.mode,'campaign');s.status='won';assert.deepEqual(G.save(valid,s),valid);});
for(const mode of ['rush','survival'])test(mode+' supports a full sixty-second challenge with real paddle and hazard gameplay',()=>{
 const s=G.make(0,false,mode);let seed=25,last=null,offset=0;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};G.launch(s);
 for(let f=0;f<60*120+30&&!['won','lost'].includes(s.status);f++){
  if(s.status==='ready'){G.move(s,100+rand()*600);G.launch(s);}
  const b=s.balls.filter(x=>!x.docked&&x.vy>0).sort((a,b)=>(G.PY-a.y)/a.vy-(G.PY-b.y)/b.vy)[0];let aim=s.paddle.x;
  if(b){const landing=reflect(b.x+b.vx*Math.max(0,(G.PY-G.R-b.y)/b.vy));if(last!==b){last=b;const targets=s.bricks.filter(x=>x.alive&&x.kind!=='x'),target=targets[Math.floor(rand()*targets.length)];offset=target?Math.max(-.85,Math.min(.85,Math.atan2(target.x+target.w/2-landing,G.PY-target.y)/1.12)):0;}aim=landing-offset*s.paddle.w/2;}else last=null;
  const bad=s.drops.filter(d=>d.kind==='bomb'&&d.y>G.PY-85&&d.y<G.PY+22);if(bad.length){const candidates=[aim,aim-90,aim+90,100,700,300,500].map(x=>Math.max(s.paddle.w/2+8,Math.min(G.W-s.paddle.w/2-8,x))).filter(x=>bad.every(d=>Math.abs(d.x-x)>s.paddle.w/2+18));if(candidates.length){candidates.sort((a,b)=>Math.abs(a-aim)-Math.abs(b-aim));aim=candidates[0];}}
  G.move(s,aim);G.step(s,1/120);s.events.length=0;
 }
 assert.equal(s.status,'won');assert.equal(s.timeElapsed,60);assert(s.score>0&&s.hearts>0);
 if(mode==='survival')assert(s.hazardCount>=15);else assert(s.waves>=1);
});

test('seven silhouettes are seeded, convex and varied across all authored layouts',()=>{
 const names=new Set();for(let i=0;i<G.STAGES.length;i++){
  const layout=G.bricksFor(i);assert.deepEqual(layout,G.bricksFor(i));assert(new Set(layout.map(b=>b.shape)).size>=5);
  for(const br of layout){names.add(br.shape);const g=G.geometry(br);if(g.r){assert.equal(g.r,br.h/2);continue;}
   const v=g.vertices;assert(v.length>=3);for(let j=0;j<v.length;j++){const a=v[j],b=v[(j+1)%v.length],c=v[(j+2)%v.length];assert((b.x-a.x)*(c.y-b.y)-(b.y-a.y)*(c.x-b.x)>0);assert(a.x>=br.x&&a.x<=br.x+br.w&&a.y>=br.y&&a.y<=br.y+br.h);}
  }
 }assert.equal(names.size,7);
});
test('swept circular geometry ignores empty bounding corners and catches high-speed disk crossing',()=>{
 const br={x:100,y:100,w:72,h:40,shape:'circle'};
 assert.equal(G.sweepContact(br,102,91,102,149),null);
 const hit=G.sweepContact(br,136,40,136,220);assert(hit);assert(Math.abs(hit.t-52/180)<1e-8);assert.equal(hit.ny,-1);assert.equal(hit.nx,0);
 const side=G.sweepContact(br,170,75,145,120);assert(side&&side.nx>0&&side.ny<0);
});
test('triangular, diamond and irregular crystal edges give angled normals, not bounding-box normals',()=>{
 const br={x:100,y:100,w:72,h:40,shape:'triangle'};
 const throughEmptyCorner=G.sweepContact(br,102,70,102,102);assert.equal(throughEmptyCorner,null);
 const hit=G.sweepContact(br,112,70,112,155);assert(hit&&hit.nx<-.6&&hit.ny<-.5);
 for(const shape of ['diamond','hex','shard','prism','inverted']){
  const r={...br,shape},g=G.geometry(r),h=G.sweepContact(r,136,60,136,180);
  assert(h&&h.t>0&&h.t<1&&Math.abs(Math.hypot(h.nx,h.ny)-1)<1e-8);
  assert(G.sweepContact(r,136,120,136,121)?.depth>0);
 }
});
test('real physics deflects a ball from a triangular face and preserves bounded speed',()=>{
 const s=G.make(0);G.launch(s);const br={id:99,shape:'triangle',x:340,y:180,w:72,h:40,kind:'a',alive:true,hp:2,solid:true};
 s.bricks=[br];const b=s.balls[0];Object.assign(b,{x:352,y:201-15,vx:0,vy:300});
 for(let i=0;i<25&&br.hp===2;i++)G.step(s,1/120);
 assert.equal(br.hp,1);assert(b.vx<0&&b.vy>=-300&&Math.abs(Math.hypot(b.vx,b.vy)-300)<1e-6);
 for(let i=0;i<8;i++)G.step(s,1/120);assert.equal(br.hp,1);
});
