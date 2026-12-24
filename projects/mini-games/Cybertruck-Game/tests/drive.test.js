const test = require('node:test');
const assert = require('node:assert/strict');
const R = require('../drive.js');
const step = 1/120;

function drive(g, seconds, keys = {}) {
  for (let i=0;i<Math.round(seconds/step);i++) R.advance(g, keys, step);
}
function road(mode='adventure',stage=0) {
  const g=R.create(mode,stage);
  g.cars=[];g.objects=[];g.nextCell=g.nextTraffic=1e8;
  return g;
}
function car(g,ds=0,x=0,v=10){
  const c={s:g.p.s+ds,x,target:x,pace:v,v,type:'car',w:.96,len:2.25,
    timer:20,brake:0,angle:0,disabled:0,passed:false,near:99};
  g.cars.push(c);return c;
}
const awards = g => g.events.filter(e=>e.kind==='award');
const up={up:true};

test('successive brake presses never spin, but one spin command works at speed',()=>{
  const g=road();g.p.v=21;
  for(let i=0;i<2;i++){drive(g,.06,{down:true});drive(g,.04)}
  assert.equal(g.p.spin,0);assert.equal(g.stats.spins,0);
  assert.ok(R.spin(g));assert.equal(g.p.spin,R.SPIN);
  assert.equal(R.spin(g),false);drive(g,1,up);
  assert.equal(g.stats.spins,1);assert.equal(g.p.spin,0);
});

test('drive, regen, reverse, stop and preserve distance on backtracking',()=>{
  const g=road();drive(g,2,up);
  assert.ok(g.p.v>15);const v=g.p.v;g.p.charge=60;
  drive(g,.5,{down:true});
  assert.ok(g.p.charge>60&&g.p.v<v);
  drive(g,1.6,{down:true});
  assert.ok(g.p.v<0&&g.furthest>g.p.s);
  const score=g.score;drive(g,.7,{brake:true});
  assert.equal(g.p.v,0);assert.equal(g.score,score);
  assert.equal(R.spin(g),false);drive(g,.5,{left:true,down:true});drive(g,.1);
  assert.equal(g.stats.drifts,0);
});

test('drift on either side, perfect drift, multiplier, inactivity',()=>{
  for(const side of ['left','right']){
    const g=road();g.p.v=18;
    drive(g,.48,{down:true,[side]:true});drive(g,.1);
    assert.equal(awards(g)[0].earned,250);
    assert.ok(g.task[side+'Drift']);
    drive(g,.91,{down:true,[side==='left'?'right':'left']:true});drive(g,.1);
    assert.equal(awards(g)[1].earned,500*2);assert.equal(g.combo,2);
    drive(g,4.1);assert.equal(g.combo,1);
  }
});

test('three vehicle spin in Rush, cooldown and immediate return to normal rules',()=>{
  const g=road('rush');g.p.v=35;
  const convoy=[car(g,3,-2),car(g,3,2),car(g,15,-2)];
  assert.ok(R.spin(g));drive(g,1.75,up);
  assert.equal(g.end,'');assert.equal(g.stats.spins,1);assert.equal(g.stats.takedowns,3);
  assert.ok(convoy.every(c=>c.disabled>0));
  assert.deepEqual(awards(g).map(e=>e.earned),[1000,2500*2,5000*3,750*4]);
  assert.equal(g.p.nitro,100);assert.ok(g.p.cool>2);assert.ok(!R.spin(g));
  car(g);drive(g,.05);assert.equal(g.end,'Traffic collision');assert.equal(g.respawn,0);
  assert.equal(g.stats.takedowns,3);
});

test('3 second cooldown after a completed spin and no stationary spins',()=>{
  const g=road();assert.equal(R.spin(g),false);
  g.p.v=24;assert.equal(R.spin(g),true);
  drive(g,.89);assert.equal(awards(g)[0].earned,750);
  drive(g,2.96);assert.equal(R.spin(g),false);
  drive(g,.05);assert.equal(R.spin(g),true);
});

test('spinning never protects against scenery and a Rush crash is final',()=>{
  for(const type of ['tree','log','barrier','rock']){
    const g=road('rush');g.p.v=36;R.spin(g);
    g.objects.push({type,s:3,x:0,r:1});
    drive(g,.02);assert.match(g.end,/collision/);assert.equal(g.respawn,0);
    const x=g.p.s;drive(g,3,up);assert.equal(g.p.s,x);
  }
});

test('minor damage, 2 second recovery, preserved battery and progress, 2 second shield',()=>{
  const g=road();g.p.v=16;car(g);
  drive(g,step);assert.equal(g.p.hp,74);assert.equal(g.respawn,0);
  g.cars=[];drive(g,1,up);
  g.p.s=435;g.p.charge=42;drive(g,step);
  assert.equal(g.checkpoint,400);
  g.p.v=45;g.combo=4;g.chain=3;car(g);
  drive(g,step);
  const {score,furthest}=g, charge=g.p.charge;
  assert.equal(g.respawn,2);assert.equal(g.combo,1);
  drive(g,2-step);assert.ok(g.respawn>0);
  drive(g,step);assert.equal(g.respawn,0);
  assert.equal(g.p.s,400);assert.equal(g.p.hp,100);assert.equal(g.p.charge,charge);
  assert.equal(g.furthest,furthest);assert.equal(g.score,score);assert.equal(g.p.protection,2);
  g.objects.push({type:'rock',s:400,x:0,r:1});
  drive(g,1.98);assert.equal(g.p.hp,100);
  drive(g,.06);assert.equal(g.p.hp,74);
});

