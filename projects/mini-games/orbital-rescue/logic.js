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
  const LIMIT=30;
  const drifter=(x,y,ax,ay,period,phase=0)=>({x,y,ax,ay,period,phase});
  const heatZone=(x,y,r,power,period=0,phase=0,ax=0,ay=0,motion=9)=>({x,y,r,power,period,phase,ax,ay,motion});
  const M = [
    {name:'First Light',zone:'HELIOS TRAINING SECTOR', desc:'Recover two escape pods before the 30-second signal expires. Drift through a scattered lunar debris field.',tip:'Approach pods slowly and return to the blue station before zero.',dock:point(100,270),pods:[point(375,180),point(740,340)],cells:[point(550,270)],planets:[planet(510,75,42,400000,'#78c6f5')],heatZones:[heatZone(875,70,88,28)],rocks:[rock(470,390,19,32,25,7,0),rock(650,130,18,35,23,8,1)],par:14,fuel:100},
    {name:'Debris Drift',zone:'KEPLER SALVAGE BELT',desc:'A broken freighter has scattered spinning debris across the rescue corridor.',tip:'Watch the dotted debris tracks; aim for gaps rather than flying straight.',dock:point(100,420),pods:[point(320,100),point(790,115),point(800,420)],cells:[point(530,70),point(850,285)],planets:[planet(460,350,48,650000,'#729ef0')],heatZones:[],rocks:[rock(230,230,24,50,70,8,0),rock(475,220,28,55,70,11,1),rock(685,300,26,55,80,7,2),rock(515,450,20,85,0,9,1)],par:19,fuel:92},
    {name:'Gravity Gate',zone:'LAGRANGE RESEARCH ZONE',desc:'Two worlds pull your ship in different directions. Recover scientists across their gravity wells.',tip:'The blue coast guide curves under gravity; counter-thrust to correct your orbit.',dock:point(100,270),pods:[point(370,85),point(765,195),point(745,420)],cells:[point(550,85),point(465,455)],planets:[planet(480,270,82,1380000,'#39cbd5'),planet(820,70,42,530000,'#6786bb')],heatZones:[heatZone(480,270,145,36)],rocks:[rock(245,345,19,28,40,8,0),rock(745,310,24,30,65,10,1)],par:18,fuel:92},
    {name:'Solar Storm',zone:'PERIHELION OUTPOST',desc:'A coronal surge is sweeping the sector. Escape pulsing heat rings with three pods.',tip:'Orange rings heat your reactor; during a flare, escape the ring before boost locks out.',dock:point(100,100),pods:[point(280,420),point(630,460),point(855,125)],cells:[point(150,330),point(570,380),point(870,305)],planets:[planet(510,200,74,1450000,'#ff966c')],heatZones:[heatZone(510,200,180,69,7,.6),heatZone(285,260,102,45,5,2)],rocks:[rock(295,205,24,45,65,7,0),rock(650,300,25,65,60,9,2),rock(780,410,24,15,65,8,0)],par:19,fuel:75},
    {name:'Twin Shadows',zone:'BINARY SYSTEM N-7',desc:'Navigate a tight binary system; both massive worlds pull on your spacecraft.',tip:'The outside edge is safer. The narrow central slingshot saves precious seconds.',dock:point(90,460),pods:[point(225,85),point(475,270),point(850,100),point(835,450)],cells:[point(335,450),point(530,80),point(895,270)],planets:[planet(335,245,72,1260000,'#9d87ff'),planet(640,260,72,1260000,'#ffd276')],heatZones:[heatZone(335,245,125,43),heatZone(640,260,132,49,8,1)],rocks:[rock(150,250,20,30,90,8,1),rock(480,390,22,45,25,7,0),rock(780,275,22,40,60,9,2)],par:22,fuel:90},
    {name:'Comet Crossing',zone:'HALLEY TRANSIT LANE',desc:'Fast-moving comets cross both rescue lanes. Every second counts.',tip:'Look for the moving rocks before you boost; crossing behind them is safer.',dock:point(100,270),pods:[point(285,75),point(640,80),point(850,270),point(650,460)],cells:[point(235,435),point(470,75),point(880,430),point(460,455)],planets:[planet(465,270,76,1430000,'#a894ff')],heatZones:[heatZone(465,270,145,48,8,0),heatZone(850,450,108,38,6,1)],rocks:[rock(260,260,24,50,70,7,0),rock(660,235,26,42,85,8,1),rock(580,405,18,45,32,6,2),rock(760,110,24,35,35,7,0),rock(800,400,21,40,40,9,1)],par:23,fuel:84},
    {name:'Molten Orbit',zone:'VULCAN CORONA',desc:'A massive hot planet divides the route. Recover four pods around its searing corona.',tip:'Heat will damage the hull if your reactor stays overloaded. Skirt the glowing ring.',dock:point(105,465),pods:[point(145,115),point(500,70),point(845,170),point(780,455)],cells:[point(285,90),point(865,365),point(390,460)],planets:[planet(485,265,91,1920000,'#ff946d'),planet(770,375,45,520000,'#a383d1')],heatZones:[heatZone(485,265,187,90,6,.2),heatZone(770,375,95,52,5,2)],rocks:[rock(260,260,23,45,90,6,1),rock(700,150,25,35,60,7,0),rock(600,450,19,50,23,8,2)],par:23,fuel:88},
    {name:'Broken Rings',zone:'SATURNIAN DEBRIS CLOUD',desc:'A shattered ring system fills the sector with moving debris; find a path through the gaps.',tip:'Small impacts cost hull and time. Favor open lanes and brake only when you need to.',dock:point(100,100),pods:[point(180,425),point(480,450),point(820,410),point(850,115)],cells:[point(120,275),point(595,460),point(895,275)],planets:[planet(310,210,65,1120000,'#d8bb97'),planet(640,220,64,1190000,'#8e91e9')],heatZones:[heatZone(450,270,125,60,5,1),heatZone(640,220,120,51)],rocks:[rock(185,245,23,20,62,6,0),rock(485,160,25,55,68,7,2),rock(755,270,24,40,68,6,2),rock(520,360,22,60,48,5,0)],par:23,fuel:90},
    {name:'Magnetic Maze',zone:'TRIPLE GRAVITY NEXUS',desc:'Three gravity wells overlap. Four signals are caught between the planets.',tip:'Drift along the outside, then use a burst of boost to exit each gravitational pull.',dock:point(110,275),pods:[point(275,80),point(520,90),point(800,90),point(815,430)],cells:[point(150,90),point(680,70),point(485,460)],planets:[planet(290,295,65,1150000,'#45d0ba'),planet(545,235,76,1480000,'#8e77dc'),planet(760,320,56,1110000,'#80acd8')],heatZones:[heatZone(290,295,125,52,7,0),heatZone(545,235,155,82,6,1),heatZone(760,320,105,45,6,2)],rocks:[rock(365,120,20,54,22,5,0),rock(435,355,22,45,60,7,1),rock(850,240,25,30,65,6,2)],par:24,fuel:92},
    {name:'Storm Wall',zone:'THE CORONAL FRONT',desc:'Two unstable heat clouds surge across the central corridor. Recover five pods in the storm.',tip:'Watch the flare intensity. Take the cool outer lane and pick up supply cells.',dock:point(105,455),pods:[point(155,90),point(410,80),point(700,80),point(860,270),point(710,455)],cells:[point(280,70),point(880,405),point(380,465)],planets:[planet(370,270,77,1550000,'#f3a365'),planet(660,285,68,1250000,'#b58dea')],heatZones:[heatZone(370,270,176,85,6,.7),heatZone(660,285,155,73,4,2)],rocks:[rock(230,285,22,45,70,5,0),rock(510,145,25,55,46,7,1),rock(530,390,23,65,46,6,2),rock(805,350,19,38,50,5,1)],par:25,fuel:95},
    {name:'Dark Matter',zone:'BLACKOUT CLUSTER',desc:'Powerful gravity from a dense dark world twists your path through a crowded debris belt.',tip:'Time a slingshot with the coast path. Keep your speed below rescue and docking limits.',dock:point(100,270),pods:[point(220,80),point(520,80),point(860,120),point(860,425),point(480,460)],cells:[point(370,75),point(900,270),point(240,455)],planets:[planet(495,270,102,2320000,'#a78eff'),planet(740,300,52,900000,'#639dc9')],heatZones:[heatZone(495,270,177,86,5,.7),heatZone(740,300,114,58,7,2)],rocks:[rock(285,270,26,45,75,5,1),rock(650,155,22,42,48,6,0),rock(670,410,23,42,40,5,2)],par:25,fuel:98},
    {name:'Signal Lost',zone:'THE ECLIPSE FRONTIER',desc:'A frontier transmission: rescue five crew members in a packed asteroid field, two strong gravity wells and overlapping solar storms.',tip:'Master the outside lanes, exploit gravity when it helps, and return before the final countdown.',dock:point(105,470),pods:[point(145,100),point(430,70),point(830,105),point(875,375),point(615,465)],cells:[point(280,75),point(755,80),point(870,445),point(360,465)],planets:[planet(365,270,80,1850000,'#eb9c75'),planet(650,265,82,1810000,'#be8df8')],heatZones:[heatZone(365,270,173,92,5,0),heatZone(650,265,173,88,6,2),heatZone(865,260,108,70,4,1)],rocks:[rock(230,230,25,40,72,5,0),rock(495,125,25,42,42,5,2),rock(490,405,23,60,35,5,1),rock(800,310,26,45,75,6,2)],par:26,fuel:100},
    {name:'Cryo Drift',zone:'FROZEN SHATTER BELT',desc:'Dense ice fragments orbit three moons. Two escape pods are drifting away from their last known positions.',tip:'Green dotted tracks show moving pods. Lead their drift and brake as you approach.',dock:point(95,460),pods:[drifter(160,100,30,22,7,0),point(440,75),drifter(820,120,32,20,6,1),point(840,400),point(570,465)],cells:[point(310,75),point(890,270),point(340,465)],planets:[planet(280,275,54,1150000,'#6fd2ef'),planet(520,260,65,1470000,'#b7dcf2'),planet(740,270,52,1100000,'#789fea')],heatZones:[heatZone(520,260,126,57,6,1)],rocks:[rock(250,150,20,36,45,5,1),rock(625,140,25,60,25,5,2),rock(710,395,20,50,44,5,0)],par:22,fuel:100},
    {name:'Flares in Motion',zone:'ARCTURUS WAVEFRONT',desc:'Two drifting heat clouds sweep the outer lanes while a super-Earth bends the route.',tip:'The orange thermal rings now move. Watch heat exposure and time your crossing.',dock:point(100,100),pods:[point(155,425),point(430,455),point(770,445),drifter(855,125,26,24,6,1),point(530,80)],cells:[point(105,270),point(610,475),point(860,270),point(320,65)],planets:[planet(335,265,78,1690000,'#ffae80'),planet(690,245,65,1310000,'#9e75da')],heatZones:[heatZone(370,370,120,80,5,0,57,44,7),heatZone(755,160,127,78,4,1,49,35,6),heatZone(335,265,145,64,6,2)],rocks:[rock(195,260,22,34,76,4,0),rock(530,325,22,65,35,6,1),rock(600,120,20,60,23,5,1)],par:23,fuel:94},
    {name:'Runaway Signals',zone:'VEGA RESPONSE FIELD',desc:'All five crew capsules are in motion. Intercept them before they leave the rescue window.',tip:'Do not chase where the pods used to be. Aim ahead of a pod along its green drift track.',dock:point(105,270),pods:[drifter(205,85,34,21,6,1),drifter(475,80,38,20,7,2),drifter(825,100,32,25,6,0),drifter(845,400,30,27,8,1),drifter(470,450,38,24,6,2)],cells:[point(340,65),point(895,255),point(250,455)],planets:[planet(435,265,75,1800000,'#8cd9d6'),planet(695,280,65,1550000,'#9a85dd')],heatZones:[heatZone(435,265,146,65,6,1),heatZone(690,280,132,62,5,0,24,30,8)],rocks:[rock(290,280,22,48,70,4,1),rock(610,150,24,55,35,4,2),rock(590,390,24,55,25,5,0)],par:24,fuel:100},
    {name:'Ring Quake',zone:'SHATTERED RING SYSTEM',desc:'Rapid debris orbits fill the approach lanes. Rescue five crew before the broken rings sweep past.',tip:'Small debris chips damage your shield, but a big boulder can cost speed and precious seconds.',dock:point(95,455),pods:[point(160,90),drifter(430,75,28,20,6,2),point(820,90),drifter(870,350,24,35,6,1),point(550,460)],cells:[point(275,75),point(890,230),point(360,465)],planets:[planet(300,255,70,1550000,'#ebc283'),planet(590,250,68,1690000,'#8271e1'),planet(780,230,48,920000,'#65b7d9')],heatZones:[heatZone(300,255,136,69,5,0),heatZone(590,250,135,63,6,2),heatZone(825,360,108,57,5,1,25,32,6)],rocks:[rock(205,230,23,62,76,4,0),rock(450,180,23,55,60,4,1),rock(470,390,25,80,46,4,2),rock(715,400,23,54,44,4,1)],par:24,fuel:102,fast:true},
    {name:'Gravity Labyrinth',zone:'QUAD NEXUS',desc:'Four overlapping gravity wells create changing vectors in every direction.',tip:'The predicted coast line shows where momentum and gravity take you. Stay in the outer corridors.',dock:point(95,100),pods:[drifter(160,430,24,22,6,0),point(440,455),drifter(805,445,28,18,7,1),point(855,110),point(510,75)],cells:[point(105,270),point(620,470),point(890,270),point(300,65)],planets:[planet(280,270,57,1270000,'#52c6cc'),planet(450,220,62,1510000,'#bc8bed'),planet(625,275,62,1610000,'#fbc879'),planet(770,215,47,1040000,'#82bce5')],heatZones:[heatZone(280,270,117,57,5,0),heatZone(450,220,140,76,5,1),heatZone(625,275,138,75,6,2)],rocks:[rock(205,190,22,35,70,5,0),rock(500,370,23,60,37,4,2),rock(690,120,22,45,35,5,1)],par:25,fuel:105,fast:true},
    {name:'Plasma Crossing',zone:'ION STORM CORRIDOR',desc:'Roving plasma fields and five drifting pods turn the rescue into a race against thermal overload.',tip:'Heat clouds cross the path; boost in cool gaps. Overheating blocks boost and damages hull.',dock:point(100,465),pods:[drifter(150,95,25,22,6,0),drifter(420,75,32,19,6,1),drifter(800,90,29,22,7,2),drifter(865,330,24,36,6,1),drifter(535,455,35,20,7,0)],cells:[point(265,75),point(645,65),point(895,435),point(330,465)],planets:[planet(345,265,75,1750000,'#fca16e'),planet(665,260,72,1720000,'#b08bea')],heatZones:[heatZone(345,265,168,94,5,0),heatZone(665,260,160,88,5,2),heatZone(495,390,108,83,4,1,58,48,7),heatZone(780,150,105,77,4,0,37,41,6)],rocks:[rock(205,270,23,40,75,4,1),rock(510,175,24,55,60,4,2),rock(790,285,24,50,67,4,0)],par:25,fuel:108,fast:true},
    {name:'Black Star',zone:'COLLAPSED GRAVITY CLUSTER',desc:'A dense central world and three satellites compress the rescue lanes. Six crew await rescue.',tip:'Choose a fast route with clear escape lanes. The outer gravity field is still strong.',dock:point(100,270),pods:[point(185,75),drifter(390,70,25,17,6,1),point(680,70),drifter(865,180,22,31,5,1),point(850,445),drifter(460,465,32,15,6,2)],cells:[point(275,65),point(790,75),point(895,325),point(245,465)],planets:[planet(470,270,86,2280000,'#a888f4'),planet(255,260,52,1070000,'#72c4da'),planet(695,255,63,1560000,'#e69b72'),planet(750,405,38,620000,'#7795ba')],heatZones:[heatZone(470,270,169,91,5,0),heatZone(695,255,133,75,5,2),heatZone(790,390,110,69,4,1,39,30,6)],rocks:[rock(320,150,22,40,36,4,0),rock(590,140,24,45,34,4,2),rock(870,320,23,25,42,4,1),rock(570,405,23,55,28,4,2)],par:26,fuel:110,fast:true},
    {name:'Last Transmission',zone:'EVENT HORIZON FRONTIER',desc:'The ultimate rescue: six moving signals, four gravity wells, roaming plasma storms and the largest debris field.',tip:'Pick your ship carefully, use the predicted drift, intercept moving pods and get back before the final second.',dock:point(105,465),pods:[drifter(153,90,25,22,6,0),drifter(385,70,28,20,5,1),drifter(635,70,26,19,6,2),drifter(860,150,23,30,5,0),drifter(870,385,22,30,6,1),drifter(570,460,30,16,6,2)],cells:[point(265,75),point(510,65),point(890,280),point(385,470)],planets:[planet(300,275,63,1550000,'#e3a274'),planet(500,260,81,2180000,'#b98bec'),planet(705,260,65,1720000,'#81a8e1'),planet(740,380,36,580000,'#7bd6ca')],heatZones:[heatZone(300,275,145,80,5,0),heatZone(500,260,165,93,5,1),heatZone(705,260,146,84,5,2),heatZone(855,280,104,72,4,0,26,37,6)],rocks:[rock(220,190,22,52,58,4,0),rock(440,145,23,45,55,4,1),rock(590,390,23,60,30,4,2),rock(810,290,23,34,58,4,1)],par:27,fuel:112,fast:true}
  ];
  // Each sector has a deterministic moving debris cloud. Keep objective locations and the station accessible.
  function addDebris(m,index) {
    let seed=17381+index*7919;const rand=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;};
    const wanted=7+index*2, all=[...m.rocks];
    for(let attempts=0;all.length<wanted&&attempts<2500;attempts++){
      const r=10+rand()*Math.min(10,4+index),ax=9+rand()*Math.min(32,13+index*2),ay=8+rand()*Math.min(32,13+index*2),x=55+rand()*850,y=50+rand()*440;
      const p={x,y},reach=Math.max(ax,ay)+r;
      if(dist(p,m.dock)<reach+52||m.pods.some(q=>dist(p,q)<reach+40+Math.max(q.ax||0,q.ay||0))||m.cells.some(q=>dist(p,q)<reach+15)||m.planets.some(q=>dist(p,q)<q.r+reach+10))continue;
      if(all.some(q=>dist(p,q)<r+q.r+13))continue;
      all.push(rock(x,y,r,ax,ay,(m.fast?3.3:4.5)+rand()*(m.fast?3.5:5),rand()*TAU));
    }
    return all;
  }
  // Advanced-sector time hearts are optional, hand-placed detours clear of planets,
  // docking rings, supply cells and the moving pods' rescue envelopes.
  const HEART_POSITIONS=[
    [[880,465]],[[260,385]],[[200,265]],[[180,385]],
    [[880,185],[260,425]],[[540,65],[440,365]],[[900,485],[60,325]],[[220,185],[900,485]]
  ];
  const HEART_SECONDS=5;
  M.forEach((m,i)=>{
    m.rocks=addDebris(m,i);m.limit=LIMIT;
    m.hearts=(HEART_POSITIONS[i-12]||[]).map(([x,y])=>point(x,y));
  });
  const LOADOUTS = [
    {name:'Vector',tag:'BALANCED',desc:'Reliable thrusters, generous fuel and shields.',thrust:175,fuel:100,shield:100,brake:3.5,cargo:0.12},
    {name:'Pulse',tag:'SPEED',desc:'Stronger acceleration; lighter shields, quicker heat buildup.',thrust:220,fuel:92,shield:78,brake:3.3,cargo:0.1},
    {name:'Atlas',tag:'ENDURANCE',desc:'More fuel and armor; slower but steadier under gravity.',thrust:155,fuel:125,shield:125,brake:4.1,cargo:0.05}
  ];
  const MODE = [
    {name:'Explorer',desc:'30 seconds • more fuel, reduced impact and heat',fuel:1.20,damage:0.52,heat:0.70,score:0.8},
    {name:'Pilot',desc:'30 seconds • standard gravity, impacts and heat',fuel:1,damage:1,heat:1,score:1},
    {name:'Ace',desc:'30 seconds • scarce fuel, stronger damage and heat, bonus score',fuel:0.90,damage:1.25,heat:1.18,score:1.2}
  ];
  function create(index=0, loadout=0, mode=1) {
    index = Number.isInteger(index) && index>=0 && index<M.length ? index : 0;
    loadout = Number.isInteger(loadout) && loadout>=0 && loadout<LOADOUTS.length ? loadout : 0;
    mode = Number.isInteger(mode) && mode>=0 && mode<MODE.length ? mode : 1;
    const m=M[index], ship=LOADOUTS[loadout], d=MODE[mode], maxFuel=Math.round(m.fuel*ship.fuel/100*d.fuel);
    const state={index,loadout,mode,m,ship,maxFuel,maxShield:ship.shield,x:m.dock.x,y:m.dock.y,vx:0,vy:0,angle:0,fuel:maxFuel,shield:ship.shield,heat:0,overheated:false,elapsed:0,limit:LIMIT,timeBonus:0,thermal:0,pods:m.pods.map(p=>({...p,baseX:p.x,baseY:p.y,vx:0,vy:0,saved:false})),cells:m.cells.map(p=>({...p,used:false})),hearts:m.hearts.map(p=>({...p,used:false})),rescued:0,bonus:0,collisions:0,invuln:0,status:'playing',event:'Launch when ready',eventId:0,thrusting:false,boosting:false,braking:false};updatePods(state);return state;
  }
  function hazards(s, t=s.elapsed) {
    return s.m.rocks.map(r => ({x:r.x+r.ax*Math.sin(t*TAU/r.period+r.phase),y:r.y+r.ay*Math.cos(t*TAU/r.period+r.phase),r:r.r}));
  }
  function gravity(s,x=s.x,y=s.y) {
    let gx=0,gy=0;
    for (const p of s.m.planets) {
      const dx=p.x-x,dy=p.y-y,r=Math.max(p.r+10,Math.hypot(dx,dy));
      const a=Math.min(195,p.m/(r*r));
      gx+=dx/r*a;gy+=dy/r*a;
    }
    return {x:gx,y:gy};
  }
  function heatFields(s,t=s.elapsed) {
    return s.m.heatZones.map(z=>({...z,x:z.x+z.ax*Math.sin(t*TAU/z.motion+z.phase),y:z.y+z.ay*Math.cos(t*TAU/z.motion+z.phase),intensity:z.period?0.65+0.35*Math.sin(t*TAU/z.period+z.phase):1}));
  }
  function thermal(s,x=s.x,y=s.y) {
    return heatFields(s).reduce((flux,z)=>flux+Math.max(0,1-Math.hypot(x-z.x,y-z.y)/z.r)*z.power*z.intensity,0)*MODE[s.mode].heat;
  }
  function updatePods(s){
    for(const p of s.pods)if(!p.saved&&p.period){const a=s.elapsed*TAU/p.period+p.phase,w=TAU/p.period;p.x=p.baseX+p.ax*Math.sin(a);p.y=p.baseY+p.ay*Math.cos(a);p.vx=p.ax*w*Math.cos(a);p.vy=-p.ay*w*Math.sin(a);}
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
  function advanceTime(s,dt) {
    if(s.status!=='playing')return;
    s.elapsed=Math.min(s.limit,s.elapsed+Math.max(0,Number.isFinite(dt)?dt:0));
    if(s.elapsed>=s.limit){s.status='lost';event(s,'Time expired! The rescue signal is lost.');}
  }
  function step(s, input={}, dt=1/60) {
    if(s.status!=='playing')return s;
    dt=clamp(Number.isFinite(dt)?dt:0,0,0.05);
    advanceTime(s,dt);if(s.status!=='playing')return s;updatePods(s);s.invuln=Math.max(0,s.invuln-dt);
    let dx=clamp(Number.isFinite(input.x)?input.x:0,-1,1),dy=clamp(Number.isFinite(input.y)?input.y:0,-1,1);
    let magnitude=Math.hypot(dx,dy);if(magnitude>1){dx/=magnitude;dy/=magnitude;magnitude=1;}
    const brake=!!input.brake&&s.fuel>0, boost=!!input.boost&&magnitude>0.03&&!s.overheated&&s.fuel>0;
    s.thrusting=magnitude>0.04&&s.fuel>0;s.boosting=boost;s.braking=brake;
    if(s.thrusting){s.angle=Math.atan2(dy,dx);const power=s.ship.thrust*(boost?1.72:1)*(1-s.ship.cargo*s.rescued/s.pods.length);s.vx+=dx*power*dt;s.vy+=dy*power*dt;s.fuel-=dt*(boost?6.5:2.2)*magnitude;}
    if(brake)s.fuel-=dt*.92;
    s.thermal=thermal(s);
    const cooling=s.loadout===2?25:20;
    s.heat=clamp(s.heat+dt*((boost?(s.loadout===1?36:30):-cooling)+s.thermal),0,100);
    if(s.heat>=100&&!s.overheated){s.overheated=true;event(s,'Reactor overheated! Escape the heat zone to protect hull.');}
    if(s.overheated&&s.thermal>cooling*.8)s.shield=clamp(s.shield-dt*(6+s.thermal*.10)*MODE[s.mode].damage,0,s.maxShield);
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
    for(const r of hazards(s))impact(s,r,r.r,r.r>=23?16:r.r>=17?9:6);
    s.fuel=clamp(s.fuel,0,s.maxFuel);
    const velocity=Math.hypot(s.vx,s.vy);
    for(const p of s.pods){if(!p.saved&&dist(s,p)<33&&Math.hypot(s.vx-p.vx,s.vy-p.vy)<155){p.saved=true;s.rescued++;s.bonus+=100;event(s,s.rescued===s.pods.length?'All aboard! Return to the station and slow down.':'Escape pod secured. Find the next signal.');}}
    for(const p of s.cells){if(!p.used&&dist(s,p)<31){p.used=true;s.fuel=clamp(s.fuel+24,0,s.maxFuel);s.bonus+=80;event(s,'Supply cell collected: +24 fuel.');}}
    for(const h of s.hearts){
      if(!h.used&&dist(s,h)<30){
        h.used=true;s.timeBonus+=HEART_SECONDS;s.limit=LIMIT+s.timeBonus;
        event(s,'Time heart collected: +5 seconds!');
      }
    }
    if(dist(s,s.m.dock)<42&&velocity<85){
      if(s.rescued===s.pods.length&&s.shield>0){s.status='won';s.vx=0;s.vy=0;event(s,'Rescue complete!');return s;}
      // The station offers a slow refuel, but time continues to run.
      s.fuel=clamp(s.fuel+13*dt,0,s.maxFuel);
    }
    if(s.shield<=0){s.status='lost';event(s,'Hull integrity lost. Try a safer route.');}
    else if(s.fuel<=0&&velocity<5&&dist(s,s.m.dock)>42){s.status='lost';event(s,'Fuel depleted away from the station.');}
    return s;
  }
  function score(s) {
    if(s.status!=='won')return {points:0,rank:'—',stars:0};
    const points=Math.max(0,Math.round((s.rescued*500+s.bonus+1000*(1-s.elapsed/s.limit)+400*s.fuel/s.maxFuel+400*s.shield/s.maxShield-100*s.collisions)*MODE[s.mode].score));
    const stars=s.elapsed<=s.m.par&&s.shield>=s.maxShield*.75&&s.fuel>0?3:s.elapsed<=s.limit*.83&&s.shield>s.maxShield*.35?2:1;
    return {points,rank:['','BRONZE','SILVER','GOLD'][stars],stars};
  }
  return Object.freeze({W,H,LIMIT,HEART_SECONDS,M,MODE,LOADOUTS,create,step,advanceTime,gravity,hazards,heatFields,thermal,objective,score,clamp,dist});
});
