/* Orbital Rescue: deterministic game rules. No browser or network dependencies. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.OrbitalRescue = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const W = 960, H = 540, TAU = Math.PI * 2;
  const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
  const dist = (a, b) => Math.hypot(a.x-b.x,a.y-b.y);
  const point = (x,y) => ({x,y});
  const rock = (x,y,r,ax=0,ay=0,period=9,phase=0) => ({x,y,r,ax,ay,period,phase});
  const planet = (x,y,r,m,color) => ({x,y,r,m,color});
  const M = [
    {name:'First Light',zone:'HELIOS TRAINING SECTOR',desc:'Two escape pods are drifting beyond the station. Learn to coast, brake and dock.',tip:'Approach a pod slowly. Space brakes; holding a direction accelerates.',dock:point(100,270),pods:[point(375,180),point(740,340)],cells:[point(550,270)],planets:[],rocks:[rock(470,390,22),rock(650,130,18)],limit:75,par:22,fuel:100},
    {name:'Debris Drift',zone:'KEPLER SALVAGE BELT',desc:'A broken cargo ship has scattered moving debris across the rescue corridor.',tip:'Watch the dashed debris tracks and time your crossing.',dock:point(100,420),pods:[point(320,100),point(790,115),point(800,420)],cells:[point(530,70),point(850,285)],planets:[],rocks:[rock(230,230,28,50,70,8,0),rock(475,260,40,55,90,11,1),rock(685,300,32,55,80,7,2),rock(515,450,22,85,0,9,1),rock(640,110,22,45,0,9,0)],limit:100,par:35,fuel:94},
    {name:'Gravity Gate',zone:'LAGRANGE RESEARCH ZONE',desc:'Recover scientists on either side of a blue super-Earth. Use its gravitational pull to save fuel.',tip:'A curved velocity guide predicts your drift. Thrust across gravity instead of directly at the planet.',dock:point(100,270),pods:[point(370,85),point(765,195),point(745,420)],cells:[point(550,85),point(465,455)],planets:[planet(480,270,80,520000,'#39cbd5')],rocks:[rock(245,345,19,28,40,8,0),rock(745,310,24,30,65,10,1)],limit:105,par:36,fuel:92},
    {name:'Solar Storm',zone:'PERIHELION OUTPOST',desc:'A coronal surge is approaching. Rescue three pods with less fuel and a tighter deadline.',tip:'Boost through open space, but watch reactor heat. Supply cells restore fuel.',dock:point(100,100),pods:[point(280,420),point(630,460),point(855,125)],cells:[point(150,330),point(570,380),point(870,305)],planets:[planet(510,200,74,450000,'#ff966c')],rocks:[rock(295,205,25,45,65,7,0),rock(650,300,28,65,60,9,2),rock(780,410,24,15,65,8,0)],limit:66,par:27,fuel:60},
    {name:'Twin Shadows',zone:'BINARY SYSTEM N-7',desc:'Two massive worlds pull your ship in opposite directions. Recover the lost expedition.',tip:'Use the outer edges for safe travel, or master the narrow gravity corridor for a better time.',dock:point(90,460),pods:[point(225,85),point(475,270),point(850,100),point(835,450)],cells:[point(335,450),point(530,80),point(895,270)],planets:[planet(335,245,72,430000,'#9d87ff'),planet(640,260,72,430000,'#ffd276')],rocks:[rock(150,250,20,30,90,8,1),rock(480,390,22,45,25,7,0),rock(780,275,22,40,60,9,2)],limit:112,par:44,fuel:80},
    {name:'Signal Lost',zone:'THE ECLIPSE FRONTIER',desc:'Four distress signals lie beyond a dangerous asteroid corridor. One last flight home.',tip:'Keep fuel in reserve, brake before rescue, and plan your route around the moving debris.',dock:point(100,270),pods:[point(285,75),point(640,80),point(850,270),point(650,460)],cells:[point(235,435),point(470,75),point(880,430),point(460,455)],planets:[planet(465,270,84,680000,'#a894ff')],rocks:[rock(260,260,28,50,70,7,0),rock(660,235,30,42,85,8,1),rock(580,405,20,45,32,6,2),rock(760,110,24,35,35,7,0),rock(800,400,24,40,40,9,1)],limit:95,par:36,fuel:70}
  ];
  const LOADOUTS = [
    {name:'Vector',tag:'BALANCED',desc:'Reliable thrusters, generous fuel and shields.',thrust:175,fuel:100,shield:100,brake:3.5,cargo:0.12},
    {name:'Pulse',tag:'SPEED',desc:'Stronger acceleration; lighter shields, quicker heat buildup.',thrust:220,fuel:92,shield:78,brake:3.3,cargo:0.1},
    {name:'Atlas',tag:'ENDURANCE',desc:'More fuel and armor; slower but steadier under gravity.',thrust:155,fuel:125,shield:125,brake:4.1,cargo:0.05}
  ];
  const MODE = [
    {name:'Explorer',desc:'More fuel & time, reduced impacts',time:1.4,fuel:1.18,damage:0.65,score:0.8},
    {name:'Pilot',desc:'Standard mission conditions',time:1,fuel:1,damage:1,score:1},
    {name:'Ace',desc:'Tighter limits, greater score',time:0.82,fuel:0.88,damage:1.25,score:1.2}
  ];
  function create(index=0, loadout=0, mode=1) {
    index = Number.isInteger(index) && index>=0 && index<M.length ? index : 0;
    loadout = Number.isInteger(loadout) && loadout>=0 && loadout<LOADOUTS.length ? loadout : 0;
    mode = Number.isInteger(mode) && mode>=0 && mode<MODE.length ? mode : 1;
    const m=M[index], ship=LOADOUTS[loadout], d=MODE[mode], maxFuel=Math.round(m.fuel*ship.fuel/100*d.fuel);
    return {index,loadout,mode,m,ship,maxFuel,maxShield:ship.shield,x:m.dock.x,y:m.dock.y,vx:0,vy:0,angle:0,fuel:maxFuel,shield:ship.shield,heat:0,overheated:false,elapsed:0,limit:m.limit*d.time,pods:m.pods.map(p=>({...p,saved:false})),cells:m.cells.map(p=>({...p,used:false})),rescued:0,bonus:0,collisions:0,invuln:0,status:'playing',event:'Launch when ready',eventId:0,thrusting:false,boosting:false,braking:false};
  }
  function hazards(s, t=s.elapsed) {
    return s.m.rocks.map(r => ({x:r.x+r.ax*Math.sin(t*TAU/r.period+r.phase),y:r.y+r.ay*Math.cos(t*TAU/r.period+r.phase),r:r.r}));
  }
  function gravity(s,x=s.x,y=s.y) {
    let gx=0,gy=0;
    for (const p of s.m.planets) {
      const dx=p.x-x,dy=p.y-y,r=Math.max(p.r+10,Math.hypot(dx,dy));
      const a=Math.min(125,p.m/(r*r));
      gx+=dx/r*a;gy+=dy/r*a;
    }
    return {x:gx,y:gy};
  }
  function objective(s) {
    let best=null, d=Infinity;
    for (const p of s.pods) if (!p.saved && dist(s,p)<d) {best=p;d=dist(s,p);}
    return best || s.m.dock;
  }
  const event=(s,message)=>{s.event=message;s.eventId++};
  function impact(s,b,r,damage) {
    const dx=s.x-b.x,dy=s.y-b.y,d=Math.hypot(dx,dy);
    if(d>=r+12)return;
    const nx=d<0.1?1:dx/d,ny=d<0.1?0:dy/d;
    s.x=b.x+nx*(r+13);s.y=b.y+ny*(r+13);
    const into=s.vx*nx+s.vy*ny;
    if(into<0){s.vx-=1.7*into*nx;s.vy-=1.7*into*ny;}
    s.vx+=nx*45;s.vy+=ny*45;
    if(s.invuln<=0){s.invuln=1.15;s.shield=clamp(s.shield-damage*MODE[s.mode].damage,0,s.maxShield);s.collisions++;event(s,'Hull impact! Avoid the debris.');}
  }
  function step(s, input={}, dt=1/60) {
    if(s.status!=='playing')return s;
    dt=clamp(Number.isFinite(dt)?dt:0,0,0.05);
    s.elapsed+=dt;s.invuln=Math.max(0,s.invuln-dt);
    let dx=clamp(Number.isFinite(input.x)?input.x:0,-1,1),dy=clamp(Number.isFinite(input.y)?input.y:0,-1,1);
    let magnitude=Math.hypot(dx,dy);if(magnitude>1){dx/=magnitude;dy/=magnitude;magnitude=1;}
    const brake=!!input.brake&&s.fuel>0, boost=!!input.boost&&magnitude>0.03&&!s.overheated&&s.fuel>0;
    s.thrusting=magnitude>0.04&&s.fuel>0;s.boosting=boost;s.braking=brake;
    if(s.thrusting){s.angle=Math.atan2(dy,dx);const power=s.ship.thrust*(boost?1.72:1)*(1-s.ship.cargo*s.rescued/s.pods.length);s.vx+=dx*power*dt;s.vy+=dy*power*dt;s.fuel-=dt*(boost?6.5:2.2)*magnitude;}
    if(brake)s.fuel-=dt*.92;
    s.heat=clamp(s.heat+dt*(boost?(s.loadout===1?32:27):-19),0,100);
    if(s.heat>=100&&!s.overheated){s.overheated=true;event(s,'Reactor hot — boost cooling down.');}
    if(s.heat<=37)s.overheated=false;
    const g=gravity(s);s.vx+=g.x*dt;s.vy+=g.y*dt;
    const damping=Math.exp(-dt*(brake?s.ship.brake:0.11));s.vx*=damping;s.vy*=damping;
    const speed=Math.hypot(s.vx,s.vy),max=boost?320:248;
    if(speed>max){s.vx*=max/speed;s.vy*=max/speed;}
    s.x+=s.vx*dt;s.y+=s.vy*dt;
    // Arena edges contain flight; grazing the navigation boundary is safe.
    if(s.x<16||s.x>W-16){s.x=clamp(s.x,16,W-16);s.vx*=-.45;}
    if(s.y<16||s.y>H-16){s.y=clamp(s.y,16,H-16);s.vy*=-.45;}
    for(const p of s.m.planets)impact(s,p,p.r,30);
    for(const r of hazards(s))impact(s,r,r.r,20);
    s.fuel=clamp(s.fuel,0,s.maxFuel);
    const velocity=Math.hypot(s.vx,s.vy);
    for(const p of s.pods){if(!p.saved&&dist(s,p)<33&&velocity<155){p.saved=true;s.rescued++;s.bonus+=100;event(s,s.rescued===s.pods.length?'All aboard! Return to the station and slow down.':'Escape pod secured. Find the next signal.');}}
    for(const p of s.cells){if(!p.used&&dist(s,p)<31){p.used=true;s.fuel=clamp(s.fuel+24,0,s.maxFuel);s.bonus+=80;event(s,'Supply cell collected: +24 fuel.');}}
    if(dist(s,s.m.dock)<42&&velocity<85){
      if(s.rescued===s.pods.length){s.status='won';s.vx=0;s.vy=0;event(s,'Rescue complete!');return s;}
      // The station offers a slow refuel, but time continues to run.
      s.fuel=clamp(s.fuel+13*dt,0,s.maxFuel);
    }
    if(s.shield<=0){s.status='lost';event(s,'Hull integrity lost. Try a safer route.');}
    else if(s.elapsed>=s.limit){s.status='lost';event(s,'Rescue window closed. Try a faster route.');}
    else if(s.fuel<=0&&velocity<5&&dist(s,s.m.dock)>42){s.status='lost';event(s,'Fuel depleted away from the station.');}
    return s;
  }
  function score(s) {
    if(s.status!=='won')return {points:0,rank:'—',stars:0};
    const points=Math.max(0,Math.round((s.rescued*500+s.bonus+1000*(1-s.elapsed/s.limit)+400*s.fuel/s.maxFuel+400*s.shield/s.maxShield-100*s.collisions)*MODE[s.mode].score));
    const stars=s.elapsed<=s.m.par&&s.shield>=s.maxShield*.75&&s.fuel>0?3:s.elapsed<=s.limit*.83&&s.shield>s.maxShield*.35?2:1;
    return {points,rank:['','BRONZE','SILVER','GOLD'][stars],stars};
  }
  return Object.freeze({W,H,M,MODE,LOADOUTS,create,step,gravity,hazards,objective,score,clamp,dist});
});
