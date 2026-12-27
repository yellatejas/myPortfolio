'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),G=require('./logic.js');
// Independent exhaustive search uses only legal player actions and the frozen mission rules.
function solve(index,mode='plan'){
  const init=G.create(index,mode);let dp=new Map([[init.charge+':'+init.relays,{state:init,path:[]}]]);
  for(let turn=0;turn<init.mission.turns.length;turn++){
    const gen=G.create(index,mode);gen.turn=turn;gen.charge=gen.mission.battery;gen.relays=gen.mission.relays;
    const plans=[];
    function enumerate(i,p){if(i===gen.mission.active.length){for(const r of [0,1,2]){if(r&&gen.relays===0)continue;const e=G.evaluate(gen,p,r);if(e.ok)plans.push({plan:p.slice(),relay:r,e});}return;}
      for(const v of [0,1,2])if((v||!G.essential(gen,i))&&(!v||(G.mask(gen,i)&v))){p.push(v);enumerate(i+1,p);p.pop();}}
    enumerate(0,[]);
    const next=new Map();
    for(const {state,path} of dp.values())for(const p of plans){if(p.relay&&!state.relays||p.e.total>G.current(state).supply+state.charge)continue;
      const n=G.commit(state,p.plan,p.relay);if(n.status==='lost')continue;
      const key=n.charge+':'+n.relays,old=next.get(key);if(!old||n.score>old.state.score)next.set(key,{state:n,path:[...path,[p.plan,p.relay]]});
    }dp=next;if(!dp.size)return null;
  }
  return [...dp.values()].sort((a,b)=>b.state.score-a.state.score||b.state.relays-a.state.relays||b.state.charge-a.state.charge)[0]||null;
}
for(let i=0;i<G.MISSIONS.length;i++)test('sector '+(i+1)+' has a legal gold-medal strategy',()=>{
  const proof=solve(i);assert.ok(proof);assert.equal(proof.state.status,'won');assert.equal(proof.state.medal,3);assert.ok(proof.state.score>=proof.state.mission.medals[2]);assert.equal(proof.path.length,G.MISSIONS[i].turns.length);
  let s=G.create(i);for(const [plan,relay] of proof.path){const e=G.evaluate(s,plan,relay);assert.equal(e.ok,true);assert.ok(e.total<=e.available&&e.a<=e.capA&&e.b<=e.capB);s=G.commit(s,plan,relay);}assert.equal(s.status,'won');
});
test('starter forecast teaches banking: tempting optional market loses next turn',()=>{
  let s=G.create(0),e=G.evaluate(s,[1,1,2]);assert.equal(e.ok,true);assert.equal(e.nextCharge,1);s=G.commit(s,[1,1,2]);assert.equal(s.charge,1);e=G.evaluate(s,[1,1,0]);assert.match(e.reason,/Energy shortfall/);s=G.commit(s,[1,1,0]);assert.equal(s.status,'lost');
  s=G.create(0);s=G.commit(s,[1,1,0]);assert.equal(s.charge,2);s=G.commit(s,[1,1,0]);assert.equal(s.charge,0);s=G.commit(s,[1,1,2]);assert.equal(s.status,'won');assert.equal(s.score,2);assert.equal(s.medal,3);
});
test('feeder limits are independent of total energy; switching solves overload',()=>{
  const s=G.create(1);const invalid=G.evaluate(s,[1,1,2,0,0]);assert.equal(invalid.ok,false);assert.match(invalid.reason,/West feeder overloaded/);const valid=G.evaluate(s,[2,1,2,0,0]);assert.equal(valid.ok,true);assert.equal(valid.a,1);assert.equal(valid.b,3);
});
test('relays add two capacity for exactly one turn and consume one charge',()=>{
  let s=G.create(3);s=G.commit(s,[1,1,2,0,0]);assert.equal(s.relays,1);const without=G.evaluate(s,[1,1,2,0,0]);assert.equal(without.ok,false);
  const withRelay=G.evaluate(s,[1,1,2,0,0],1);assert.equal(withRelay.capA,3);assert.equal(withRelay.ok,true);s=G.commit(s,[1,1,2,0,0],1);assert.equal(s.relays,0);assert.equal(G.evaluate(s,[1,1,2,0,0],1).ok,false);assert.equal(G.evaluate(s,[1,1,2,0,0],0).capA,3);
});
test('forecast changes essential demand and allowed route masks',()=>{
  const s=G.create(8);s.turn=1;assert.equal(G.mask(s,0),2);assert.equal(G.mask(s,1),1);assert.equal(G.mask(s,3),2);assert.equal(G.essential(s,3),true);
  const p=G.planRoute(s,G.empty(s),0,1);assert.equal(p[0],0);assert.equal(G.planRoute(s,p,0,2)[0],2);assert.equal(G.need(s,3),2);
});
test('input validation rejects unsafe and malformed plans, invalid relay and invalid index',()=>{
  const s=G.create(-1,'bad');assert.equal(s.index,0);assert.equal(s.mode,'plan');
  assert.equal(G.evaluate(s,[1,1]).ok,false);assert.equal(G.evaluate(s,[1,1,'__proto__']).ok,false);assert.equal(G.evaluate(s,new Array(3)).ok,false);assert.equal(G.evaluate(s,[1,1,0],8).ok,false);
  assert.deepEqual(G.planRoute(s,G.empty(s),99,1),G.empty(s));assert.deepEqual(G.cycle(s,null,0),G.empty(s));assert.equal(G.evaluate(s,[0,0,2]).ok,false);
});
test('battery is bounded and plans are immutable across a turn, no repeated end-state commit',()=>{
  const s=G.create(0);const plan=[1,1,0];const next=G.commit(s,plan);assert.equal(s.turn,0);assert.equal(s.charge,0);assert.equal(next.turn,1);plan[0]=0;assert.equal(next.history[0].plan[0],1);
  const r=G.create(0);r.charge=3;assert.equal(G.evaluate(r,[1,1,0]).nextCharge,3);
  const lost=G.commit(s,[0,0,0]);assert.equal(G.commit(lost,[1,1,0]),lost);
});
test('Blitz timeout loses safely; mode score records are separate',()=>{
  const s=G.create(0,'blitz');const lost=G.expire(s);assert.equal(lost.status,'lost');assert.equal(G.expire(lost),lost);const r=solve(0,'blitz');assert.equal(r.state.status,'won');const records=G.record(G.blankRecords(),r.state);assert.equal(records.blitz[0].medal,3);assert.equal(records.plan[0],null);assert.equal(G.BLITZ_SECONDS,30);
});
test('local score parser accepts only bounded schema and fixed-length records',()=>{
  let r=G.blankRecords();r.plan[0]={points:2,medal:3,extra:'ignore'};const p=G.sanitizeRecords(JSON.stringify(r));assert.deepEqual(p.plan[0],{points:2,medal:3});assert.equal(G.sanitizeRecords('{broken'),null);assert.equal(G.sanitizeRecords('x'.repeat(9001)),null);r.plan[0]={points:999999,medal:3};assert.equal(G.sanitizeRecords(JSON.stringify(r)),null);assert.equal(G.sanitizeRecords(JSON.stringify({version:1,plan:[],blitz:[]})),null);
});
test('a replay cannot lower previously earned medal or points',()=>{
  const win=solve(0).state;const r=G.record(G.blankRecords(),win);const weak={...win,score:0,medal:1};const n=G.record(r,weak);assert.equal(n.plan[0].points,2);assert.equal(n.plan[0].medal,3);assert.deepEqual(G.record(r,{...win,status:'lost'}),r);
});
test('every mission and forecast has bounded valid data',()=>{
  for(const m of G.MISSIONS){assert.ok(m.active.length>=3&&m.active.length<=8);assert.equal(m.active.length,m.routes.length);assert.equal(new Set(m.active).size,m.active.length);assert.ok(m.charge>=0&&m.charge<=m.battery);assert.ok(m.relays>=0&&m.relays<=3);assert.ok(m.turns.length>=3&&m.turns.length<=7);for(const f of m.turns){assert.ok(Number.isInteger(f.supply)&&f.supply>=0&&f.a>=0&&f.b>=0);assert.ok(f.required.every(id=>m.active.includes(id)));}}
});
test('runtime source has local-only requests and no unsafe dynamic execution',()=>{
  const fs=require('node:fs'),path=require('node:path'),read=name=>fs.readFileSync(path.join(__dirname,name),'utf8');
  for(const name of ['logic.js','game.js','game.css','index.html','icon.svg']){
    const source=read(name);
    assert.doesNotMatch(source,/\b(?:fetch|XMLHttpRequest|WebSocket|EventSource|sendBeacon|RTCPeerConnection)\s*\(/);
    assert.doesNotMatch(source,/\beval\s*\(|\bnew\s+Function\s*\(|\.innerHTML\s*=|\bdocument\.write/);
    assert.doesNotMatch(source,/https?:\/\/(?!www\.w3\.org\/2000\/svg)/);
  }
  const html=read('index.html');assert.match(html,/connect-src 'none'/);assert.match(html,/script-src 'self'/);assert.match(html,/default-src 'none'/);
  const image=fs.readFileSync(path.join(__dirname,'cover.webp'));assert.equal(image.subarray(0,4).toString(),'RIFF');assert.equal(image.subarray(8,12).toString(),'WEBP');assert.ok(image.length<250000);
});
