'use strict';
const test=require('node:test'), assert=require('node:assert/strict'), G=require('./logic.js');
const routes=[
[[375,180],[550,270],[740,340],[550,270],[100,270]],
[[110,100],[320,100],[530,70],[790,115],[850,285],[800,420],[895,505],[100,500],[100,420]],
[[220,80],[370,85],[550,85],[765,195],[875,310],[745,420],[465,455],[220,490],[100,270]],
[[120,330],[280,420],[570,450],[630,460],[870,305],[855,125],[730,65],[100,65],[100,100]],
[[100,80],[225,85],[400,85],[475,270],[530,80],[850,100],[895,270],[835,450],[770,505],[335,500],[100,460]],
[[110,72],[285,75],[470,75],[640,80],[894,150],[850,270],[880,430],[650,460],[460,455],[235,435],[100,270]],
[[105,115],[145,115],[285,90],[500,70],[845,170],[900,350],[865,365],[780,455],[390,460],[105,465]],
[[100,275],[180,425],[480,450],[595,460],[820,410],[895,275],[850,115],[850,45],[100,45],[100,100]],
[[110,90],[275,80],[520,90],[680,70],[800,90],[895,175],[815,430],[485,460],[220,460],[110,275]],
[[105,90],[155,90],[280,70],[410,80],[700,80],[860,270],[880,405],[710,455],[380,465],[105,455]],
[[100,80],[220,80],[370,75],[520,80],[860,120],[900,270],[860,425],[480,460],[240,455],[100,270]],
[[105,100],[145,100],[280,75],[430,70],[755,80],[830,105],[910,220],[875,375],[870,445],[615,465],[360,465],[105,470]],
[[105,100],['p',0],[310,75],['p',1],['p',2],[900,250],['p',3],['p',4],[340,465],[95,460]],
[[105,270],['p',0],['p',1],[610,475],['p',2],[895,270],['p',3],['p',4],[320,65],[100,100]],
[[105,80],['p',0],['p',1],['p',2],[895,255],['p',3],['p',4],[250,455],[105,270]],
[[95,90],['p',0],['p',1],['p',2],[890,230],['p',3],['p',4],[360,465],[95,455]],
[[105,270],['p',0],['p',1],[620,470],['p',2],[890,270],['p',3],['p',4],[300,65],[95,100]],
[[100,95],['p',0],[265,75],['p',1],[645,65],['p',2],[906,185],['p',3],[895,435],['p',4],[330,465],[100,465]],
[[100,80],['p',0],['p',1],['p',2],['p',3],[895,325],['p',4],['p',5],[245,465],[100,270]],
[[105,100],['p',0],[265,75],['p',1],[510,65],['p',2],['p',3],[890,280],['p',4],['p',5],[385,470],[105,465]]
];
const profiles=[[250,380,true],[215,240,true],[250,380,false],[195,580,true],[235,380,true],[215,580,false],[235,120,true],[215,580,true],[175,580,false],[195,580,true],[215,240,false],[175,580,true],[185,920,true],[185,920,true],[185,920,true],[165,750,true],[185,750,true],[225,750,true],[185,750,true],[165,750,true]];
function pilot(i,mode=1,ship=0){
 const [vmax,avoid,boostEnabled]=profiles[i];
 const s=G.create(i,ship,mode);let w=0;
 for(let frame=0;frame<1802&&s.status==='playing';frame++){
  const waypoint=()=>{const a=routes[i][Math.min(w,routes[i].length-1)];return a[0]==='p'?[s.pods[a[1]].x,s.pods[a[1]].y]:a;};
  while(w<routes[i].length-1&&routes[i][w][0]==='p'&&s.pods[routes[i][w][1]].saved)w++;
  let target=waypoint(),dx=target[0]-s.x,dy=target[1]-s.y,d=Math.hypot(dx,dy);
  if(d<22&&w<routes[i].length-1&&routes[i][w][0]!=='p'){w++;target=waypoint();dx=target[0]-s.x;dy=target[1]-s.y;d=Math.hypot(dx,dy);}
  const speed=Math.min(vmax,d*3.2),vx=dx/Math.max(1,d)*speed,vy=dy/Math.max(1,d)*speed,g=G.gravity(s);
  let ax=(vx-s.vx)*3.1-g.x,ay=(vy-s.vy)*3.1-g.y;
  // Deflect around predicted close passes, never alter the simulated game state.
  for(const r of G.hazards(s,s.elapsed+.24)){
   const rx=s.x+s.vx*.24-r.x,ry=s.y+s.vy*.24-r.y,di=Math.hypot(rx,ry),rr=r.r+36;
   if(di<rr&&di>0.1){const f=avoid*(rr-di)/rr;ax+=rx/di*f;ay+=ry/di*f;}
  }
  const boost=boostEnabled&&d>145&&Math.hypot(s.vx,s.vy)<vmax-10&&s.heat<55&&s.fuel>20;
  const m=Math.max(s.ship.thrust*(boost?1.72:1),Math.hypot(ax,ay));
  G.step(s,{x:ax/m,y:ay/m,brake:d<38&&Math.hypot(s.vx,s.vy)>90,boost},1/60);
 }return s;
}
for(let level=0;level<G.M.length;level++)test('standard flight can complete mission '+(level+1),()=>{
  const s=pilot(level);assert.equal(s.status,'won');assert.equal(s.rescued,s.pods.length);assert.ok(G.score(s).points>0);assert.ok(s.fuel>0&&s.shield>0);assert.ok(s.elapsed<30);
});
test('all 180 mission/ship/difficulty configurations create valid independent state',()=>{
  for(let i=0;i<G.M.length;i++)for(let l=0;l<3;l++)for(let d=0;d<3;d++){
    const s=G.create(i,l,d),t=G.create(i,l,d);assert.equal(s.limit,30);assert.ok(s.maxFuel>0&&s.maxShield>0);s.pods[0].saved=true;assert.equal(t.pods[0].saved,false);
    for(let f=0;f<400;f++)G.step(t,{x:1,y:-1,boost:f<250,brake:f%5===0},1/60);
    assert.ok(Number.isFinite(t.x)&&Number.isFinite(t.y)&&t.x>=16&&t.x<=G.W-16&&t.y>=16&&t.y<=G.H-16);
    assert.ok(t.fuel>=0&&t.fuel<=t.maxFuel&&t.heat>=0&&t.heat<=100&&t.shield>=0&&t.shield<=t.maxShield);
  }
});
test('thrust, coasting, brake and boost change speed and fuel appropriately',()=>{
  const s=G.create(),t=G.create();
  for(let i=0;i<30;i++){G.step(s,{x:1},1/60);G.step(t,{x:1,boost:true},1/60);}
  assert.ok(t.vx>s.vx&&t.fuel<s.fuel&&t.heat>s.heat);
  const x=s.x,v=s.vx;G.step(s,{},.05);assert.ok(s.x>x&&s.vx>0&&s.vx<v);
  const coast=s.vx;for(let i=0;i<20;i++)G.step(s,{brake:true},1/60);assert.ok(s.vx<coast*.5);
});
test('gravity pulls inward and moving hazards vary with time',()=>{
  const s=G.create(2),p=s.m.planets[0];assert.ok(G.gravity(s,p.x-150,p.y).x>0);assert.ok(G.gravity(s,p.x+150,p.y).x<0);assert.deepEqual(G.gravity({x:0,y:0,m:{planets:[]}}),{x:0,y:0});assert.notDeepEqual(G.hazards(G.create(1),0),G.hazards(G.create(1),2));
});
test('reactor overheats and cannot boost until cooled',()=>{
  const s=G.create(0);for(let i=0;i<240;i++)G.step(s,{x:1,boost:true},1/60);assert.equal(s.overheated,true);G.step(s,{x:1,boost:true},1/60);assert.equal(s.boosting,false);for(let i=0;i<240;i++)G.step(s,{brake:true},1/60);assert.equal(s.overheated,false);assert.ok(s.heat<=37);
});
test('pods and supplies are collected once, high speed prevents rescue, dock needs all pods',()=>{
  const s=G.create();const p=s.pods[0];s.x=p.x;s.y=p.y;s.vx=190;G.step(s,{},.001);assert.equal(s.rescued,0);s.vx=0;G.step(s,{},.001);assert.equal(s.rescued,1);G.step(s,{},.001);assert.equal(s.rescued,1);
  const c=s.cells[0];s.x=c.x;s.y=c.y;s.fuel=30;G.step(s,{},.001);const fuel=s.fuel;assert.equal(c.used,true);G.step(s,{},.001);assert.equal(s.fuel,fuel);
  s.x=s.m.dock.x;s.y=s.m.dock.y;s.vx=s.vy=0;G.step(s,{},.001);assert.equal(s.status,'playing');
  const p2=s.pods[1];s.x=p2.x;s.y=p2.y;G.step(s,{},.001);assert.equal(s.rescued,2);
  s.x=s.m.dock.x;s.y=s.m.dock.y;s.vx=180;G.step(s,{},.001);assert.equal(s.status,'playing');s.vx=0;G.step(s,{},.001);assert.equal(s.status,'won');
});
test('collision damages once per cooldown, failures stop simulation, invalid inputs are bounded',()=>{
  const s=G.create(),r=G.hazards(s)[0];s.x=r.x;s.y=r.y;G.step(s,{},.001);assert.ok(s.shield<s.maxShield);const hull=s.shield;s.x=r.x;s.y=r.y;G.step(s,{},.001);assert.equal(s.shield,hull);
  s.elapsed=s.limit;G.step(s,{x:NaN,y:Infinity},.01);assert.equal(s.status,'lost');const x=s.x;G.step(s,{x:1},.05);assert.equal(s.x,x);
  const z=G.create(-1,99,NaN);assert.equal(z.index,0);assert.equal(z.loadout,0);assert.equal(z.mode,1);
});
test('scoring rewards successful efficient flight and difficulty',()=>{
  const s=pilot(0),fast=G.score(s);s.elapsed=s.limit-1;s.fuel=0;s.shield=1;assert.ok(G.score(s).points<fast.points);assert.ok(G.score(s).stars<fast.stars);
  const explore=pilot(0,0),ace=pilot(0,2);assert.equal(explore.status,'won');assert.equal(ace.status,'won');assert.ok(G.score(ace).points>G.score(explore).points);assert.equal(G.score(G.create()).points,0);
});

