/* Prism Break — deterministic arcade physics, authored stages, no dependencies. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PrismBreak=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const W=800,H=580,PY=530,R=8,MAX_BALLS=3,MAX_DROPS=14,STORE='prism-break.v1';
const STAGES=[
 {name:'First Spark',tag:'01 · DISCOVER',tip:'Smash crystals, track moving rows and dodge the red falling bomb. Green bonuses are safe to catch.',rows:['..gmgmg..','.ggphpgg.','..ggggg..'],speed:310},
 {name:'Glass Garden',tag:'02 · DISCOVER',tip:'Rows sweep side to side. Catch a W bonus to widen your paddle, but avoid red bombs.',rows:['.mgmgmgm.','gghpgphgg','.ggggggg.','...ggg...'],speed:325},
 {name:'Copper Canyon',tag:'03 · DISCOVER',tip:'Gold armor needs two hits. Red hazard crystals release falling bombs.',rows:['..aaaaa..','.agghgga.','gggpggpgg','.gmgggmg.'],speed:340},
 {name:'Halo',tag:'04 · EXPLORE',tip:'Violet portals warp the ball across the board. Keep watching both sides.',rows:['..gmhmg..','.ga...ag.','gg.....gg','.ga...ag.','..ggpgg..'],speed:350,portals:true},
 {name:'Pulse Gate',tag:'05 · EXPLORE',tip:'Steel never breaks. The flickering phase crystals briefly become intangible.',rows:['ggazpazgg','gaggaggag','.gphpgpg.','..x...x..','gg..g..gg'],speed:365},
 {name:'Aurora Wave',tag:'06 · EXPLORE',tip:'Purple burst crystals shatter nearby crystals and can trigger hazard drops!',rows:['gm....mgg','.gg..gg..','..bphg...','...gggb..','hg..ggggh'],speed:380},
 {name:'Twin Comets',tag:'07 · SKILLED',tip:'Catch M for multiball or P for a temporary piercing shot; dodge bombs.',rows:['aamg.gmaa','aphg.ghpa','ggba.abgg','..gz.zg..','.g...g.g.'],speed:395,portals:true},
 {name:'Iron Array',tag:'08 · SKILLED',tip:'The center core takes three hits. Each crack can drop a bomb.',rows:['aaagcgaaa','aagpgpgaa','ggaahaagg','x..gpg..x','gg..g..gg'],speed:410},
 {name:'Zigzag Vault',tag:'09 · SKILLED',tip:'Moving corridors and phase blocks change your angles. Watch for dark red drops.',rows:['aamgg....','..gzag...','...gphg..','....ggmaa','gggb..gbg','..x...x..'],speed:425,portals:true},
 {name:'Eclipse',tag:'10 · EXPERT',tip:'Phase crystals flash in and out; aim for their solid phase. Portals redirect your ball.',rows:['.mm...mm.','gggphpggg','aza...aza','.gb...bg.','x..gpg..x'],speed:440,portals:true},
 {name:'Solar Flare',tag:'11 · EXPERT',tip:'Take down three-hit cores and chain bursts while dodging bomb drops.',rows:['bahgpghab','aagbcbgaa','ggpgggpgg','.x.zbz.x.','..ammma..'],speed:455},
 {name:'Prism Crown',tag:'12 · MASTER',tip:'Armor, moving rows, bursts, phase blocks and steel guard the crown.',rows:['..aacaa..','.amgggma.','aggbpbgga','aahggghaa','.x.zpz.x.','bgg...ggb'],speed:470},
 {name:'Mirror Maze',tag:'13 · MASTER',tip:'Portals and steel channels turn perfect angles into surprises.',rows:['aagmpmgaa','x.gzhzg.x','ggb...bgg','.aagcgaa.','x..pgp..x','..ggagg..'],speed:480,portals:true},
 {name:'Hypernova',tag:'14 · MASTER',tip:'Keep your ball fast, catch piercing shots and evade bombs from red crystals.',rows:['ambapabma','gaahphaag','..bgcgb..','xg..z..gx','aagpgpgaa','..m...m..'],speed:490,portals:true},
 {name:'Crystal Citadel',tag:'15 · LEGEND',tip:'Two reactor cores, moving rows, phase crystals, portals and falling bombs guard the fortress.',rows:['aambpbmaa','aphgcghpa','bgaaaaggb','x.zpcpz.x','aamb.bmaa','ggagpgagg'],speed:500,portals:true}
];
const MODES=Object.freeze({campaign:{label:'Campaign',limit:0},rush:{label:'Reactor Rush',limit:60},survival:{label:'Bomb Run',limit:60}});
const RUSH_ROWS=[
 ['..gp.pg..','..mghgm..'],
 ['.gpgpgpg.','..m.h.m..'],
 ['..amcma..','.gph.hpg.'],
 ['.bgpgpgb.','..mzhzm..'],
 ['a.gpcpg.a','.mh...hm.'],
 ['.abpcpba.','m.zh.hz.m'],
 ['aabpcpbaa','mzh...hzm']
];
const POWER=['wide','multi','shield','slow','heart','phase'];
const PORTALS=Object.freeze([{x:152,y:337},{x:648,y:337}]);
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const finite=n=>typeof n==='number'&&Number.isFinite(n);
// Coordinates are clockwise on the screen. Geometry is shared with the renderer.
const SHAPES=Object.freeze({
 triangle:[[.5,0],[.98,1],[.02,1]],
 prism:[[.02,0],[.77,0],[.98,.38],[.81,1],[.23,1],[.02,.62]],
 diamond:[[.5,0],[1,.5],[.5,1],[0,.5]],
 hex:[[.2,0],[.8,0],[1,.5],[.8,1],[.2,1],[0,.5]],
 shard:[[.18,.08],[.69,0],[.99,.35],[.84,.92],[.36,1],[.02,.64]],
 inverted:[[.02,0],[.98,0],[.5,1]],
 training:[[0,0],[1,0],[1,1],[0,1]]
});
const SHAPE_ORDER=['prism','circle','triangle','hex','diamond','shard','inverted'];
function shapeFor(c,x,y,level){return c==='c'||c==='x'?'hex':SHAPE_ORDER[(x+2*y+3*level)%SHAPE_ORDER.length];}
function geometry(br){
 if(br.shape==='circle')return {cx:br.x+br.w/2,cy:br.y+br.h/2,r:Math.min(br.w,br.h)/2};
 return {vertices:(SHAPES[br.shape]||SHAPES.training).map(([x,y])=>({x:br.x+x*br.w,y:br.y+y*br.h}))};
}
function buildBricks(rows,level){
 const out=[];let id=0, p=0;
 rows.forEach((row,y)=>[...row].forEach((c,x)=>{if(c==='.')return;const moving=row.includes('m');out.push({id:id++,x:40+x*80,y:42+y*43,w:72,h:39,baseX:40+x*80,baseY:42+y*43,shape:shapeFor(c,x,y,level),row:y,moving,solid:true,kind:c,hp:c==='c'?3:c==='a'?2:c==='x'?Infinity:1,alive:true,power:c==='p'?POWER[(p++ + level)%POWER.length]:null,phase:x*.65+y});}));return out;
}
function bricksFor(level){return buildBricks(STAGES[level].rows,level);}
function rushBricks(wave,level){return buildBricks(RUSH_ROWS[Math.min(RUSH_ROWS.length-1,wave-1)],level);}
function make(level=0,practice=false,mode='campaign'){
 level=Number.isInteger(level)&&level>=0&&level<STAGES.length?level:0;mode=!practice&&Object.hasOwn(MODES,mode)?mode:'campaign';if(mode!=='campaign')level=mode==='survival'?4:0;
 const s={level,mode,limit:MODES[mode].limit,timeElapsed:0,started:false,wave:1,waves:0,portalEnabled:!!STAGES[level].portals,phaseShot:0,hazardGrace:0,hazardNext:1.8,hazardCount:0,practice,lesson:practice?1:0,status:practice?'play':'ready',paddle:{x:W/2,w:level<3?128:Math.max(91,123-level*2),y:PY},baseW:level<3?128:Math.max(91,123-level*2),balls:[],bricks:mode==='rush'?rushBricks(1,level):bricksFor(level),drops:[],hearts:mode==='survival'?4:mode==='rush'?3:level<4?4:3,score:0,combo:0,bestCombo:0,elapsed:0,shield:false,wide:0,slow:0,events:[],lastHit:0,moveOrigin:W/2,dropSerial:0};
 if(practice){s.portalEnabled=false;s.baseW=160;s.paddle.w=160;s.bricks=[];s.hearts=4;}
 dock(s);return s;
}
function dock(s){s.balls=[{x:s.paddle.x,y:PY-R-3,vx:0,vy:0,docked:true,trail:[]}];}
function emit(s,type,data={}){if(s.events.length<80)s.events.push({type,...data});}
function aim(s){return s.practice?0:0.19;}
function speed(s){return (s.practice?285:Math.min(620,STAGES[s.level].speed+(s.mode==='rush'?55:0)+Math.min(110,s.elapsed*1.15)+Math.min(40,s.combo*3)))*(s.slow>0?.69:1);}
function launch(s){
 if(!['ready','play'].includes(s.status)||!s.balls.some(b=>b.docked)||s.practice&&s.lesson!==2)return false;
 const sp=speed(s);for(const b of s.balls.filter(b=>b.docked)){const angle=aim(s);b.vx=sp*Math.sin(angle);b.vy=-sp*Math.cos(angle);b.docked=false;}s.status='play';s.started=true;emit(s,'launch');return true;
}
function move(s,x){if(!finite(x)||!['play','ready'].includes(s.status))return;
 s.paddle.x=clamp(x,s.paddle.w/2+8,W-s.paddle.w/2-8);
 for(const b of s.balls)if(b.docked)b.x=s.paddle.x;
 if(s.practice&&s.lesson===1&&Math.abs(s.paddle.x-s.moveOrigin)>95){
  s.lesson=2;s.paddle.x=W/2;s.bricks=[{id:0,x:100,y:186,w:600,h:36,baseX:100,kind:'g',hp:1,alive:true,phase:0,power:null}];dock(s);emit(s,'lesson',{lesson:2});
 }
}
function drop(s,x,y,kind){if(s.drops.length>=MAX_DROPS||(!POWER.includes(kind)&&kind!=='bomb')||!finite(x)||!finite(y))return false;
 const vy=kind==='bomb'?(s.practice?145:150+s.level*3+(s.mode==='survival'?22:0)):(s.practice?125:115+s.level*4);
 s.drops.push({id:s.dropSerial++,x:clamp(x,20,W-20),y,kind,vy});if(kind==='bomb')emit(s,'bomb-warning',{x,y});return true;}
function activate(s,kind){
 if(kind==='wide'){s.wide=12;s.paddle.w=s.baseW+56;move(s,s.paddle.x);}
 else if(kind==='slow'){if(s.slow<=0)for(const b of s.balls)if(!b.docked){b.vx*=.69;b.vy*=.69;}s.slow=10;}
 else if(kind==='shield')s.shield=true;
 else if(kind==='phase')s.phaseShot=7;
 else if(kind==='heart')s.hearts=Math.min(5,s.hearts+1);
 else if(kind==='multi'){
  const b=s.balls.find(b=>!b.docked);if(b){const sp=Math.hypot(b.vx,b.vy)||speed(s);for(const a of [-.43,.43]){if(s.balls.length>=MAX_BALLS)break;const angle=Math.atan2(b.vx,-b.vy)+a;s.balls.push({x:b.x,y:b.y,vx:sp*Math.sin(angle),vy:-Math.max(sp*.24,Math.abs(sp*Math.cos(angle))),docked:false,trail:[]});}}
 }
 emit(s,'power',{kind});
}
function breakBrick(s,br,chain=false){
 if(!br.alive||br.kind==='x')return;
 if(br.hp>1&&!chain){br.hp--;s.score+=25;if(br.kind==='c')drop(s,br.x+br.w/2,br.y+br.h/2,'bomb');emit(s,'armor',{x:br.x+br.w/2,y:br.y+br.h/2});return;}
 br.alive=false;s.lastHit=s.elapsed;s.combo++;s.bestCombo=Math.max(s.bestCombo,s.combo);s.score+=100+Math.min(10,s.combo-1)*15+(br.kind==='a'?40:0);emit(s,'break',{x:br.x+br.w/2,y:br.y+br.h/2,kind:br.kind,combo:s.combo});
 if(br.power)drop(s,br.x+br.w/2,br.y+br.h/2,br.power);
 if(br.kind==='h'||br.kind==='c')drop(s,br.x+br.w/2,br.y+br.h/2,'bomb');
 if(br.kind==='b'){for(const other of s.bricks)if(other.alive&&other.kind!=='x'&&Math.hypot(other.x+other.w/2-br.x-br.w/2,other.y+other.h/2-br.y-br.h/2)<96)breakBrick(s,other,true);}
}
function remaining(s){return s.bricks.filter(b=>b.alive&&b.kind!=='x').length;}
const EPS=1e-7;
function edgeNormal(a,c){const dx=c.x-a.x,dy=c.y-a.y,len=Math.hypot(dx,dy);return {nx:dy/len,ny:-dx/len,dx,dy,len};}
function contact(x,y,g){
 if(g.r){const dx=x-g.cx,dy=y-g.cy,d=Math.hypot(dx,dy),depth=R+g.r-d;return depth>=-EPS?{nx:d>EPS?dx/d:0,ny:d>EPS?dy/d:1,depth:Math.max(0,depth)}:null;}
 let nearest=null,dist2=Infinity,inside=true,face=null,max=-Infinity;
 for(let i=0;i<g.vertices.length;i++){
  const a=g.vertices[i],c=g.vertices[(i+1)%g.vertices.length],e=edgeNormal(a,c),dx=x-a.x,dy=y-a.y,d=dx*e.nx+dy*e.ny;
  if(d>EPS)inside=false;if(d>max){max=d;face=e;}
  const t=clamp((dx*e.dx+dy*e.dy)/(e.len*e.len),0,1),qx=dx-t*e.dx,qy=dy-t*e.dy,q=qx*qx+qy*qy;
  if(q<dist2){dist2=q;nearest={qx,qy,nx:e.nx,ny:e.ny};}
 }
 if(inside)return {nx:face.nx,ny:face.ny,depth:R-max};
 if(dist2>R*R+EPS)return null;
 const d=Math.sqrt(dist2);return {nx:d>EPS?nearest.qx/d:nearest.nx,ny:d>EPS?nearest.qy/d:nearest.ny,depth:Math.max(0,R-d)};
}
function collided(b,br){return b.x+R>=br.x&&b.x-R<=br.x+br.w&&b.y+R>=br.y&&b.y-R<=br.y+br.h&&!!contact(b.x,b.y,geometry(br));}
// Sweep a moving disk against the actual crystal: straight edges and rounded vertex caps.
function sweepContact(br,px,py,x,y){
 if(Math.max(px,x)+R<br.x||Math.min(px,x)-R>br.x+br.w||Math.max(py,y)+R<br.y||Math.min(py,y)-R>br.y+br.h)return null;
 const g=geometry(br),vx=x-px,vy=y-py,start=contact(px,py,g);
 if(start&&start.depth>EPS)return {t:0,...start};
 let hit=null;
 function offer(t,nx,ny){if(t>=-EPS&&t<=1+EPS&&vx*nx+vy*ny<-EPS&&(!hit||t<hit.t-EPS))hit={t:clamp(t,0,1),nx,ny,depth:0};}
 function disk(cx,cy,r){const dx=px-cx,dy=py-cy,a=vx*vx+vy*vy,b=dx*vx+dy*vy,c=dx*dx+dy*dy-r*r,d=b*b-a*c;
  if(a<EPS||d<0)return;const t=(-b-Math.sqrt(d))/a;if(t>=-EPS&&t<=1+EPS){const qx=dx+t*vx,qy=dy+t*vy,len=Math.hypot(qx,qy);if(len>EPS)offer(t,qx/len,qy/len);}}
 if(g.r){disk(g.cx,g.cy,g.r+R);return hit;}
 for(let i=0;i<g.vertices.length;i++){
  const a=g.vertices[i],c=g.vertices[(i+1)%g.vertices.length],e=edgeNormal(a,c),dx=px-a.x,dy=py-a.y,v=vx*e.nx+vy*e.ny;
  if(v<-EPS){const t=(R-dx*e.nx-dy*e.ny)/v,along=((dx+t*vx)*e.dx+(dy+t*vy)*e.dy)/(e.len*e.len);if(along>=-EPS&&along<=1+EPS)offer(t,e.nx,e.ny);}
  disk(a.x,a.y,R);
 }
 return hit;
}
function reflectBrick(b,h,dt){
 const {nx,ny,depth,px,py,dx,dy,t}=h,rvx=b.vx-dx/dt,rvy=b.vy-dy/dt,dot=rvx*nx+rvy*ny;
 b.x=px+(b.x-px)*t+nx*(depth+.06);b.y=py+(b.y-py)*t+ny*(depth+.06);
 if(dot>=0)return false;
 const sp=Math.hypot(b.vx,b.vy),vx=rvx-2*dot*nx+dx/dt,vy=rvy-2*dot*ny+dy/dt,mag=Math.hypot(vx,vy)||1;
 b.vx=vx*sp/mag;b.vy=vy*sp/mag;return true;
}
function paddleBounce(s,b){const ratio=clamp((b.x-s.paddle.x)/(s.paddle.w/2),-1,1);let angle=ratio*1.12;
 if(!s.practice&&remaining(s)<=2&&s.elapsed-s.lastHit>18){const target=s.bricks.find(br=>br.alive&&br.kind!=='x');if(target){const tx=target.x+target.w/2,ty=target.y+target.h/2;const direct=Math.atan2(tx-b.x,PY-ty);const paths=[direct,Math.atan2(2*R-tx-b.x,PY-ty),Math.atan2(2*(W-R)-tx-b.x,PY-ty)];const valid=paths.filter(a=>Math.abs(a)<=1.12);if(valid.length){const candidates=valid.map(a=>({a,blocked:s.bricks.some(br=>br.alive&&br.kind==='x'&&br.y>ty&&Math.abs(b.x+Math.tan(a)*(PY-br.y)-(br.x+br.w/2))<br.w/2+R)}));angle=candidates.find(p=>!p.blocked)?.a??valid[0];emit(s,'focus');}}}
 const sp=speed(s);b.x=clamp(b.x,R,W-R);b.y=PY-R-.1;b.vx=Math.sin(angle)*sp;b.vy=-Math.cos(angle)*sp;s.combo=0;emit(s,'bounce',{x:b.x,y:b.y});}
function practiceAdvance(s){
 if(s.lesson===2&&remaining(s)===0){s.lesson=3;s.balls=[];s.drops=[];drop(s,s.paddle.x,235,'wide');emit(s,'lesson',{lesson:3});}
 else if(s.lesson===3&&s.drops.length===0){drop(s,s.paddle.x,235,'wide');}
 else if(s.lesson===4&&s.drops.length===0){drop(s,s.paddle.x,210,'bomb');}
}
function nextWave(s){
 s.waves++;s.wave++;s.score+=500;s.combo=0;s.lastHit=s.elapsed;
 s.level=s.mode==='rush'?Math.min(STAGES.length-1,(s.wave-1)*3):Math.min(STAGES.length-1,4+(s.wave-1)*2);
 s.bricks=s.mode==='rush'?rushBricks(s.wave,s.level):bricksFor(s.level);s.portalEnabled=!!STAGES[s.level].portals;
 dock(s);launch(s);emit(s,'wave',{wave:s.wave});
}
function takeBomb(s,d){
 if(s.practice){emit(s,'practice-bomb');return;}
 if(s.shield){s.shield=false;emit(s,'shield');return;}
 if(s.hazardGrace>0)return;
 s.hearts=Math.max(0,s.hearts-1);s.combo=0;s.hazardGrace=1.4;emit(s,'bomb-hit',{x:d.x,y:d.y});if(s.hearts===0){s.status='lost';emit(s,'lose');}
}
function activeTick(s){return s.status==='play'||s.mode!=='campaign'&&s.started&&s.status==='ready';}
function tick(s,dt){
 if(!activeTick(s)||!finite(dt)||dt<=0)return;
 dt=Math.min(dt,1/120);s.elapsed+=dt;s.phaseShot=Math.max(0,s.phaseShot-dt);s.hazardGrace=Math.max(0,s.hazardGrace-dt);

 if(s.mode==='survival'&&s.elapsed>=s.hazardNext){const offset=[0,-125,125,-70,70][s.hazardCount++%5];drop(s,s.paddle.x+offset,85,'bomb');s.hazardNext=s.elapsed+Math.max(1.15,2.6-s.elapsed*.019);}

 if(s.wide>0){s.wide=Math.max(0,s.wide-dt);if(s.wide===0){s.paddle.w=s.baseW;move(s,s.paddle.x);}}
 if(s.slow>0){s.slow=Math.max(0,s.slow-dt);if(s.slow===0){for(const b of s.balls)if(!b.docked){const mag=Math.hypot(b.vx,b.vy)||1,sp=speed(s);b.vx*=sp/mag;b.vy*=sp/mag;}}}
 for(const br of s.bricks){br.prevX=br.x;br.prevY=br.y;if(br.moving){br.x=clamp(br.baseX+Math.sin(s.elapsed*(1.55+s.level*.025)+br.row*.9)*31,8,W-br.w-8);br.y=br.baseY+Math.sin(s.elapsed*1.1+br.row)*3;}if(br.kind==='z')br.solid=((s.elapsed+br.phase)%3.6)<2.6;}
 for(const b of s.balls){
  if(b.docked){b.x=s.paddle.x;continue;}
  b.portalCooldown=Math.max(0,(b.portalCooldown||0)-dt);
  let px=b.x,py=b.y;b.x+=b.vx*dt;b.y+=b.vy*dt;
  if(s.portalEnabled&&b.portalCooldown===0){const entry=PORTALS.findIndex(p=>Math.hypot(b.x-p.x,b.y-p.y)<23);if(entry>=0){const to=PORTALS[1-entry];b.x=to.x;b.y=to.y+Math.sign(b.vy||-1)*27;b.vx=-b.vx;px=b.x;py=b.y;b.portalCooldown=1.1;emit(s,'portal',{x:to.x,y:to.y});}}
  if(b.x<R){b.x=R;b.vx=Math.abs(b.vx);emit(s,'wall');}
  if(b.x>W-R){b.x=W-R;b.vx=-Math.abs(b.vx);emit(s,'wall');}
  if(b.y<R){b.y=R;b.vy=Math.abs(b.vy);emit(s,'wall');}
  if(b.vy>0&&py+R<=PY&&b.y+R>=PY&&Math.abs(b.x-s.paddle.x)<=s.paddle.w/2+R)paddleBounce(s,b);
  if(b.phaseBrick!==undefined&&!s.bricks.some(br=>br.id===b.phaseBrick&&br.alive&&collided(b,br)))b.phaseBrick=-1;
  let hit=null;
  for(const br of s.bricks){
   if(!br.alive||br.solid===false||s.phaseShot>0&&br.kind!=='x'&&b.phaseBrick===br.id)continue;
   const dx=br.x-br.prevX,dy=br.y-br.prevY,h=sweepContact(br,px+dx,py+dy,b.x,b.y);
   if(h&&(!hit||h.t<hit.t-EPS))hit={...h,br,px:px+dx,py:py+dy,dx,dy};
  }
  if(hit){const br=hit.br;if(s.phaseShot>0&&br.kind!=='x'){b.phaseBrick=br.id;breakBrick(s,br);}else{b.phaseBrick=-1;if(reflectBrick(b,hit,dt)){if(br.kind==='x')emit(s,'wall');else breakBrick(s,br);}}}

  if(b.y>H+R&&s.shield){s.shield=false;b.y=H-R-2;b.vy=-Math.abs(b.vy);emit(s,'shield');}
  // Prevent pathological horizontal loops while retaining the player's angle.
  const mag=Math.hypot(b.vx,b.vy);if(mag>0&&Math.abs(b.vy)<mag*.21){b.vy=(b.vy<0?-1:1)*mag*.21;b.vx=(b.vx<0?-1:1)*mag*Math.sqrt(1-.21*.21);}
 }
 s.balls=s.balls.filter(b=>b.y<H+R*2);
 for(const d of s.drops){d.y+=d.vy*dt;if(d.y>=PY-16&&d.y<=PY+22&&Math.abs(d.x-s.paddle.x)<=s.paddle.w/2+17){d.dead=true;if(d.kind==='bomb'){takeBomb(s,d);if(s.status==='lost')break;}else {activate(s,d.kind);if(s.practice&&s.lesson===3){s.lesson=4;emit(s,'lesson',{lesson:4});}}}else if(d.y>H+20){d.dead=true;if(s.practice&&s.lesson===4&&d.kind==='bomb'){s.lesson=5;s.status='tutorial-done';emit(s,'lesson',{lesson:5});}}}
 s.drops=s.drops.filter(d=>!d.dead);
 if(s.practice){if(s.lesson===2&&!s.balls.length){dock(s);emit(s,'practice-retry');}practiceAdvance(s);return;}
 if(s.status==='lost')return;
 if(remaining(s)===0){if(s.mode==='campaign'){s.status='won';emit(s,'win');}else nextWave(s);return;}
 if(!s.balls.length){s.hearts--;s.combo=0;if(s.hearts<=0){s.status='lost';emit(s,'lose');}else {s.status='ready';dock(s);emit(s,'life');}}
}
function step(s,dt,wallDt=dt){if(!finite(dt)||dt<0||!finite(wallDt)||wallDt<0)return;if(s.limit&&s.started&&activeTick(s)){s.timeElapsed=Math.min(s.limit,s.timeElapsed+wallDt);if(s.timeElapsed>=s.limit){s.status='won';emit(s,'win');return;}}let left=Math.min(.1,dt);while(left>1e-7){const h=Math.min(left,1/120);tick(s,h);left-=h;if(!activeTick(s))break;}}
function blank(){return {v:2,levels:Array(STAGES.length).fill(null),modes:{rush:null,survival:null}};}
function safe(raw){if(typeof raw!=='string'||raw.length>6000)return null;try{const v=JSON.parse(raw);if(!v||![1,2].includes(v.v)||!Array.isArray(v.levels)||v.levels.length!==STAGES.length)return null;const bounded=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max;const good=r=>r===null||r&&bounded(r.score,1000000)&&Number.isInteger(r.stars)&&r.stars>=1&&r.stars<=3;
 if(!v.levels.every(good))return null;const out=blank();out.levels=v.levels.map(r=>r?{score:r.score,stars:r.stars}:null);
 if(v.v===2){for(const mode of ['rush','survival']){const r=v.modes?.[mode];if(r===null)continue;if(!r||!bounded(r.score,1000000)||!bounded(r.waves,100)||!bounded(r.seconds,60))return null;out.modes[mode]={score:r.score,waves:r.waves,seconds:r.seconds};}}return out;}catch{return null;}}
function stars(s){return s.hearts>=3?3:s.hearts===2?2:1;}
function save(rec,s){const r=safe(JSON.stringify(rec))||blank();if(s.practice||!['won','lost'].includes(s.status))return r;
 if(s.mode!=='campaign'){const old=r.modes[s.mode],next={score:s.score,waves:s.waves,seconds:Math.floor(Math.min(60,s.timeElapsed))};if(!old||s.mode==='rush'&&(next.score>old.score||next.score===old.score&&next.seconds>old.seconds)||s.mode==='survival'&&(next.seconds>old.seconds||next.seconds===old.seconds&&next.score>old.score))r.modes[s.mode]=next;return r;}
 if(s.status!=='won')return r;const old=r.levels[s.level];r.levels[s.level]={score:Math.max(s.score,old?.score||0),stars:Math.max(stars(s),old?.stars||0)};return r;}
return Object.freeze({W,H,PY,R,STAGES,MODES,PORTALS,POWER,MAX_BALLS,MAX_DROPS,STORE,geometry,sweepContact,make,bricksFor,dock,launch,move,step,remaining,breakBrick,activate,drop,blank,safe,save,stars});
});
