/* After the Storm: deterministic fictional resource-routing puzzle. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.AfterStorm=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const OFF=0,A=1,B=2,RELAY=2,BLITZ_SECONDS=30,STORAGE_KEY='after-the-storm.v1';
  const DISTRICTS=[
    {id:'clinic',name:'Clinic',short:'CLINIC',icon:'cross',need:2,points:3,x:145,y:154},
    {id:'pump',name:'Water pump',short:'PUMP',icon:'water',need:1,points:2,x:115,y:287},
    {id:'radio',name:'Radio tower',short:'RADIO',icon:'radio',need:1,points:2,x:287,y:112},
    {id:'shelter',name:'Shelter',short:'SHELTER',icon:'shelter',need:2,points:3,x:283,y:295},
    {id:'homes',name:'Homes',short:'HOMES',icon:'homes',need:2,points:3,x:535,y:148},
    {id:'market',name:'Market',short:'MARKET',icon:'market',need:1,points:2,x:654,y:281},
    {id:'tram',name:'Transit',short:'TRANSIT',icon:'tram',need:2,points:3,x:535,y:288},
    {id:'school',name:'School',short:'SCHOOL',icon:'school',need:1,points:2,x:655,y:147}
  ];
  const t=(supply,a,b,required,event,demand={},routes={})=>({supply,a,b,required,event,demand,routes});
  const m=(name,zone,description,tip,active,routes,battery,charge,relays,min,medals,turns)=>({name,zone,description,tip,active,routes,battery,charge,relays,min,medals,turns});
  // All figures are abstract game units. Each forecast is fully visible before a turn is committed.
  const MISSIONS=[
    m('First Light','01 · FOUNDATION','Restore the clinic and water pump through a short supply drought. Can you save enough energy for the stormy second turn?','Turn one supplies 5. The clinic and pump need 3; bank the remaining 2. Turning on the optional market now leaves too little for turn two.',[0,1,5],[3,1,2],3,0,0,0,[0,1,2],[
      t(5,3,3,[0,1],'A brief supply surplus'),t(1,3,3,[0,1],'Storm cuts generation'),t(4,3,3,[0,1],'The clouds begin to clear')]),
    m('Switchyard','02 · FOUNDATION','A narrow west feeder forces you to move the clinic to the east. Balance the loads and restore a few optional buildings.','Select West or East on each building. A flexible building can switch; a fixed building has only one route.',[0,1,2,4,5],[3,1,2,2,1],3,1,0,2,[2,5,8],[
      t(5,2,4,[0,1,2],'West line limited'),t(4,4,2,[0,1,2],'East line limited'),t(6,3,4,[0,1,2],'Generation recovering'),t(4,4,3,[0,1,2],'Evening demand')]),
    m('Lantern District','03 · FOUNDATION','Keep three essentials online and earn at least four community points despite a mid-mission energy shortage.','Community points count only for optional powered sites. Save energy when the next forecast is low.',[0,1,2,3,5],[3,1,2,3,2],4,0,0,4,[4,5,7],[
      t(6,4,4,[0,1,2],'Storage opportunity'),t(2,3,3,[0,1,2],'Low wind'),t(6,4,4,[0,1,2],'Partial recovery'),t(6,4,4,[0,1,2],'Neighborhood reopening')]),
    m('Bridge Out','04 · RESPONSE','One damaged feeder needs a temporary mobile relay. Hold a relay charge for the critical bottleneck.','A relay adds +2 capacity to one feeder for just this turn. It costs one relay charge, not electricity.',[0,1,2,3,5],[1,1,2,3,2],4,1,1,2,[2,7,10],[
      t(6,3,3,[0,1,2],'Clear routes'),t(4,1,4,[0,1,2],'West feeder damaged'),t(5,3,3,[0,1,2],'West reopens'),t(6,4,3,[0,1,2],'Recovery window')]),
    m('Shelter Surge','05 · RESPONSE','A cold front makes the shelter essential in turn three. Its demand rises while generation falls.','Check amber forecast tiles for changing essentials. A future mandatory load may require more reserve than the next supply drop alone.',[0,1,2,3,4,5],[3,1,2,3,2,1],5,1,1,4,[4,8,12],[
      t(7,4,5,[0,1,2],'Warm evening'),t(6,3,5,[0,1,2],'Cold front forecast'),t(3,5,4,[0,1,2,3],'Shelter surge',{3:3}),t(7,4,5,[0,1,2],'Cold front passes'),t(6,4,4,[0,1,2],'Homes request power')]),
    m('Night Transit','06 · RESPONSE','Transit, school and markets compete for the same remaining budget. Restore enough community points across five turns.','Optional buildings have different energy costs and point values. Choose combinations, not just the highest point building.',[0,1,2,4,5,6,7],[3,1,2,2,1,3,3],5,0,1,7,[7,11,15],[
      t(7,4,5,[0,1,2],'Transit resumes'),t(4,3,4,[0,1,2],'Peak load'),t(6,5,3,[0,1,2],'East bottleneck'),t(3,4,4,[0,1,2],'Supply dip'),t(8,5,5,[0,1,2],'Late recovery')]),
    m('Dual Blackout','07 · GRID MASTER','Two outages interrupt different feeders. The emergency clinic and water pump must never lose power.','A relay can bridge an offline feeder only for one turn. Save both charges for the forecast outages.',[0,1,2,3,4,5],[1,1,2,3,2,1],5,1,2,5,[5,12,17],[
      t(7,4,4,[0,1,2],'Grid balanced'),t(5,1,4,[0,1,2],'West relay needed'),t(6,4,4,[0,1,2],'Repair crews arrive'),t(4,4,0,[0,1,2],'East feeder offline'),t(7,5,5,[0,1,2],'City reopens')]),
    m('Battery Winter','08 · GRID MASTER','Storage is limited and two low-generation turns arrive in succession. Keep the clinic, pump and radio online.','Capacity caps stored energy. Plan two turns ahead and avoid wasting surplus in a full battery.',[0,1,2,3,4,5,7],[3,1,2,3,2,1,3],4,2,1,6,[6,8,10],[
      t(7,4,5,[0,1,2],'Cold but windy'),t(2,3,4,[0,1,2],'Wind stalls'),t(2,4,3,[0,1,2],'Still air'),t(7,3,5,[0,1,2],'Wind returns'),t(5,4,4,[0,1,2],'Evening recovery')]),
    m('Split River','09 · GRID MASTER','Districts change connections when a river crossing is closed. Keep the rotating essential sites connected.','A route marked unavailable cannot be used this turn. The map and next forecasts show which routes are restricted.',[0,1,2,3,4,5,6],[3,3,2,3,2,1,3],6,1,2,6,[6,13,18],[
      t(8,5,4,[0,1,2],'Crossing open'),t(5,3,5,[0,1,3],'Crossing closure',{3:2},{0:2,1:1,3:2}),t(6,4,3,[0,2,3],'Westward redirect',{3:2},{0:1,3:2}),t(3,4,5,[0,1,2],'Low generation'),t(8,4,5,[0,1,2,3],'Recovery surge'),t(7,5,4,[0,1,2],'Crossing reopened')]),
    m('Shelter Chain','10 · GRID MASTER','Two shelters become critical in alternating turns. Competing feeder limits force precise routing.','Think of the clinic, pump, radio and shelter as non-negotiable only on the forecast turns marked essential.',[0,1,2,3,4,5,6,7],[3,1,2,3,2,3,3,3],6,2,2,9,[9,14,19],[
      t(8,4,5,[0,1,2],'Community opening'),t(6,3,4,[0,1,2,3],'Shelter essential',{3:3}),t(7,5,3,[0,1,2,7],'School shelter request',{7:2}),t(4,4,4,[0,1,3],'Emergency demand'),t(7,4,5,[0,1,2,3],'Restoration crews'),t(8,5,5,[0,1,2],'Wide recovery')]),
    m('The Second Storm','11 · NIGHT SHIFT','A second front changes critical sites, route availability, and total power across seven forecast turns.','Relays and battery reserves are different resources. An unused relay cannot add energy; an extra battery unit cannot lift a feeder cap.',[0,1,2,3,4,5,6,7],[3,1,2,3,2,3,3,3],6,1,2,8,[8,10,12],[
      t(8,4,5,[0,1,2],'Clear weather'),t(5,3,4,[0,1,2,3],'Before the front'),t(3,2,5,[0,1,2],'Heavy rain',{0:3},{0:2}),t(6,4,2,[0,1,2,7],'East bottleneck',{7:2},{7:1}),t(4,4,4,[0,1,3],'Shelter demand',{3:3}),t(8,5,5,[0,1,2],'Storm breaks'),t(7,5,4,[0,1,2],'Restoration')]),
    m('Dawn Protocol','12 · NIGHT SHIFT','The whole city is in play. Six essential combinations, two route closures and a high community target make this the master challenge.','Use the full forecast. Trade optional points against stored energy, route flexibility and your final relay charges.',[0,1,2,3,4,5,6,7],[3,1,2,3,2,3,3,3],7,2,3,12,[12,14,17],[
      t(9,5,5,[0,1,2],'Night restoration begins'),t(5,3,5,[0,1,2,3],'Shelter essential',{3:3}),t(4,5,2,[0,1,2,7],'East constrained',{7:2},{7:1}),t(7,2,5,[0,1,2],'West bridge closed',{0:3},{0:2}),t(3,4,5,[0,1,3],'Last supply drop',{3:3}),t(9,5,5,[0,1,2],'Daylight returns'),t(8,5,5,[0,1,2,7],'Final restoration')])
  ];
  const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
  function create(index=0,mode='plan'){
    index=Number.isInteger(index)&&index>=0&&index<MISSIONS.length?index:0;
    mode=mode==='blitz'?'blitz':'plan';const mission=MISSIONS[index];
    return {index,mode,mission,turn:0,charge:mission.charge,relays:mission.relays,score:0,history:[],status:'playing',reason:'',medal:0};
  }
  const current=s=>s.mission.turns[clamp(s.turn,0,s.mission.turns.length-1)];
  const empty=s=>Array(s.mission.active.length).fill(OFF);
  const district=(s,i)=>DISTRICTS[s.mission.active[i]];
  const need=(s,i)=>{const v=current(s).demand[district(s,i).id]??current(s).demand[s.mission.active[i]];return Number.isInteger(v)?v:district(s,i).need;};
  const mask=(s,i)=>{const override=current(s).routes[s.mission.active[i]];return Number.isInteger(override)?s.mission.routes[i]&override:s.mission.routes[i];};
  const essential=(s,i)=>current(s).required.includes(s.mission.active[i]);
  function planRoute(s,plan,i,route){const next=Array.isArray(plan)&&plan.length===s.mission.active.length?plan.slice():empty(s);if(Number.isInteger(i)&&i>=0&&i<next.length&&[OFF,A,B].includes(route)&&(route===OFF||(mask(s,i)&route)))next[i]=route;return next;}
  function cycle(s,plan,i){if(!Array.isArray(plan)||plan.length!==s.mission.active.length||!Number.isInteger(i)||i<0||i>=plan.length)return empty(s);const old=plan[i]||OFF;const options=[OFF,...[A,B].filter(r=>mask(s,i)&r)];return planRoute(s,plan,i,options[(options.indexOf(old)+1)%options.length]);}
  function evaluate(s,plan,relay=OFF){
    const f=current(s),validRelay=[OFF,A,B].includes(relay)&&(relay===OFF||s.relays>0);
    const capA=f.a+(validRelay&&relay===A?RELAY:0),capB=f.b+(validRelay&&relay===B?RELAY:0);
    let a=0,b=0,points=0;const missing=[],invalid=[];
    if(!Array.isArray(plan)||plan.length!==s.mission.active.length){return {ok:false,a:0,b:0,total:0,capA,capB,available:f.supply+s.charge,nextCharge:s.charge,points:0,missing:[],invalid:['plan'],reason:'Invalid route plan.'};}
    for(let i=0;i<plan.length;i++){const r=plan[i],d=district(s,i);if(![OFF,A,B].includes(r)||r!==OFF&&!(mask(s,i)&r)){invalid.push(d.name);continue;}if(r===OFF){if(essential(s,i))missing.push(d.name);continue;}if(r===A)a+=need(s,i);else b+=need(s,i);if(!essential(s,i))points+=d.points;}
    const total=a+b,available=f.supply+s.charge,nextCharge=clamp(available-total,0,s.mission.battery);
    let reason='Plan ready. '+(total<f.supply?'Store the spare energy.':total>f.supply?'Use '+(total-f.supply)+' battery units.':'Generation covers the load.');
    if(!validRelay)reason='No valid relay charge available.';
    else if(invalid.length)reason='Unavailable route: '+invalid.join(', ')+'.';
    else if(missing.length)reason='Essential sites offline: '+missing.join(', ')+'.';
    else if(a>capA)reason='West feeder overloaded by '+(a-capA)+' units.';
    else if(b>capB)reason='East feeder overloaded by '+(b-capB)+' units.';
    else if(total>available)reason='Energy shortfall: '+(total-available)+' units.';
    const ok=validRelay&&invalid.length===0&&missing.length===0&&a<=capA&&b<=capB&&total<=available;
    return {ok,a,b,total,capA,capB,available,nextCharge,points,missing,invalid,reason,relay,generated:f.supply};
  }
  function commit(s,plan,relay=OFF){
    if(s.status!=='playing')return s;const e=evaluate(s,plan,relay);
    if(!e.ok)return {...s,status:'lost',reason:e.reason};
    const history=s.history.concat([{turn:s.turn,chargeBefore:s.charge,chargeAfter:e.nextCharge,points:e.points,total:e.total,a:e.a,b:e.b,relay,plan:plan.slice()}]);
    const next={...s,turn:s.turn+1,charge:e.nextCharge,relays:s.relays-(relay?1:0),score:s.score+e.points,history,reason:'Turn secured. '+e.points+' community points earned.'};
    if(next.turn>=s.mission.turns.length){
      if(next.score<s.mission.min)return {...next,status:'lost',reason:'Essentials survived, but community target fell short by '+(s.mission.min-next.score)+' points.'};
      const medal=next.score>=s.mission.medals[2]?3:next.score>=s.mission.medals[1]?2:1;
      return {...next,status:'won',medal,reason:'Recovery complete! All essential services stayed online.'};
    }return next;
  }
  function expire(s){return s.status==='playing'?{...s,status:'lost',reason:'Blitz time expired. Try a faster plan or untimed Strategy mode.'}:s;}
  function sanitizeRecords(raw){
    if(typeof raw!=='string'||raw.length>9000)return null;try{const v=JSON.parse(raw);if(!v||v.version!==1||!Array.isArray(v.plan)||!Array.isArray(v.blitz)||v.plan.length!==MISSIONS.length||v.blitz.length!==MISSIONS.length)return null;
      const valid=r=>r===null||r&&typeof r==='object'&&Number.isInteger(r.points)&&r.points>=0&&r.points<=500&&Number.isInteger(r.medal)&&r.medal>=1&&r.medal<=3;
      if(!v.plan.every(valid)||!v.blitz.every(valid))return null;
      return {version:1,plan:v.plan.map(r=>r?{points:r.points,medal:r.medal}:null),blitz:v.blitz.map(r=>r?{points:r.points,medal:r.medal}:null)};
    }catch{return null;}
  }
  const blankRecords=()=>({version:1,plan:Array(MISSIONS.length).fill(null),blitz:Array(MISSIONS.length).fill(null)});
  function record(records,s){const safe=sanitizeRecords(JSON.stringify(records))||blankRecords();if(s.status!=='won')return safe;const a=safe[s.mode],old=a[s.index];a[s.index]={points:Math.max(old?.points||0,s.score),medal:Math.max(old?.medal||0,s.medal)};return safe;}
  return Object.freeze({OFF,A,B,RELAY,BLITZ_SECONDS,STORAGE_KEY,DISTRICTS,MISSIONS,create,current,empty,district,need,mask,essential,planRoute,cycle,evaluate,commit,expire,sanitizeRecords,blankRecords,record});
});
