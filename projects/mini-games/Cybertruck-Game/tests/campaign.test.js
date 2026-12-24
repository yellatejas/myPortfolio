const test=require('node:test');
const assert=require('node:assert/strict');
const R=require('../drive.js'),C=R.series;

test('five worlds have ten distinct courses, three goals apiece and a race for first at each finale',()=>{
  assert.equal(C.worlds.length,5);
  assert.equal(C.races.length,50);
  assert.equal(new Set(C.races.map(r=>r.name)).size,50);
  const paths=new Set();
  for(const [index,r] of C.races.entries()){
    assert.equal(r.world,Math.floor(index/10));
    assert.equal(r.number,index%10+1);
    assert.equal(r.goals.length,3);
    assert.equal(new Set(r.goals.map(task=>task.key)).size,3);
    if(r.number===10)assert.equal(r.goals[0].label,'Win the race');
    assert.ok(r.cutoff>=1&&r.cutoff<=3);
    // A bonus for placing should always require a better finish than the cutoff.
    for(const bonus of r.goals.slice(1))if(bonus.key==='place')assert.ok(bonus.target<r.cutoff);
    const g=R.create('adventure',index);
    paths.add(R.center(g,125));
    assert.equal(g.rivals.length,r.rivals);
    assert.equal(new Set(g.rivals.map(b=>b.rival)).size,r.rivals);
    assert.ok(r.rivals>=3&&r.rivals<=5);
    assert.equal(g.place,r.rivals+1);
    assert.deepEqual(g.objects,R.create('adventure',index).objects);
  }
  assert.equal(paths.size,50);
});

test('exact battery cutoff, rank, time and no-collision rules distinguish close results',()=>{
  const g=R.create(),[battery,place]=C.races[1].goals,[time,,clean]=C.races[3].goals;
  g.p.charge=80;assert.ok(!battery.met(g));g.p.charge=80.01;assert.ok(battery.met(g));
  g.place=3;assert.ok(!place.met(g));g.place=2;assert.ok(place.met(g));g.place=1;assert.ok(place.met(g));
  g.time=34;assert.ok(time.met(g));g.time=34.01;assert.ok(!time.met(g));
  assert.ok(clean.met(g));g.local.crashes=1;assert.ok(!clean.met(g));
  assert.equal(C.clock(59.999),'1:00.00');
});

test('the finish order uses crossing times, including two cars crossing during the same tick',()=>{
  for(const [gap,expected] of [[.03,2],[.19,1]]){
    const g=R.create('adventure',9),c=g.rivals[0];
    Object.assign(g.p,{s:g.finish-.12,v:31});
    Object.assign(c,{s:g.finish-gap,v:28,x:5,think:1});
    g.time=65;R.advance(g,{up:true},1/120);
    assert.equal(g.place,expected);assert.equal(g.clear,expected===1);
    assert.equal(C.standings(g)[expected-1].name,'You');
    assert.equal(C.standings(g)[2-expected].name,c.rival);
    assert.ok(g.time>65&&g.time<65+1/120);
    assert.ok(c.finished);
    const finishTime=g.time;
    R.advance(g,{up:true},.25);
    assert.equal(g.time,finishTime);
  }
});

test('a battery goal also requires the listed position, and a missed cutoff earns no stars',()=>{
  for(const id of [1,47]){
    for(const miss of [0,1]){
      const g=R.create('adventure',id),book=C.load({});
      g.p.s=g.finish-.05;g.p.v=30;g.time=70;
      const position=g.race.cutoff+miss;
      for(const c of g.rivals.slice(0,position-1)){c.finished=62;c.s=g.finish+12}
      R.advance(g,{up:true},1/120);
      assert.ok(g.race.goals[0].met(g));
      assert.equal(g.place,position);
      assert.equal(g.clear,!miss);
      C.finish(book,g);
      if(miss){assert.equal(g.medals,0);assert.deepEqual(book.records,{})}
      else assert.equal(book.records[id].place,position);
    }
  }
});

test('rivals spend limited nitro and keep a final charge for the finishing straight',()=>{
  const g=R.create('adventure',49),leader=g.rivals.at(-1),supply=leader.boosts;
  g.objects=[];g.cars=[leader];g.rivals=[leader];g.nextTraffic=g.nextCell=1e8;
  let boosted=false,finishBoost=false;
  while(!leader.finished&&g.time<90){
    R.advance(g,{},.05);
    if(leader.s<g.finish-230)assert.ok(leader.boosts>=1);
    if(leader.burst>0)boosted=true;
    if(leader.s>g.finish-230&&leader.burst>0)finishBoost=true;
  }
  assert.ok(boosted&&finishBoost);
  assert.ok(leader.boosts>=0&&leader.boosts<supply);
  assert.ok(leader.finished>0&&leader.finished<61);
});

