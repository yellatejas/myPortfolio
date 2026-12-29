// Original fictional arcade movement and procedural obstacle-course rules.
// Abstract screen-relative positions; no real-world aircraft model.
(function(root,factory){'use strict';const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.SkylineCore=api;})(typeof globalThis==='object'?globalThis:this,function(){
'use strict';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),finite=(v,f=0)=>Number.isFinite(v)?v:f;
const PALETTES=[
 {name:'Dawn Canyon',sky:['#172845','#4c6a8f','#f5a878','#f9d9ac'],sun:'#fff1bc',far:'#a66577',mid:'#80546c',near:'#4a344c',floor:'#ac6d66',accent:'#74fff1'},
 {name:'Azure Coast',sky:['#104069','#247caf','#8adeea','#e6faf5'],sun:'#fff5d5',far:'#538eaa',mid:'#416b88',near:'#1f4358',floor:'#3d99ae',accent:'#9effdb'},
 {name:'Aurora Pass',sky:['#10132e','#3e2770','#5a759f','#a1c9da'],sun:'#ddf3ff',far:'#6489a7',mid:'#4b5578',near:'#222b55',floor:'#7e9cb6',accent:'#aeffdc'},
 {name:'Neon Night',sky:['#0b1023','#20244d','#593b74','#d079a8'],sun:'#f9c2e0',far:'#68507b',mid:'#38345e',near:'#202039',floor:'#674f79',accent:'#a0e7ff'}
];
const STORE='skyline.v1',ENDLESS_LIMIT=64;
const PRACTICE={name:'Flight Academy',region:0,seed:22,count:5,spacing:21,speed:13,r:.36,q:0,spread:.6,hazards:0,motion:0};
const COURSES=[
 {name:'First Flight',region:0,seed:21,count:10,spacing:29,speed:16,r:.46,q:.5,spread:.27,hazards:0,motion:0},
 {name:'Golden Corridor',region:0,seed:37,count:14,spacing:26,speed:18,r:.40,q:.55,spread:.48,hazards:0,motion:0,bonus:.28},
 {name:'Canyon Rush',region:0,seed:85,count:17,spacing:24,speed:20,r:.36,q:.6,spread:.65,hazards:.20,motion:0,bonus:.42,repair:.12},
 {name:'Coastal Glide',region:1,seed:111,count:15,spacing:25,speed:20,r:.36,q:.6,spread:.60,hazards:.15,motion:.10,bonus:.25,repair:.13},
 {name:'Wave Rider',region:1,seed:222,count:19,spacing:25,speed:22,r:.32,q:.63,spread:.72,hazards:.25,motion:.20,bonus:.5,sprint:true},
 {name:'Silver Surge',region:1,seed:333,count:21,spacing:24,speed:23,r:.32,q:.65,spread:.75,hazards:.32,motion:.25,bonus:.3,repair:.25},
 {name:'Northern Lights',region:2,seed:451,count:18,spacing:25,speed:23,r:.32,q:.66,spread:.77,hazards:.30,motion:.30,bonus:.35,repair:.12},
 {name:'Glacier Weave',region:2,seed:522,count:21,spacing:24,speed:24,r:.31,q:.67,spread:.79,hazards:.36,motion:.40,bonus:.45,repair:.15},
 {name:'Polar Pulse',region:2,seed:639,count:23,spacing:24,speed:25,r:.30,q:.68,spread:.80,hazards:.38,motion:.48,bonus:.4,sprint:true},
 {name:'After Hours',region:3,seed:712,count:22,spacing:23,speed:25,r:.29,q:.68,spread:.80,hazards:.40,motion:.45,bonus:.55,repair:.2},
 {name:'Electric Skyline',region:3,seed:861,count:26,spacing:23,speed:26,r:.28,q:.69,spread:.82,hazards:.46,motion:.52,bonus:.65,sprint:true},
 {name:'Final Velocity',region:3,seed:911,count:30,spacing:22,speed:27,r:.27,q:.70,spread:.84,hazards:.52,motion:.55,bonus:.5,repair:.18,sprint:true},
];
function rng(seed){let v=(seed>>>0)||1;return ()=>{v^=v<<13;v^=v>>>17;v^=v<<5;return (v>>>0)/4294967296;};}
function hash(s){let n=2166136261;for(const c of String(s).slice(0,80))n=Math.imul(n^c.charCodeAt(0),16777619);return n>>>0;}
function route(cfg,startAt=0,serial=0){
 const random=rng(cfg.seed+serial*0x9e3779b9),items=[];let x=0,y=0;
 for(let i=0;i<cfg.count;i++){
  const z=startAt+cfg.spacing*(i+1);
  // A smooth randomized drift with occasional decentering. Consecutive gates
  // limit lateral separation and keep moving gate travel inside play area.
  let nx=clamp(x+(random()*2-1)*.78,-cfg.spread,cfg.spread);
  let ny=clamp(y+(random()*2-1)*.58,-cfg.spread*.66,cfg.spread*.66);
  if(cfg===PRACTICE){nx=[0,.50,-.45,0,.35][i];ny=[0,0,-.35,0,.28][i];}
  if(cfg===COURSES[0]&&i<3){nx=[0,.23,-.22][i];ny=[0,0,.10][i];}
  const moving=i>=3&&random()<cfg.motion,amp=moving?.10+random()*.08:0;
  x=nx;y=ny;
  items.push({type:'ring',id:serial*1000+i*4,z,x,y,r:cfg.r,amp,phase:random()*Math.PI*2,wave:.8+random()*.7,done:false});
  // Orange hazards always occupy a different portion of the corridor. They
  // are decorative arcade geometry only, never real hazards or weapon targets.
  if(i>=3&&random()<cfg.hazards){
   const hz=z-cfg.spacing*.43;
   const hx=nx>0?-.66:.66,hy=clamp(-ny+(.5-random())*.35,-.55,.55);
   if(Math.hypot(hx-nx,hy-ny)>cfg.r+.28)items.push({type:'barrier',id:serial*1000+i*4+1,z:hz,x:hx,y:hy,r:.22,amp:i>=6&&cfg.motion>.3?.085:0,phase:random()*Math.PI*2,wave:1.7,done:false});
  }
  if(i>=3&&(cfg.bonus||cfg.repair)){
   const roll=random(),type=roll<(cfg.repair||0)?'repair':roll<(cfg.bonus||0)+(cfg.repair||0)?'bonus':null;
   if(type){const px=clamp(nx+(nx>.15?-.32:.32),-.84,.84),py=clamp(ny+(ny>.1?-.23:.23),-.68,.68);
    items.push({type,id:serial*1000+i*4+2,z:z-cfg.spacing*.28,x:px,y:py,r:.16,amp:0,phase:0,wave:0,done:false});
   }
  }
 }
 items.sort((a,b)=>a.z-b.z);return items;
}
function at(item,t){return {x:clamp(item.x+item.amp*Math.sin(t*item.wave+item.phase),-.92,.92),y:clamp(item.y+item.amp*.6*Math.cos(t*item.wave+item.phase),-.83,.83)};}
function make(cfg,mode='course'){
 return {cfg,mode,items:route(cfg),x:0,y:0,vx:0,vy:0,bank:0,t:0,z:0,score:0,rings:0,misses:0,perfect:0,combo:0,bestCombo:0,bonuses:0,repairs:0,shield:3,boost:60,boosting:false,grace:0,hits:0,status:'play',events:[],serial:0,zone:1,nextZone:null,missChain:0,endReason:'',end:cfg.count*cfg.spacing+12};
}
function emit(s,name,item){s.events.push({name,id:item?.id??null,x:s.x,y:s.y,z:s.z});}
function update(s,input,dt){
 if(s.status!=='play')return;dt=clamp(finite(dt),0,.05);if(!dt)return;s.events.length=0;s.t+=dt;s.grace=Math.max(0,s.grace-dt);
 // Inputs are normalized, not real flight controls. Direct drag and key
 // movement share a single fast but gently smoothed response.
 let vx=clamp(finite(input?.x),-1,1)*1.9,vy=clamp(finite(input?.y),-1,1)*1.8;
 if(Number.isFinite(input?.targetX)&&Number.isFinite(input?.targetY)){vx=clamp((clamp(input.targetX,-1,1)-s.x)*11,-3.0,3.0);vy=clamp((clamp(input.targetY,-.82,.82)-s.y)*11,-2.8,2.8);}
 const easing=1-Math.exp(-15*dt);s.vx+=(vx-s.vx)*easing;s.vy+=(vy-s.vy)*easing;
 const ox=s.x,oy=s.y;s.x=clamp(s.x+s.vx*dt,-1,1);s.y=clamp(s.y+s.vy*dt,-.82,.82);
 s.bank+=(clamp(s.vx/2.2,-1,1)-s.bank)*(1-Math.exp(-8*dt));
 if(s.mode==='practice'){s.boost=Math.max(s.boost,50);s.boostLocked=false;}
 if(!input?.boost)s.boostLocked=false;
 if(s.boost<=0)s.boostLocked=true;
 s.boosting=!!input?.boost&&!s.boostLocked&&s.boost>0;s.boost=clamp(s.boost+(s.boosting?-34:6)*dt,0,100);
 const oldZ=s.z;s.z+=s.cfg.speed*(s.boosting?1.5:1)*dt;
 if(s.mode==='practice'){
  const ring=s.items.find(e=>e.type==='ring'&&!e.done);
  if(ring&&s.z>=ring.z-1.2){
   const p=at(ring,s.t),needBoost=ring===s.items[3];
   if(Math.hypot(s.x-p.x,s.y-p.y)>ring.r*.83||(needBoost&&!s.boosting))s.z=Math.max(oldZ,Math.min(s.z,ring.z-1.2));
  }
 }
 for(const item of s.items){
  if(item.done||item.z>s.z||item.z<oldZ)continue;
  item.done=true;const f=clamp((item.z-oldZ)/(s.z-oldZ||1),0,1),p=at(item,s.t-dt+dt*f);
  const d=Math.hypot(ox+(s.x-ox)*f-p.x,oy+(s.y-oy)*f-p.y);
  if(item.type==='ring'){
   if(d<=item.r||s.mode==='practice'){s.rings++;s.missChain=0;s.combo++;s.bestCombo=Math.max(s.combo,s.bestCombo);const perfect=d<=item.r*.35;if(perfect)s.perfect++;
    s.score+=(perfect?160:100)+Math.min(10,s.combo)*15+(s.boosting?35:0);s.boost=clamp(s.boost+12,0,100);emit(s,perfect?'perfect':'ring',item);
   }else{s.misses++;s.combo=0;s.missChain++;emit(s,'miss',item);
    if(s.mode==='endless'&&s.missChain>=3){s.missChain=0;s.shield--;emit(s,'signal',item);if(s.shield<=0)s.endReason='Three missed gates drained your final shield.';}
   }
  }else if(item.type==='bonus'||item.type==='repair'){
   if(d<=item.r+.06){if(item.type==='bonus'){s.bonuses++;s.score+=250;s.boost=clamp(s.boost+35,0,100);emit(s,'bonus',item);}
    else{s.repairs++;s.score+=80;s.shield=Math.min(3,s.shield+1);emit(s,'repair',item);}}
  }else if(d<item.r+.09&&s.grace<=0){s.hits++;s.combo=0;s.grace=1.4;if(s.mode!=='practice')s.shield--;emit(s,'hit',item);if(s.shield<=0)s.endReason='A barrier depleted your final shield.';}
  else if(d<item.r+.23&&s.grace<=0){s.score+=55;emit(s,'near',item);}
 }
 if(s.mode==='endless'){
  if(!s.nextZone&&s.z>=s.end-s.cfg.spacing*6&&s.serial<ENDLESS_LIMIT-1){
   s.serial++;const c={...s.cfg,seed:(s.cfg.seed+s.serial*9137)>>>0,speed:Math.min(35,s.cfg.speed+.65),spacing:Math.max(20,s.cfg.spacing-.25),r:Math.max(.22,s.cfg.r-.009),hazards:Math.min(.65,s.cfg.hazards+.025),motion:Math.min(.7,s.cfg.motion+.025)};
   const boundary=s.end-12,chunk=route(c,boundary,s.serial);s.nextZone={boundary,cfg:c,zone:s.serial+1};s.items.push(...chunk);s.end=chunk[chunk.length-1].z+12;
  }
  if(s.nextZone&&s.z>=s.nextZone.boundary){s.cfg=s.nextZone.cfg;s.zone=s.nextZone.zone;s.nextZone=null;emit(s,'zone',null);}
  if(s.serial===ENDLESS_LIMIT-1&&s.z>=s.end){s.status='won';s.endReason='All 64 zones cleared!';}
  s.items=s.items.filter(e=>e.z>s.z-12);
 }
 if(s.shield<=0){s.shield=0;s.status='lost';if(!s.endReason)s.endReason='Your shield ran out.';}
 if(s.status==='play'&&s.z>=s.end&&s.mode!=='endless'){s.status=s.mode==='practice'||s.rings>=Math.ceil(s.cfg.count*s.cfg.q)?'won':'retry';
  if(s.status==='won'&&s.cfg.sprint&&s.t<s.end/s.cfg.speed*.88){s.score+=500;emit(s,'sprint',null);}
 }
}
function stars(s){return s.status!=='won'?0:s.rings===s.cfg.count&&s.hits===0&&s.perfect>=Math.ceil(s.cfg.count*.4)?3:s.rings>=Math.ceil(s.cfg.count*.85)?2:1;}
const daily=day=>({...COURSES[4],name:'Daily Flight',region:hash(day)%4,seed:hash(day),count:20});
function clean(raw){
 const empty={v:1,courses:Array(COURSES.length).fill(null),daily:null,endless:null};
 try{if(typeof raw!=='string'||raw.length>10000)return empty;const x=JSON.parse(raw);if(x?.v!==1)return empty;
  const valid=r=>r&&Number.isInteger(r.score)&&r.score>=0&&r.score<=10000000&&Number.isInteger(r.stars)&&r.stars>=0&&r.stars<=3?{score:r.score,stars:r.stars}:null;
  const e=valid(x.endless);return {v:1,courses:empty.courses.map((_,i)=>valid(Array.isArray(x.courses)?x.courses[i]:null)),daily:typeof x.daily?.day==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x.daily.day)&&valid(x.daily)?{day:x.daily.day,...valid(x.daily)}:null,endless:e?{...e,zone:Number.isInteger(x.endless.zone)&&x.endless.zone>=1&&x.endless.zone<=ENDLESS_LIMIT?x.endless.zone:1}:null};
 }catch{return empty;}
}
function record(book,mode,index,day,s){
 if(mode==='practice'||s.status==='play')return {book,personal:false};
 const copy=clean(JSON.stringify(book)),st=stars(s),old=mode==='course'?copy.courses[index]:mode==='daily'?(copy.daily?.day===day?copy.daily:null):copy.endless;
 const personal=!old||s.score>old.score||st>old.stars||(mode==='endless'&&s.zone>(old.zone||0));
 const next={score:Math.max(old?.score||0,s.score),stars:Math.max(old?.stars||0,mode==='endless'?0:st)};
 if(mode==='course'&&Number.isInteger(index)&&index>=0&&index<COURSES.length)copy.courses[index]=next;
 else if(mode==='daily'&&/^\d{4}-\d{2}-\d{2}$/.test(day))copy.daily={day,...next};
 else if(mode==='endless')copy.endless={...next,zone:Math.max(old?.zone||1,s.zone)};
 return {book:copy,personal};
}
return {STORE,ENDLESS_LIMIT,PRACTICE,COURSES,PALETTES,clamp,rng,hash,route,at,make,update,stars,daily,clean,record};
});
