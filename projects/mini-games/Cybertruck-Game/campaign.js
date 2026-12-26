// The first goal and the required finish position open the next race.
// The other two stars can be earned on separate successful attempts.
const Campaign = (() => {
  const worlds=[
    {name:'City Highway',short:'City',pace:63,color:'#53e1ff'},
    {name:'Arizona Desert',short:'Desert',pace:48,color:'#ffac64'},
    {name:'Forest Adventure',short:'Forest',pace:49,color:'#6be6af'},
    {name:'Snowy Banff',short:'Banff',pace:46,color:'#a4d3ff'},
    {name:'Cyber City',short:'Cyber',pace:70,color:'#e1a2ff'}
  ];
  const ordinal=n=>n+(['th','st','nd','rd'][n]||'th');
  const clock=seconds=>{
    const ticks=Math.round(seconds*100);
    return Math.floor(ticks/6000)+':'+String(Math.floor(ticks/100)%60).padStart(2,'0')+'.'+String(ticks%100).padStart(2,'0');
  };
  const rules={
    place:   [n=>n===1?'Win the race':'Finish '+ordinal(n)+' or better',g=>g.place,(v,n)=>v<=n,ordinal],
    charge:  [n=>'Finish with more than '+n+'% battery',g=>g.p.charge,(v,n)=>v>n,v=>Math.ceil(v*10)/10+'%'],
    hits:    [()=>'Take at most one hit',g=>g.local.crashes,(v,n)=>v<=n,v=>v+(v===1?' hit':' hits')],
    time:    [n=>'Finish in '+clock(n)+' or less',g=>g.time,(v,n)=>v<=n,clock],
    clean:   [()=>'Finish without a collision',g=>g.local.crashes,v=>v===0,v=>v+(v===1?' hit':' hits')],
    passes:  [n=>'Overtake '+n+' vehicles'],
    spins:   [n=>'Complete '+n+(n===1?' spin':' spins')+' (360°)'],
    takedowns:[n=>'Take down '+n+(n===1?' vehicle':' vehicles')],
    jumps:   [n=>'Land '+n+(n===1?' jump':' jumps')],
    pickups: [n=>'Collect '+n+' energy pickups'],
    drifts:  [n=>'Complete '+n+(n===1?' drift':' drifts')],
    boost:   [n=>'Use nitro for '+n+' seconds'],
    combo:   [n=>'Reach a '+n+'× combo'],
    peak:    [n=>'Reach '+n+' mph',g=>g.local.peak,undefined,v=>Math.floor(v)+' mph']
  };
  function goal(spec){
    const [key,num]=spec.split(' '),target=Number(num||0);
    const [title,read=g=>g.local[key],test=(v,n)=>v>=n,format]=rules[key];
    return {key,target,label:title(target),met:g=>test(read(g),target),
      value(g){
        const v=read(g);
        if(format)return format(v);
        return Math.min(target,key==='boost'?Math.floor(v*10)/10:Math.floor(v))+' / '+target;
      }};
  }
  // Distances in metres. Each row is an authored race, including the two
  // optional objectives. Keep their order stable for saved star masks.
  const courses=[
    [
      ['Harbor Sprint',1150,'place 2','passes 9','clean'],
      ['Battery Park',1360,'charge 80','place 2','spins 3'],
      ['Midtown Merge',1540,'passes 12','place 2','boost 8'],
      ['Skyline Express',1720,'time 34','peak 160','clean'],
      ['Slipstream',1850,'place 2','combo 6','pickups 5'],
      ['Tunnel Vision',1970,'spins 5','place 1','clean'],
      ['Dockside Dash',2060,'takedowns 3','time 36','charge 85'],
      ['Crosstown',2240,'boost 11','place 1','passes 27'],
      ['Last Exit',2410,'hits 1','combo 7','time 43'],
      ['Harbor Bridge',2680,'place 1','takedowns 4','clean']
    ],[
      ['Red Sand Run',1420,'jumps 4','place 2','pickups 4'],
      ['Cactus Alley',1580,'place 2','charge 85','combo 5'],
      ['Dry Lake',1710,'peak 130','place 1','drifts 2'],
      ['Saguaro Ridge',1840,'pickups 5','spins 4','time 44'],
      ['Canyon Charge',1960,'charge 88','place 1','jumps 6'],
      ['Dust Devil',2110,'drifts 3','combo 6','clean'],
      ['Mesa Run',2290,'place 2','boost 8','pickups 6'],
      ['Copper Gulch',2440,'time 55','jumps 7','clean'],
      ['High Noon',2630,'jumps 8','peak 140','place 1'],
      ['Red Rock Pass',2850,'place 1','charge 88','combo 7']
    ],[
      ['Timberline',1620,'pickups 5','place 2','clean'],
      ['Cedar Bend',1790,'drifts 3','place 2','boost 6'],
      ['Mill Creek',1920,'place 2','clean','spins 5'],
      ['Fern Hollow',2060,'hits 1','jumps 6','time 47'],
      ['Switchback',2170,'combo 6','place 1','drifts 3'],
      ['Canopy Flight',2360,'jumps 7','charge 88','spins 5'],
      ['Green River',2490,'time 56','place 1','pickups 7'],
      ['Old Growth',2640,'charge 88','clean','combo 7'],
      ['Wildwood',2870,'place 1','boost 10','drifts 4'],
      ['Pine Ridge',3050,'place 1','clean','jumps 9']
    ],[
      ['First Frost',1780,'drifts 3','place 2','pickups 5'],
      ['Icefields',1920,'place 2','charge 88','jumps 6'],
      ['Blue Lake',2070,'boost 8','clean','combo 6'],
      ['Powder Trail',2250,'jumps 7','time 54','spins 5'],
      ['Whiteout',2390,'hits 1','place 1','charge 90'],
      ['Frozen Falls',2560,'time 62','drifts 4','clean'],
      ['Avalanche Run',2780,'place 2','boost 11','combo 7'],
      ['Alpine Slide',2930,'drifts 5','place 1','clean'],
      ['Summit Line',3160,'charge 88','jumps 9','time 76'],
      ['Glacier Peak',3340,'place 1','drifts 5','clean']
    ],[
      ['Neon Launch',2010,'boost 13','place 1','peak 175'],
      ['Circuit Breaker',2200,'takedowns 4','place 1','combo 7'],
      ['Grid Runner',2380,'place 2','charge 88','passes 38'],
      ['Pulse Drive',2560,'peak 180','time 41','clean'],
      ['Static Shock',2710,'combo 8','spins 7','clean'],
      ['Night Market',2880,'passes 38','place 1','pickups 8'],
      ['Overdrive',3080,'time 52','charge 88','takedowns 6'],
      ['Blackout',3290,'charge 90','place 1','clean'],
      ['Light Speed',3540,'place 1','peak 182','combo 9'],
      ['Neon Terminal',3900,'place 1','time 58','clean']
    ]
  ];
  const races=courses.flatMap((rows,world)=>rows.map(([name,length,...goals],i)=>{
    const id=world*10+i;
    const tasks=goals.map(goal);
    return {id,world,number:i+1,name,length,goals:tasks,focus:tasks[0].key,
      cutoff:tasks[0].key==='place'?tasks[0].target:(world===4||i>=6?2:3),
      seed:3931+id*7919,rivals:3+(i>=3?1:0)+(i>=7?1:0),
      pace:worlds[world].pace*(.86+i*.015),difficulty:.16+.08*world+i*.025,
      bend: .9+((id*7)%11)*.024,phase:i*111+world*163,
      climb:.88+((id*3)%7)*.04,traffic:3+world+Math.floor(i/3)};
  }));
  // Older five-stage saves keep access to the first race of each unlocked
  // world. New races and stars are only counted after playing them.
  const index=(n,length,fallback=0)=>Number.isInteger(n)&&n>=0&&n<length?n:fallback;
  const amount=n=>Number.isFinite(n)&&n>=0&&n<=Number.MAX_SAFE_INTEGER;
  function load(save){
    const legacy=save?.won===true?worlds.length-1:index(save?.unlocked,worlds.length);
    const prev=save?.campaign,records={};
    for(const {id,rivals} of races){
      const r=prev?.records?.[id];
      if(!r||!amount(r.time)||!Number.isInteger(r.place)||r.place<1||r.place>rivals+1)continue;
      records[id]={mask:index(r.mask,8),time:r.time,place:r.place};
    }
    return {legacy,records,selected:index(prev?.selected,races.length,legacy*10)};
  }
  function restoreProfile(save,reducedMotion){
    const score=n=>amount(n)?n:0;
    return {
      unlocked:index(save?.unlocked,worlds.length),won:save?.won===true,campaign:load(save),
      high:{rush:score(save?.high?.rush),adventure:score(save?.high?.adventure)},
      level:index(save?.level,11)||1,miles:score(save?.miles),sound:save?.sound!==false,
      renderer:save?.renderer==='3D'?'3D':'Lite',
      graphics:['Battery saver','Eco','Smooth'].includes(save?.graphics)?save.graphics:'Eco',
      reduce:typeof save?.reduce==='boolean'?save.reduce:reducedMotion,camera:index(save?.camera,3)
    };
  }
  const available=(book,id)=>!!races[id]&&(
    (id%10===0&&id/10<=book.legacy)||!!book.records[id-1]||!!book.records[id]);
  const stars=mask=>(mask&1)+((mask>>1)&1)+((mask>>2)&1);
  function totals(book,world){
    let count=0,earned=0;
    for(const r of races){
      if(world!==undefined&&r.world!==world)continue;
      const record=book.records[r.id];
      if(record){count++;earned+=stars(record.mask)}
    }
    return {count,earned};
  }
  function finish(book,g){
    if(!g.clear)return;
    const id=g.race.id,old=book.records[id];
    book.records[id]={mask:(old?.mask||0)|g.medals,time:Math.min(old?.time??Infinity,g.time),
      place:Math.min(old?.place??Infinity,g.place)};
    book.selected=Math.min(races.length-1,id+1);
  }
  function standings(g){
    const list=g.rivals.map(c=>({name:c.rival,time:c.finished,left:Math.ceil(g.finish-c.s)}));
    list.sort((a,b)=>a.time&&b.time?a.time-b.time:a.time?-1:b.time?1:a.left-b.left);
    list.splice(g.place-1,0,{name:'You',time:g.p.s>=g.finish?g.time:0,left:Math.ceil(g.finish-g.p.s)});
    return list;
  }
  return {worlds,races,ordinal,clock,load,restoreProfile,available,finish,totals,stars,standings};
})();
if(typeof module!=='undefined')module.exports=Campaign;
