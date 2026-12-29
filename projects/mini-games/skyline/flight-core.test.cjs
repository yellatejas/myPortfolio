'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),G=require('./flight-core.js');
test('12 deterministic courses with bounded, progressively smaller and faster gates',()=>{
 a.equal(G.COURSES.length,12);
 for(const c of G.COURSES){const r=G.route(c);a.deepEqual(r,G.route(c));a.equal(r.filter(x=>x.type==='ring').length,c.count);a.equal(new Set(r.map(x=>x.id)).size,r.length);a.ok(r.every((x,i)=>i===0||x.z>r[i-1].z));a.ok(r.every(x=>Math.abs(x.x)<=.92&&Math.abs(x.y)<=.83));}
 a.deepEqual(G.daily('2026-12-29'),G.daily('2026-12-29'));a.notEqual(G.daily('2026-12-29').seed,G.daily('2026-12-30').seed);
});
test('every course can be finished by steering towards next ring with actual fixed-step movement',()=>{
 for(const c of G.COURSES){const s=G.make(c);for(let i=0;i<60*120&&s.status==='play';i++){
  const ring=s.items.find(e=>e.type==='ring'&&!e.done);const p=ring?G.at(ring,s.t+(ring.z-s.z)/c.speed):{x:0,y:0};
  G.update(s,{targetX:p.x,targetY:p.y},1/60);
 }a.equal(s.status,'won',c.name);a.equal(s.rings,c.count,c.name);a.equal(s.misses,0);a.ok(s.score>1000);}
});
test('score changes only at crossings, boost is bounded and a missed ring never costs shield',()=>{
 let s=G.make(G.COURSES[0]);for(let i=0;i<60*5;i++)G.update(s,{targetX:1,targetY:.8,boost:true},1/60);a.ok(s.misses>0);a.equal(s.shield,3);a.ok(s.boost>=0&&s.boost<=100);a.ok(s.score>=0);
 const ids=s.items.filter(e=>e.done).map(e=>e.id);a.equal(new Set(ids).size,ids.length);
});
test('malformed local progress is ignored and safe records sanitized',()=>{a.equal(G.clean('bad').courses.length,12);a.deepEqual(G.clean('{"v":1,"courses":[{"score":123,"stars":2,"extra":1},{"score":-1,"stars":5}]}').courses.slice(0,2),[{score:123,stars:2},null]);});
test('optional gold and repair items reward timing without changing required ring count',()=>{
 const c=G.COURSES[10],s=G.make(c);s.shield=2;s.items=[
  {type:'bonus',id:1,z:.5,x:0,y:0,r:.2,amp:0,phase:0,wave:0,done:false},
  {type:'repair',id:2,z:1.5,x:0,y:0,r:.2,amp:0,phase:0,wave:0,done:false}
 ];
 for(let i=0;i<20;i++)G.update(s,{},1/60);a.equal(s.bonuses,1);a.equal(s.repairs,1);a.equal(s.score,330);a.equal(s.rings,0);a.equal(s.shield,3);
});
test('a barrier hit removes a shield once and grace protects from immediate repeated hits',()=>{
 const s=G.make(G.COURSES[3]);s.items=[.5,1.5].map((z,i)=>({type:'barrier',id:i,z,x:0,y:0,r:.22,amp:0,phase:0,wave:0,done:false}));for(let i=0;i<10;i++)G.update(s,{},1/60);a.equal(s.shield,2);a.equal(s.hits,1);a.ok(s.grace>0);
});
test('endless course extends in bounded chunks and boost recharges without zero-energy flicker',()=>{
 const s=G.make({...G.COURSES[4],count:12,seed:401},'endless');s.mode='course';s.boost=1;
 for(let i=0;i<30;i++)G.update(s,{boost:true},1/60);a.equal(s.boosting,false);a.ok(s.boost>0);G.update(s,{boost:false},1/60);G.update(s,{boost:true},1/60);a.equal(s.boosting,true);
 s.mode='endless';s.shield=3;s.z=s.end-s.cfg.spacing*6+.1;G.update(s,{},1/60);a.equal(s.serial,1);a.ok(s.items.some(e=>e.id>=1000));a.ok(s.items.length<50);
});
test('five-step academy waits without time limit or permanent penalties and requires boost at lesson four',()=>{
 const s=G.make(G.PRACTICE,'practice');for(let i=0;i<300;i++)G.update(s,{targetX:0,targetY:0},1/60);a.equal(s.rings,1);a.ok(s.z<G.PRACTICE.spacing*2);const at=s.z;
 for(let i=0;i<1800;i++)G.update(s,{targetX:-1,targetY:.8},1/60);a.equal(s.z,at);a.equal(s.shield,3);a.equal(s.misses,0);a.equal(s.status,'play');
 for(let i=0;i<60*30&&s.rings<3;i++){const e=s.items.find(x=>!x.done);G.update(s,{targetX:e.x,targetY:e.y},1/60);}
 a.equal(s.rings,3);for(let i=0;i<60*8;i++)G.update(s,{targetX:0,targetY:0},1/60);a.equal(s.rings,3,'boost lesson must wait');
 for(let i=0;i<60*30&&s.status==='play';i++){const e=s.items.find(x=>!x.done);G.update(s,{targetX:e?.x||0,targetY:e?.y||0,boost:s.rings===3},1/60);}
 a.equal(s.status,'won');a.equal(s.rings,5);a.equal(s.shield,3);const book=G.clean(null);a.deepEqual(G.record(book,'practice',0,'2026-12-29',s),{book,personal:false});
});
test('continuous Endless crosses two zones with no reset and an increasing speed and narrower rings; misses give clear end reason',()=>{
 const cfg={...G.COURSES[4],count:14,seed:138,r:.37,speed:19,spacing:27},s=G.make(cfg,'endless');let oldScore=0,oldRings=0;
 for(let i=0;i<60*120&&s.zone<3;i++){const e=s.items.find(e=>e.type==='ring'&&!e.done);const p=G.at(e,s.t+(e.z-s.z)/s.cfg.speed);G.update(s,{targetX:p.x,targetY:p.y},1/60);a.ok(s.score>=oldScore&&s.rings>=oldRings);oldScore=s.score;oldRings=s.rings;}
 a.equal(s.zone,3);a.ok(s.rings>=28);a.ok(s.cfg.speed>cfg.speed&&s.cfg.r<cfg.r&&s.cfg.spacing<cfg.spacing);a.ok(s.items.length<70);a.equal(s.status,'play');
 for(let i=0;i<60*40&&s.status==='play';i++)G.update(s,{targetX:-1,targetY:.82},1/60);a.equal(s.status,'lost');a.match(s.endReason,/shield/i);const b=G.record(G.clean(null),'endless',0,'2026-12-29',s);a.equal(b.book.endless.zone,3);a.equal(b.book.endless.score,s.score);a.ok(b.book.courses.every(x=>x===null));
 const retry=G.make(cfg,'endless');a.equal(retry.score,0);a.equal(retry.zone,1);a.equal(b.book.endless.score,s.score);
});
test('finite Endless zone cap reaches explicit result rather than flying without rings',()=>{
 const s=G.make(G.COURSES[4],'endless');s.serial=G.ENDLESS_LIMIT-1;s.zone=G.ENDLESS_LIMIT;s.items=[];s.z=s.end-.01;G.update(s,{},1/60);a.equal(s.status,'won');a.match(s.endReason,/64 zones/);
});
test('campaign, daily and Endless records stay independent, never regress and retain only bounded fields',()=>{
 let b=G.clean(null),s=G.make(G.COURSES[0]);s.status='won';s.score=700;s.rings=10;s.perfect=7;s.zone=1;b=G.record(b,'course',0,'2026-12-29',s).book;a.deepEqual(b.courses[0],{score:700,stars:3});
 s.score=100;s.rings=6;s.perfect=0;b=G.record(b,'course',0,'2026-12-29',s).book;a.equal(b.courses[0].score,700);a.equal(b.courses[0].stars,3);
 b=G.record(b,'daily',0,'2026-12-29',s).book;a.equal(b.daily.day,'2026-12-29');a.equal(b.daily.score,100);s.score=20;b=G.record(b,'daily',0,'2026-12-30',s).book;a.equal(b.daily.score,20);
 s.status='lost';s.score=1000;s.zone=5;b=G.record(b,'endless',0,'2026-12-30',s).book;a.deepEqual(b.endless,{score:1000,stars:0,zone:5});a.equal(b.courses[0].score,700);a.equal(G.clean('x'.repeat(10001)).endless,null);
});