test('all levels have exactly a 30-second clock; expiry preempts completion',()=>{
  for(let m=0;m<G.M.length;m++)for(let d=0;d<G.MODE.length;d++){const s=G.create(m,0,d);assert.equal(s.limit,30);G.advanceTime(s,29.99);assert.equal(s.status,'playing');G.advanceTime(s,.02);assert.equal(s.elapsed,30);assert.equal(s.status,'lost');}
  const s=G.create();s.pods.forEach(p=>p.saved=true);s.rescued=s.pods.length;s.elapsed=29.99;G.step(s,{},.02);assert.equal(s.status,'lost');
});
test('higher sectors contain progressively denser moving debris and gravity/heat zones',()=>{
  assert.equal(G.M.length,20);
  G.M.forEach((m,i)=>assert.equal(m.rocks.length,7+i*2));
  assert.ok(G.M[19].planets.length>=4);assert.ok(G.M[19].heatZones.length>=4);assert.equal(G.M[19].pods.length,6);
  const s=G.create(11),z=s.m.heatZones[0];assert.ok(G.thermal(s,z.x,z.y)>15);assert.notEqual(G.heatFields(s,0)[0].intensity,G.heatFields(s,1)[0].intensity);
  s.x=z.x+z.r*.3;s.y=z.y;s.heat=100;s.overheated=true;const shield=s.shield;G.step(s,{},.05);assert.ok(s.thermal>0&&s.shield<shield);
});

