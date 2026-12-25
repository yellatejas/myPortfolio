// Run with node --test arena.test.cjs. No DOM, GPU or server needed.
const test=require('node:test');
const assert=require('node:assert/strict');
const A=require('./arena.js');
const frame=(g,k={})=>A.advance(g,k,1/60);
function advance(g,seconds,k={}){
  for(let i=0;i<Math.round(60*seconds)&&!g.over;i++)frame(g,k);
}
function range(config={}){
  const g=A.create({...config,seed:14});
  for(const a of g.actors.slice(1)){a.hp=0;a.died=600}
  return g;
}
function place(a,x,y){
  Object.assign(a,{x,y,hp:100,died:0,think:600,shield:0,destination:null,target:null});
}

test('all bases, spawns, kits and mission points have a connected route on every map',()=>{
  const configs=A.maps.flatMap((_,map)=>A.modes.map((_,mode)=>({map,mode})));
  for(const cfg of configs.concat(A.missions.map((_,mission)=>({mission})))){
    const g=A.create(cfg);
    assert.equal(g.actors.length,8);
    for(const obj of [...g.actors,...g.flags,...g.kits,...g.markers]){
      assert.ok(A.open(g,obj.x,obj.y));
      let pos=g.player;
      for(let n=0;n<A.W*A.H&&A.distance(pos,obj)>.05;n++)pos=A.path(g,pos,obj);
      assert.ok(A.distance(pos,obj)<.05);
    }
  }
});
test('walls block movement, dashes and shots, and friendly fire is off',()=>{
  const g=range(),p=g.player;
  place(p,2.5,7.5);place(g.actors[4],6.5,7.5);place(g.actors[1],3.5,7.5);
  advance(g,1,{fire:true,forward:1,dash:true});
  assert.ok(p.x<4&&p.x>3.7);
  assert.equal(g.actors[4].hp,100);assert.equal(g.actors[1].hp,100);
  assert.ok(p.dash>0);
});
test('automatic reload, medical packs, respawn shield and team victory',()=>{
  const g=range(),p=g.player,b=g.actors[4];
  advance(g,3.25,{fire:true});
  assert.equal(p.ammo,0);assert.ok(p.reload>0);
  advance(g,1.5);assert.equal(p.ammo,A.MAG);
  place(p,7.5,9.5);p.hp=35;p.lastDamage=g.time;frame(g);
  assert.equal(p.hp,80);assert.ok(g.kits[0].timer>0);
  place(b,9.5,9.5);advance(g,.4,{fire:true});
  assert.equal(p.kills,1);assert.equal(g.scores[0],1);
  advance(g,2.55);assert.equal(b.hp,100);assert.ok(b.shield>0);
  b.shield=0;place(b,9.5,9.5);g.scores[0]=29;
  advance(g,.56,{fire:true});
  assert.equal(g.result,'Victory');assert.equal(g.scores[0],30);
});
test('free for all allows any opponent and ends on the fifteenth elimination',()=>{
  const g=range({mode:2});g.player.kills=14;
  place(g.actors[1],5.5,9.5);
  g.player.pitch=.042;
  advance(g,.35,{fire:true,aim:true});
  assert.equal(g.winner,0);assert.equal(g.player.headshots,1);assert.equal(A.scoreboard(g)[0].id,0);
});
test('a stolen home flag blocks scoring, a dropped flag can be returned, three captures win',()=>{
  const g=range({mode:1}),p=g.player;
  g.scores[0]=2;place(p,24.5,9.5);frame(g);
  assert.equal(g.flags[1].carrier,0);assert.equal(p.carrier,true);
  Object.assign(g.flags[0],{drop:12,x:6.5});place(p,2.5,9.5);frame(g);
  assert.equal(g.scores[0],2);place(p,6.5,9.5);frame(g);
  assert.ok(A.home(g.flags[0]));assert.equal(p.returns,1);
  place(p,2.5,9.5);frame(g);assert.equal(p.captures,1);
  assert.equal(g.result,'Victory');assert.equal(g.scores[0],3);
});
test('eliminating a carrier drops the flag, which returns on its timer',()=>{
  const g=range({mode:1}),p=g.player,b=g.actors[4];
  place(p,1.5,9.5);place(b,2.5,9.5);frame(g);
  assert.equal(g.flags[0].carrier,4);place(b,4.5,9.5);frame(g);
  advance(g,.44,{fire:true});assert.ok(g.flags[0].drop>0);
  assert.equal(g.flags[0].carrier,-1);b.died=50;advance(g,16.1);assert.ok(A.home(g.flags[0]));
});
test('bots can play full capture matches without a human moving on each map',()=>{
  for(let map=0;map<3;map++){
    const g=A.create({map,mode:1,seed:42});advance(g,301);
    assert.equal(Math.max(...g.scores),3);
    assert.ok(g.actors.some(a=>a.captures));assert.ok(g.actors.some(a=>a.kills));
  }
});
test('the timer resolves team ties and ends unfinished missions',()=>{
  const g=range();g.left=.01;frame(g);assert.equal(g.result,'Draw');
  const q=range({mission:0});q.scores[0]=30;q.left=.01;frame(q);
  assert.equal(q.result,'Time expired');
});
test('only the active relay counts and the hardpoint pauses while contested',()=>{
  const g=range({mission:1}),h=range({mission:4});
  Object.assign(g.player,g.markers[1]);frame(g);assert.equal(g.count,0);
  Object.assign(g.player,g.markers[0]);frame(g);assert.equal(g.count,1);
  place(h.player,13.5,9.5);place(h.actors[4],14.5,9.5);advance(h,1);
  assert.equal(h.count,0);assert.equal(h.contested,true);
  place(h.actors[4],20.5,9.5);advance(h,1);
  assert.ok(h.count>.99);
});

// Exercise the complete missions with ordinary movement and fire inputs.
// Choose waypoints from the same pathfinder as the bots. Turn toward the
// closest visible opponent and strafe toward the current mission objective.
function playMission(mission){
  const g=A.create({mission,seed:1}),p=g.player;
  let aim,delay=0;
  for(let i=0;i<60*(g.task.seconds+1)&&!g.over;i++){
    const nearest=(a,b)=>A.distance(p,a)-A.distance(p,b);
    const opponents=g.actors.filter(a=>a.hp&&A.hostile(g,a,p));
    const target=opponents.filter(a=>!a.shield&&A.clear(g,p,a)).sort(nearest)[0];
    let goal=A.markers(g).sort(nearest)[0];
    if(g.mode===1)goal=p.carrier?g.flags[0]:g.flags[1];
    goal=goal||target||opponents[0];
    if(!goal){frame(g);continue}
    if(aim!==target){delay=23;aim=target}
    const yaw=A.angle(p,A.path(g,p,goal));
    p.yaw=target?A.angle(p,target):yaw;
    const angle=yaw-p.yaw,walk=A.distance(p,goal)>.2?1:0;
    frame(g,{forward:walk*Math.cos(angle),side:walk*Math.sin(angle),sprint:true,fire:!!aim&&delay--<=0});
    g.events.length=0;
  }
  return g;
}
A.missions.forEach((m,i)=>test('playable mission — '+m.name,()=>{
  const g=playMission(i);
  assert.equal(g.result,'Mission complete');assert.equal(g.count,m.amount);assert.ok(g.left>0);
}));
