(function(){
  'use strict';
  const G=globalThis.AfterStorm, by=id=>document.getElementById(id);
  const SVG='http://www.w3.org/2000/svg', routeNames=['Off','West','East'];
  const medalNames=['—','BRONZE','SILVER','GOLD'];
  const iconPaths={
    cross:'M-4-15H4V-7H12V1H4V9H-4V1H-12V-7H-4Z',
    water:'M0-16C-6-7-12-1-12 6a12 12 0 0 0 24 0C12-1 6-7 0-16ZM-5 7c0 2 2 5 5 5',
    radio:'M0-12 12 14M0-12-12 14M-10 14H10M-7 5H7M0-19V-13M-17-14Q-9-5-17 4M17-14Q9-5 17 4',
    shelter:'M-15-3 0-16 15-3M-11-4V13H11V-4M-4 13V4H4V13',
    homes:'M-16-1-6-10 4-1V12H-15V-1M1-3 10-13 19-3V12H8M-9 4h5M13 3h4',
    market:'M-16-6H16L13-14H-13ZM-14-6V13H14V-6M-8-6V0M0-6V0M8-6V0M-4 13V5H4V13',
    tram:'M-12-12H12V9H-12ZM-8-7H8V1H-8ZM-7 9l-4 5M7 9l4 5M-7 5h1M6 5h1',
    school:'M-16-6 0-15 16-6M-13-4V12H13V-4M-6 12V2M6 12V2M-3-7H3M-11-1H11'
  };
  let mission=0,mode='plan',state=G.create(),plan=G.empty(state),relay=G.OFF,screen='brief';
  let clockRemaining=G.BLITZ_SECONDS,deadline=0,timerHandle=null,storageOK=true;
  let records=G.blankRecords();
  try{const raw=localStorage.getItem(G.STORAGE_KEY);if(raw!==null){const safe=G.sanitizeRecords(raw);if(safe)records=safe;else setStorageNote('Saved medals were invalid; starting a clean session.');}}catch{storageOK=false;setStorageNote('Storage unavailable; medals stay in this tab.');}
  let rowEls=[],mapEls=[],lineEls=[],westHub=null,eastHub=null;
  function setText(id,value){const el=by(id);if(el.textContent!==String(value))el.textContent=String(value);}
  function setStorageNote(v){setText('storage-note',v);}
  function saveRecords(){if(!storageOK)return;try{localStorage.setItem(G.STORAGE_KEY,JSON.stringify(records));setStorageNote('Medals saved locally in this browser.');}catch{storageOK=false;setStorageNote('Storage unavailable; medals stay in this tab.');}}
  function el(tag,className,text){const e=document.createElement(tag);if(className)e.className=className;if(text!==undefined)e.textContent=String(text);return e;}
  function svg(tag,attrs={},text){const e=document.createElementNS(SVG,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));if(text!==undefined)e.textContent=String(text);return e;}
  function medalLabel(n){return medalNames[n]||'—';}
  function readBest(){return records[mode][mission];}
  function syncCampaign(){const list=records[mode];const wins=list.filter(Boolean).length;setText('campaign',String(wins).padStart(2,'0')+' / '+G.MISSIONS.length);by('campaign-bar').max=G.MISSIONS.length;by('campaign-bar').value=wins;setText('best-medal',readBest()?medalLabel(readBest().medal)+' · '+readBest().points:'—');}
  function refreshMissionSelect(){const select=by('mission');select.replaceChildren();G.MISSIONS.forEach((m,i)=>{const option=el('option','',String(i+1).padStart(2,'0')+' · '+m.name+(records[mode][i]?' · '+medalLabel(records[mode][i].medal):''));option.value=String(i);select.append(option);});select.value=String(mission);by('mode').value=mode;}
  function syncControls(){const busy=screen==='play'||screen==='paused';by('mission').disabled=busy;by('mode').disabled=busy;by('pause').disabled=!busy;setText('pause',screen==='paused'?'Resume':'Pause');by('clear').disabled=screen!=='play';by('hint').disabled=screen!=='play';by('commit').disabled=screen!=='play';}
  function stopTimer(){if(timerHandle!==null){clearInterval(timerHandle);timerHandle=null;}}
  function renderClock(){const blitz=mode==='blitz';by('clock-bar').hidden=!blitz;setText('clock-label',blitz?'BLITZ · SEC':'STRATEGY');setText('clock-value',blitz?Math.max(0,clockRemaining).toFixed(1):'∞');by('clock').classList.toggle('urgent',blitz&&clockRemaining<=10);by('clock-bar').value=Math.max(0,clockRemaining);}
  function tick(){if(screen!=='play'||mode!=='blitz')return;clockRemaining=Math.max(0,(deadline-performance.now())/1000);renderClock();if(clockRemaining<=0){state=G.expire(state);finish();}}
  function startTimer(reset=true){stopTimer();if(reset)clockRemaining=G.BLITZ_SECONDS;if(mode==='blitz'&&screen==='play'){deadline=performance.now()+clockRemaining*1000;timerHandle=setInterval(tick,100);}renderClock();}
  function brief(){stopTimer();state=G.create(mission,mode);plan=G.empty(state);relay=G.OFF;screen='brief';clockRemaining=G.BLITZ_SECONDS;refreshMissionSelect();renderAll();}
  function launch(){
    if(screen==='paused'){resume();return;}
    state=G.create(mission,mode);plan=G.empty(state);relay=G.OFF;screen='play';renderAll();startTimer(true);
    const first=rowEls[0]?.buttons[0];if(first)first.focus({preventScroll:true});
  }
  function pause(){if(screen!=='play')return;if(mode==='blitz'){clockRemaining=Math.max(0,(deadline-performance.now())/1000);if(clockRemaining<=0){state=G.expire(state);finish();return;}}stopTimer();screen='paused';renderOverlay();syncControls();syncPlan();renderClock();}
  function resume(){if(screen!=='paused')return;screen='play';renderOverlay();syncControls();syncPlan();startTimer(false);}
  function finish(){stopTimer();screen='result';if(state.status==='won'){records=G.record(records,state);saveRecords();}refreshMissionSelect();renderAll();}
  function setRoute(i,r){if(screen!=='play')return;plan=G.planRoute(state,plan,i,r);syncPlan();}
  function cycleRoute(i){if(screen!=='play')return;plan=G.cycle(state,plan,i);syncPlan();}
  function choiceRelay(r){if(screen!=='play'||![0,1,2].includes(r)||r!==0&&state.relays<=0)return;relay=r;syncPlan();}
  function commit(){
    if(screen!=='play')return;if(mode==='blitz'){tick();if(screen!=='play')return;}
    state=G.commit(state,plan,relay);if(state.status!=='playing'){finish();return;}
    plan=G.empty(state);relay=G.OFF;by('hint-text').hidden=true;renderAll();startTimer(true);
  }
  function buildMap(){
    const routes=by('route-lines'),hubs=by('map-hubs'),buildings=by('map-buildings');routes.replaceChildren();hubs.replaceChildren();buildings.replaceChildren();mapEls=[];lineEls=[];
    for(const [r,x,n] of [[1,180,'WEST'],[2,580,'EAST']]){
      const g=svg('g'),rect=svg('rect',{x:x-48,y:24,width:96,height:43,rx:9,class:'hub-box '+(r===1?'west':'east')});
      const name=svg('text',{x,y:42,class:'hub-name'},n+' FEEDER'),value=svg('text',{x,y:58,class:'hub-value '+(r===2?'east':'')},'0');g.append(rect,name,value);hubs.append(g);if(r===1)westHub=value;else eastHub=value;
    }
    const batt=svg('g');batt.append(svg('rect',{x:344,y:24,width:72,height:43,rx:9,class:'hub-box'}),svg('text',{x:380,y:42,class:'hub-name'},'RESERVE'),svg('text',{x:380,y:58,class:'hub-value',id:'map-battery'},'0'));hubs.append(batt);
    for(let i=0;i<state.mission.active.length;i++){
      const d=G.district(state,i),lines=[];
      for(const r of [1,2]){
        if(!(G.mask(state,i)&r))continue;
        const from=r===1?180:580,wind=r===1?-16:16;
        const p=svg('path',{d:'M'+from+' 67 C '+from+' '+(83+i*3)+' '+(d.x+wind)+' '+(d.y-63)+' '+d.x+' '+(d.y-28),class:'route-line '+(r===1?'west':'east')});
        routes.append(p);lines.push({route:r,p});
      }
      lineEls.push(lines);
      const g=svg('g',{class:'building'+(G.essential(state,i)?' essential':''),transform:'translate('+d.x+' '+d.y+')',role:'button',tabindex:'0','aria-label':d.name});
      g.dataset.index=String(i);
      g.append(svg('rect',{x:-43,y:-35,width:86,height:64,rx:10,class:'tile'}),svg('rect',{x:-32,y:-27,width:64,height:45,rx:6,class:'roof'}));
      g.append(svg('path',{d:iconPaths[d.icon],class:'icon',transform:'translate(0 -4)'}));
      g.append(svg('rect',{x:-25,y:9,width:7,height:6,rx:2,class:'window'}),svg('rect',{x:18,y:9,width:7,height:6,rx:2,class:'window'}));
      g.append(svg('circle',{cx:34,cy:-27,r:5,class:'required-dot'}),svg('text',{x:0,y:25,class:'route-text'},'OFF'),svg('text',{x:0,y:41,class:'label'},d.short),svg('text',{x:0,y:53,class:'load'},G.need(state,i)+' ENERGY'));
      g.addEventListener('click',()=>cycleRoute(i));g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();cycleRoute(i);}});buildings.append(g);
      mapEls.push({g,route:g.querySelector('.route-text')});
    }
  }
  function buildRows(){
    const districts=by('districts');districts.replaceChildren();rowEls=[];
    for(let i=0;i<state.mission.active.length;i++){
      const d=G.district(state,i),row=el('div','district-row'+(G.essential(state,i)?' essential':''));
      const label=el('div','district-label'),name=el('strong','',String(i+1)+'. '+d.name),small=el('small','',G.need(state,i)+' energy · ');
      const priority=el('span',G.essential(state,i)?'req':'optional',G.essential(state,i)?'ESSENTIAL':'+'+d.points+' pts');small.append(priority);label.append(name,small);
      const choices=el('div','route-buttons');choices.setAttribute('role','group');choices.setAttribute('aria-label',d.name+' power route');const buttons=[];
      for(const r of [0,1,2]){const b=el('button','',routeNames[r]);b.type='button';b.dataset.route=String(r);b.setAttribute('aria-label',d.name+': '+routeNames[r]);b.addEventListener('click',()=>setRoute(i,r));choices.append(b);buttons.push(b);}
      row.append(label,choices);districts.append(row);rowEls.push({row,buttons});
    }
  }
  function buildForecast(){
    const list=by('forecast');list.replaceChildren();
    state.mission.turns.forEach((f,i)=>{
      const card=el('div','forecast-card'+(i===state.turn?' active':i<state.turn?' done':''));
      const required=f.required.map(id=>G.DISTRICTS[id].short),load=f.required.reduce((n,id)=>n+(Number.isInteger(f.demand[id])?f.demand[id]:G.DISTRICTS[id].need),0);
      const extra=Object.entries(f.routes).map(([id,r])=>G.DISTRICTS[Number(id)].short+' '+(r===1?'→W':r===2?'→E':'')).join(', ');
      card.append(el('span','f-turn',(i===state.turn?'NOW · ':'TURN ')+String(i+1).padStart(2,'0')),el('strong','f-supply',f.supply+' ⚡'),el('span','f-routes','WEST '+f.a+' / EAST '+f.b),el('span','f-required','Essential '+load+': '+required.join(', ')),el('span','f-event',f.event+(extra?' · '+extra:'')));
      list.append(card);
    });
  }
  function renderHistory(){
    const list=by('history');list.replaceChildren();if(!state.history.length)list.append(el('li','',screen==='brief'?'Mission not started.':'No turns committed yet.'));
    for(const h of state.history){const li=el('li');li.append(el('strong','', 'Turn '+(h.turn+1)+': '),document.createTextNode('used '+h.total+' units; battery '+h.chargeBefore+' → '+h.chargeAfter+'; +'+h.points+' community pts'+(h.relay?' · '+routeNames[h.relay]+' relay used':'')+'.'));list.append(li);}
    if(state.status==='lost')list.append(el('li','',state.reason));
  }
  function renderOverlay(){
    const overlay=by('overlay');overlay.hidden=screen==='play';by('next').hidden=!(screen==='result'&&state.status==='won'&&mission<G.MISSIONS.length-1);
    const m=state.mission,base='TARGET '+m.min+' PTS · GOLD '+m.medals[2]+' PTS · '+m.turns.length+' TURNS';
    if(screen==='brief'){setText('brief-tag','MISSION BRIEF · '+mode.toUpperCase());setText('brief-title',m.name);setText('brief-copy',m.description);setText('brief-tip',m.tip);setText('brief-stats',base);setText('launch','Begin restoration →');}
    else if(screen==='paused'){setText('brief-tag','OPERATIONS PAUSED');setText('brief-title','Pause for a plan');setText('brief-copy','Your route choices and remaining resources are preserved.');setText('brief-tip',mode==='blitz'?clockRemaining.toFixed(1)+' seconds remain in this turn.':'Resume whenever you are ready.');setText('brief-stats',base);setText('launch','Resume operation →');}
    else if(screen==='result'){const win=state.status==='won';setText('brief-tag',win?'CITY RESTORED':'MISSION INCOMPLETE');setText('brief-title',win?medalLabel(state.medal)+' recovery':'Return to command');setText('brief-copy',state.reason);setText('brief-tip',win?'Replay for a stronger record or move to the next sector.':m.tip);setText('brief-stats',state.score+' COMMUNITY PTS · '+state.history.length+' / '+m.turns.length+' TURNS SECURED');setText('launch',win?'Replay sector ↻':'Try again ↻');}
  }
  function syncPlan(){
    const f=G.current(state),e=G.evaluate(state,plan,relay),playing=screen==='play';
    setText('generated',f.supply);setText('battery',state.charge+' / '+state.mission.battery);by('battery-bar').max=state.mission.battery;by('battery-bar').value=state.charge;
    setText('demand',e.total+' / '+e.available);setText('energy-note',e.total>e.available?'Energy shortfall':'Energy available');setText('score',state.score);setText('target','Target '+state.mission.min+' · Gold '+state.mission.medals[2]);
    setText('west-value',e.a+' / '+e.capA);setText('east-value',e.b+' / '+e.capB);by('west-bar').max=Math.max(1,e.capA);by('west-bar').value=Math.min(e.a,Math.max(1,e.capA));by('east-bar').max=Math.max(1,e.capB);by('east-bar').value=Math.min(e.b,Math.max(1,e.capB));
    by('west-bar').parentElement.classList.toggle('over',e.a>e.capA);by('east-bar').parentElement.classList.toggle('over',e.b>e.capB);
    westHub.textContent=e.a+' / '+e.capA;eastHub.textContent=e.b+' / '+e.capB;const mapBattery=by('map-battery');if(mapBattery)mapBattery.textContent=state.charge+' / '+state.mission.battery;
    let ready=0,required=0;for(let i=0;i<rowEls.length;i++){
      const r=plan[i],d=G.district(state,i),must=G.essential(state,i);
      if(must){required++;if(r!==0)ready++;}
      const row=rowEls[i];row.row.classList.toggle('powered',r!==0);
      for(let j=0;j<row.buttons.length;j++){const b=row.buttons[j];b.disabled=!playing||j!==0&&!(G.mask(state,i)&j);b.setAttribute('aria-pressed',String(j===r));}
      const me=mapEls[i];me.g.classList.toggle('powered',r!==0);me.g.classList.toggle('west',r===1);me.g.classList.toggle('east',r===2);
      const over=r===1&&e.a>e.capA||r===2&&e.b>e.capB;me.g.classList.toggle('overloaded',over);me.route.textContent=r?routeNames[r].toUpperCase():'OFF';
      me.g.setAttribute('aria-label',d.name+', '+(must?'essential':'optional')+', '+G.need(state,i)+' energy, route '+routeNames[r]);me.g.setAttribute('aria-disabled',String(!playing));
      for(const l of lineEls[i]){l.p.classList.toggle('powered',l.route===r);l.p.classList.toggle('overloaded',l.route===r&&over);}
    }
    setText('required-count',ready+' / '+required+' ready');setText('relay-count',state.relays+' charge'+(state.relays===1?'':'s'));
    for(const b of document.querySelectorAll('[data-relay]')){const v=Number(b.dataset.relay);b.disabled=!playing||v!==0&&state.relays<=0;b.setAttribute('aria-pressed',String(v===relay));}
    setText('next-battery',e.ok?e.nextCharge+' / '+state.mission.battery:'—');setText('next-score','+'+e.points);
    const v=by('validation');v.classList.toggle('good',playing&&e.ok);v.classList.toggle('bad',playing&&!e.ok);
    setText('validation',playing?e.reason+(e.ok?'':' Committing this plan ends the mission.'):screen==='result'?state.reason:screen==='paused'?'Operations paused.':'Begin the mission to route power.');
  }
  function renderAll(){
    setText('zone',state.mission.zone);setText('sector-name',state.mission.name);setText('event',G.current(state).event);
    setText('turn-counter',String(Math.min(state.turn+1,state.mission.turns.length)).padStart(2,'0')+' / '+String(state.mission.turns.length).padStart(2,'0'));
    buildMap();buildRows();buildForecast();renderHistory();renderOverlay();syncControls();syncCampaign();syncPlan();renderClock();
  }
  function bind(){
    by('mission').addEventListener('change',()=>{const n=Number(by('mission').value);if(Number.isInteger(n)&&n>=0&&n<G.MISSIONS.length&&screen!=='play'&&screen!=='paused'){mission=n;brief();}});
    by('mode').addEventListener('change',()=>{if(screen!=='play'&&screen!=='paused'){mode=by('mode').value==='blitz'?'blitz':'plan';brief();}});
    by('launch').addEventListener('click',launch);by('restart').addEventListener('click',brief);by('pause').addEventListener('click',()=>screen==='paused'?resume():pause());by('commit').addEventListener('click',commit);
    by('next').addEventListener('click',()=>{if(screen==='result'&&state.status==='won'&&mission<G.MISSIONS.length-1){mission++;brief();}});
    by('clear').addEventListener('click',()=>{if(screen==='play'){plan=G.empty(state);relay=0;syncPlan();}});
    by('hint').addEventListener('click',()=>{if(screen==='play'){const h=by('hint-text');h.hidden=!h.hidden;setText('hint-text',state.mission.tip);}});
    for(const b of document.querySelectorAll('[data-relay]'))b.addEventListener('click',()=>choiceRelay(Number(b.dataset.relay)));
    by('manual').addEventListener('click',()=>{pause();by('manual-dialog').showModal();});by('close-manual').addEventListener('click',()=>by('manual-dialog').close());
    by('reset-saves').addEventListener('click',()=>{if(!window.confirm('Clear only After the Storm medals in this browser?'))return;try{localStorage.removeItem(G.STORAGE_KEY);}catch{storageOK=false;}records=G.blankRecords();refreshMissionSelect();syncCampaign();setStorageNote(storageOK?'Saved medals cleared.':'Session medals cleared; storage unavailable.');});
    window.addEventListener('keydown',e=>{if(by('manual-dialog').open||['SELECT','INPUT','TEXTAREA'].includes(e.target?.tagName))return;if((e.key==='p'||e.key==='P')&&!e.repeat&&(screen==='play'||screen==='paused')){e.preventDefault();screen==='paused'?resume():pause();return;}if(screen==='play'&&/^[1-8]$/.test(e.key)){const i=Number(e.key)-1;if(i<state.mission.active.length){e.preventDefault();cycleRoute(i);}}});
    document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
  }
  bind();brief();
})();
