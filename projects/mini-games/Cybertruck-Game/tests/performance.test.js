const test=require('node:test');
const assert=require('node:assert/strict');
const {Budget,tiers}=require('../performance.js');

test('Full 3D falls back to Eco for unknown quality settings on large displays',()=>{
  for(const old of [undefined,1,.72,'invalid']){
    const b=new Budget(old);
    assert.equal(b.preset.fps,30);
    assert.deepEqual(b.size(3840,2160),[960,540]);
  }
  for(const tier of tiers){
    const b=new Budget(tier.name);
    for(const [w,h] of [[5120,2880],[1512,982],[1024,768],[390,844],[360,220],[3840,480]]){
      const [x,y]=b.size(w,h);
      assert.ok(x<=w&&y<=h&&x*y<=tier.pixels);
      assert.ok(Math.abs(x*h-y*w)<=Math.max(w,h));
    }
  }
});

test('frame caps hold on standard and high refresh screens without catch-up bursts',()=>{
  for(const tier of tiers){
    for(const hz of [60,90,120,144]){
      const b=new Budget(tier.name);
      let renders=0;
      for(let i=0;i<hz*5;i++)if(b.due(i*1000/hz))renders++;
      assert.ok(Math.abs(renders-tier.fps*5)<=1,tier.name+' on '+hz+' Hz rendered '+renders+' frames');
      assert.equal(b.due(9500),true);
      assert.equal(b.due(9500.1),false);
    }
  }
});

test('slow rendering automatically reduces load without raising it after a pause',()=>{
  const b=new Budget('Smooth');
  for(let i=0;i<=120;i++)b.sample(i*1000/60);
  assert.equal(b.preset.name,'Smooth');
  b.restart();
  for(let i=0;i<=40;i++)b.sample(i*50);
  assert.equal(b.preset.name,'Eco');
  for(let i=0;i<=20;i++)b.sample(i*100);
  assert.equal(b.preset.name,'Battery saver');
  b.restart();
  for(let i=0;i<=200;i++)b.sample(i*50);
  assert.equal(b.preset.name,'Battery saver');
  assert.equal(b.preset.fps,20);
});

test('Lite uses the smaller 60 FPS surface before dropping frame rate',()=>{
  const b=new Budget('Lite');
  assert.equal(b.preset.name,'Lite');
  assert.deepEqual(b.size(3840,2160),[960,540]);
  for(let i=0;i<=80;i++)b.sample(i*25);
  assert.equal(b.measured,40);
  assert.equal(b.preset.fps,60);
  assert.deepEqual(b.size(3840,2160),[704,396]);
  for(let i=0;i<=60;i++)b.sample(i*1000/30);
  assert.equal(b.preset.fps,30);assert.equal(b.measured,30);
  b.restart();assert.equal(b.measured,30);
  for(let i=0;i<=40;i++)b.sample(i*50);
  assert.equal(b.measured,20);
});

test('minor variation in 59.94 and 60 Hz callbacks does not discard a refresh',()=>{
  for(const hz of [59.94,60]){
    const b=new Budget('Lite');
    let count=0;
    for(let i=0;i<600;i++){
      const t=1000*i/hz+2*Math.sin(1.5*i);
      if(b.due(t))count++;
    }
    assert.equal(count,600);
  }
});

test('smooth frame timing retains elapsed time and bounds the jump after a stall',()=>{
  const b=new Budget('Lite');
  let elapsed=0;
  for(let i=0;i<600;i++){
    const dt=b.delta((i%3===0?16:17)/1000);
    elapsed+=dt;
    assert.ok(Math.abs(1/60-dt)<.0003);
  }
  assert.ok(Math.abs(elapsed-10)<.001);
  assert.ok(b.delta(1.8)<=.05);
  assert.ok(b.delta(1/60)<.018);
  for(const t of [0,17,35,120,140,2000])b.sample(t);
  assert.equal(b.longest,1860);
});

test('rendered motion is even on whole-millisecond timestamps without changing the simulation',()=>{
  const R=require('../drive.js');
  const g=R.create(),control=R.create(),b=new Budget('Lite');
  for(const run of [g,control]){
    run.cars=[];run.objects=[];run.nextCell=run.nextTraffic=1e8;
    run.p.v=42;
  }
  const display=R.presentation(g),positions=[];
  for(let i=0;i<90;i++){
    const dt=b.delta((i%3===0?16:17)/1000);
    R.advance(g,{up:true},dt,display);
    R.advance(control,{up:true},dt);
    const view=display.read();
    positions.push(view.p.s);
    assert.equal(g.p.s,control.p.s);
    assert.equal(g.score,control.score);
    assert.ok(view.p.s<=g.p.s&&g.p.s-view.p.s<.5);
  }
  for(let i=2;i<positions.length;i++){
    const a=positions[i]-positions[i-1],z=positions[i-1]-positions[i-2];
    assert.ok(Math.abs(a-z)<.04,'step change '+(a-z));
  }
  g.p.s=0;assert.equal(display.read().p.s,0);
});

test('traffic interpolation follows each vehicle after removal and checkpoint reset',()=>{
  const R=require('../drive.js'),g=R.create(),display=R.presentation(g);
  const [first,second]=g.cars;
  const old=second.s;
  R.advance(g,{},.0125,display);
  g.cars.shift();
  const frame=display.read().cars[0];
  assert.ok(frame.s>old&&frame.s<second.s);
  assert.ok(first.s<old);
  g.p.s=97;g.respawn=1/120;
  R.advance(g,{},1/120,display);
  assert.equal(display.read().p.s,0);
});