test('expert escape pods drift and moving heat fields shift with time',()=>{
  const s=G.create(19);const pod=s.pods[0],start={x:pod.x,y:pod.y};const heat0=G.heatFields(s,0),heat1=G.heatFields(s,1);
  for(let i=0;i<60;i++)G.step(s,{},1/60);
  assert.notDeepEqual({x:pod.x,y:pod.y},start);assert.ok(Math.hypot(pod.vx,pod.vy)>0);
  assert.notEqual(heat0[3].x,heat1[3].x);assert.notEqual(heat0[3].y,heat1[3].y);
  const original={x:pod.x,y:pod.y};pod.saved=true;for(let i=0;i<20;i++)G.step(s,{},1/60);assert.deepEqual({x:pod.x,y:pod.y},original);
  assert.ok(G.M[19].rocks.length>G.M[12].rocks.length);
});
test('advanced sector hearts are optional and safely placed, with one or two per level',()=>{
  for(let i=0;i<G.M.length;i++){
    const s=G.create(i);assert.equal(s.hearts.length,i<12?0:i<16?1:2);assert.equal(s.limit,30);assert.equal(s.timeBonus,0);
    for(const h of s.hearts){
      assert.ok(h.x>=30&&h.x<=G.W-30&&h.y>=30&&h.y<=G.H-30);
      assert.ok(G.dist(h,s.m.dock)>60);
      assert.ok(s.m.pods.every(p=>G.dist(h,p)-Math.max(p.ax||0,p.ay||0)>55));
      assert.ok(s.m.cells.every(p=>G.dist(h,p)>55));
      assert.ok(s.m.planets.every(p=>G.dist(h,p)>p.r+35));
    }
  }
});
test('each time heart adds exactly five seconds once, maximum extension 10 seconds',()=>{
  const s=G.create(19);
  s.elapsed=12;s.x=s.hearts[0].x;s.y=s.hearts[0].y;s.vx=s.vy=0;G.step(s,{},.001);
  assert.equal(s.hearts[0].used,true);assert.equal(s.limit,35);assert.equal(s.timeBonus,5);
  const before=s.limit;for(let i=0;i<5;i++){s.x=s.hearts[0].x;s.y=s.hearts[0].y;s.vx=s.vy=0;G.step(s,{},.001);}assert.equal(s.limit,before);
  s.x=s.hearts[1].x;s.y=s.hearts[1].y;s.vx=s.vy=0;G.step(s,{},.001);
  assert.equal(s.hearts[1].used,true);assert.equal(s.limit,40);assert.equal(s.timeBonus,10);
  G.advanceTime(s,30-s.elapsed);assert.equal(s.elapsed,30);assert.equal(s.status,'playing');G.advanceTime(s,10);assert.equal(s.status,'lost');assert.equal(s.elapsed,40);
  const reset=G.create(19);assert.equal(reset.limit,30);assert.equal(reset.timeBonus,0);assert.ok(reset.hearts.every(h=>!h.used));
});
test('one-heart level extends to 35 seconds; a pickup cannot revive an expired mission',()=>{
  const s=G.create(12);s.elapsed=29.8;s.x=s.hearts[0].x;s.y=s.hearts[0].y;s.vx=s.vy=0;G.step(s,{},.01);assert.equal(s.limit,35);assert.equal(s.timeBonus,5);assert.equal(s.status,'playing');G.advanceTime(s,35-s.elapsed);assert.equal(s.status,'lost');
  const t=G.create(12);t.elapsed=29.99;t.x=t.hearts[0].x;t.y=t.hearts[0].y;G.step(t,{},.02);assert.equal(t.status,'lost');assert.equal(t.limit,30);assert.equal(t.hearts[0].used,false);
});
