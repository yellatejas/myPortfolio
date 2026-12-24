// Race entrants persist independently of the rolling traffic window.
// Steering decisions are staggered at 8 Hz. The fixed physics clock moves
// each car between decisions, including while the truck is respawning.
const Rivals = (() => {
  const names=['Nova','Jett','Echo','Vega','Blaze'];
  const grid=[[-4,9],[4,13],[-4,23],[4,27],[0,38]];
  const lanes=[-6,-2,2,6];
  const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
  function start(g){
    const r=g.race;
    const paved=r.world===0||r.world===4;
    for(let i=0;i<r.rivals;i++){
      const [x,s]=grid[i],id=(i+r.id)%names.length;
      const c={rival:names[id],color:[0,3,4,2,5][id],s,x,v:0,target:x,type:'car',w:.96,len:2.25,
        angle:0,passed:false,disabled:0,near:99,think:i*.024,goal:r.pace,finished:0,
        pace:r.pace*(1-(r.rivals-1-i)*.047),accel:(paved?9.3:7.5)+i*.3+r.world*.19,
        boosts:2+Math.floor(r.length/1600),burst:0,ready:2.2+id*.31,
        phase:id*2.2+r.number,preferred:lanes[(r.id+i*3)%4]};
      g.rivals.push(c);g.cars.push(c);
    }
    g.place=1+g.rivals.length;
  }
  function plan(g,c){
    const speed=c.pace*(1+.031*Math.sin(c.s/104+c.phase));
    const remaining=g.finish-c.s;
    const straight=remaining<230;
    // Save one charge for the finish. Spend the others at a clear launch
    // or when there is room to pass. No position changes or catch-up warps.
    const gap=g.p.s-c.s;
    const attack=(gap>=-6&&gap<72)||c.s<275||remaining<g.finish*.55;
    const use=c.boosts>0&&g.time>=c.ready&&(straight||c.boosts>1&&attack);
    const aim=speed+(c.burst>0||use?11:0);
    // Read the road ahead of each lane. A small preference for staying in
    // the current lane prevents swerving between two equally good options.
    let best=-Infinity;
    for(const lane of lanes){
      let limit=aim;
      let merit=-(Math.abs(lane-c.target)*.47+Math.abs(lane-c.preferred)*.14);
      const look=17+c.v*1.45;
      for(const o of g.objects){
        const gap=o.s-c.s;
        if(gap< -3||gap>look||Math.abs(o.x-lane)>o.r+1.12)continue;
        if(o.type==='log'||o.type==='tree'||o.type==='barrier'||o.type==='rock'){
          merit-=38;limit=Math.min(limit,Math.max(13,gap*.62));
        }else if(o.type==='mud'||o.type==='ramp'){merit-=5;limit*=.84}
      }
      for(let j=-1;j<g.cars.length;j++){
        const b=j<0?g.p:g.cars[j];
        if(b===c||b.disabled||b.finished)continue;
        const gap=b.s-c.s;
        if(gap< -12||gap>look)continue;
        if(Math.abs(b.x-lane)>2.55&&(!b.rival||Math.abs(b.target-lane)>2.4))continue;
        if(gap<9){merit-=gap>0?30:12;continue}
        if(gap<12+Math.max(0,c.v-b.v)*1.55){
          limit=Math.min(limit,Math.max(5,b.v+(gap-12)*.35));
          merit-=8;
        }
      }
      if(limit+merit>best){best=limit+merit;c.route=lane;c.goal=limit}
    }
    c.target=c.route;
    if(use&&c.goal===aim){
      c.boosts--;c.burst=2.2;c.ready=g.time+6.5;
    }
  }
  function step(g,dt){
    let place=1;
    const crossed=!g.respawn&&g.p.s>=g.finish;
    const playerTime=crossed?g.time-clamp((g.p.s-g.finish)/Math.max(1,g.p.v*Math.cos(g.p.heading)),0,dt):Infinity;
    for(const c of g.rivals){
      c.burst=Math.max(0,c.burst-dt);
      if(c.finished){
        if(c.s<g.finish+100)c.s+=dt*c.v;
      }else if(c.disabled){
        c.disabled+=dt;c.burst=0;
        c.v*=Math.exp(-dt*3);c.s=Math.min(g.finish-.01,c.s+c.v*dt);
        c.x=clamp(c.x+c.fly*dt,-9,9);c.angle+=dt*6*c.sign;
        if(c.disabled>=2.25){
          c.target=c.x<0?-6:6;c.angle=0;c.disabled=0;c.think=0;c.v=6;
        }
      }else{
        c.think-=dt;
        if(c.think<=0){plan(g,c);c.think+=.125}
        const dx=clamp((c.target-c.x)*3.6,-8.5,8.5);
        c.braking=c.goal<c.v-2;
        c.v+=clamp(c.goal-c.v,-dt*15,dt*(c.accel+(c.burst?7:0)));
        c.x+=dx*dt;c.s+=dt*c.v;
        c.angle=-Math.atan2(dx,Math.max(22,c.v));
        if(c.s>=g.finish)c.finished=g.time-(c.s-g.finish)/c.v;
      }
      if(c.finished?c.finished<playerTime:c.s>g.p.s)place++;
    }
    g.place=place;
    if(playerTime!==Infinity)g.time=playerTime;
  }
  return {start,step};
})();
if(typeof module!=='undefined')module.exports=Rivals;
