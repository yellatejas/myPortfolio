(function () {
  'use strict';
  const G=globalThis.OrbitalRescue, by=id=>document.getElementById(id);
  const canvas=by('space'), ctx=canvas.getContext('2d'), W=G.W,H=G.H, TAU=Math.PI*2;
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ratio=Math.min(2,window.devicePixelRatio||1);
  canvas.width=W*ratio;canvas.height=H*ratio;
  const bg=document.createElement('canvas');bg.width=W;bg.height=H;const bgc=bg.getContext('2d');
  const COLORS={cyan:'#66e9eb',green:'#a1f3b5',gold:'#ffd87c',red:'#ff938d',ice:'#b8ddff'};
  function random(seed){return ()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;};}
  const rng=random(371891);
  function circle(c,x,y,r,fill,stroke,width=1){c.beginPath();c.arc(x,y,r,0,TAU);if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}}
  function line(c,points,color,width=1){c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.strokeStyle=color;c.lineWidth=width;c.stroke();}
  function makeBackground() {
    const grad=bgc.createLinearGradient(0,0,W,H);grad.addColorStop(0,'#08182e');grad.addColorStop(.6,'#0a1029');grad.addColorStop(1,'#1d173b');bgc.fillStyle=grad;bgc.fillRect(0,0,W,H);
    for(let i=0;i<7;i++){const x=rng()*W,y=rng()*H,r=120+rng()*220,g=bgc.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,i%2?'#42508b44':'#51407844');g.addColorStop(1,'#1c284000');bgc.fillStyle=g;bgc.fillRect(x-r,y-r,r*2,r*2);}
    for(let i=0;i<240;i++){const x=rng()*W,y=rng()*H,r=.3+rng()*1.35;circle(bgc,x,y,r,i%12===0?'#e2d7ff':i%7===0?'#7da7dc': '#cce7ff'+(50+Math.floor(rng()*130)).toString(16).padStart(2,'0'));if(i%23===0){line(bgc,[[x-4,y],[x+4,y]],'#c4e6ff44');line(bgc,[[x,y-4],[x,y+4]],'#c4e6ff44');}}
    bgc.strokeStyle='#6b9adb12';bgc.lineWidth=1;for(let x=0;x<W;x+=60){bgc.beginPath();bgc.moveTo(x,0);bgc.lineTo(x,H);bgc.stroke();}for(let y=0;y<H;y+=60){bgc.beginPath();bgc.moveTo(0,y);bgc.lineTo(W,y);bgc.stroke();}
    bgc.strokeStyle='#80b6d22e';bgc.strokeRect(10,10,W-20,H-20);
  }
  makeBackground();
  let mission=0,loadout=0,mode=1,s=G.create(),screen='brief',eventId=-1;
  const best=Array(G.M.length).fill(null);let particles=[],lastFrame=performance.now(),acc=0,keys=new Set(),pad=new Map(),pointer=null,clock=0,uiClock=0,lastTick=31;
  const visuals=random(7254);
  const keyNames={ArrowUp:'up',w:'up',W:'up',ArrowDown:'down',s:'down',S:'down',ArrowLeft:'left',a:'left',A:'left',ArrowRight:'right',d:'right',D:'right',' ':'brake',Shift:'boost'};
  let wasBoosting=false;
  const audio=globalThis.OrbitalAudio.create(window,p=>{
    for(const [id,key,label] of [['music','music','Music'],['sound','effects','SFX']]){
      const button=by(id);button.setAttribute('aria-pressed',String(p[key]&&!p.unavailable));
      button.disabled=p.unavailable;setText(id,label+(p.unavailable?' unavailable':p[key]?' on':' off'));
    }
    by('audio-retry').hidden=!p.blocked||p.unavailable;
    by('silent-audio').hidden=!p.silentSupported;
    by('silent-audio').setAttribute('aria-pressed',String(p.silentPlayback));
    setText('silent-audio','Play in Silent Mode: '+(p.silentPlayback?'on':'off'));
  });
  const flightPanel=by('flight-panel'),fullButton=by('fullscreen');
  let expanded=false,fullTransition=false,scrollBefore=0,lastFullExit=-Infinity;
  function nativeFull(){return (document.fullscreenElement||document.webkitFullscreenElement)===flightPanel;}
  function updateFull(on){
    if(on===expanded)return;
    expanded=on;clearControls();
    document.body.classList.toggle('flight-focused',on);
    flightPanel.classList.toggle('flight-focused',on);
    const label=on?'Exit game fullscreen':'Enter game fullscreen';
    fullButton.setAttribute('aria-pressed',String(on));fullButton.setAttribute('aria-label',label);fullButton.title=label;
    lastFrame=performance.now();
    if(on){if(screen==='flight')canvas.focus({preventScroll:true});}
    else{lastFullExit=performance.now();window.scrollTo({top:scrollBefore,behavior:'auto'});fullButton.focus({preventScroll:true});}
  }
  async function toggleFull(){
    if(fullTransition)return;
    fullTransition=true;clearControls();
    try{
      if(expanded){
        if(nativeFull()){
          const exit=document.exitFullscreen||document.webkitExitFullscreen;
          try{if(exit)await exit.call(document);}catch{return;}
          if(nativeFull())return;
        }
        updateFull(false);
      }else{
        scrollBefore=window.scrollY;
        const request=flightPanel.requestFullscreen||flightPanel.webkitRequestFullscreen;
        try{if(request)await request.call(flightPanel);}catch{}
        updateFull(true); // Also provides the viewport-only fallback.
      }
    }finally{fullTransition=false;lastFrame=performance.now();}
  }
  function fullChanged(){if(nativeFull())updateFull(true);else if(expanded&&!fullTransition)updateFull(false);lastFrame=performance.now();}

  const sound=kind=>audio.play(kind);
  const stars=n=>'★'.repeat(n)+'☆'.repeat(3-n);
  const shipPaths=['M4 21 20 3 36 21 26 19 20 29 14 19Z','M20 2 38 26 25 20 20 29 15 20 2 26Z','M20 3 34 12 38 26 24 23 20 29 16 23 2 26 6 12Z'];
  function setText(id,msg){const el=by(id);if(el.textContent!==String(msg))el.textContent=msg;}
  function buildMenus(){
    const missions=by('missions'),scroll=missions.scrollTop;missions.replaceChildren();
    G.M.forEach((m,i)=>{const b=document.createElement('button');b.type='button';b.className='mission'+(i>=12?' expert-sector':'');b.dataset.mission=String(i);b.setAttribute('aria-pressed',String(i===mission));const num=document.createElement('span');num.className='num';num.textContent=String(i+1).padStart(2,'0');const name=document.createElement('span');name.className='title';name.textContent=m.name;const medal=document.createElement('span');medal.className='medal';medal.textContent=best[i]?stars(best[i].stars):'·';b.append(num,name,medal);b.addEventListener('click',()=>{if(screen==='flight'||screen==='paused')return;mission=i;brief();});missions.append(b);});missions.scrollTop=scroll;
    const ships=by('ships');ships.replaceChildren();
    G.LOADOUTS.forEach((ship,i)=>{const b=document.createElement('button');b.type='button';b.className='ship';b.dataset.ship=String(i);b.setAttribute('aria-pressed',String(i===loadout));const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 40 32');svg.setAttribute('aria-hidden','true');const p=document.createElementNS('http://www.w3.org/2000/svg','path');p.setAttribute('d',shipPaths[i]);p.setAttribute('fill','currentColor');svg.append(p);const name=document.createElement('b');name.textContent=ship.name;const tag=document.createElement('small');tag.textContent=ship.tag;b.append(svg,name,tag);b.addEventListener('click',()=>{if(screen==='flight'||screen==='paused')return;loadout=i;brief();});ships.append(b);});
    setText('ship-desc',G.LOADOUTS[loadout].desc);by('difficulty').value=String(mode);setText('mode-desc',G.MODE[mode].desc);
  }
  function updateMenus(){const busy=screen==='flight'||screen==='paused';for(const b of document.querySelectorAll('.mission,.ship'))b.disabled=busy;by('difficulty').disabled=busy;by('pause').disabled=!busy;by('pause').textContent=screen==='paused'?'Resume':'Pause';setText('mission-index',String(mission+1).padStart(2,'0')+'/'+String(G.M.length).padStart(2,'0'));setText('total',String(best.reduce((n,b)=>n+(b?.points||0),0)).padStart(5,'0'));const cleared=best.filter(Boolean).length;setText('campaign-medals',cleared+' / '+G.M.length+' sectors cleared');by('campaign-progress').max=G.M.length;by('campaign-progress').value=cleared;}
  function clearControls(){keys.clear();pad.clear();pointer=null;for(const b of document.querySelectorAll('[data-key]'))b.classList.remove('active');}
  function brief(){audio.pause();wasBoosting=false;clearControls();s=G.create(mission,loadout,mode);particles=[];screen='brief';eventId=-1;lastTick=31;by('overlay').hidden=false;by('result-stats').hidden=true;by('next').hidden=true;setText('overlay-tag','SECTOR '+String(mission+1).padStart(2,'0')+' / '+String(G.M.length).padStart(2,'0'));setText('overlay-title',s.m.name);setText('overlay-copy',s.m.desc);setText('mission-intel','30 SEC · '+s.m.rocks.length+' DEBRIS · '+s.m.planets.length+' GRAVITY '+(s.m.planets.length===1?'WELL':'WELLS')+(s.m.heatZones.length?' · '+s.m.heatZones.length+' HEAT ZONE'+(s.m.heatZones.length===1?'':'S'):'')+(s.m.pods.some(p=>p.period)?' · '+s.m.pods.filter(p=>p.period).length+' DRIFTING PODS':'')+(s.hearts.length?' · '+s.hearts.length+' TIME HEART'+(s.hearts.length===1?'':'S')+' (+5s each)':''));setText('overlay-tip',s.m.tip);setText('launch','Launch mission ↗');buildMenus();updateMenus();updateHud();setText('status','Mission ready. Choose your flight path.');draw();}
  function focusFlight(){
    // On phones the mission/ship panel may have scrolled far below the canvas.
    // Bring both the countdown and flight field into view before accepting a hold.
    if(!expanded&&window.matchMedia('(max-width:780px)').matches)document.querySelector('.flight-panel').scrollIntoView({block:'start',behavior:'auto'});
    canvas.focus({preventScroll:true});
  }
  function launch(){if(screen==='paused'){resume();return;}audio.begin(true);sound('launch');wasBoosting=false;s=G.create(mission,loadout,mode);particles=[];clearControls();screen='flight';acc=0;lastFrame=performance.now();eventId=-1;lastTick=31;by('overlay').hidden=true;updateMenus();updateHud();setText('status','Rescue the green signals. Return to the docking ring.');focusFlight();}
  function pause(){if(screen!=='flight')return;screen='paused';audio.pause();wasBoosting=false;clearControls();s.thrusting=s.boosting=s.braking=false;by('overlay').hidden=false;by('result-stats').hidden=true;by('next').hidden=true;setText('overlay-tag','HOLDING POSITION');setText('mission-intel',Math.max(0,s.limit-s.elapsed).toFixed(1)+' SECONDS REMAINING');setText('overlay-title','Flight paused');setText('overlay-copy','Your mission timer is stopped. Resume when ready.');setText('overlay-tip','Momentum is preserved when you resume.');setText('launch','Resume flight →');setText('status','Flight paused.');updateMenus();draw();}
  function resume(){if(screen!=='paused')return;screen='flight';audio.resume();acc=0;lastFrame=performance.now();clearControls();by('overlay').hidden=true;updateMenus();setText('status','Flight resumed.');focusFlight();}
  function finish(){
    screen='result';clearControls();const win=s.status==='won',sc=G.score(s);sound(win?'success':'failure');audio.finish();
    if(win&&(!best[mission]||sc.points>best[mission].points||sc.stars>best[mission].stars)){const old=best[mission];best[mission]={points:Math.max(sc.points,old?.points||0),stars:Math.max(sc.stars,old?.stars||0)};}
    by('overlay').hidden=false;by('result-stats').hidden=false;by('next').hidden=!win||mission===G.M.length-1;
    setText('overlay-tag',win?'MISSION COMPLETE':'MISSION INCOMPLETE');setText('mission-intel',win?(s.limit-s.elapsed).toFixed(1)+' SECONDS TO SPARE':s.rescued+' / '+s.pods.length+' CREW RESCUED');setText('overlay-title',win?(mission===G.M.length-1?'Crew recovered.':'Rescue successful!'):'Return to command');setText('overlay-copy',win?'All '+s.rescued+' crew members are safely aboard. Fly again for a higher medal or move to the next sector.':s.event);setText('overlay-tip',win?stars(sc.stars)+'  '+sc.rank+' FLIGHT':'Tip: '+s.m.tip);setText('rank',win?sc.rank:'—');setText('points',sc.points.toLocaleString('en-US'));setText('result-time',Math.ceil(s.elapsed)+'s');setText('launch',win?'Fly again ↻':'Retry mission ↻');buildMenus();updateMenus();updateHud();setText('status',s.event);
  }
  function updateHud(){
    const remaining=Math.max(0,s.limit-s.elapsed),whole=Math.ceil(remaining);
    setText('time',remaining.toFixed(1));by('time-bar').max=s.limit;by('time-bar').value=remaining;const bonus=by('time-bonus');bonus.hidden=!s.hearts.length;setText('time-bonus','♥ +'+s.timeBonus+'s · '+s.hearts.filter(h=>h.used).length+'/'+s.hearts.length);bonus.classList.toggle('earned',s.timeBonus>0);by('clock-hud').classList.toggle('urgent',remaining<=10);
    if(screen==='flight'&&whole!==lastTick){lastTick=whole;if(whole>0&&whole<=5)sound('countdown');if(whole===10){sound('alert');setText('status','Ten seconds left! Return to the station when the crew is aboard.');}}by('fuel-bar').max=s.maxFuel;by('fuel-bar').value=s.fuel;by('hull-bar').max=s.maxShield;by('hull-bar').value=s.shield;setText('heat',Math.round(s.heat)+'%');by('heat-bar').value=s.heat;by('heat').classList.toggle('hot',s.heat>=75||s.overheated);
    // Display percentages relative to ship capacity, not raw tank units.
    setText('fuel',Math.round(100*s.fuel/s.maxFuel)+'%');setText('hull',Math.round(100*s.shield/s.maxShield)+'%');setText('cargo',s.rescued+' / '+s.pods.length);
    const speed=Math.round(Math.hypot(s.vx,s.vy));setText('speed','ΔV '+speed);setText('sector',s.m.zone);const field=G.gravity(s);setText('field','GRAV '+Math.round(Math.hypot(field.x,field.y))+' · HEAT '+Math.round(s.thermal)+(s.overheated?' LOCK':''));const target=G.objective(s);setText('guidance',s.rescued===s.pods.length?'OBJECTIVE: RETURN TO DOCK':'OBJECTIVE: ESCAPE POD');setText('distance',Math.round(G.dist(s,target))+' m');
    if(screen==='flight'&&s.eventId!==eventId){eventId=s.eventId;setText('status',s.event);if(s.eventId>0)sound(s.event.includes('impact')?'impact':s.event.includes('Time heart')?'heart':s.event.includes('overheated')?'overheat':s.event.includes('pod')||s.event.includes('aboard')||s.event.includes('cell')?'pickup':'alert');}
    if(screen==='flight'&&s.boosting&&!wasBoosting)sound('boost');wasBoosting=screen==='flight'&&s.boosting;
  }
  function control(){
    const held=name=>keys.has(name)||Array.from(pad.values()).includes(name);
    let x=Number(held('right'))-Number(held('left')),y=Number(held('down'))-Number(held('up')),brake=held('brake');
    if(pointer&&!x&&!y){
      const dx=pointer.x-s.x,dy=pointer.y-s.y,d=Math.hypot(dx,dy);
      // Pointer control provides analog thrust; counter-thrust calms overshoot near the pointer.
      let ax=dx*.026-s.vx*.010,ay=dy*.026-s.vy*.010;const mag=Math.max(1,Math.hypot(ax,ay));x=ax/mag;y=ay/mag;if(d<24)brake=true;
    }
    return {x,y,brake,boost:held('boost')};
  }
  function mapPointer(e){const rect=canvas.getBoundingClientRect(),scale=Math.min(rect.width/W,rect.height/H),left=rect.left+(rect.width-W*scale)/2,top=rect.top+(rect.height-H*scale)/2;return {id:e.pointerId,x:G.clamp((e.clientX-left)/scale,0,W),y:G.clamp((e.clientY-top)/scale,0,H)};}
  function bind(){
    fullButton.addEventListener('click',toggleFull);document.addEventListener('fullscreenchange',fullChanged);document.addEventListener('webkitfullscreenchange',fullChanged);
    by('music').addEventListener('click',()=>audio.toggle('music'));
    by('sound').addEventListener('click',()=>audio.toggle('effects'));
    by('audio-retry').addEventListener('click',()=>audio.retry());
    by('retry-audio').addEventListener('click',()=>{audio.retry();setText('audio-help-status','Audio retry requested. Resume flight to check the sound.');});
    by('silent-audio').addEventListener('click',()=>audio.toggle('silentPlayback'));by('launch').addEventListener('click',launch);by('next').addEventListener('click',()=>{if(screen==='result'&&s.status==='won'&&mission<G.M.length-1){mission++;brief();}});by('restart').addEventListener('click',brief);by('pause').addEventListener('click',()=>screen==='paused'?resume():pause());by('difficulty').addEventListener('change',()=>{const n=Number(by('difficulty').value);if(n>=0&&n<G.MODE.length&&screen!=='flight'&&screen!=='paused'){mode=n;brief();}});
    by('help').addEventListener('click',()=>{pause();by('manual').showModal();});by('close-help').addEventListener('click',()=>by('manual').close());
    window.addEventListener('keydown',e=>{if(by('manual').open)return;if(e.key==='Escape'&&(expanded||nativeFull()||performance.now()-lastFullExit<300)){if(expanded&&!nativeFull()){e.preventDefault();toggleFull();}return;}if(e.key===' '&&e.target?.tagName==='BUTTON')return;if((e.key==='p'||e.key==='P'||e.key==='Escape')&&!e.repeat&&(screen==='flight'||screen==='paused')){e.preventDefault();screen==='paused'?resume():pause();return;}const name=Object.hasOwn(keyNames,e.key)?keyNames[e.key]:null;if(name&&screen==='flight'&&!['INPUT','SELECT','TEXTAREA'].includes(e.target?.tagName)){e.preventDefault();keys.add(name);}});
    window.addEventListener('keyup',e=>{if(Object.hasOwn(keyNames,e.key))keys.delete(keyNames[e.key]);});
    window.addEventListener('blur',clearControls);document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
    for(const b of document.querySelectorAll('[data-key]')){
      b.addEventListener('pointerdown',e=>{if(screen!=='flight')return;e.preventDefault();b.setPointerCapture(e.pointerId);pad.set(e.pointerId,b.dataset.key);b.classList.add('active');});
      const release=e=>{pad.delete(e.pointerId);if(!Array.from(pad.values()).includes(b.dataset.key))b.classList.remove('active');};b.addEventListener('pointerup',release);b.addEventListener('pointercancel',release);b.addEventListener('lostpointercapture',release);
    }
    canvas.addEventListener('pointerdown',e=>{if(screen!=='flight')return;e.preventDefault();canvas.setPointerCapture(e.pointerId);pointer=mapPointer(e);});
    canvas.addEventListener('pointermove',e=>{if(pointer&&pointer.id===e.pointerId)pointer=mapPointer(e);});
    const stop=e=>{if(pointer&&pointer.id===e.pointerId)pointer=null;};canvas.addEventListener('pointerup',stop);canvas.addEventListener('pointercancel',stop);canvas.addEventListener('lostpointercapture',stop);
  }
  function drawHeatFields(){
    for(const z of G.heatFields(s)){
      const {x,y,r,intensity}=z;ctx.save();
      const g=ctx.createRadialGradient(x,y,0,x,y,r);
      g.addColorStop(0,'rgba(255,93,57,'+(.18*intensity)+')');
      g.addColorStop(.48,'rgba(255,113,54,'+(.15*intensity)+')');
      g.addColorStop(.84,'rgba(255,132,69,'+(.06*intensity)+')');
      g.addColorStop(1,'rgba(255,128,70,0)');
      circle(ctx,x,y,r,g);
      ctx.setLineDash([7,9]);circle(ctx,x,y,r,null,'rgba(255,157,87,'+(.44*intensity+.22)+')',1.8);
      ctx.setLineDash([2,10]);circle(ctx,x,y,r*.76,null,'rgba(255,157,87,'+(.37*intensity)+')',1.1);
      ctx.setLineDash([]);ctx.fillStyle='#ffb58b';ctx.font='bold 10px system-ui';ctx.textAlign='center';
      const ly=G.clamp(y-r+12,30,H-35);ctx.fillText((z.ax||z.ay?'DRIFTING ':'')+(z.period&&intensity>.77?'SOLAR FLARE':'HEAT ZONE'),x,ly);ctx.restore();
    }
  }
  function drawPlanet(p){
    const {x,y,r}=p;ctx.save();
    for(let i=1;i<=3;i++){ctx.strokeStyle=p.color+'30';ctx.setLineDash([4,12]);ctx.lineWidth=1;circle(ctx,x,y,r+28*i,null,p.color+'38');}ctx.setLineDash([]);
    circle(ctx,x,y,r+6,null,p.color+'60',2);const grad=ctx.createRadialGradient(x-r*.38,y-r*.46,r*.08,x,y,r*1.12);grad.addColorStop(0,'#e6f2ff');grad.addColorStop(.28,p.color);grad.addColorStop(.72,'#3c4a75');grad.addColorStop(1,'#121a38');circle(ctx,x,y,r,grad);
    ctx.save();ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.clip();ctx.translate(x,y);ctx.rotate(-.31);
    for(let i=-3;i<=3;i++){ctx.beginPath();ctx.ellipse(0,i*r*.26,r*1.3,r*.22,0,0,TAU);ctx.strokeStyle=i%2?'#c3d8ff35':'#151e574a';ctx.lineWidth=r*.10;ctx.stroke();}
    ctx.restore();ctx.beginPath();ctx.arc(x,y,r+1,Math.PI*.85,Math.PI*1.85);ctx.strokeStyle=p.color;ctx.lineWidth=3;ctx.stroke();ctx.restore();
  }
  function drawRock(r,i){ctx.save();ctx.translate(r.x,r.y);ctx.rotate(clock*.10*(i%2?1:-1)+i);ctx.beginPath();for(let j=0;j<9;j++){const a=j*TAU/9,v=r.r*(.79+.20*Math.sin(i*3+j*5));const x=Math.cos(a)*v,y=Math.sin(a)*v;j?ctx.lineTo(x,y):ctx.moveTo(x,y);}ctx.closePath();let g=ctx.createLinearGradient(-r.r,-r.r,r.r,r.r);g.addColorStop(0,'#ac9caf');g.addColorStop(.34,'#69617d');g.addColorStop(1,'#31334a');ctx.fillStyle=g;ctx.fill();ctx.strokeStyle='#dcb0bd99';ctx.lineWidth=1.5;ctx.stroke();circle(ctx,-r.r*.15,-r.r*.26,r.r*.28,'#332e4888','#c1a0bb55');circle(ctx,r.r*.37,r.r*.22,r.r*.16,'#2f294688','#d3c0d044');ctx.restore();}
  function drawStation(){const {x,y}=s.m.dock,pulse=reduced?0:Math.sin(clock*3)*3;ctx.save();ctx.translate(x,y);circle(ctx,0,0,42+pulse,null,'#60d8eb45',2);circle(ctx,0,0,34,'#2a657a20','#53dcea',2);ctx.rotate(clock*.15);ctx.setLineDash([10,8]);circle(ctx,0,0,28,null,'#a9f2ff',3);ctx.setLineDash([]);ctx.fillStyle='#466781';ctx.fillRect(-13,-9,26,18);ctx.strokeStyle='#96d9e8';ctx.strokeRect(-13,-9,26,18);for(const k of [-1,1]){ctx.fillStyle='#274b71';ctx.fillRect(k*25-10,-6,20,12);ctx.strokeStyle='#78a9c7';ctx.strokeRect(k*25-10,-6,20,12);line(ctx,[[k*25,-6],[k*25,6]],'#94bad3');}ctx.restore();ctx.fillStyle='#92e7ef';ctx.font='bold 11px system-ui';ctx.textAlign='center';ctx.fillText('RESCUE STATION',x,y+54);}
  function drawPod(p,i){if(p.saved)return;
    if(p.period){ctx.save();ctx.setLineDash([4,6]);ctx.beginPath();ctx.ellipse(p.baseX,p.baseY,Math.max(1,p.ax),Math.max(1,p.ay),0,0,TAU);ctx.strokeStyle='#9bf7b969';ctx.lineWidth=1.5;ctx.stroke();ctx.restore();line(ctx,[[p.x,p.y],[p.x+p.vx*.35,p.y+p.vy*.35]],'#baf6c8aa',1.5);}
    const pulse=reduced?0:(Math.sin(clock*3+i)+1)*5;ctx.save();ctx.translate(p.x,p.y);circle(ctx,0,0,32+pulse,null,'#8ef3bd3e',1.5);circle(ctx,0,0,21,'#79f7bd17','#aaf9c7',1.5);ctx.fillStyle='#a4f2c0';ctx.beginPath();ctx.roundRect(-8,-13,16,26,6);ctx.fill();ctx.strokeStyle='#153e50';ctx.lineWidth=2;ctx.stroke();circle(ctx,0,-5,4,'#29667e','#d3ffff');ctx.fillStyle='#408d89';ctx.fillRect(-5,4,10,4);ctx.restore();ctx.fillStyle='#befbd2';ctx.font='bold 11px system-ui';ctx.textAlign='center';ctx.fillText('POD '+String(i+1).padStart(2,'0'),p.x,p.y+43);}
  function drawHeart(p){
    if(p.used)return;const pulse=reduced?1:1+.09*Math.sin(clock*4.5);
    ctx.save();ctx.translate(p.x,p.y);ctx.scale(pulse,pulse);
    const glow=ctx.createRadialGradient(0,0,2,0,0,30);glow.addColorStop(0,'#ff79ad70');glow.addColorStop(1,'#ff5c9200');circle(ctx,0,0,30,glow);
    ctx.setLineDash([4,4]);circle(ctx,0,0,26,null,'#ff8ebca0',1.5);ctx.setLineDash([]);
    ctx.beginPath();ctx.moveTo(0,13);ctx.bezierCurveTo(-7,7,-18,-1,-18,-8);ctx.bezierCurveTo(-18,-21,-4,-23,0,-12);ctx.bezierCurveTo(4,-23,18,-21,18,-8);ctx.bezierCurveTo(18,-1,7,7,0,13);ctx.closePath();
    ctx.fillStyle='#ff678d';ctx.fill();ctx.strokeStyle='#ffd4e2';ctx.lineWidth=1.7;ctx.stroke();ctx.restore();
    ctx.fillStyle='#ffd1de';ctx.font='bold 12px system-ui';ctx.textAlign='center';ctx.fillText('+5 SEC',p.x,p.y+38);
  }
  function drawCell(p){if(p.used)return;ctx.save();ctx.translate(p.x,p.y);ctx.rotate(reduced?Math.PI/4:clock*.65);ctx.fillStyle='#ffdc7d30';ctx.strokeStyle='#ffdb7d';ctx.lineWidth=2;ctx.fillRect(-12,-12,24,24);ctx.strokeRect(-12,-12,24,24);ctx.fillStyle='#fff0ad';ctx.fillRect(-6,-6,12,12);ctx.restore();}
  function drawShip(){
    if(s.invuln>0&&!reduced&&Math.floor(s.invuln*16)%2)return;
    ctx.save();ctx.translate(s.x,s.y);const a=s.angle;ctx.rotate(a);
    if(s.thrusting){const len=s.boosting?70:40;const f=ctx.createLinearGradient(-len,0,-9,0);f.addColorStop(0,'#3bd8ff00');f.addColorStop(.65,s.boosting?'#ffd47c':'#48e9ef');f.addColorStop(1,'#e9ffff');ctx.beginPath();ctx.moveTo(-10,-7);ctx.lineTo(-len-(reduced?0:Math.sin(clock*28)*7),0);ctx.lineTo(-10,7);ctx.closePath();ctx.fillStyle=f;ctx.fill();}
    if(s.braking){circle(ctx,0,0,23,null,'#88d4ff99',2);}
    const color=s.loadout===1?'#ffc682':s.loadout===2?'#b7d6ad':'#d6f5ff';
    ctx.beginPath();ctx.moveTo(19,0);ctx.lineTo(-6,-10);ctx.lineTo(-15,-16);ctx.lineTo(-18,-8);ctx.lineTo(-10,0);ctx.lineTo(-18,8);ctx.lineTo(-15,16);ctx.lineTo(-6,10);ctx.closePath();ctx.fillStyle=color;ctx.fill();ctx.strokeStyle='#152b45';ctx.lineWidth=2;ctx.stroke();
    ctx.beginPath();ctx.moveTo(9,0);ctx.lineTo(-2,-5);ctx.lineTo(-8,0);ctx.lineTo(-2,5);ctx.closePath();ctx.fillStyle='#3886b1';ctx.fill();ctx.strokeStyle='#90e6ff';ctx.stroke();ctx.restore();
    if(s.rescued>0){ctx.font='bold 10px system-ui';ctx.fillStyle='#a4f2c0';ctx.textAlign='center';ctx.fillText('+'+s.rescued,s.x,s.y-27);}
  }
  function renderParticles(){if(reduced)return;if(s.thrusting&&screen==='flight'&&particles.length<190){const a=s.angle,spd=s.boosting?155:90;for(let i=0;i<2;i++)particles.push({x:s.x-Math.cos(a)*16,y:s.y-Math.sin(a)*16,vx:-Math.cos(a)*spd+(visuals()-.5)*65,vy:-Math.sin(a)*spd+(visuals()-.5)*65,t:.4+visuals()*.5});}for(const p of particles){if(screen==='flight'){p.x+=p.vx/60;p.y+=p.vy/60;p.t-=1/60;}if(p.t>0)circle(ctx,p.x,p.y,Math.max(.6,p.t*2),p.t>.3?'#6ce7edaa':'#5a94ce55');}particles=particles.filter(p=>p.t>0);}
  function drawGuide(){
    const target=G.objective(s);ctx.save();ctx.strokeStyle='#86f4b553';ctx.setLineDash([4,8]);ctx.beginPath();ctx.moveTo(s.x,s.y);ctx.lineTo(target.x,target.y);ctx.stroke();ctx.setLineDash([]);
    // Predict one second of coast under the current gravity field.
    let x=s.x,y=s.y,vx=s.vx,vy=s.vy;ctx.beginPath();ctx.moveTo(x,y);for(let k=0;k<13;k++){const g=G.gravity(s,x,y);vx=(vx+g.x*.08)*.991;vy=(vy+g.y*.08)*.991;x+=vx*.08;y+=vy*.08;ctx.lineTo(x,y);}ctx.strokeStyle='#83c7ffb0';ctx.lineWidth=1.5;ctx.stroke();
    if(pointer){circle(ctx,pointer.x,pointer.y,14,null,'#75e6ed',1.5);line(ctx,[[pointer.x-22,pointer.y],[pointer.x+22,pointer.y]],'#75e6ed77');line(ctx,[[pointer.x,pointer.y-22],[pointer.x,pointer.y+22]],'#75e6ed77');}ctx.restore();
  }
  function draw(){
    ctx.setTransform(ratio,0,0,ratio,0,0);ctx.drawImage(bg,0,0,W,H);
    drawHeatFields();for(const p of s.m.planets)drawPlanet(p);
    for(const r of s.m.rocks)if((r.ax||r.ay)&&r.r>=19){ctx.save();ctx.setLineDash([3,9]);ctx.beginPath();ctx.ellipse(r.x,r.y,Math.max(1,r.ax),Math.max(1,r.ay),0,0,TAU);ctx.strokeStyle='#f5acb331';ctx.stroke();ctx.restore();}
    G.hazards(s).forEach(drawRock);drawStation();s.cells.forEach(drawCell);s.hearts.forEach(drawHeart);s.pods.forEach(drawPod);drawGuide();renderParticles();drawShip();
    if(s.thermal>22||s.overheated){ctx.save();ctx.strokeStyle=s.overheated?'#ff6b55b0':'#ffa46a63';ctx.lineWidth=s.overheated?5:3;ctx.strokeRect(5,5,W-10,H-10);ctx.restore();}
  }
  function frame(now){
    const raw=Math.max(0,(now-lastFrame)/1000),dt=G.clamp(raw,0,.25);lastFrame=now;if(!reduced&&screen!=='paused')clock+=dt;
    if(screen==='flight'&&!fullTransition){if(raw>dt)G.advanceTime(s,raw-dt);acc+=dt;while(acc>=1/60&&s.status==='playing'){G.step(s,control(),1/60);acc-=1/60;}uiClock+=dt;if(uiClock>=.10){updateHud();uiClock=0;}if(s.status!=='playing')finish();}
    draw();requestAnimationFrame(frame);
  }
  bind();brief();requestAnimationFrame(frame);
})();