test('straight-line throttle with or without nitro cannot clear a world finale',()=>{
  for(const id of [9,19,29,39,49])for(const boost of [false,true]){
    const g=R.create('adventure',id);
    for(let i=0;i<450&&!g.end;i++)R.advance(g,{up:true,boost},.2);
    assert.ok(!g.clear);
    assert.ok(g.end||g.rivals.some(c=>c.finished));
  }
});

test('bots continue during a two-second checkpoint recovery and stay ranked outside the traffic window',()=>{
  const g=R.create('adventure',49),c=g.rivals[0];
  g.p.s=650;g.furthest=650;g.checkpoint=400;g.respawn=2;g.p.hp=0;
  c.s=1500;c.v=40;
  for(let i=0;i<8;i++)R.advance(g,{},.25);
  assert.equal(g.p.s,400);assert.ok(c.s>1560);
  assert.ok(Math.abs(g.time-2)<1e-8);
  assert.equal(g.place,2);assert.ok(g.cars.includes(c));
  R.advance(g,{up:true},1/60);
  assert.ok(g.p.s<401);
  assert.equal(g.rivals.length,5);
  c.s=g.finish-.01;R.advance(g,{},1/60);
  assert.ok(c.finished);assert.equal(g.place,2);
});

test('Q knocks a rival out temporarily without removing or farming that racer',()=>{
  const g=R.create(),c=g.rivals[0];
  Object.assign(g.p,{v:25});Object.assign(c,{x:0,s:3,v:15});
  assert.ok(R.spin(g));R.advance(g,{up:true},.01);
  assert.ok(c.disabled);assert.equal(g.local.takedowns,1);assert.equal(g.p.hp,100);
  for(let i=0;i<18;i++)R.advance(g,{},.25);
  assert.equal(c.disabled,0);assert.ok(g.cars.includes(c));assert.ok(c.v>6);
  const before=g.local.takedowns;
  g.p.v=20;Object.assign(c,{s:g.p.s+2,x:g.p.x});
  assert.ok(R.spin(g));R.advance(g,{},.02);
  assert.equal(g.local.takedowns,before);assert.equal(g.respawn,0);
});

test('world access survives old saves while new stars and bests persist by race',()=>{
  const old=C.load({unlocked:2});
  assert.equal(old.selected,20);assert.ok(C.available(old,20));
  assert.ok(!C.available(old,21)&&!C.available(old,30));
  assert.ok(C.available(C.load({won:true}),40));
  assert.deepEqual(C.totals(old),{count:0,earned:0});
  const book=C.load({}),g=R.create();
  assert.ok(!C.available(book,1));
  Object.assign(g,{clear:false,medals:6,time:30,place:4});C.finish(book,g);
  assert.deepEqual(book.records,{});assert.ok(!C.available(book,1));
  Object.assign(g,{clear:true,medals:3,time:33,place:2});C.finish(book,g);
  assert.ok(C.available(book,1));assert.ok(!C.available(book,2));
  Object.assign(g,{medals:5,time:37,place:1});C.finish(book,g);
  const copy=C.load(JSON.parse(JSON.stringify({campaign:book})));
  assert.equal(copy.selected,1);
  assert.deepEqual(copy.records[0],{mask:7,time:33,place:1});
  assert.deepEqual(C.totals(copy,0),{count:1,earned:3});
  assert.deepEqual(C.totals(copy,1),{count:0,earned:0});
  assert.ok(!C.available(copy,50));
});

test('the school and endless mode have no competitors or Adventure objectives',()=>{
  for(const mode of ['rush','tutorial']){
    const g=R.create(mode);
    assert.equal(g.race,null);
    assert.deepEqual(g.rivals,[]);
    assert.ok(g.cars.every(c=>!c.rival));
  }
});

