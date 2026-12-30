// Original in-game wildlife photography rules. No device camera or external services.
(function(root,factory){'use strict';const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.WildframeCore=api;})(globalThis,function(){
'use strict';
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v)),num=(v,d=0)=>Number.isFinite(v)?v:d;
const HABITATS=[
 {id:'estuary',name:'Tidal Estuary',tag:'COAST',accent:'#8be7cd'},
 {id:'desert',name:'Canyon of Sun',tag:'DESERT',accent:'#ffc18c'},
 {id:'alpine',name:'Alpine Sanctuary',tag:'ALPINE',accent:'#9ddeff'},
 {id:'rainforest',name:'Canopy of Color',tag:'RAINFOREST',accent:'#c8f09b'}
];
// Habitat-level fictional composites, not geographically precise wildlife sites.
// ax/ay specify typical screen positions; width is relative to short screen dimension.
const SPECIES=[
 {id:'seal',name:'Harbor seal',clue:'Look on the rocks by the water.',fact:'Harbor seals rest on rocks and shores between trips to find food. Fish are an important part of their diet.',source:'NOAA Fisheries',ax:.29,ay:.73,width:.26,amp:.075,pace:.44,dy:.025,behavior:'Haul-out rest',rareFact:'Harbor seals come ashore to rest, often on exposed rocks or beaches.'},
 {id:'heron',name:'Great blue heron',clue:'Look for long legs in shallow water.',fact:'Great blue herons stand quietly or wade through shallow water, ready to catch fish with their long bills.',source:'Cornell Lab',ax:.69,ay:.64,width:.14,amp:.10,pace:.60,dy:.021,behavior:'Feeding strike',rareFact:'Great blue herons often wait almost motionless before a quick strike.'},
 {id:'eagle',name:'Bald eagle',clue:'Look for a white-headed bird above the water.',fact:'Adult bald eagles have a dark body and white head and tail. They often live near waters with fish.',source:'U.S. Fish & Wildlife Service',ax:.47,ay:.26,width:.26,amp:.23,pace:.84,dy:.07,behavior:'Gliding',rareFact:'Bald eagles have broad wings and often soar or glide above water.'},
 {id:'roadrunner',name:'Greater roadrunner',clue:'Watch the sandy floor for a quick long-tailed bird.',fact:'Greater roadrunners typically run rather than fly. They have long tails, crests and streaked feathers.',source:'Cornell Lab',ax:.27,ay:.72,width:.24,amp:.18,pace:1.06,dy:.02,behavior:'Ground run',rareFact:'Roadrunners spend much of their time moving on the ground.'},
 {id:'tortoise',name:'Sonoran desert tortoise',clue:'Watch the rocky wash.',fact:'Sonoran desert tortoises have a high-domed shell and use rocky slopes, washes and sheltered crevices.',source:'U.S. Fish & Wildlife Service',ax:.74,ay:.78,width:.20,amp:.06,pace:.29,dy:.012,behavior:'Slow crossing',rareFact:'Rocky crevices and burrows provide shelter from desert conditions.'},
 {id:'bighorn',name:'Desert bighorn sheep',clue:'Look along the canyon ledge.',fact:'Desert bighorn sheep have specialized hooves that grip steep rocky terrain.',source:'National Park Service',ax:.74,ay:.45,width:.25,amp:.11,pace:.47,dy:.028,behavior:'Ledge crossing',rareFact:'Desert bighorns climb steep rock using their specialized hooves.'},
 {id:'pika',name:'American pika',clue:'Look beside the low boulders.',fact:'American pikas are small rabbit relatives that collect vegetation for winter and do not hibernate.',source:'National Park Service',ax:.24,ay:.74,width:.17,amp:.11,pace:.97,dy:.026,behavior:'Plant gathering',rareFact:'Pikas gather vegetation and store it for the winter.'},
 {id:'marmot',name:'Hoary marmot',clue:'Find the upright animal among the meadow rocks.',fact:'Hoary marmots eat plants in alpine and subalpine areas and hibernate through the winter.',source:'National Park Service',ax:.55,ay:.76,width:.17,amp:.075,pace:.49,dy:.013,behavior:'Upright lookout',rareFact:'Hoary marmots are known for their distinctive warning whistle.'},
 {id:'goat',name:'Mountain goat',clue:'Watch the high rocky slope.',fact:'Mountain goats have warm fur and specialized split, padded hooves that help them climb rocky terrain.',source:'National Park Service',ax:.78,ay:.44,width:.25,amp:.095,pace:.47,dy:.032,behavior:'Rock crossing',rareFact:'The flexible pads on mountain goat hooves help them grip rock.'},
 {id:'frog',name:'Red-eyed tree frog',clue:'Study the broad foreground leaves.',fact:'Red-eyed tree frogs have bright green bodies, red eyes and orange feet; they often rest on leaves in daylight.',source:'Smithsonian',ax:.23,ay:.73,width:.17,amp:.07,pace:.57,dy:.024,behavior:'Leaf rest',rareFact:'Red-eyed tree frogs often spend daytime resting on leaves.'},
 {id:'macaw',name:'Scarlet macaw',clue:'Check the open canopy for colorful wings.',fact:'Scarlet macaws have red, yellow and blue feathers and a strong beak adapted to eating seeds.',source:'University of Michigan Museum of Zoology',ax:.40,ay:.37,width:.26,amp:.20,pace:.98,dy:.065,behavior:'Canopy flight',rareFact:'Scarlet macaws live in tropical forests and fly among the canopy.'},
 {id:'sloth',name:'Brown-throated three-toed sloth',clue:'Look below a high branch.',fact:'Brown-throated three-toed sloths live in forest canopies, eat plants and move slowly while hanging from branches.',source:'Smithsonian / University of Michigan',ax:.76,ay:.24,width:.22,amp:.04,pace:.30,dy:.012,behavior:'Canopy hang',rareFact:'Sloths spend much of their time hanging in the tree canopy.'}
];
const byRegion=r=>SPECIES.slice(r*3,r*3+3);
const mission=(name,region,type,seconds,shots,target,perfect,desc,seed, moments=0)=>({name,region,type,seconds,shots,target,perfect,desc,seed,moments});
const EXPEDITIONS=[
 mission('First Light',0,'discover',75,12,[0,1,2],0,'Photograph all three coastal species.',23),
 mission('Patient Observer',0,'precision',62,10,[1,0],1,'Photograph a seal and a heron. Make one perfect frame.',43),
 mission('Wings of the Tide',0,'precision',50,8,[2,1,0],2,'Find all three and capture two different perfect frames.',67),
 mission('Canyon Crossing',1,'discover',66,11,[3,4,5],0,'Discover all three desert animals.',81),
 mission('Quiet Tracks',1,'precision',56,8,[4,5],2,'Make perfect portraits of the tortoise and bighorn.',101),
 mission('Flash of Feathers',1,'moment',55,9,[3,4,5],2,'Find all three, two perfect frames and one behavior moment.',121,1),
 mission('Meadow Watch',2,'discover',65,10,[6,7,8],0,'Discover all three alpine animals.',137),
 mission('Rock & Run',2,'precision',55,9,[6,8],2,'Make perfect frames of the pika and mountain goat.',159),
 mission('Alpine Portfolio',2,'moment',60,9,[6,7,8],3,'Make three perfect frames and one behavior moment.',187,1),
 mission('Canopy Quest',3,'discover',62,11,[9,10,11],0,'Discover all three rainforest animals.',197),
 mission('Color in Motion',3,'precision',55,9,[9,10,11],2,'Capture all three and make two perfect frames.',211),
 mission('Master Naturalist',3,'moment',60,9,[9,10,11],3,'Make three perfect frames and two different behavior moments.',241,2)
];
const PRACTICE={name:'Camera School',region:0,type:'practice',seconds:0,shots:0,target:[0,1,2],perfect:0,desc:'Learn to aim, focus and take three photos.',seed:9};
function rng(seed){let x=(seed>>>0)||1;return ()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return(x>>>0)/4294967296;};}
function daily(day){let value=2166136261;for(const c of String(day).slice(0,10))value=Math.imul(value^c.charCodeAt(0),16777619);const r=(value>>>0)%4,i=r*3;return mission('Daily Assignment',r,'precision',56,9,[i,i+1,i+2],2,'Discover all three with two perfect frames. New habitat and wildlife rhythm daily.',value>>>0);}
function explore(region){const r=clamp(Math.trunc(num(region)),0,3);return mission('Free Explore',r,'explore',0,0,[r*3,r*3+1,r*3+2],0,'Take your time. Capture wildlife, then end your expedition whenever you like.',99+r*13);}
function make(cfg=PRACTICE,mode='practice'){
 const random=rng(cfg.seed),practice=mode==='practice',animals=byRegion(cfg.region).map((type,i)=>({species:cfg.region*3+i,id:i+1,x:type.ax,y:type.ay,phase:random()*Math.PI*2,visible:!practice||i===0,rare:false,preparing:false,flip:false}));
 return {cfg,mode,t:0,x:practice?.38:.50,y:practice?.73:.58,targetX:practice?.38:.50,targetY:practice?.73:.58,focus:0,focusedId:null,cooldown:0,shots:0,score:0,streak:0,bestStreak:0,discovered:[],perfect:[],behaviors:[],photos:[],status:'play',animals,step:0,reason:''};
}
const current=s=>s.animals.find(a=>a.id===s.focusedId)||null;
function update(s,input,dt){
 if(s.status!=='play')return;dt=clamp(num(dt),0,.05);if(!dt)return;s.t+=dt;s.cooldown=Math.max(0,s.cooldown-dt);
 if(Number.isFinite(input?.x)&&Number.isFinite(input?.y)){s.targetX=clamp(input.x,.035,.965);s.targetY=clamp(input.y,.08,.92);}
 if(input?.dx||input?.dy){s.targetX=clamp(s.targetX+clamp(num(input.dx),-1,1)*dt*.67,.035,.965);s.targetY=clamp(s.targetY+clamp(num(input.dy),-1,1)*dt*.67,.08,.92);}
 const z=1-Math.exp(-20*dt);s.x+=(s.targetX-s.x)*z;s.y+=(s.targetY-s.y)*z;
 for(const a of s.animals){
  const type=SPECIES[a.species],i=a.id-1;
  if(s.mode==='practice'){a.visible=i===s.step;a.x=[.38,.68,.30][i]+(i===0?0:.035*Math.sin(s.t*.6));a.y=type.ay;a.rare=false;a.preparing=false;continue;}
  const pace=type.pace*(s.cfg.moments?1.22:s.cfg.perfect>=2?1.13:1),cycle=(s.t+a.phase*1.5)%12;
  a.rare=cycle>=8&&cycle<10.8;a.preparing=cycle>=5.9&&cycle<8;
  // A quiet observation window precedes the naturally occurring moment.
  // The bird's graphic rotates briefly in the renderer; no player action changes behavior.
  const phase=s.t*pace+a.phase;let wave=Math.sin(phase),dy=Math.sin(phase*.65);
  if([0,1,4,7,9,11].includes(a.species)&&(a.preparing||a.rare)){wave=Math.sin((s.t-cycle+5.9)*pace+a.phase);dy=0;}
  const margin=clamp(type.width*.73+.012,.10,.23);a.x=clamp(type.ax+wave*type.amp,margin,1-margin);a.y=clamp(type.ay+dy*type.dy,.18,.86);
  a.flip=Math.cos(phase)<0;a.visible=true;
 }
 let best=null,dist=Infinity;for(const a of s.animals){if(!a.visible)continue;const d=Math.hypot((a.x-s.x)*1.15,a.y-s.y);if(d<dist&&d<=.115){best=a;dist=d;}}
 if(best?.id!==s.focusedId){s.focusedId=best?.id??null;s.focus=0;}
 if(best)s.focus=clamp(s.focus+dt*(dist<.065?3.8:1.7),0,1);else s.focus=0;
 if(s.cfg.seconds>0&&s.t>=s.cfg.seconds){s.status=complete(s)?'won':'retry';s.reason='Time’s up';}
}
function complete(s){return s.cfg.target.every(v=>s.discovered.includes(SPECIES[v].id))&&s.cfg.target.filter(v=>s.perfect.includes(SPECIES[v].id)).length>=s.cfg.perfect&&s.cfg.target.filter(v=>s.behaviors.includes(SPECIES[v].id)).length>=(s.cfg.moments||0);}
function end(s){if(s.status!=='play')return;s.status=s.mode==='explore'?'won':'retry';s.reason='Expedition ended';}
function capture(s){
 if(s.status!=='play'||s.cooldown>0)return{ok:false,attempted:false,text:'Camera is resetting.'};
 const a=current(s),type=a&&SPECIES[a.species];s.cooldown=.40;s.shots++;
 if(!a||!a.visible||s.focus<(s.mode==='practice'?.88:.55)){s.streak=0;check(s);return{ok:false,attempted:true,text:'Center a creature; wait for the focus ring to turn green.'};}
 const distance=Math.hypot((a.x-s.x)*1.15,a.y-s.y),first=!s.discovered.includes(type.id),perfect=s.focus>=.88&&distance<.075,rare=a.rare&&s.focus>=.80;
 const firstPerfect=perfect&&!s.perfect.includes(type.id),firstRare=rare&&!s.behaviors.includes(type.id);
 // Repeats remain fun but do not farm unlimited points.
 const progress=first||firstPerfect||firstRare,points=(first?180:0)+(firstPerfect?180:0)+(firstRare?180:0)+(progress?Math.min(5,s.streak)*25:0);
 if(progress)s.streak++;s.bestStreak=Math.max(s.bestStreak,s.streak);s.score+=points;
 if(first)s.discovered.push(type.id);if(firstPerfect)s.perfect.push(type.id);if(firstRare)s.behaviors.push(type.id);
 const pic={id:type.id,species:a.species,name:type.name,first,perfect,rare,points,focus:s.focus,x:a.x,y:a.y,t:s.t};s.photos.push(pic);if(s.photos.length>12)s.photos.shift();
 if(s.mode==='practice'){s.step++;s.focus=0;s.focusedId=null;if(s.step===3){s.status='won';s.reason='Camera School complete';}}
 check(s);return{ok:true,attempted:true,pic,fact:rare?type.rareFact:type.fact,text:rare?'Rare moment!':perfect?'Perfect frame!':first?'New discovery!':'Nice capture!'};
}
function check(s){if(s.mode==='practice'||s.mode==='explore')return;
 // Finish early only when the player elects to submit or uses the last shot; optional behavior remains possible.
 if(s.cfg.shots>0&&s.shots>=s.cfg.shots){s.status=complete(s)?'won':'retry';s.reason='Film used';}
}
function submit(s){if(s.status!=='play'||s.mode==='practice')return false;if(s.mode==='explore'||complete(s)){s.status='won';s.reason=s.mode==='explore'?'Journal submitted':'Assignment complete';return true;}return false;}
function fresh(){return {v:1,campaign:{},daily:null,journal:{},explore:0};}
function bounded(v,max=1000000){return Number.isSafeInteger(v)&&v>=0&&v<=max?v:0;}
function sanitize(raw){const out=fresh();if(!raw||typeof raw!=='object'||raw.v!==1)return out;
 for(let i=0;i<12;i++){const e=raw.campaign?.[i];if(e&&typeof e==='object'){const score=bounded(e.score),stars=bounded(e.stars,3);if(score||stars)out.campaign[i]={score,stars};}}
 const d=raw.daily;if(d&&typeof d.date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d.date)){out.daily={date:d.date,score:bounded(d.score),stars:bounded(d.stars,3)};}
 for(const sp of SPECIES){const e=raw.journal?.[sp.id];if(e&&typeof e==='object'&&e.found===true)out.journal[sp.id]={found:true,perfect:e.perfect===true,behavior:e.behavior===true};}
 out.explore=bounded(raw.explore);return out;
}
function stars(s){if(s.status!=='won'||s.mode==='practice'||s.mode==='explore')return 0;return 1+(s.cfg.target.filter(v=>s.perfect.includes(SPECIES[v].id)).length>=Math.max(1,s.cfg.perfect)?1:0)+(s.cfg.target.every(v=>s.perfect.includes(SPECIES[v].id))&&s.behaviors.length>0?1:0);}
function record(saved,s,index,date){const out=sanitize(saved);if(s.mode==='practice')return out;
 for(const id of s.discovered){if(!SPECIES.some(p=>p.id===id))continue;const old=out.journal[id];out.journal[id]={found:true,perfect:!!old?.perfect||s.perfect.includes(id),behavior:!!old?.behavior||s.behaviors.includes(id)};}
 if(s.mode==='campaign'&&Number.isInteger(index)&&index>=0&&index<12){const old=out.campaign[index]||{score:0,stars:0};out.campaign[index]={score:Math.max(old.score,bounded(s.score)),stars:Math.max(old.stars,stars(s))};}
 if(s.mode==='daily'&&typeof date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(date)){const old=out.daily?.date===date?out.daily:{score:0,stars:0};out.daily={date,score:Math.max(old.score,bounded(s.score)),stars:Math.max(old.stars,stars(s))};}
 if(s.mode==='explore')out.explore=Math.max(out.explore,bounded(s.score));return sanitize(out);
}
return {HABITATS,SPECIES,EXPEDITIONS,PRACTICE,clamp,rng,daily,explore,make,current,update,capture,complete,submit,end,stars,fresh,sanitize,record};
});