test('overtake and near miss award once, and chain capped at ten',()=>{
  const g=road();g.p.v=40;
  for(let i=0;i<12;i++){car(g,2,2.4);drive(g,.31,up)}
  assert.equal(g.stats.near,12);assert.equal(g.stats.passes,12);
  assert.deepEqual(awards(g).slice(0,2).map(e=>e.earned),[150,100]);
  assert.equal(g.combo,10);assert.equal(g.stats.combo,10);
  drive(g,.5,up);assert.equal(g.stats.passes,12);
});

test('ramp ascent, aerial spin, landing and rollover',()=>{
  const g=road('rush');
  g.p.v=35;g.objects.push({type:'ramp',s:10,x:0,r:3});
  drive(g,.16,up);assert.ok(g.p.ramp>.5);assert.equal(g.p.lift,0);
  drive(g,.16,up);assert.ok(g.p.lift>1.3);assert.equal(g.p.ramp,0);
  assert.ok(R.spin(g));drive(g,1.7,up);
  assert.deepEqual(awards(g).map(e=>e.earned),[1000,500*2]);
  assert.equal(g.stats.jumps,1);
  for(const m of ['rush','adventure']){
    const run=road(m);
    Object.assign(run.p,{lift:.1,vz:-4,bank:1.4,v:20});drive(run,.04);
    if(m==='rush')assert.equal(run.end,'Rollover');
    else assert.ok(run.flip&&run.respawn>0);
  }
});

test('nitro depletes, energy pickups and charging stations work once',()=>{
  const g=road();g.p.nitro=17;
  drive(g,1.25,{up:true,boost:true});assert.equal(g.p.nitro,0);assert.equal(g.p.boosting,false);
  g.p.charge=10;
  for(const type of ['nitro','battery','station'])g.objects.push({type,x:0,s:g.p.s,r:2});
  drive(g,.07);
  assert.equal(g.p.nitro,36);assert.ok(g.p.charge>79&&g.p.charge<80);
  assert.equal(g.local.pickups,2);
  for(const m of ['rush','adventure']){
    const run=road(m);run.p.charge=.001;drive(run,.1,up);
    assert.equal(run.end,'Battery depleted');assert.equal(run.respawn,0);assert.equal(run.clear,false);
  }
});

test('all five stages require a completed challenge and finish gate',()=>{
  let carry=null;
  for(const [i,stage] of R.stages.entries()){
    const g=R.create('adventure',i,carry);
    g.nextTraffic=g.nextCell=1e8;g.cars=[];g.objects=[];
    g.p.s=R.MILE;drive(g,step);
    assert.equal(g.end,'');assert.equal(g.finish,R.MILE+400);
    g.local[stage[2]]=stage[3];g.p.s=g.finish;drive(g,step);
    assert.equal(g.end,i===4?'Adventure complete':'Stage complete');
    assert.ok(g.clear);assert.ok(g.score>(carry?.score||0));
    carry={distance:R.distance(g),stats:g.stats,score:g.score};
  }
  assert.ok(carry.distance>=5*R.MILE);
});

test('mile boundaries change Rush levels, keeping level ten after nine miles',()=>{
  const g=road('rush');
  for(let i=1;i<=17;i++){
    g.p.s=i*R.MILE-.02;drive(g,step);assert.equal(g.level,Math.min(10,i));
    g.p.s+=.04;drive(g,step);assert.equal(g.level,Math.min(10,i+1));
    const d=i*R.MILE;
    assert.ok(Math.abs(R.width(g,d-.01)-R.width(g,d+.01))<.01);
    assert.ok(Math.abs(R.height(g,d-.01)-R.height(g,d+.01))<.05);
    assert.ok(Math.abs(R.center(g,d-.01)-R.center(g,d+.01))<.05);
  }
  assert.equal(g.events.filter(e=>e.kind==='level').length,9);assert.equal(g.end,'');
});

test('all 10 tutorial exercises respond to the actual inputs',()=>{
  for(let lesson=0;lesson<10;lesson++){
    const g=R.create('tutorial',0,null,lesson);
    switch(lesson){
      case 0:drive(g,1.6,up);drive(g,.22,{left:true});drive(g,.1,{down:true});break;
      case 1:drive(g,.46,{up:true,right:true});drive(g,4,up);break;
      case 2:case 3:drive(g,6,up);break;
      case 4:case 5:drive(g,.55,{down:true,[lesson===4?'left':'right']:true});drive(g,.1);break;
      case 6:R.spin(g);drive(g,1);break;
      case 7:drive(g,1.65,up);R.spin(g);drive(g,1,up);break;
      case 8:drive(g,3,{up:true,boost:true});break;
      case 9:R.spin(g);drive(g,5,up);break;
    }
    assert.ok(g.clear,'Lesson '+(lesson+1)+' should be complete');
  }
});

