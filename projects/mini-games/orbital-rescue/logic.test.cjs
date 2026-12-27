'use strict';
const test=require('node:test'), assert=require('node:assert/strict'), G=require('./logic.js');
const routes=[
[[375,180],[550,270],[740,340],[550,270],[100,270]],
[[110,100],[320,100],[530,70],[790,115],[850,285],[800,420],[895,505],[100,500],[100,420]],
[[220,80],[370,85],[550,85],[765,195],[875,310],[745,420],[465,455],[220,490],[100,270]],
[[120,330],[280,420],[570,450],[630,460],[870,305],[855,125],[730,65],[100,65],[100,100]],
[[100,80],[225,85],[400,85],[475,270],[530,80],[850,100],[895,270],[835,450],[770,505],[335,500],[100,460]],
[[110,72],[285,75],[470,75],[640,80],[894,150],[850,270],[880,430],[650,460],[460,455],[235,435],[100,270]]
];
function pilot(i,mode=1,ship=0){
  const s=G.create(i,ship,mode);let w=0;
  for(let frame=0;frame<60*s.limit&&s.status==='playing';frame++){
    const [x,y]=routes[i][Math.min(w,routes[i].length-1)],dx=x-s.x,dy=y-s.y,d=Math.hypot(dx,dy),g=G.gravity(s);
    if(d<18&&w<routes[i].length-1){w++;continue;}
    const speed=Math.min(180,d*2.8),vx=dx/Math.max(1,d)*speed,vy=dy/Math.max(1,d)*speed,ax=(vx-s.vx)*3-g.x,ay=(vy-s.vy)*3-g.y,m=Math.max(s.ship.thrust,Math.hypot(ax,ay));
    G.step(s,{x:ax/m,y:ay/m,brake:d<38&&Math.hypot(s.vx,s.vy)>90},1/60);
  }
  return s;
}
for(let level=0;level<G.M.length;level++)test('standard flight can complete mission '+(level+1),()=>{
  const s=pilot(level);assert.equal(s.status,'won');assert.equal(s.rescued,s.pods.length);assert.ok(G.score(s).points>0);assert.ok(s.fuel>0&&s.shield>0);
});
test('all 54 mission/ship/difficulty configurations create valid independent state',()=>{
  for(let i=0;i<6;i++)for(let l=0;l<3;l++)for(let d=0;d<3;d++){
    const s=G.create(i,l,d),t=G.create(i,l,d);assert.ok(s.limit>0&&s.maxFuel>0&&s.maxShield>0);s.pods[0].saved=true;assert.equal(t.pods[0].saved,false);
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
  const s=G.create(2),p=s.m.planets[0];assert.ok(G.gravity(s,p.x-150,p.y).x>0);assert.ok(G.gravity(s,p.x+150,p.y).x<0);assert.deepEqual(G.gravity(G.create(0)),{x:0,y:0});assert.notDeepEqual(G.hazards(G.create(1),0),G.hazards(G.create(1),2));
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
