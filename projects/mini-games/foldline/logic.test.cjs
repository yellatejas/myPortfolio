'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),G=require('./logic.js'),levels=require('./levels.js');
test('reflection formulas are exact and self-inverse; rotations preserve distance and turn four times',()=>{
 const p=[[2,3],[1,3],[2,4],[3,3]];
 assert.deepEqual(G.transform(p,'x3'),[[4,3],[5,3],[4,4],[3,3]]);
 assert.deepEqual(G.transform(p,'y3'),[[2,3],[1,3],[2,2],[3,3]]);
 assert.deepEqual(G.transform(p,'d'),[[3,2],[3,1],[4,2],[3,3]]);
 assert.deepEqual(G.transform(p,'a'),[[5,6],[5,7],[4,6],[5,5]]);
 assert.deepEqual(G.transform(p,'r'),[[3,6],[3,7],[4,6],[3,5]]);
 assert.deepEqual(G.transform(p,'l'),[[5,2],[5,1],[4,2],[5,3]]);
 for(const id of Object.keys(G.gates)){const q=G.transform(p,id);for(let i=0;i<p.length;i++)for(let j=0;j<p.length;j++)assert.equal((q[i][0]-q[j][0])**2+(q[i][1]-q[j][1])**2,(p[i][0]-p[j][0])**2+(p[i][1]-p[j][1])**2);if(id!=='r'&&id!=='l')assert.deepEqual(G.transform(q,id),p);}
 assert.deepEqual(G.transform(G.transform(p,'r'),'l'),p);let q=p;for(let i=0;i<4;i++)q=G.transform(q,'r');assert.deepEqual(q,p);assert.equal(G.transform(p,'__proto__'),null);
});
test('orientation marker distinguishes a rotated symmetric pose and reflection order matters',()=>{
 const a=[[1,1],[2,1],[1,2],[2,2]],b=[[2,1],[1,1],[1,2],[2,2]];assert.equal(G.same(a,b),false);
 const l=G.TUTORIAL[1],r=G.makeRun(l);assert.deepEqual(G.solve(l),['x3','d']);G.step(l,r,'d',true);G.step(l,r,'x3',true);assert.notEqual(r.status,'won');
 const u=G.makeRun(l);for(const id of G.solve(l))assert(G.step(l,u,id,true).ok);assert.equal(u.status,'won');
});
test('barriers, outside cells and no-op moves are rejected without consuming folds; seals collect only via marker',()=>{
 const l=G.TUTORIAL[2],r=G.makeRun(l);assert.equal(G.preview(l,r,'d').valid,false);assert.match(G.preview(l,r,'d').reason,/barrier/i);assert.equal(G.step(l,r,'d',true).ok,false);assert.equal(r.moves,0);
 assert(G.step(l,r,'x4',true).ok);assert.equal(r.mask,1);assert(G.undo(r));assert.equal(r.mask,0);assert.equal(r.moves,0);
 const copy={...l,seals:[[7,4]]};assert.equal(G.preview(copy,G.makeRun(copy),'x4').mask,0);
 const out={...l,gates:['x6'],blocks:[]};assert.equal(G.preview(out,G.makeRun(out),'x6').valid,false);
 assert.equal(G.preview(l,r,'bad').valid,false);
});
test('every one of 24 curated levels has a verified shortest route, unique board and increasing par',()=>{
 assert.equal(levels.length,24);let last=0;const keys=new Set();
 for(const l of levels){assert(G.validPose(l.start)&&G.validPose(l.target));assert(l.gates.length>=1&&l.gates.length<=5&&new Set(l.gates).size===l.gates.length);assert(l.blocks.every(G.inBoard)&&l.seals.every(G.inBoard));assert(l.par>=last&&l.par<=7);last=l.par;assert.equal(l.budget,l.par+5);
 const path=G.solve(l);assert.equal(path.length,l.par,l.name);const r=G.makeRun(l);for(const id of path)assert(G.step(l,r,id).ok,l.name);assert.equal(r.status,'won',l.name);assert.equal(G.stars(l,r),3);assert.equal(r.mask,G.fullMask(l));
 const signature=JSON.stringify([l.start,l.gates,l.target,l.blocks,l.seals]);assert(!keys.has(signature));keys.add(signature);}
 assert(levels.some(l=>l.gates.includes('r'))&&levels.some(l=>l.seals.length===2)&&levels.some(l=>l.blocks.length>=7));
});
test('late boards have genuine route choices, daily lab generator is deterministic and solvable for all four tiers',()=>{
 for(let i=8;i<levels.length;i++){const l=levels[i],p=G.solve(l),r=G.makeRun(l);assert(p.length>=3);assert(G.enumerate(l,6).length>=5);for(const id of p.slice(0,-1))G.step(l,r,id);assert.notEqual(r.status,'won');}
 const t=Date.now();for(let tier=0;tier<4;tier++)for(let i=0;i<24;i++){const seed=G.dateSeed('2026-12-'+String(i+1).padStart(2,'0'))+tier,one=G.generate(seed,tier),two=G.generate(seed,tier);assert(one);assert.deepEqual(one,two);const path=G.solve(one);assert.equal(path.length,one.par);assert(one.par>=1&&one.budget===one.par+3);}
 assert(Date.now()-t<15000,'96 generated boards bounded runtime');
});
test('budget exhaustion, undo, hint penalty, reset and tutorial unlimited folds are safe',()=>{
 const l=G.TUTORIAL[1],r=G.makeRun(l),backAndForth={...l,budget:3};for(let i=0;i<3;i++)assert(G.step(backAndForth,r,'x3').ok);assert.equal(r.status,'lost');assert(!G.step(l,r,'d').ok);assert(G.undo(r));assert.equal(r.moves,2);assert.equal(r.status,'play');
 const practice=G.makeRun(l);for(let i=0;i<10;i++)assert(G.step(l,practice,'x3',true).ok);assert.equal(practice.status,'play');assert.equal(G.hint(l,practice,true),'x3');
 const win=G.makeRun(l);assert.equal(G.hint(l,win),'x3');for(const id of G.solve(l))G.step(l,win,id);assert.equal(G.stars(l,win),2);
 assert.equal(G.makeRun(l).moves,0);assert.equal(G.undo(G.makeRun(l)),false);
});
test('malformed records and unknown fields are sanitized; daily and campaign are isolated',()=>{
 assert.equal(G.clean('garbage',24).levels.length,24);
 const r=G.clean(JSON.stringify({v:1,levels:[{moves:2,stars:3,foo:'x'},{moves:-2,stars:999}],daily:{day:'2026-12-28',moves:6,stars:2,foo:'x'},other:true}),24);
 assert.deepEqual(r.levels[0],{moves:2,stars:3});assert.equal(r.levels[1],null);assert.deepEqual(r.daily,{day:'2026-12-28',moves:6,stars:2});assert.equal(r.other,undefined);assert.equal(G.clean('{"v":1,"daily":{"day":"x","moves":1,"stars":3}}',24).daily,null);assert.deepEqual(G.better({moves:4,stars:3},{moves:2,stars:2}),{moves:4,stars:3});
});

test('campaign eases the player in, with three one-move boards and eight guided beginner routes',()=>{
 assert.deepEqual(levels.slice(0,8).map(l=>l.par),[1,1,1,2,2,2,3,3]);
 assert(levels.slice(0,3).every(l=>l.gates.length===1&&!l.blocks.length&&!l.seals.length));
 assert(levels.slice(0,5).every(l=>!l.seals.length&&!l.blocks.length));
 assert(levels[5].seals.length===1&&levels[5].blocks.length===1);
 for(const l of levels.slice(0,8)){const r=G.makeRun(l);for(const g of G.solve(l))assert(G.step(l,r,g,true).ok);assert.equal(r.status,'won');}
 assert(levels.slice(8,19).every(l=>l.par<=5));assert.equal(levels[23].par,7);
});