test('AI yields to traffic and steers away from an obstacle into a free lane',()=>{
  const g=road('rush');
  const ai=car(g,75,2,20);
  const leader=car(g,90,2,7);
  drive(g,.18);
  assert.ok(ai.braking&&ai.v<20);
  g.cars=g.cars.filter(c=>c!==leader);
  g.objects=[{type:'rock',x:2,s:ai.s+25,r:1.2}];
  car(g,ai.s,6);
  drive(g,.25);
  assert.equal(ai.target,-2);assert.ok(ai.x<2);
});

test('Rush has traffic on every type of terrain and bounded scenery after long drives',()=>{
  const g=R.create('rush');
  for(let i=0;i<14;i++){
    const s=i*R.MILE+520;
    Object.assign(g.p,{s,v:16,x:0,protection:1});
    g.furthest=s;g.nextCell=Math.floor(s/20);g.nextTraffic=s+53;
    g.cars=[];g.objects=[];
    drive(g,.04,up);
    assert.ok(g.cars.length>=3&&g.cars.length<=18);
    assert.ok(g.objects.length>0&&g.objects.length<45);
    assert.equal(g.level,Math.min(10,i+1));
    assert.equal(g.end,'');
  }
});

test('the playable highway exit widens to reach a ramp and battery, then rejoins',()=>{
  const g=R.create();
  assert.ok(R.limits(g,180)[1]>19);
  assert.ok(g.objects.some(o=>o.type==='ramp'&&o.x===16&&o.s===180));
  assert.ok(g.objects.some(o=>o.type==='battery'&&o.x===16&&o.s===260));
  assert.equal(R.exit(g,0),0);assert.equal(R.exit(g,370),0);
});

test('same controls give the same travel and battery use across frame rates',()=>{
  function run(fps){
    const g=road();
    for(let i=0;i<fps*4;i++)R.advance(g,up,1/fps);
    return [g.p.v,g.p.s,g.p.charge,g.score];
  }
  assert.deepEqual(run(24),run(60));assert.deepEqual(run(30),run(144));
});

test('drive five full routes with steering, pedals and spins on a repeatable course',t=>{
  let seed=124,carry=null;
  t.mock.method(Math,'random',()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  for(let stage=0;stage<5;stage++){
    const g=R.create('adventure',stage,carry);
    let drift=0;
    // The test driver only reads the live road and supplies inputs. It never
    // edits the player, generated objects, progress, or challenge counters.
    for(let tick=0;tick<2400&&!g.end;tick++){
      const p=g.p,highway=stage===0||stage===4;
      const inRange=(o,m)=>o.s>p.s-2&&o.s<p.s+m;
      let keys={up:p.v<(highway?47:stage===3?22:33)};
      if(stage===4&&g.local.boost<4.1&&p.v>9)keys.boost=true;
      if(highway){
        if(g.cars.some(c=>!c.disabled&&inRange(c,Math.max(8,(p.v-c.v)*.49+6))&&Math.abs(c.x-p.x)<c.w+1.03))
          R.spin(g);
      }else{
        const hazard=g.objects.find(o=>inRange(o,45)&&['tree','log','rock'].includes(o.type)&&Math.abs(o.x)<2.8);
        const pickup=g.objects.find(o=>inRange(o,44)&&['nitro','battery'].includes(o.type)&&!o.used&&Math.abs(o.x)<3);
        let x=0;
        if(hazard)x=hazard.x>0?-4.6:4.6;
        else if(stage===2&&pickup)x=pickup.x;
        const correction=x-p.x-p.vx*.35-p.heading*p.v*.115;
        if(!p.lift&&!p.ramp&&Math.abs(correction)>.31)keys[correction<0?'left':'right']=true;
        if(stage===3&&drift<22&&(p.v>17||drift>0)){
          keys=drift===10?{up:true}:{down:true,[drift<10?'left':'right']:true};
          drift++;
        }
      }
      R.advance(g,keys,.05);
    }
    assert.ok(g.clear,R.stages[stage][0]+' was not cleared');
    assert.equal(R.goal(g),R.stages[stage][3]);
    carry={score:g.score,stats:g.stats,distance:R.distance(g)};
  }
  assert.ok(carry.distance>=5*R.MILE);
});

test('a short highway turn changes direction promptly and settles on release',()=>{
  const g=road();g.p.v=30;
  drive(g,.1,{up:true,right:true});
  assert.ok(g.p.vx>2.5);
  drive(g,.3,{up:true,right:true});
  const atRelease=g.p.x;
  assert.ok(atRelease>2);
  drive(g,.6,{up:true});
  assert.ok(g.p.x-atRelease<1.6);
  assert.ok(Math.abs(g.p.vx)<.1);
});
