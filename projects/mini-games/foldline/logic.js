(function(root,factory){'use strict';const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.Foldline=api;})(typeof globalThis==='object'?globalThis:this,function(){
'use strict';
const N=8,STORE='foldline.v1',VERSION=1;
const clone=p=>p.map(([x,y])=>[x,y]),cell=([x,y])=>y*9+x,point=i=>[i%9,Math.floor(i/9)],inBoard=p=>Array.isArray(p)&&p.length===2&&Number.isInteger(p[0])&&Number.isInteger(p[1])&&p[0]>=0&&p[1]>=0&&p[0]<=N&&p[1]<=N;
function poseKey(p){return cell(p[0])+':'+p.slice(1).map(cell).sort((a,b)=>a-b).join(',');}
function stateKey(p,mask){return poseKey(p)+'|'+mask;}
function same(a,b){return poseKey(a)===poseKey(b);}
function validPose(p){return Array.isArray(p)&&p.length>=3&&p.length<=5&&p.every(inBoard)&&new Set(p.map(cell)).size===p.length;}
const gates={
 x2:['V 2','Mirror x = 2','Reflect across the vertical seam x = 2. The x-coordinate becomes 4 − x; y stays the same.'],
 x3:['V 3','Mirror x = 3','Reflect across x = 3: (x, y) → (6 − x, y).'],
 x4:['V 4','Mirror x = 4','Reflect across x = 4: (x, y) → (8 − x, y).'],
 x5:['V 5','Mirror x = 5','Reflect across x = 5: (x, y) → (10 − x, y).'],
 x6:['V 6','Mirror x = 6','Reflect across x = 6: (x, y) → (12 − x, y).'],
 y2:['H 2','Mirror y = 2','Reflect across y = 2: (x, y) → (x, 4 − y).'],
 y3:['H 3','Mirror y = 3','Reflect across y = 3: (x, y) → (x, 6 − y).'],
 y4:['H 4','Mirror y = 4','Reflect across y = 4: (x, y) → (x, 8 − y).'],
 y5:['H 5','Mirror y = 5','Reflect across y = 5: (x, y) → (x, 10 − y).'],
 y6:['H 6','Mirror y = 6','Reflect across y = 6: (x, y) → (x, 12 − y).'],
 d:['↗','Mirror y = x','Reflect across y = x: swap x and y.'],
 a:['↘','Mirror x + y = 8','Reflect across x + y = 8: (x, y) → (8 − y, 8 − x).'],
 r:['↻','Rotate 90° clockwise','Turn 90° clockwise around (4,4): (x, y) → (y, 8 − x).'],
 l:['↺','Rotate 90° counterclockwise','Turn 90° counterclockwise around (4,4): (x, y) → (8 − y, x).']
};
function transform(p,id){
 if(!Object.hasOwn(gates,id))return null;
 return p.map(([x,y])=>{
  if(id[0]==='x')return [2*Number(id[1])-x,y];
  if(id[0]==='y')return [x,2*Number(id[1])-y];
  if(id==='d')return [y,x];if(id==='a')return [8-y,8-x];if(id==='r')return [y,8-x];return [8-y,x];
 });
}
const fullMask=l=>(1<<l.seals.length)-1;
function collect(level,p,mask){for(let i=0;i<level.seals.length;i++)if(cell(p[0])===cell(level.seals[i]))mask|=1<<i;return mask;}
function initial(level){return {p:clone(level.start),mask:collect(level,level.start,0)};}
function preview(level,state,id){
 if(!level.gates.includes(id))return {valid:false,reason:'Select a gate on this board.'};
 const p=transform(state.p,id);
 if(!p.every(inBoard))return {valid:false,p,reason:'Part of the stencil would leave the grid.'};
 if(p.some(q=>level.blocks.some(b=>cell(b)===cell(q))))return {valid:false,p,reason:'The landing overlaps a red barrier.'};
 const mask=collect(level,p,state.mask);
 if(same(p,state.p)&&mask===state.mask)return {valid:false,p,reason:'This move leaves the same marked stencil in place.'};
 return {valid:true,p,mask,reason:mask!==state.mask?'Seal collected!':'Clear landing.'};
}
function won(level,state){return state.mask===fullMask(level)&&same(state.p,level.target);}
function solve(level,start=initial(level),limit=18,visitedCap=13000){
 const q=[{p:start.p,mask:start.mask,path:[]}],seen=new Set([stateKey(start.p,start.mask)]);
 for(let at=0;at<q.length&&at<visitedCap;at++){const s=q[at];if(won(level,s))return s.path;if(s.path.length>=limit)continue;
  for(const id of level.gates){const n=preview(level,s,id);if(!n.valid)continue;const key=stateKey(n.p,n.mask);if(seen.has(key))continue;seen.add(key);q.push({p:n.p,mask:n.mask,path:[...s.path,id]});}
 }return null;
}
// Search all reachable marked poses. A bounded BFS computes genuine shortest
// routes, including the collected-seal state; no solution is assumed.
function enumerate(level,maxDepth=12,cap=11000){
 const start=initial(level),q=[{...start,path:[]}],seen=new Set([stateKey(start.p,start.mask)]);
 for(let at=0;at<q.length&&q.length<cap;at++){const s=q[at];if(s.path.length>=maxDepth)continue;
  for(const id of level.gates){const n=preview(level,s,id);if(!n.valid)continue;const key=stateKey(n.p,n.mask);if(seen.has(key))continue;seen.add(key);q.push({p:n.p,mask:n.mask,path:[...s.path,id]});}
 }return q;
}
function rng(seed){let v=seed>>>0||1;return ()=>{v^=v<<13;v^=v>>>17;v^=v<<5;return (v>>>0)/4294967296;};}
function shuffle(a,r){const b=[...a];for(let i=b.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[b[i],b[j]]=[b[j],b[i]];}return b;}
const formations=[[[0,0],[1,0],[0,1]],[[1,0],[0,0],[1,1],[2,1]],[[0,0],[1,0],[1,1],[1,2]],[[0,1],[0,0],[1,1],[2,1]],[[1,1],[0,0],[0,1],[1,0],[1,2]]];
const gateSets=[
 ['x3','x5','y3'],['x2','x4','x6','y4'],['x3','x5','d'],['x3','y3','d','a'],['x4','x6','y2','d'],['x3','y5','a','r'],['x2','x4','y3','r'],['x3','x5','y4','r'],['x4','y2','y6','d','r'],['x2','y3','y5','a','l'],['x3','x5','y3','d','a']
];
function generate(seed,tier=2,name='Signal challenge'){
 const r=rng(seed),min=tier===0?2:tier===1?4:tier===2?6:8,max=min+2,sealCount=tier>=3?2:tier>=1?1:0,blockCount=tier===0?2:tier===1?5:tier===2?8:10;
 let fallback=null;
 for(let attempt=0;attempt<55;attempt++){
  const f=formations[Math.floor(r()*formations.length)],sx=1+Math.floor(r()*5),sy=1+Math.floor(r()*5),start=f.map(([x,y])=>[x+sx,y+sy]);
  const ids=gateSets[Math.floor(r()*gateSets.length)].filter(id=>tier>0||!['r','l','a'].includes(id));
  if(ids.length<3)continue;
  const banned=new Set(start.map(cell));const blocks=shuffle(Array.from({length:81},(_,i)=>i).filter(i=>!banned.has(i)),r).slice(0,blockCount).map(point);
  const level={name,start,gates:ids,blocks,seals:[],target:start,par:0,budget:0,tier};
  const reachable=enumerate(level,10);
  if(reachable.length<10)continue;
  const markers=shuffle([...new Set(reachable.filter(s=>s.path.length>=2).map(s=>cell(s.p[0])))].filter(c=>c!==cell(start[0])),r);
  if(markers.length<sealCount)continue;
  level.seals=markers.slice(0,sealCount).map(point);
  const all=enumerate(level,Math.min(13,max+2)).filter(s=>s.mask===fullMask(level)&&!same(s.p,start));
  const possibilities=all.filter(s=>s.path.length>=min&&s.path.length<=max);
  const chosen=possibilities.length?possibilities[Math.floor(r()*possibilities.length)]:all.sort((a,b)=>b.path.length-a.path.length)[0];
  if(!chosen)continue;
  const candidate={...level,target:clone(chosen.p),par:chosen.path.length,budget:chosen.path.length+3};
  if(possibilities.length&&new Set(possibilities.map(s=>poseKey(s.p))).size>=2)return candidate;
  if(!fallback||candidate.par>fallback.par)fallback=candidate;
 }
 if(fallback&&fallback.par>=min-1)return fallback;
 return null;
}
function fixture(name,start,ids,target,blocks=[],seals=[],tier=0){
 const l={name,start,gates:ids,target,blocks,seals,tier,par:0,budget:0};const path=solve(l);if(!path)throw Error('Invalid fixture '+name);l.par=path.length;l.budget=l.par+3;return l;
}
const TUTORIAL=[
 fixture('One clean mirror',[[2,1],[1,1],[1,2]],['x3'],[[4,1],[5,1],[5,2]]),
 fixture('Order changes everything',[[2,1],[1,1],[1,2]],['x3','d'],[[1,4],[1,5],[2,5]]),
 fixture('Collect the seal',[[1,3],[1,4],[2,3]],['x4','d'],[[3,7],[4,7],[3,6]],[[3,1]],[[7,3]],1)
];
const FIRST=[
 fixture('First Light',[[2,1],[1,1],[1,2]],['x3'],[[4,1],[5,1],[5,2]]),
 fixture('Mirror Relay',[[2,1],[1,1],[1,2]],['x3','d'],[[1,4],[1,5],[2,5]]),
 fixture('Barrier Bend',[[1,3],[1,4],[2,3]],['x4','d'],[[3,7],[4,7],[3,6]],[[3,1]],[],0)
];
function makeRun(level){return {p:clone(level.start),mask:initial(level).mask,moves:0,hints:0,history:[],status:'play'};}
function step(level,run,id,tutorial=false){
 if(run.status!=='play')return {ok:false,reason:'Restart or undo to keep playing.'};
 const n=preview(level,run,id);if(!n.valid)return {...n,ok:false};
 run.history.push({p:run.p,mask:run.mask,moves:run.moves});run.p=n.p;run.mask=n.mask;run.moves++;
 if(won(level,run))run.status='won';else if(!tutorial&&run.moves>=level.budget)run.status='lost';
 return {...n,ok:true};
}
function undo(run){if(!run.history.length)return false;const old=run.history.pop();run.p=old.p;run.mask=old.mask;run.moves=old.moves;run.status='play';return true;}
function stars(level,run){return run.status!=='won'?0:run.moves===level.par&&run.hints===0?3:run.moves<=level.par+1&&run.hints<=1?2:1;}
function hint(level,run,unlimited=false){if(run.status!=='play')return null;const path=solve(level,run,unlimited?18:Math.min(18,Math.max(0,level.budget-run.moves)));run.hints++;return path?.[0]??null;}
function cleanRecord(v){return v&&Number.isInteger(v.moves)&&v.moves>=1&&v.moves<=10000&&Number.isInteger(v.stars)&&v.stars>=1&&v.stars<=3?{moves:v.moves,stars:v.stars}:null;}
function clean(raw,count){try{const v=JSON.parse(raw);if(!v||v.v!==VERSION)return {v:VERSION,levels:Array(count).fill(null),daily:null};return {v:VERSION,levels:Array.from({length:count},(_,i)=>cleanRecord(Array.isArray(v.levels)?v.levels[i]:null)),daily:v.daily&&/^\d{4}-\d{2}-\d{2}$/.test(v.daily.day||'')&&cleanRecord(v.daily)?{day:v.daily.day,...cleanRecord(v.daily)}:null};}catch{return {v:VERSION,levels:Array(count).fill(null),daily:null};}}
function better(old,next){return !old||next.stars>old.stars||next.stars===old.stars&&next.moves<old.moves?next:old;}
function dateSeed(day){let v=2166136261;for(const c of day)v=Math.imul(v^c.charCodeAt(0),16777619);return v>>>0;}
return {N,STORE,gates,clone,cell,point,inBoard,validPose,same,poseKey,stateKey,transform,fullMask,collect,initial,preview,won,solve,enumerate,generate,fixture,TUTORIAL,FIRST,makeRun,step,undo,stars,hint,clean,better,dateSeed};
});
