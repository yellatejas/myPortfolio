// Distances are metres along the route. x is the lateral offset from its centre.
// Rendering and physics both sample this route, including the off-road exits.
const Road = (() => {
  const series=typeof module==='undefined'?Campaign:require('./campaign.js');
  const racers=typeof module==='undefined'?Rivals:require('./rivals.js');
  const MILE = 1609.344, SPIN = .88, SPIN_SPEED = 4.47, DT = 1/120;
  const clamp = (v,a,b) => Math.max(a,Math.min(b,v));
  const mix = (a,b,t) => a+(b-a)*t;
  const smooth = t => {t=clamp(t,0,1); return t*t*(3-2*t)};
  const rand = n => {const v = Math.sin(n*78.233+27.12)*43758.5453; return v-Math.floor(v)};
  const levels = ['Rookie','Cruiser','Explorer','Challenger','Adventurer','Expert','Elite','Master','Legend','Cyber Champion'];
  const lessons = [
    ['First drive','Accelerate past 20 mph, steer, then brake.','W   A / D   S'],
    ['Pass traffic','Move into the open lane and pass the car ahead.','W + A / D'],
    ['Take flight','Stay centered and hit the striped dirt ramp above 35 mph. Land straight.','W'],
    ['Power up','Drive through a green bolt and the green charging bay ahead.','W'],
    ['Left drift','Above 25 mph, hold S + A for half a second, then release both.','S + A'],
    ['Right drift','Slide right for half a second, then release before the fence.','S + D'],
    ['Spin attack','Press Q once while moving to spin a full 360°. On touch, use the 360° button.','Q'],
    ['Takedown','Hold W to catch the car ahead. Press Q just before contact to knock it away.','W + Q'],
    ['Nitro','Hold Shift while moving, then collect the blue diamonds to recharge.','W + SHIFT'],
    ['Chain a combo','Spin and land a jump, or link two drifts within 4 seconds.','Q   /   S + A']
  ];
  const lane = [-6,-2,2,6];
  const raceLane = [-6.3,-2.38,2.38,6.3];
  function random(g){
    if(!g.race)return Math.random();
    g.randomState=(Math.imul(1664525,g.randomState)+1013904223)>>>0;
    return g.randomState/4294967296;
  }
  const edge = n => smooth((n-65)/90)*smooth((345-n)/90);
  function branch(s) {return edge(((s%400)+400)%400)}
  function profile(g,s) {
    if(g.race)return g.biome;
    if(g.mode==='tutorial') return {a:[2,3,9].includes(g.lesson)?1:0,b:0,t:0};
    const segment=g.mode==='rush'?Math.floor(Math.max(0,s)/MILE):g.stage;
    const a=segment%5;
    const d=g.mode==='rush'?Math.max(0,s)%MILE:s;
    const t=segment===0?0:1-smooth(d/160);
    return {a,b:(a+4)%5,t};
  }
  function attr(g,s,values){
    const {a,b,t}=profile(g,s);
    return mix(values[a],values[b],t);
  }
  const dirt=[0,1,1,.85,0], hills=[.55,2.9,2.2,5.6,.85], turns=[1,1.2,1.5,1.65,1.4];
  const offroad = (g,s) => attr(g,s,dirt);
  function difficulty(g,s) {
    return g.race?g.race.difficulty:g.mode==='rush'?clamp(s/(MILE*9),0,1):0;
  }
  function center(g,s) {
    const d=difficulty(g,s), v=attr(g,s,turns);
    if(g.race)s=s*g.race.bend+g.race.phase;
    return v*((7+d*8)*Math.sin(s/83)+(3+d*2)*Math.sin(s/42));
  }
  function tangent(g,s){return (center(g,s+1)-center(g,s-1))*.5}
  function height(g,s,x=0){
    const rough=offroad(g,s), d=difficulty(g,s);
    const y=g.race?s*g.race.climb+g.race.phase:s;
    const h=attr(g,s,hills)*(1+.38*d)*(Math.sin(y/86)+.44*Math.sin(y/33));
    return h+rough*(.11*Math.sin(s*.3+x*.3)+(.07+.08*d)*Math.cos(x*1.1+s*.15))
      +smooth((Math.abs(x)-8)/4)*(.19+.28*d)*Math.sin(s*.45+x*.51);
  }
  function width(g,s){return 9.4-offroad(g,s)*(1.3+1.9*difficulty(g,s))}
  function exit(g,s){return g.mode!=='tutorial' ? branch(s)*(1-offroad(g,s)):0}
  function limits(g,s){const w=width(g,s)+4.8; return [-w,w+exit(g,s)*9]}
  const emptyStats=()=>({passes:0,near:0,drifts:0,spins:0,jumps:0,takedowns:0,pickups:0,boost:0,combo:1,crashes:0,peak:0});
  function truck(s=0){
    return {s,x:0,v:0,vx:0,heading:0,steer:0,roll:0,pitch:0,lift:0,ramp:0,vz:0,bank:0,
      spin:0,cool:0,hits:0,drift:0,slide:0,protection:0,boosting:false,braking:false,
      charge:100,hp:100,nitro:60,suspension:0,spring:0,wheel:0,air:0};
  }
  function create(mode='adventure',raceId=0,previous=null,lesson=0){
    const race=mode==='adventure'?series.races[raceId]:null,stage=race?.world??0;
    const g={mode,stage,lesson,level:race?.number??1,p:truck(),time:0,elapsed:0,objects:[],cars:[],
      race,biome:{a:stage,b:stage,t:0},rivals:[],place:1,medals:0,pruneAt:0,
      events:[],furthest:0,checkpoint:0,nextCell:0,nextTraffic:75,score:previous?.score||0,
      baseDistance:previous?.distance||0,stats:{...(previous?.stats||emptyStats())},local:emptyStats(),
      end:'',clear:false,respawn:0,combo:1,chain:0,slow:0,finish:race?.length??MILE,task:{},lastSpin:-100,
      nextGate:400,trafficRows:0,seed:race?.seed??Math.floor(Math.random()*100000),accumulator:0};
    if(race){
      g.randomState=g.seed;
      racers.start(g);
      g.nextTraffic=110+Math.floor(rand(g.seed)*38);
    }
    if(mode==='tutorial'){
      g.p.v=lesson===0?0:lesson===7?26:21;
      g.p.charge=lesson===3?40:100;
      g.p.nitro=lesson===8?40:60;
      g.nextTraffic=lesson===7?55:48;
    }
    populate(g);
    return g;
  }
  const distance=g=>g.baseDistance+g.furthest;
  const event=(g,kind,data={})=>g.events.push({kind,...data});
  function count(g,key,n=1){g.stats[key]+=n;g.local[key]+=n}
  function resetCombo(g){g.combo=1;g.chain=0}
  function score(g,name,points,nitro=6,combo=true){
    if(combo){
      g.combo=g.chain>0?Math.min(10,g.combo+1):1;
      g.chain=4;
      g.stats.combo=Math.max(g.stats.combo,g.combo);
      g.local.combo=Math.max(g.local.combo,g.combo);
    }
    const earned=points*g.combo;
    g.score+=earned;
    g.p.nitro=Math.min(100,g.p.nitro+nitro);
    event(g,'award',{name,earned,combo:g.combo});
    if(combo&&g.combo===10)event(g,'epic');
  }
  function spin(g){
    const p=g.p;
    if(g.end||g.respawn||p.spin||p.cool>0||p.v<SPIN_SPEED)return false;
    p.spinStart=p.s;
    p.spin=SPIN;p.hits=0;p.aerial=p.lift>.12;p.drift=0;p.slide=0;
    p.vx*=.45;p.heading*=.4;
    event(g,'spin');return true;
  }
  function object(g,type,s,x,r=1){g.objects.push({type,s,x,r})}
  function cell(g,i){
    const s=i*20, n=i+g.seed, a=profile(g,s).a, d=difficulty(g,s);
    if(g.race&&s>g.finish-48)return;
    if(g.mode==='tutorial'){
      const m=i%7;
      if(m===4&&[2,9].includes(g.lesson))object(g,'ramp',s,0,3.7);
      if(m===2&&g.lesson===3)object(g,'battery',s,0,2.2);
      if(m===5&&g.lesson===3)object(g,'station',s,0,3.5);
      if(i%3===0&&i&&g.lesson===8)object(g,'nitro',s,0,2.4);
      return;
    }
    const m=i%20;
    if(m===0&&i) object(g,'checkpoint',s,0,30);
    const focus=g.race?.focus;
    const stationSide=g.race&&rand(n-m+71)<.5?-1:1;
    if(m===18)object(g,'station',s,stationSide*(focus==='charge'?4.5:6),2.7);
    if(m===3||m===10||m===15){
      const type=m===10?'battery':'nitro';
      let x=lane[Math.floor(rand(n+14)*4)];
      if(focus==='pickups'||focus==='charge')x=rand(n+14)<.5?-2:2;
      object(g,type,s,x,1.45);
    }
    if(exit(g,s)>.9&&m===9)object(g,'ramp',s,16,3.3);
    if(exit(g,s)>.9&&m===13)object(g,'battery',s,16,2.3);
    if(m===4&&offroad(g,s)<.2)object(g,'exit',s,11,0);
    if(m<2||m>=17||[3,10,15].includes(m))return;
    if(a>0&&a<4){
      if(m===5||m===13){
        const rampX=m===5?(g.race&&i>20?Math.round(rand(n+3)*4)-2:0):(rand(n)>.5?-4:4);
        object(g,'ramp',s,rampX,2.65);
      }else if([2,8,11,16].includes(m)||d>.62&&m===6){
        let side=rand(n+4)<.5?-1:1;
        // Keep the run-up to energy pickups and charging bays open.
        if(g.race&&m===16)side=-stationSide;
        if(m===8&&(focus==='charge'||focus==='pickups'))side=rand(n+16)<.5?1:-1;
        const inside=m===2&&i>=20&&i%40===22||m===11&&d>.48&&focus!=='charge'&&focus!=='pickups';
        const x=side*(inside?.67:3.6+rand(n+30)*5);
        const type=a===2?['tree','log','mud'][i%3]:(a===3&&i%2?'tree':'rock');
        object(g,type,s,x,type==='mud'?2.7:type==='log'?2.3:type==='tree'?.58:1.15+d*.45);
      }
    }else if(m===7||m===14&&d>.35){
      // Move an existing barrier inwards on alternate sections. Both outer
      // lanes stay open and the charging bay and exit remain accessible.
      const inside=i%40===27&&(g.race||g.level>=3);
      object(g,'barrier',s,(rand(n)>.5?1:-1)*(inside?1.2:8.6),1.55);
    }
    // Sparse shoulder hazards never obstruct the entire roadway.
    if(m%3===0&&exit(g,s)<.1&&rand(n+42)<.5+d*.4)
      object(g,a===2||a===3?'tree':'rock',s,(rand(n+23)<.5?-1:1)*(width(g,s)+2.6),.95);
  }
  function traffic(g,s){
    const tutor=g.mode==='tutorial',i=Math.floor(s)+g.seed,r=rand(i);
    const type=tutor?'car':r<.17?'bus':r<.37?'truck':'car';
    const x=tutor?0:(g.race?raceLane:lane)[Math.floor(rand(i+7)*4)];
    const pace=tutor?9:10+rand(i+9)*10+(g.level-1)*1.25;
    return {s,x,target:x,pace,v:pace,type,w:type==='car'?.96:1.21,len:type==='bus'?5:type==='truck'?3.65:2.25,
      color:Math.floor(rand(i+13)*7),timer:1.4+rand(i+11)*4,brake:0,angle:0,disabled:0,passed:false,near:99};
  }
  function populate(g){
    const s=g.p.s;
    while(g.nextCell*20<s+470)cell(g,g.nextCell++);
    const tutor=g.mode==='tutorial';
    if(!tutor||g.lesson===1||g.lesson===7){
      while(g.nextTraffic<s+360){
        const at=g.nextTraffic;
        if(g.race&&at>g.finish-70)break;
        const off=offroad(g,at)>.55, lv=g.race?.traffic??g.level;
        if((!off||g.mode==='rush')&&!g.cars.some(c=>Math.abs(c.s-at)<18)){
          const c=traffic(g,at);
          g.cars.push(c);
          // Faster drivers can catch a small convoy in one spin. Both
          // outside lanes stay open when a group is generated.
          if(!tutor&&!off&&++g.trafficRows%Math.max(3,6-Math.floor(lv/3))===0){
            const x=g.race?2.38:2;
            c.target=c.x=-x;
            g.cars.push({...traffic(g,at+2),x,target:x,pace:c.pace,v:c.v});
            if(lv>=3)g.cars.push({...traffic(g,at+21),x:-x,target:-x,pace:c.pace,v:c.v});
          }else if(g.race&&g.trafficRows%(g.race.focus==='takedowns'?3:5)===2){
            c.target=c.x=0;
          }
        }
        g.nextTraffic+=tutor?138:Math.max(g.race?52:35,94-lv*6)+rand(Math.floor(at))*19;
      }
    }
    // Only trim the rolling window a few times a second. Never cull a
    // competitor just because it is out of view or recovering from a hit.
    if(g.time>=g.pruneAt){
      g.pruneAt=g.time+.2;
      const keep=g.mode==='rush'?g.furthest-90:Math.min(g.checkpoint-10,s-90);
      g.objects=g.objects.filter(o=>o.s>keep);
      g.cars=g.cars.filter(c=>c.rival||c.s>s-90&&c.s<s+530&&c.disabled<3.1);
    }
  }
  function ai(g,dt){
    const level=g.race?.traffic??g.level;
    for(const c of g.cars){
      if(c.rival)continue;
      if(c.disabled){
        c.disabled+=dt;c.x+=dt*c.fly;c.s+=dt*c.v;c.v*=Math.exp(-1.5*dt);
        c.angle+=dt*6*c.sign;continue;
      }
      let target=c.pace;
      const lead=g.cars.find(b=>b!==c&&!b.disabled&&Math.abs(b.x-c.target)<2.65&&b.s>c.s&&b.s-c.s<c.len+b.len+11+c.v*.55);
      if(lead)target=Math.min(target,Math.max(0,lead.v-3));
      if(g.p.s>c.s&&g.p.s-c.s<14+c.v*.7&&Math.abs(c.x-g.p.x)<2.7)target=Math.min(target,Math.max(0,g.p.v-4));
      const obstructs=(o,x)=>o.s>c.s&&o.s<c.s+Math.max(45,2.4*c.v)&&
        Math.abs(o.x-x)<o.r+c.w&&['barrier','tree','log','rock','ramp'].includes(o.type);
      const danger=g.objects.find(o=>obstructs(o,c.target));
      c.timer-=dt;c.brake-=dt;
      if(g.mode!=='tutorial'&&((c.timer<=0&&level>=3)||danger)){
        const dir=danger?(c.target>=danger.x?1:-1):random(g)<.5?-1:1;
        const open=x=>Math.abs(x)<=(g.race?6.4:6)&&!g.objects.some(o=>obstructs(o,x))&&
          !(Math.abs(c.s-g.p.s)<16&&Math.abs(g.p.x-x)<3)&&
          !g.cars.some(b=>b!==c&&!b.disabled&&Math.abs(b.s-c.s)<24&&(Math.abs(b.target-x)<2.7||Math.abs(b.x-x)<2.7));
        const safe=[c.target+dir*4,c.target-dir*4].find(open);
        if(safe!==undefined&&Math.abs(c.x-c.target)<.15)c.target=safe;
        else if(danger)target=Math.min(target,Math.max(0,(danger.s-c.s-c.len-6)*.55));
        if(!danger&&level>=7&&random(g)<.2+.06*(level-7)&&c.s-g.p.s>45)c.brake=1.4;
        c.timer=1.5+(11-level)*.5+random(g)*3;
      }
      if(c.brake>0)target=5;
      c.braking=target<c.v-1;
      c.v+=clamp(target-c.v,-dt*(6+level*.5),dt*(2+level*.22));
      const dx=clamp((c.target-c.x)*1.9,-1.65-level*.12,1.65+level*.12);
      c.angle=-Math.atan2(dx,Math.max(8,c.v));c.x+=dx*dt;c.s+=c.v*dt;
    }
  }
  function end(g,reason,clear=false){
    if(g.end)return;
    g.end=reason;g.clear=clear;event(g,'end');
  }
  function crash(g,reason,minor=false){
    const p=g.p;
    if(p.protection>0||g.respawn||g.end)return;
    count(g,'crashes');resetCombo(g);event(g,'impact');
    if(p.spin)p.cool=3;
    p.drift=0;p.spin=0;p.slide=0;p.boosting=false;
    if(g.mode==='rush'){end(g,reason);return}
    if(minor&&p.hp>26){
      p.hp-=26;p.v*=.48;p.vx*=-.35;p.heading=0;p.protection=.8;
      event(g,'notice',{name:'BODY DAMAGE  −26%'});return;
    }
    g.respawn=2;p.hp=0;p.v=0;g.slow=0;
    g.flip=reason==='Rollover';
  }
  function recover(g){
    const old=g.p;
    g.p=truck(g.checkpoint);
    Object.assign(g.p,{charge:old.charge,nitro:old.nitro,protection:2,v:g.mode==='tutorial'?18:0});
    g.cars=g.cars.filter(c=>c.rival||Math.abs(c.s-g.checkpoint)>30);
    if(g.race)g.place=1+g.rivals.filter(c=>c.s>g.p.s).length;
    g.lastSpin=-100;g.flip=false;event(g,'recover');
  }
  function contact(g){
    const p=g.p;
    p.ramp=0;
    for(const c of g.cars){
      if(c.disabled||c.finished)continue;
      const ds=c.s-p.s, dx=Math.abs(c.x-p.x), gap=dx-c.w-1.03;
      if(!c.passed&&Math.abs(ds)<c.len+2.75)c.near=Math.min(c.near,gap);
      const clearance=p.lift+p.ramp;
      if(Math.abs(ds)<c.len+(p.spin?3:2.66)&&gap<(p.spin?1.65:0)&&clearance<(c.type==='car'?1.53:3.17)){
        if(p.spin){
          if(c.hit)continue;
          if(c.rival)c.hit=true;
          c.disabled=.01;c.sign=c.x<p.x?-1:1;c.fly=c.sign*(9+Math.abs(p.v)*.18);
          c.v=Math.max(10,c.v);p.hits++;count(g,'takedowns');
          const name=['','TAKEDOWN','DOUBLE TAKEDOWN','TRIPLE TAKEDOWN'][p.hits]||p.hits+'× TAKEDOWN';
          score(g,name,[0,1000,2500,5000][p.hits]||5000,18);
          event(g,'take',{x:c.x,s:c.s});g.slow=.31;
          continue;
        }
        if(p.protection<=0){
          // A racer diving into the truck from behind must yield. Side
          // contact costs momentum, while a hard rear-end hit still wrecks.
          if(c.rival&&(ds<0||Math.abs(p.v-c.v)<9)){
            c.v=Math.min(c.v,p.v*.94);c.v=Math.max(0,c.v);
            c.x+=clamp(2.04-dx,0,.3)*(c.x<p.x?-1:1);
            c.think=0;continue;
          }
          c.passed=true;
          const minor=Math.abs(p.v-c.v)<10||gap>-.32;
          crash(g,'Traffic collision',minor);
          if(minor&&!g.respawn)c.v+=3;
          return;
        }
      }
      if(!c.passed&&ds< -c.len-2.75){
        c.passed=true;
        if(p.v>c.v&&p.protection<=0){
          // A line between lanes shouldn't refill a held boost indefinitely.
          // Energy pickups, tricks and takedowns still pay in full.
          const boosting=p.boosting&&g.mode!=='tutorial';
          count(g,'passes');score(g,'OVERTAKE',150,boosting?1:5,false);
          if(c.near>=0&&c.near<1.3){count(g,'near');score(g,'NEAR MISS',100,boosting?2:7)}
        }
      }
    }
    const [left,right]=limits(g,p.s);
    if(p.x<left+1||p.x>right-1){
      p.x=clamp(p.x,left+1,right-1);
      const minor=Math.abs(p.vx)<5||Math.abs(p.v)<12;
      p.vx*=-.4;p.heading=0;crash(g,'Guardrail collision',minor);
      if(g.end||g.respawn)return;
    }
    for(const o of g.objects){
      if(o.used||Math.abs(o.s-p.s)>13||Math.abs(o.x-p.x)>o.r+.9)continue;
      const ds=o.s-p.s;
      if(o.type==='ramp'){
        if(Math.abs(o.x-p.x)<o.r+.2&&ds<=9&&ds>-.7&&p.lift===0){
          p.ramp=1.35*clamp(1-ds/9,0,1);
          if(ds<=0&&p.v>0){
            p.vz=p.v>12?5+p.v*.105:p.v*.15;
            p.lift=p.ramp;p.ramp=0;p.air=0;p.pitch=.16;p.jumpSpeed=p.v;
            event(g,'jump');o.used=true;
          }
        }
        continue;
      }
      const obstacleHeight=o.type==='tree'?9:o.type==='rock'?.47+o.r*1.24:1.45;
      if(Math.abs(ds)>3.1||p.lift+p.ramp>obstacleHeight)continue;
      if(['battery','nitro','station'].includes(o.type)){
        o.used=true;
        const station=o.type==='station',blue=o.type==='nitro';
        if(blue){p.nitro=Math.min(100,p.nitro+36);g.task.blue=true}
        else {p.charge=Math.min(100,p.charge+(station?50:20));g.task[station?'station':'battery']=true}
        if(!station)count(g,'pickups');
        event(g,'notice',{name:station?'CHARGING STATION':blue?'NITRO PICKUP':'BATTERY PICKUP'});
      }else if(['barrier','tree','rock','log'].includes(o.type)){
        crash(g,o.type[0].toUpperCase()+o.type.slice(1)+' collision',p.v<13&&p.v>-13);return;
      }
    }
  }
  function surface(g,s,x){
    const a=profile(g,s).a;
    if(g.objects.some(o=>o.type==='mud'&&Math.abs(o.s-s)<5&&Math.abs(o.x-x)<o.r))return 'Mud';
    if(a===3)return 'Snow';
    if(Math.abs(x)>width(g,s))return 'Gravel';
    return offroad(g,s)>.5?(a===1?'Sand':'Dirt'):'Asphalt';
  }
  function integrate(g,k,dt){
    const p=g.p,level=g.mode==='rush'?g.level:g.stage+1;
    const steering=Number(!!k.right)-Number(!!k.left);
    const airborne=p.lift>0, speed=Math.abs(p.v);
    p.surface=surface(g,p.s,p.x);
    const soft=p.surface!=='Asphalt',mud=p.surface==='Mud',ice=p.surface==='Snow';
    const grip=(ice?.51:mud?.46:soft?.75:1)*(level>=8?.85:1);
    const drifting=!p.spin&&!airborne&&p.v>8&&k.down&&steering;
    const throttle=k.up||g.mode==='tutorial'&&g.lesson>=4&&p.v<16&&!k.down&&!k.brake;
    p.boosting=!!k.boost&&p.nitro>0&&p.v>=0&&!k.down&&!k.brake;
    if(p.boosting){
      p.nitro=Math.max(0,p.nitro-dt*17);count(g,'boost',dt);
      if(g.mode==='tutorial')g.task.boost=true;
    }
    p.braking=!!(k.down||k.brake);
    let force=0;
    const top=mud?24:soft?51:62;
    if(k.brake)force=-Math.sign(p.v)*17*grip;
    else if(drifting)force=-3;
    else if(k.down)force=p.v>.35?-19*Math.sqrt(grip):-6.8;
    else if(throttle||p.boosting)force=(p.v<0?17:10.6)*(soft?.88:1)+(p.boosting?11:0);
    const rise=(height(g,p.s+1.7,p.x)-height(g,p.s-1.7,p.x))/3.4;
    let acc=force-Math.sign(p.v)*(1.05+speed*speed*.00205+(soft?.65:0)+(mud?4:0))-rise*8.2;
    if(airborne)acc*=.12;
    p.v=clamp(p.v+acc*dt,-11,p.boosting?83:Math.max(top,p.v-9*dt));
    if((k.brake||!throttle&&!k.down&&!p.boosting)&&Math.abs(p.v)<.25)p.v=0;
    if(k.down&&speed>2&&!drifting&&p.v>0)p.charge=Math.min(100,p.charge+dt*.58);
    const cost=.045+speed*(soft?.020:.013)+Math.max(0,force)*.019+(p.boosting?1.55:0);
    if(g.mode!=='tutorial')p.charge=Math.max(0,p.charge-cost*dt);
    if(p.charge<=0){end(g,'Battery depleted');return}
    // Keep steering and tyre response quick on pavement. Slips and airtime
    // still retain momentum, but releasing a normal turn centres the wheels.
    const slip=drifting||k.brake;
    p.steer=mix(p.steer,steering,1-Math.exp(-dt*(airborne||slip?11:25)));
    const desired=p.steer*(slip?.53:clamp(11/(speed+6),.21,.5));
    p.heading=mix(p.heading,desired,1-Math.exp(-dt*(airborne?1.4:slip?8:17)*Math.sqrt(grip)));
    const curve=(tangent(g,p.s+3)-tangent(g,p.s-3))/6;
    const target=Math.sin(p.heading)*p.v;
    const lateralLimit=(slip||airborne?30:48)*grip;
    p.vx+=clamp((target-p.vx)*(slip?3.6:16)*grip,-lateralLimit,lateralLimit)*dt*(airborne?.09:1);
    p.vx-=curve*speed*speed*dt*(1-grip)*.52;
    p.x+=p.vx*dt;
    const rearLimit=Math.max(-25,Math.min(p.s,g.furthest-72));
    if(p.s<=rearLimit&&p.v<0)p.v=0;
    p.s=Math.max(rearLimit,p.s+p.v*Math.cos(p.heading)*dt);
    p.wheel+=p.v*dt/.46;
    const lateral=(p.vx-target)*.014;
    p.roll=mix(p.roll,clamp(lateral-p.steer*.05,-.16,.16),dt*7);
    const slope=(height(g,p.s,p.x+1)-height(g,p.s,p.x-1))*.5;
    const roadKick=clamp((rise-(p.lastRise??rise))*speed,-.35,.35);
    p.lastRise=rise;
    p.spring+=(-105*p.suspension-12*p.spring)*dt-roadKick*.42;
    p.suspension=clamp(p.suspension+p.spring*dt,-.17,.18);
    if(airborne){
      p.air+=dt;p.vz-=16*dt;p.lift+=p.vz*dt;
      p.bank+=p.steer*dt*1.42;
      p.pitch=mix(p.pitch,clamp(p.vz*.033,-.34,.33),dt*6);
      if(p.spin)p.aerial=true;
      if(p.lift<=0){
        p.lift=0;p.spring=-2;p.vz=0;
        if(Math.abs(p.bank)>1.13){crash(g,'Rollover');return}
        event(g,'land');
        if(p.jumpSpeed<=12){p.bank=0;return}
        count(g,'jumps');
        if(Math.abs(p.bank)<.49&&Math.abs(p.heading)<.26)score(g,'PERFECT LANDING',500,12);
        else {resetCombo(g);event(g,'notice',{name:'ROUGH LANDING'})}
        p.bank=0;
      }
    }else{
      p.pitch=mix(p.pitch,Math.atan(rise)+clamp(acc*.003,-.055,.05),dt*9);
      p.bank=mix(p.bank,Math.atan(slope),dt*8);
      if(speed>44&&Math.abs(slope)>.25&&Math.abs(p.vx)>8&&Math.abs(p.x)>width(g,p.s)+1){
        crash(g,'Rollover');return;
      }
    }
    if(drifting){
      if(!p.drift){p.driftDir=steering;p.driftStart=p.s}
      p.drift+=dt;p.slide=mix(p.slide,steering*.38,dt*6);
    }else{
      if(p.drift>.32&&p.s-p.driftStart>4){
        const perfect=p.drift>.85;
        count(g,'drifts');score(g,perfect?'PERFECT DRIFT':'DRIFT',perfect?500:250,perfect?14:9);
        g.task[p.driftDir<0?'leftDrift':'rightDrift']=true;
      }else if(p.drift>.15)resetCombo(g);
      p.drift=0;p.slide=mix(p.slide,0,dt*6);
    }
  }
  function progress(g){
    const p=g.p;
    if(g.race)g.local.peak=Math.max(g.local.peak,p.v*2.23694);
    if(p.s>g.furthest){
      g.score+=Math.floor(p.s)-Math.floor(g.furthest);g.furthest=p.s;
    }
    if(g.mode==='tutorial'){
      g.task.fast ||= p.v>9;
      g.task.steer ||= Math.abs(p.steer)>.28&&Math.abs(p.v)>2;
      g.task.brake ||= g.task.fast&&p.braking;
      const t=g.task,a=g.stats;
      if([t.fast&&t.steer&&t.brake,a.passes>0,a.jumps>0,t.battery&&t.station,
        t.leftDrift,t.rightDrift,a.spins>0,a.takedowns>0,t.boost&&t.blue,a.combo>=2][g.lesson])
        end(g,'Exercise complete',true);
      return;
    }
    if(p.s>=g.nextGate){
      g.checkpoint=g.nextGate;g.nextGate+=400;
      if(g.mode==='adventure')event(g,'notice',{name:'CHECKPOINT'});
    }
    if(g.mode==='rush'){
      const level=Math.min(10,Math.floor(g.furthest/MILE)+1);
      if(level>g.level){
        g.level=level;g.score+=level*500;event(g,'level',{name:'LEVEL '+level+' · '+levels[level-1]});
      }
    }else if(p.s>=g.finish){
      const r=g.race;
      if(g.place>r.cutoff){end(g,r.cutoff===1?'Win required':'Outside the top '+r.cutoff);return}
      g.medals=r.goals.reduce((mask,goal,i)=>goal.met(g)?mask|(1<<i):mask,0);
      if(!(g.medals&1)){end(g,'Goal missed');return}
      g.score+=(r.world+1)*1000+series.stars(g.medals)*500;
      end(g,r.number===10?'World complete':'Race complete',true);
    }
  }
  function step(g,k,dt){
    if(g.end)return;
    g.elapsed+=dt;
    if(g.respawn>0){
      if(g.race){g.time+=dt;racers.step(g,dt)}
      g.respawn=Math.max(0,g.respawn-dt);
      if(g.respawn<1e-8){g.respawn=0;recover(g)}
      return;
    }
    const p=g.p;
    g.slow=Math.max(0,g.slow-dt);
    dt*=g.slow>0?.35:1;
    g.time+=dt;
    p.protection=Math.max(0,p.protection-dt);
    p.cool=Math.max(0,p.cool-dt);
    g.chain=Math.max(0,g.chain-dt);
    if(!g.chain)resetCombo(g);
    if(p.spin>0){
      p.spin=Math.max(0,p.spin-dt);
      if(!p.spin){
        p.cool=3;count(g,'spins');
        // Keep the control responsive without farming points on the same spot.
        if(p.s>p.spinStart+1&&p.s-g.lastSpin>=12){
          g.lastSpin=p.s;
          score(g,p.aerial?'AIR 360':'360 SPIN',p.aerial?1000:750,14);
        }
      }
    }
    integrate(g,k,dt);
    if(g.end||g.respawn)return;
    populate(g);
    if(g.race)racers.step(g,dt);
    ai(g,dt);contact(g);
    if(!g.end&&!g.respawn)progress(g);
  }
  // Draw the instant between consecutive physics ticks. Reuse the same
  // render objects for the life of each vehicle so both views retain caches.
  function presentation(g){
    const view=Object.create(g),before={},vehicles=new WeakMap();
    const fields=['s','x','v','wheel','pitch','roll','bank','suspension','lift','ramp','heading','slide','steer'];
    let player=null;
    view.cars=[];
    function capture(){
      const p=g.p;
      if(player!==p){player=p;view.p=Object.create(p)}
      for(const key of fields)before[key]=p[key];
      before.spin=p.spin;
      for(const c of g.cars){
        let frame=vehicles.get(c);
        if(!frame){frame={pose:Object.create(c)};vehicles.set(c,frame)}
        frame.x=c.x;frame.s=c.s;frame.angle=c.angle;
      }
    }
    function read(){
      if(player!==g.p||Math.abs(before.s-g.p.s)>2)capture();
      const f=clamp(g.accumulator/DT,0,1);
      for(const key of fields)view.p[key]=mix(before[key],g.p[key],f);
      view.p.spin=before.spin&&g.p.spin?mix(before.spin,g.p.spin,f):g.p.spin;
      view.cars.length=g.cars.length;
      for(let i=0;i<g.cars.length;i++){
        const c=g.cars[i],frame=vehicles.get(c);
        if(!frame){view.cars[i]=c;continue}
        const out=frame.pose;
        out.x=mix(frame.x,c.x,f);out.s=mix(frame.s,c.s,f);
        out.angle=mix(frame.angle,c.angle,f);
        view.cars[i]=out;
      }
      return view;
    }
    capture();
    return {capture,read};
  }
  function advance(g,keys,seconds,display){
    g.accumulator+=Math.min(.25,seconds);
    while(g.accumulator+1e-10>=DT){
      if(display&&g.accumulator+1e-10<2*DT)display.capture();
      step(g,keys,DT);g.accumulator-=DT;
    }
  }
  return {MILE,SPIN,series,levels,lessons,create,advance,presentation,spin,SPIN_SPEED,clamp,mix,rand,profile,
    center,height,tangent,width,offroad,exit,limits,distance,surface};
})();
if(typeof module!=='undefined')module.exports=Road;
