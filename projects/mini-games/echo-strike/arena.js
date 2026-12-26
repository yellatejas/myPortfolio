// Coordinates are in arena tiles. Simulation and renderer share the same ray
// queries, including when testing whether a flag can be reached around cover.
const Arena=(()=>{
  const Gear=typeof module!=='undefined'?require('./arsenal.js'):Arsenal;
  const W=27,H=19,TAU=Math.PI*2,EYE=.55,BODY=.75;
  const MAG=Gear.catalog[0].mag,RELOAD=Gear.catalog[0].reload;
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const angle=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x);
  const wrap=a=>a-Math.floor((a+Math.PI)/TAU)*TAU;
  const maps=['Skyport','Red Mesa','Nightfall'];
  const modes=[
    {name:'Team Deathmatch',players:'4v4',rule:'First team to 30 eliminations',limit:30,time:240,icon:'team'},
    {name:'Capture the Flag',players:'4v4',rule:'Bring 3 enemy flags home',limit:3,time:300,icon:'flag'},
    {name:'Free for All',players:'8 players',rule:'First to 15 eliminations',limit:15,time:240,icon:'skull'}
  ];
  const difficulty=['Recruit','Regular','Veteran','Elite'];
  const missions=[
    {name:'First contact',map:0,mode:0,key:'kills',amount:6,seconds:105,tier:0,xp:250,icon:'target',
      goal:'Get 6 eliminations',brief:'Eliminate six opponents yourself before time runs out. Your squad will cover you.'},
    {name:'Courier run',map:1,mode:0,key:'relay',amount:3,seconds:95,tier:1,xp:350,icon:'bolt',
      goal:'Activate 3 relays in order',brief:'Reach each gold beacon in sequence. Cross the refinery, then double back to the final relay.'},
    {name:'No backup',map:2,mode:2,key:'streak',amount:3,seconds:135,tier:1,xp:400,icon:'skull',
      goal:'Get 3 eliminations in one life',brief:'Everyone is hostile. Take out three opponents without being eliminated. A respawn clears your streak.'},
    {name:'Flag runner',map:0,mode:1,key:'captures',amount:1,seconds:150,tier:1,xp:500,icon:'flag',
      goal:'Personally capture a flag',brief:'Steal the orange flag and carry it to the blue base. Your own flag must be home. Only your capture counts.'},
    {name:'Hardpoint',map:1,mode:0,key:'hold',amount:24,seconds:125,tier:2,xp:600,icon:'target',
      goal:'Hold the central zone for 24s',brief:'Stand inside the gold circle. Clear nearby enemies to earn time. Your progress survives respawns.'},
    {name:'Blackout',map:2,mode:2,key:'cores',amount:4,seconds:130,tier:3,xp:800,icon:'bolt',
      goal:'Collect 3 cores and extract',brief:'Recover the three gold power cores in any order. Escape through the marked extraction point while seven hunters pursue you.'}
  ];
  // Rectangles are mirrored across both bases. Codes are material IDs.
  const walls=[
    [[4,3,3,2,1],[4,7,2,1,2],[5,11,2,3,3],[3,15,3,1,1],[8,5,1,3,3],
     [9,10,2,2,2],[9,14,2,2,1],[11,2,2,2,2],[12,6,3,1,1],[12,12,3,1,1]],
    [[3,3,2,2,2],[5,6,3,1,3],[5,10,1,4,1],[7,15,3,1,2],[8,2,2,1,1],
     [9,8,2,1,2],[9,11,1,2,3],[11,4,1,3,1],[12,14,1,2,2],[13,7,1,1,3]],
    [[3,5,2,2,1],[3,12,2,2,1],[6,2,2,2,3],[6,8,1,3,2],[7,14,3,2,3],
     [9,5,3,1,1],[9,10,2,2,1],[12,2,1,2,2],[12,7,1,2,3],[12,13,1,1,1]]
  ];
  function layout(id){
    const grid=new Uint8Array(W*H);
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){
      if(!x||!y||x===W-1||y===H-1)grid[y*W+x]=4;
    }
    for(const [x,y,w,h,t] of walls[id]){
      for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++){
        grid[j*W+i]=grid[(H-1-j)*W+W-1-i]=t;
      }
    }
    return grid;
  }
  const open=(g,x,y)=>x>=0&&y>=0&&x<W&&y<H&&!g.grid[Math.floor(y)*W+Math.floor(x)];
  function cast(g,x,y,dx,dy,hit){
    let i=Math.floor(x),j=Math.floor(y),side=0,d=0;
    const sx=dx<0?-1:1,sy=dy<0?-1:1,ax=1/Math.max(1e-10,Math.abs(dx)),ay=1/Math.max(1e-10,Math.abs(dy));
    let tx=(dx<0?x-i:i+1-x)*ax,ty=(dy<0?y-j:j+1-y)*ay;
    for(let k=0;k<W+H;k++){
      if(tx<ty){d=tx;tx+=ax;i+=sx;side=0}
      else{d=ty;ty+=ay;j+=sy;side=1}
      const tile=g.grid[j*W+i];
      if(tile){
        if(hit){
          const at=side?x+dx*d:y+dy*d;
          hit.tile=tile;hit.side=side;hit.i=i;hit.j=j;
          hit.u=at-Math.floor(at);
          if(side?dy>0:dx<0)hit.u=1-hit.u;
        }
        return d;
      }
    }
    return 70;
  }
  const clear=(g,a,b)=>cast(g,a.x,a.y,b.x-a.x,b.y-a.y)>.99999;
  // A small pool of destination distance fields is shared by the squad.
  // A bot can route to any reachable tile without a path search each frame.
  function field(g,end){
    let cost=g.routes.get(end);
    if(cost)return cost;
    cost=new Int16Array(W*H);cost.fill(9999);cost[end]=0;
    let first=0,last=1;g.queue[0]=end;
    while(first<last){
      const v=g.queue[first++];
      for(const off of [-1,1,W,-W]){
        const next=v+off;
        if(!g.grid[next]&&cost[next]===9999){cost[next]=cost[v]+1;g.queue[last++]=next}
      }
    }
    if(g.routes.size>=48)g.routes.delete(g.routes.keys().next().value);
    g.routes.set(end,cost);
    return cost;
  }
  function path(g,a,b){
    const v=Math.floor(a.x)+Math.floor(a.y)*W,goal=Math.floor(b.x)+Math.floor(b.y)*W;
    if(v===goal)return b;
    const cost=field(g,goal);
    let best=v;
    for(const off of [1,-1,W,-W,W+1,W-1,1-W,-W-1]){
      const n=v+off;
      if(cost[n]>=cost[best])continue;
      if(off!==W&&off!==-W&&Math.abs(off)>1){
        const y=off>0?W:-W;
        if(g.grid[v+y]||g.grid[n-y])continue;
      }
      best=n;
    }
    return {x:best%W+.5,y:Math.floor(best/W)+.5};
  }
  const names=['You','Vega','Atlas','Juno','Blaze','Rook','Hex','Nova'];
  const starts=[[2.5,9.5],[2.5,6.5],[2.5,12.5],[3.5,8.5]];
  const solo=[[2.5,9.5],[2.5,2.5],[2.5,16.5],[13.5,2.5],[24.5,9.5],[24.5,2.5],[24.5,16.5],[13.5,16.5]];
  const point=(x,y)=>({x,y});
  const flag=team=>({team,x:team?W-2.5:2.5,y:9.5,carrier:-1,drop:0});
  const home=f=>f.carrier<0&&f.drop<=0;
  const alive=a=>a.hp>0;
  const hostile=(g,a,b)=>a!==b&&(g.mode===2||a.team!==b.team);
  function resetActor(g,a,initial){
    const right=a.team===1;
    let [x,y]=starts[a.id%4];
    if(right){x=W-x;y=H-y}
    if(g.mode===2){
      let best=-1;
      for(const s of solo){
        let min=100;
        for(const other of g.actors)if(alive(other)&&other!==a)min=Math.min(min,distance(point(...s),other));
        if(min>best){best=min;x=s[0];y=s[1]}
      }
      if(initial)[x,y]=solo[a.id];
    }else if(!initial){
      const [u,v]=starts[(a.id+a.deaths)%4];x=right?W-u:u;y=right?H-v:v;
    }
    Object.assign(a,{x,y,yaw:Math.atan2(9.5-y,W/2-x),pitch:0,hp:100,ammo:MAG,
      cool:0,reload:0,shield:initial?0:1.65,died:0,flash:0,streak:0,hit:0,
      walk:0,dash:0,target:null,think:a.id*.02,nextShot:.3,strafe:1,change:0,waypoint:0,
      spotted:0,travel:0,lastDamage:-10,destination:null,focus:false,zoom:0,carrier:false});
    if(!a.id){
      const item=g.loadout[0];
      Object.assign(a,{item,slot:0,ammo:item.mag,reserve:item.mag*3,swap:0,swing:0});
    }
  }
  function create({mode=0,map=0,tier=1,mission=-1,seed=Date.now(),loadout=Gear.starters}={}){
    const task=missions[mission];
    if(task){mode=task.mode;map=task.map;tier=task.tier}
    let rng=seed>>>0;
    const weapons=Gear.starters.map((id,slot)=>{
      const item=Gear.catalog[loadout[slot]];
      return item?.slot===slot?item:Gear.catalog[id];
    });
    const g={mode,map,tier,task,mission,loadout:weapons,earned:0,grid:layout(map),routes:new Map(),queue:new Int16Array(W*H),
      random:()=>((rng=(Math.imul(1664525,rng)+1013904223)>>>0)/4294967296),
      time:0,left:task?task.seconds:modes[mode].time,actors:[],scores:[0,0],flags:[flag(0),flag(1)],
      events:[],winner:null,over:false,result:'',count:0,contested:false,shake:0,flash:0,
      kits:[[7.5,9.5],[19.5,9.5],[13.5,4.5],[13.5,14.5]].map(s=>({...point(...s),timer:0})),
      markers:[],trails:[],lastShot:-1,dashTime:0,hitDir:0,accumulator:0};
    for(let id=0;id<8;id++){
      const actor={id,name:names[id],team:mode===2?id:id<4?0:1,kills:0,deaths:0,captures:0,
        returns:0,shots:0,hits:0,headshots:0,best:0,patrol:null};
      resetActor(g,actor,true);g.actors.push(actor);
    }
    g.player=g.actors[0];
    if(task?.key==='relay')g.markers=[point(8.5,4.5),point(22.5,13.5),point(3.5,14.5)];
    if(task?.key==='cores')g.markers=[point(8.5,4.5),point(22.5,9.5),point(13.5,15.5),point(2.5,9.5)];
    if(task?.key==='hold')g.markers=[point(13.5,9.5)];
    return g;
  }
  function markers(g){
    if(g.task?.key==='cores')return g.count<3?g.markers.slice(0,3).filter(p=>!p.taken):[g.markers[3]];
    if(g.task?.key==='relay')return g.markers.slice(g.count,g.count+1);
    return g.markers;
  }
  function event(g,type,params={}){g.events.push({type,...params})}
  function end(g,winner,result){
    if(g.over)return;
    g.over=true;g.winner=winner;g.result=result;event(g,'end');
  }
  function scoreboard(g){
    return g.actors.slice().sort((a,b)=>b.captures-a.captures||b.kills-a.kills||a.deaths-b.deaths||a.id-b.id);
  }
  function finish(g){
    if(g.task){end(g,g.count>=g.task.amount?0:1,g.count>=g.task.amount?'Mission complete':'Time expired');return}
    let winner;
    if(g.mode===2){
      const [a,b]=scoreboard(g);winner=a.kills===b.kills?-1:a.id;
    }else winner=g.scores[0]===g.scores[1]?-1:g.scores[0]>g.scores[1]?0:1;
    end(g,winner,winner===-1?'Draw':winner===0?'Victory':'Defeat');
  }
  function canStand(g,x,y){
    const r=.168;
    return open(g,x-r,y-r)&&open(g,x+r,y-r)&&open(g,x-r,y+r)&&open(g,x+r,y+r);
  }
  function move(g,a,vx,vy,dt){
    const beforeX=a.x,beforeY=a.y;
    if(canStand(g,a.x+vx*dt,a.y))a.x+=vx*dt;
    if(canStand(g,a.x,a.y+vy*dt))a.y+=vy*dt;
    const moved=Math.hypot(a.x-beforeX,a.y-beforeY);
    a.walk+=moved*6.7;a.travel=moved/dt;
  }
  function hurt(g,victim,source,damage,head){
    if(victim.shield>0||!alive(victim)||g.over)return;
    source.hits++;victim.hp=Math.max(0,victim.hp-damage);victim.hit=.15;victim.lastDamage=g.time;
    if(source.id===0){g.flash=.13;event(g,'hit',{head})}
    if(!victim.id){g.hitDir=wrap(angle(victim,source)-victim.yaw);g.shake=.47;event(g,'hurt')}
    if(victim.hp)return;
    victim.deaths++;victim.died=2.5;victim.streak=0;victim.reload=0;
    source.kills++;source.streak++;source.best=Math.max(source.streak,source.best);
    if(head)source.headshots++;
    if(g.mode===0)g.scores[source.team]++;
    if(victim.carrier){
      const f=g.flags[1-victim.team];f.x=victim.x;f.y=victim.y;f.carrier=-1;f.drop=16;
      victim.carrier=false;event(g,'flag',{label:f.team?'Enemy flag dropped':'Your flag dropped'});
    }
    event(g,'elimination',{by:source.id,who:victim.id,head,slot:source.slot||0,weaponId:source.item?.id});
    if(!g.task&&(g.mode===0&&g.scores[source.team]>=modes[0].limit||g.mode===2&&source.kills>=modes[2].limit))finish(g);
  }
  function reload(a){
    if(!alive(a)||a.reload>0||a.ammo>=(a.item?.mag??MAG))return false;
    if(!a.id&&(a.slot!==0||!a.reserve))return false;
    a.reload=a.item?.reload??RELOAD;
    return true;
  }
  function changeWeapon(g,slot){
    const p=g.player;
    if(!Number.isInteger(slot)||!g.loadout[slot]||p.slot===slot||!alive(p))return;
    // The primary magazine and reserve stay intact while another slot is active.
    p.slot=slot;p.item=g.loadout[slot];p.swap=.14;p.reload=p.swing=p.flash=p.zoom=0;
    p.focus=false;p.cool=Math.max(p.cool,p.swap);
    event(g,'switch',{slot});
  }
  function slash(g,a){
    a.shield=0;a.shots++;a.swing=.29;a.cool+=a.item.interval;
    event(g,'slash');
    let nearest=null,range=a.item.reach;
    for(const b of g.actors){
      if(!alive(b)||!hostile(g,a,b)||b.shield>0)continue;
      const d=distance(a,b);
      if(d>range||Math.abs(wrap(angle(a,b)-a.yaw))>.83||!clear(g,a,b))continue;
      nearest=b;range=d;
    }
    if(nearest)hurt(g,nearest,a,a.item.damage,false);
  }
  function shoot(g,a,yaw,slope){
    if(a.reload>0||a.cool>0||!alive(a)||g.over)return;
    const player=a.id===0;
    const unlimited=player&&a.slot===1;
    if(!unlimited&&!a.ammo){reload(a);return}
    a.shield=0;a.shots++;a.flash=.085;a.spotted=1.15;
    if(!unlimited)a.ammo--;
    a.cool=player?a.cool+a.item.interval:.165;
    if(player){g.lastShot=g.time;event(g,'shot')}
    const dx=Math.cos(yaw),dy=Math.sin(yaw);
    let range=cast(g,a.x,a.y,dx,dy),hit=null,head=false;
    for(const b of g.actors){
      if(!alive(b)||!hostile(g,a,b)||b.shield>0)continue;
      const x=b.x-a.x,y=b.y-a.y,along=x*dx+y*dy,side=Math.abs(x*dy-y*dx);
      const z=EYE+slope*along;
      if(along<=0||along>=range||side>.19||z<0||z>BODY)continue;
      if(z>.61&&side>.121)continue;
      hit=b;head=z>.61;range=along;
    }
    if(g.trails.length<28)g.trails.push({x:a.x,y:a.y,toX:a.x+dx*range,toY:a.y+dy*range,z:EYE+slope*range,life:.09,id:a.id,team:a.team,wall:!hit});
    if(hit)hurt(g,hit,a,player?(head?a.item.head:a.item.damage):g.mode===1?9:(head?21:14),head);
    if(!unlimited&&!a.ammo&&reload(a)&&player)event(g,'reload');
  }
  function flags(g,dt){
    for(const f of g.flags){
      if(f.carrier>=0){
        const c=g.actors[f.carrier];f.x=c.x;f.y=c.y;
        const base=g.flags[c.team];
        if(home(base)&&distance(c,base)<.81){
          c.carrier=false;c.waypoint=0;c.captures++;g.scores[c.team]++;Object.assign(f,flag(f.team));
          event(g,'capture',{team:c.team,by:c.id});
          if(!g.task&&g.scores[c.team]>=modes[1].limit){finish(g);return}
        }
        continue;
      }
      if(f.drop>0&&(f.drop-=dt)<=0){Object.assign(f,flag(f.team));event(g,'flag',{label:'Flag returned'})}
      for(const a of g.actors){
        if(!alive(a)||distance(a,f)>.7||!clear(g,a,f))continue;
        if(a.team===f.team){
          if(f.drop>0){
            a.returns++;Object.assign(f,flag(f.team));event(g,'flag',{label:f.team?'Enemy flag returned':'Your flag returned'});break;
          }
        }else{
          f.carrier=a.id;f.drop=0;a.carrier=true;a.shield=0;f.x=a.x;f.y=a.y;
          a.hp=Math.min(100,a.hp+40);a.dash=0;
          event(g,'flag',{label:!a.id?'Flag taken · Return to blue base':a.team===0?'Enemy flag taken':'Your flag was taken'});break;
        }
      }
    }
  }
  function missionProgress(g,dt){
    const p=g.player,task=g.task,k=task.key;
    if(k==='kills'||k==='streak'||k==='captures')g.count=p[k];
    if(!alive(p))return;
    if(k==='hold'){
      const center=g.markers[0];
      g.contested=g.actors.some(b=>alive(b)&&b.team!==0&&distance(b,center)<=1.6);
      if(distance(p,center)<=1.6&&!g.contested)g.count+=dt;
    }else if(k==='relay'||k==='cores'){
      for(const m of markers(g)){
        if(distance(m,p)<.72&&clear(g,p,m)){
          g.count++;m.taken=true;
          event(g,'objective',{label:k==='relay'?'Relay online':g.count===3?'Cores secured · Extract now':'Core recovered'});break;
        }
      }
    }
    if(g.count>=task.amount){g.count=task.amount;finish(g)}
  }
  function goalFor(g,a){
    const role=a.id%4;
    if(g.mode===1){
      const own=g.flags[a.team],foe=g.flags[1-a.team],base=flag(a.team);
      if(a.carrier)return base;
      if(!home(own)&&(role===2||role===3||foe.carrier>=0))return own;
      if(foe.carrier>=0){
        if(role===3)return base;
        const friend=g.actors[foe.carrier];
        return distance(friend,base)>3?friend:base;
      }
      if(role===3&&home(own)){
        return point(a.team?W-4.5:4.5,g.time%12<6?8.5:10.5);
      }
      if(g.task?.key==='captures'&&a.team===0&&home(foe))return point(20.5,9.5);
      // Runners approach the base along opposite outer lanes. The assault
      // bot contests the middle, while the fourth slot guards the flag.
      if(home(foe)&&(role===1||role===2)&&a.waypoint<2){
        const side=(role===1)!==!!a.team?1.5:H-1.5;
        const via=point(a.waypoint?foe.x:base.x,side);
        if(distance(a,via)<.64)a.waypoint++;
        else return via;
      }
      return foe;
    }
    if(g.task?.key==='hold'&&(role===1||role===2))return g.markers[0];
    if(g.task?.key==='cores'&&a.id%2===0&&alive(g.player))return g.player;
    if(!a.patrol||distance(a,a.patrol)<.8||g.time>a.until){
      let foe=null;
      for(let i=0;i<12;i++){
        const candidate=g.actors[Math.floor(g.random()*8)];
        if(hostile(g,a,candidate)&&alive(candidate)){foe=candidate;break}
      }
      if(foe&&g.random()>.23)a.patrol=point(foe.x,foe.y);
      else{
        a.patrol=point(a.x,a.y);
        for(let attempt=0;attempt<32;attempt++){
          const x=1.5+Math.floor(g.random()*(W-2)),y=1.5+Math.floor(g.random()*(H-2));
          if(open(g,x,y)){a.patrol=point(x,y);break}
        }
      }
      a.until=g.time+3+g.random()*3;
    }
    return a.patrol;
  }
  function think(g,a,skill){
    let target=null,priority=-100;
    for(const b of g.actors){
      if(!alive(b)||!hostile(g,a,b)||b.shield>0)continue;
      const d=distance(a,b);
      if(d>13+skill*2.7)continue;
      const turn=Math.abs(wrap(angle(a,b)-a.yaw));
      if(turn>1.62&&d>3.3&&g.time-a.lastDamage>1.1&&b.spotted<=0)continue;
      const score=(b.carrier?15:0)+(b===a.target?2:0)-d-turn*.75;
      if(score>priority&&clear(g,a,b)){target=b;priority=score}
    }
    if(target!==a.target)a.nextShot=.53-.087*skill+g.random()*.22;
    a.target=target;
    if(g.time>a.change){a.strafe=g.random()<.5?-1:1;a.change=g.time+.55+g.random()*1.3}
    let goal=goalFor(g,a);
    if(a.hp<38&&!a.carrier){
      for(const kit of g.kits)if(kit.timer<=0&&distance(a,kit)<4)goal=kit;
    }
    a.destination=path(g,a,goal);
    a.think=.14+g.random()*.095;
  }
  function bot(g,a,dt){
    const skill=g.mode!==2&&a.team===0?1:g.tier;
    a.think-=dt;a.nextShot-=dt;
    if(a.think<=0)think(g,a,skill);
    const t=a.target,see=t&&alive(t)&&clear(g,a,t);
    const dest=a.destination;
    if(!dest)return;
    const direction=angle(a,see?t:dest);
    a.yaw=wrap(a.yaw+clamp(wrap(direction-a.yaw),-dt*(3.4+skill),dt*(3.4+skill)));
    let vx=dest.x-a.x,vy=dest.y-a.y;
    const len=Math.hypot(vx,vy);
    if(len>.075){vx/=len;vy/=len}else{vx=0;vy=0}
    const objective=g.mode===1||g.task?.key==='hold'&&a.id%4<3;
    if(see){
      const range=distance(a,t);
      if(!objective&&range<8){
        const forward=clamp((range-4.5)*.44,-.67,.82),strafe=a.strafe*(.38+.12*skill);
        vx=Math.cos(direction)*forward-Math.sin(direction)*strafe;
        vy=Math.sin(direction)*forward+Math.cos(direction)*strafe;
      }
      if(a.nextShot<=0&&Math.abs(wrap(direction-a.yaw))<.23&&a.cool<=0&&a.reload<=0){
        const error=(.59-skill*.11)*(.7+.042*range);
        shoot(g,a,direction+Math.atan2((g.random()*2-1)*error,range),-.075/Math.max(.5,range));
        if(a.shots%5===0)a.nextShot=.64-skill*.115;
      }
    }else if(a.ammo<9)reload(a);
    // Avoid stacking teammates in narrow corridors.
    for(const b of g.actors){
      if(a===b||!alive(b))continue;
      const x=a.x-b.x,y=a.y-b.y,sq=x*x+y*y;
      if(sq>.16||sq<.0001)continue;
      vx+=x*2;vy+=y*2;
    }
    const speed=(g.mode===1?(a.carrier?2.35:1.89):1.25)+skill*.14;
    const length=Math.max(1,Math.hypot(vx,vy));
    move(g,a,vx*speed/length,vy*speed/length,dt);
  }
  function player(g,p,k,dt){
    if(k.slot!==undefined)changeWeapon(g,k.slot);
    p.swap=Math.max(0,p.swap-dt);p.swing=Math.max(0,p.swing-dt);
    p.focus=!!k.aim&&!p.reload&&p.slot!==2&&!p.swap;
    p.zoom=clamp(p.zoom+(p.focus?1:-1)*dt*8,0,1);
    const yawSpeed=p.focus?1.16:2.32;
    p.yaw=wrap(p.yaw+(k.turn||0)*dt*yawSpeed);
    p.pitch=clamp(p.pitch+(k.look||0)*dt*.66,-.45,.45);
    const f=k.forward||0,s=k.side||0,norm=Math.max(1,Math.hypot(f,s));
    const sprint=k.sprint&&!k.fire&&!p.focus;
    if(k.dash&&p.dash===0){
      p.dash=3.8;g.dashTime=.16;
      const dir=p.yaw+Math.atan2(s,f);
      p.dx=Math.cos(dir);p.dy=Math.sin(dir);event(g,'dash');
    }
    const mobility=p.slot===2?1.17:p.slot===1?1.08:1;
    const speed=(sprint?3.08:p.focus?1.22:2.17)*(p.carrier?1.09:1)*mobility/norm;
    if(g.dashTime>0){
      g.dashTime-=dt;move(g,p,p.dx*9,p.dy*9,dt);
    }else move(g,p,(f*Math.cos(p.yaw)-s*Math.sin(p.yaw))*speed,(f*Math.sin(p.yaw)+s*Math.cos(p.yaw))*speed,dt);
    if((k.reload||!p.ammo)&&reload(p))event(g,'reload');
    if(k.fire&&p.cool<=0&&!p.reload){
      if(p.slot===2){slash(g,p);return}
      const spread=p.item.spread*(p.focus?.3:p.travel>1?7/3:1);
      shoot(g,p,p.yaw+(g.random()*2-1)*spread,p.pitch+(g.random()*2-1)*spread*.4);
    }
  }
  function tick(g,k,dt){
    if(g.over)return;
    g.time+=dt;g.left=Math.max(0,g.left-dt);
    g.shake=Math.max(0,g.shake-dt);g.flash=Math.max(0,g.flash-dt);
    for(let i=g.trails.length-1;i>=0;i--)if((g.trails[i].life-=dt)<=0)g.trails.splice(i,1);
    for(const kit of g.kits)if(kit.timer>0)kit.timer=Math.max(0,kit.timer-dt);
    for(const a of g.actors){
      if(!alive(a)){
        a.died-=dt;
        if(a.died<=0){resetActor(g,a,false);if(!a.id){g.dashTime=0;event(g,'spawn')}}
        continue;
      }
      // Keep the fractional part of a player's firing interval across ticks.
      a.cool=a.id?Math.max(0,a.cool-dt):a.cool>0?a.cool-dt:0;
      a.hit=Math.max(0,a.hit-dt);a.flash=Math.max(0,a.flash-dt);
      a.spotted=Math.max(0,a.spotted-dt);a.shield=Math.max(0,a.shield-dt);a.dash=Math.max(0,a.dash-dt);
      if(a.reload>0){
        a.reload=Math.max(0,a.reload-dt);
        if(!a.reload){
          if(a.id)a.ammo=MAG;
          else{
            const taken=Math.min(a.reserve,a.item.mag-a.ammo);
            a.ammo+=taken;a.reserve-=taken;
          }
        }
      }
      if(g.time-a.lastDamage>6)a.hp=Math.min(100,a.hp+dt*6);
      if(a.id)bot(g,a,dt);else player(g,a,k,dt);
      if(g.over)return;
      for(const kit of g.kits){
        const ammoLow=!a.id&&a.reserve<=g.loadout[0].mag*2;
        if(!kit.timer&&(a.hp<96||ammoLow)&&distance(a,kit)<.52){
          const healed=a.hp<96;
          a.hp=Math.min(100,a.hp+45);kit.timer=15;
          if(!a.id){
            const mag=g.loadout[0].mag;
            const previous=a.reserve;
            a.reserve=Math.min(3*mag,a.reserve+mag);
            event(g,'heal',{healed,ammo:a.reserve-previous});
          }
        }
      }
    }
    if(g.mode===1)flags(g,dt);
    if(g.task)missionProgress(g,dt);
    if(!g.left&&!g.over)finish(g);
  }
  function advance(g,input,seconds){
    g.accumulator+=clamp(seconds,0,.12);
    while(g.accumulator>=1/60){tick(g,input,1/60);g.accumulator-=1/60}
  }
  return {W,H,TAU,EYE,BODY,MAG,RELOAD,clamp,wrap,angle,distance,open,clear,home,alive,hostile,cast,path,
    modes,maps,difficulty,missions,markers,scoreboard,create,advance};
})();
if(typeof module!=='undefined')module.exports=Arena;