// A repeatable driver uses only visible threats and the regular controls.
// Steer towards a clear lane, predicting where the traffic will be on arrival.
function clearLane(g,lane){
  const p=g.p,vel=Math.max(16,p.v);
  let best=Infinity,choice=lane;
  const nearby=[...g.cars,...g.objects];
  for(const to of [0,-4.26,4.26,-8.9,8.9]){
    let cost=Math.abs(to-p.x)*.45+Math.abs(to)*.11+(to!==lane?2:0);
    for(const o of nearby){
      if(o.disabled||o.finished||(!o.w&&o.type!=='barrier'))continue;
      const gap=o.s-p.s,rel=vel-(o.v||0);
      if(gap< -6||rel<0||gap>rel*1.25+11)continue;
      const eta=Math.max(0,gap/Math.max(10,rel));
      const tx=p.x+Math.sign(to-p.x)*Math.min(Math.abs(to-p.x),Math.max(0,eta-.18)*11);
      const room=(o.w||o.r)+1.12;
      const ox=o.x+(o.target!==undefined?Math.sign(o.target-o.x)*Math.min(Math.abs(o.target-o.x),eta*2.2):0);
      if(Math.abs(ox-to)<room)cost+=12*(1.6-eta);
      if(Math.abs(ox-tx)<room)cost+=7*(1.6-eta);
      if(Math.abs(ox-to)<room+.28)cost+=3;
    }
    if(cost<best){best=cost;choice=to}
  }
  return choice;
}
function driveRace(g,attempt=0){
  const highway=g.stage===0||g.stage===4;
  const main=g.race.goals[0],key=main.key;
  const launch=(18+attempt*11)%46;
  const cruise=51-attempt%6;
  const cap=highway?62:cruise;
  const reserve=key==='charge'?.76:1;
  let lane=0,drift=0,turn=0;
  for(let tick=0;tick<4800&&!g.end;tick++){
    const p=g.p,obs=g.objects;
    const inRange=(o,m)=>o.s>p.s-2&&o.s<p.s+m;
    let keys={up:p.v<cap};
    if(g.respawn){R.advance(g,keys,.05);continue}
    if(p.nitro>1&&p.v>=launch&&p.s<g.finish*reserve&&(!p.lift||highway)){
      keys.boost=highway||key==='peak'||key==='boost'||p.v<cap+2||g.finish-p.s<300;
    }
    let x=0;
    if(highway){
      x=lane=clearLane(g,lane);
      const bay=obs.find(o=>o.type==='station'&&!o.used&&inRange(o,95)&&o.s>g.finish-400);
      if(key==='charge'&&bay)x=bay.x;
    }
    else{
      const threat=obs.find(o=>inRange(o,Math.max(38,p.v*1.36))&&['tree','log','rock'].includes(o.type)&&Math.abs(o.x)<2.9);
      const pickup=obs.find(o=>inRange(o,Math.max(45,p.v*1.8))&&['nitro','battery'].includes(o.type)&&!o.used&&Math.abs(o.x)<8);
      const charge=obs.find(o=>inRange(o,Math.max(64,p.v*2.2))&&['station','battery'].includes(o.type)&&!o.used&&Math.abs(o.x)<8);
      const ramp=obs.find(o=>inRange(o,45)&&o.type==='ramp'&&Math.abs(o.x)<7);
      if(threat)x=threat.x>0?-4:4;
      else if(key==='pickups'&&pickup)x=pickup.x;
      else if(key==='charge'&&charge&&p.charge<94)x=charge.x;
      else if(key==='jumps'&&ramp)x=ramp.x;
    }
    const close=g.cars.find(c=>!c.disabled&&!c.finished&&inRange(c,Math.max(7,(p.v-c.v)*.54+6))&&
      Math.abs(c.x-p.x)<c.w+(key==='takedowns'?2.5:1.12));
    if(close||(key==='spins'||key==='combo')&&p.v>14)R.spin(g);
    if(!p.lift&&!p.ramp){
      const correction=x-p.x-p.vx*(g.stage===3?.3:.22)-p.heading*p.v*.125;
      if(Math.abs(correction)>.28)keys[correction<0?'left':'right']=true;
    }
    if(key==='drifts'&&g.local.drifts<main.target&&p.v>14&&!p.lift&&!p.ramp&&!p.spin){
      if(!drift)turn=p.x>0?-1:1;
      if(drift<9)keys={down:true,[turn<0?'left':'right']:true};
      drift=(drift+1)%25;
    }
    R.advance(g,keys,.05);
  }
}

test('drive and unlock all 50 courses with real inputs and race-local objectives',()=>{
  let carry=null;
  const book=C.load({});
  for(const r of C.races){
    assert.ok(C.available(book,r.id));
    assert.ok(!C.available(book,r.id+1));
    // Retry from the grid with a different boost timing and corner speed.
    // Each attempt must still beat both the objective and the race cutoff.
    let g;
    for(let attempt=0;attempt<8;attempt++){
      g=R.create('adventure',r.id,carry);
      driveRace(g,attempt);
      if(g.clear)break;
    }
    assert.ok(g.place<=r.cutoff,r.name+' finished '+C.ordinal(g.place));
    assert.ok(g.clear,r.name+' · '+g.end+' · '+r.goals[0].value(g));
    assert.ok(g.medals&1);
    assert.ok(g.score>(carry?.score||0));
    assert.equal(g.end,r.number===10?'World complete':'Race complete');
    C.finish(book,g);
    carry={score:g.score,stats:g.stats,distance:R.distance(g)};
  }
  assert.equal(C.totals(book).count,50);
  assert.ok(carry.distance>=116510);
  assert.ok(C.totals(book).earned>=50);
});
