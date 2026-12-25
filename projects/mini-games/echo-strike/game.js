const Game=(()=>{
  'use strict';
  const A=Arena,$=id=>document.getElementById(id),all=sel=>[...document.querySelectorAll(sel)];
  const view=$('view'),panel=$('panel'),renderer=ArenaView.create(view,$('minimap'));
  const icon=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>';
  const pad=n=>String(n).padStart(2,'0');
  const clock=t=>Math.floor(Math.ceil(t)/60)+':'+pad(Math.ceil(t)%60);
  const percent=(a,b)=>Math.round(a*100/Math.max(1,b))+'%';
  const text=(id,value)=>{if($(id).textContent!==String(value))$(id).textContent=value};
  const row=(label,value)=>'<div class="row"><span>'+label+'</span><b>'+value+'</b></div>';
  const stats=items=>'<div class="stats">'+items.map(([k,v])=>'<div><small>'+k+'</small><strong>'+v+'</strong></div>').join('')+'</div>';
  const picture=map=>'background-position:center '+map*50+'%';
  const initial={xp:0,played:0,wins:0,kills:0,deaths:0,best:0,flags:0,headshots:0,done:[],sound:true,sensitivity:1,reduce:false,invert:false,hints:true,tier:1,map:0,mode:0};
  const storeKey='echo-strike.profile.1';
  let profile={...initial},persistent=true;
  try{Object.assign(profile,JSON.parse(localStorage.getItem(storeKey)||'{}'))}catch{persistent=false}
  Arsenal.restore(profile);
  function save(){try{localStorage.setItem(storeKey,JSON.stringify(profile))}catch{persistent=false}}
  const locker=createLocker(profile,save,dialog,icon);
  let requestedSlot;
  let scene='menu',tab='play',modal='',g,mission=-1,frameId=0,last=0,hudAt=0,scale=1,slow=0;
  const input={},keys=new Set(),held=new Map(),pressed=new Set();
  const isTouch=()=>matchMedia('(pointer: coarse)').matches||touchMode;
  let touchMode=false,feed=[],noticeUntil=0,head=false,killer='',firstClick=false;
  const opt={stick:null,look:null,x:0,y:0,side:0,forward:0};
  const ranks=['Rookie','Scout','Ranger','Striker','Vanguard','Ace','Commander','Legend'];
  // Short synthesized effects, unlocked by a user gesture. No background loop.
  let audio,noise;
  function unlockAudio(){
    if(!profile.sound)return;
    try{
      if(!audio){
        const Audio=window.AudioContext||window.webkitAudioContext;
        if(!Audio)return;
        audio=new Audio();
        noise=audio.createBuffer(1,Math.floor(audio.sampleRate*.19),audio.sampleRate);
        const data=noise.getChannelData(0);
        for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
      }
      if(audio.state==='suspended')audio.resume().catch(()=>{});
    }catch{audio=null}
  }
  function effect(freq,end,volume,duration,delay=0){
    if(!profile.sound||!audio||audio.state!=='running')return;
    const t=audio.currentTime+delay,amp=audio.createGain();
    amp.gain.setValueAtTime(volume,t);amp.gain.exponentialRampToValueAtTime(.0001,t+duration);
    amp.connect(audio.destination);
    if(!freq){
      const s=audio.createBufferSource(),f=audio.createBiquadFilter();
      s.buffer=noise;f.type='lowpass';f.frequency.value=end;s.connect(f);f.connect(amp);s.start(t);s.stop(t+duration);
    }else{
      const s=audio.createOscillator();s.type='triangle';
      s.frequency.setValueAtTime(freq,t);s.frequency.exponentialRampToValueAtTime(end,t+duration);
      s.connect(amp);s.start(t);s.stop(t+duration);
    }
  }
  function cue(name){
    if(name==='shot'){
      const w=g.player.item;
      effect(0,w.slot?3320:5100,.27,.095);effect((w.slot?268:174)-w.index*6,42,.26,.135);
      if(w.tier>=2)effect(840+w.index*48,155,.08,.19);
    }
    if(name==='switch'){effect(0,3200,.1,.067);effect(280,170,.042,.06,.07)}
    if(name==='slash'){effect(0,1800,.22,.18);effect(480,105,.08,.143)}
    if(name==='enemy')effect(0,1200,.052,.095);
    if(name==='hit')effect(1020,480,.1,.09);
    if(name==='hurt'){effect(0,640,.28,.15);effect(112,42,.21,.18)}
    if(name==='reload'){effect(0,3800,.12,.085);effect(0,4800,.1,.12,.29)}
    if(name==='dash')effect(0,1000,.21,.18);
    if(name==='success'){effect(580,670,.12,.14);effect(845,1200,.12,.23,.09)}
    if(name==='menu')effect(490,320,.045,.06);
    if(name==='lost')effect(250,83,.1,.65);
  }
  function updateMenu(){
    const p=profile,level=Math.floor(p.xp/750)+1;
    locker.update();
    text('rankName',ranks[Math.min(7,Math.floor((level-1)/3))]);
    text('rankLvl','Lv. '+pad(level));$('xpBar').style.width=percent(p.xp%750,750);
    $('audio').innerHTML=icon(p.sound?'sound':'muted');
    $('audio').setAttribute('aria-label',p.sound?'Mute audio':'Enable audio');
    text('skill',A.difficulty[p.tier]);text('mapName',A.maps[p.map]);
    all('#mapDots i').forEach((el,i)=>el.classList.toggle('active',i===p.map));
    document.querySelector('.map-image').style.backgroundPosition='center '+p.map*50+'%';
    all('.mode').forEach((el,i)=>el.setAttribute('aria-pressed',String(i===p.mode)));
    text('missionTotal',p.done.length+' / '+A.missions.length+' complete');
    $('missionList').innerHTML=A.missions.map((m,i)=>{
      const done=p.done.includes(i);
      const payout='<b class="coins">'+icon('coin')+Arsenal.rewards.mission[m.tier]+'</b>';
      return '<button class="mission '+(done?'done':'')+'" data-mission="'+i+'"><div class="map-pic" style="'+picture(m.map)+'"><h3>'+m.name+'</h3><small>'+(done?'✓ Complete':'+'+m.xp+' XP')+'</small></div><p>'+m.goal+'</p><span>'+A.maps[m.map]+' &nbsp; · &nbsp; '+A.difficulty[m.tier]+' &nbsp; · &nbsp; '+clock(m.seconds)+payout+'</span></button>';
    }).join('');
    $('record').innerHTML='<div class="label"><i></i>'+ $('rankName').textContent+' &nbsp; / &nbsp; Level '+level+'</div>'+
      stats([['Matches',p.played],['Wins',p.wins],['Eliminations',p.kills],['Best streak',p.best]])+
      row('Career XP',p.xp.toLocaleString())+row('Next level',750-p.xp%750+' XP')+row('Missions complete',p.done.length+' / 6')+
      row('Armory',p.owned.length+' / 30 weapons')+row('Quests claimed',p.claims)+
      row('Flags captured',p.flags)+row('Headshot eliminations',p.headshots)+row('Eliminations per life',(p.kills/Math.max(1,p.deaths)).toFixed(2))+
      '<p>'+(persistent?'Completed matches and missions are saved in this browser.':'Storage is unavailable. Progress lasts for this visit.')+'</p>';
  }
  function selectTab(next){
    tab=next;
    document.title=next==='play'?'Echo Strike · Arena FPS':next[0].toUpperCase()+next.slice(1)+' · Echo Strike';
    for(const el of all('.page'))el.hidden=el.id!==next;
    for(const b of all('nav button')){
      if(b.dataset.tab===tab)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');
    }
    locker.open(tab);$(next).scrollTop=0;
  }
  function dialog(name,tag,title,body,buttons){
    modal=name;panel.dataset.page=name;text('tag',tag);text('title',title);$('body').innerHTML=body;
    $('actions').innerHTML=buttons.map(([action,label],i)=>'<button data-action="'+action+'" class="'+(i?'':'primary')+'">'+label+'</button>').join('');
    if(!panel.open)panel.showModal();
    panel.scrollTop=0;$('actions').firstElementChild.focus({preventScroll:true});
  }
  const backButton=()=>[scene==='paused'?'pause':'close',scene==='paused'?'Back to pause':'Done'];
  function settings(){
    const check=(key,label)=>'<label class="row">'+label+'<input type="checkbox" data-pref="'+key+'" '+(profile[key]?'checked':'')+'></label>';
    dialog('settings','Preferences','Settings',
      '<label class="row">Look sensitivity <input type="range" min=".3" max="2.4" step=".1" value="'+profile.sensitivity+'" data-pref="sensitivity"><b id="sensitivity">'+profile.sensitivity.toFixed(1)+'×</b></label>'+
      check('invert','Invert vertical look')+check('sound','Sound effects')+check('reduce','Reduce camera motion')+check('hints','Show control hints'),
      [backButton(),['controls','Controls']]);
  }
  function controls(){
    const key=k=>'<kbd>'+k+'</kbd>';
    dialog('controls','Field manual','Controls',
      row('Move',key('W A S D'))+row('Look','Mouse or '+key('← ↑ ↓ →'))+
      row('Fire / swing','Left click or '+key('F'))+row('Aim','Right click or '+key('E'))+
      row('Primary / secondary / melee',key('1')+' '+key('2')+' '+key('3'))+
      row('Sprint / dash',key('Shift')+' '+key('Space'))+row('Reload',key('R'))+
      row('Scoreboard / pause',key('Tab')+' '+key('P'))+
      '<p>Click the arena to capture your mouse. If mouse capture is blocked, drag to look. On touchscreens, use the left stick to move and swipe the right side to aim.</p>'+
      '<p>Use the scroll wheel or tap the weapon icons to switch. Your secondary has infinite ammo. Green packs restore health and primary ammo. Move close to an orange opponent to land a melee hit.</p>',[backButton()]);
  }
  function brief(i){
    mission=i;const m=A.missions[i];
    dialog('brief','Mission '+pad(i+1)+' / 06',m.name,
      '<div class="map-pic" style="'+picture(m.map)+'"></div><p>'+m.brief+'</p>'+
      row(A.maps[m.map],A.difficulty[m.tier])+row('Time limit',clock(m.seconds))+
      row('Every completion','+'+Arsenal.rewards.mission[m.tier]+' coins')+
      row('First completion bonus',profile.done.includes(i)?'✓ Claimed':'+'+m.xp+' XP'),[['launch','Start mission'],['close','Back']]);
  }
  function scoreboard(){
    const players=A.scoreboard(g),ffa=g.mode===2,flag=g.mode===1;
    return '<table><thead><tr><th>Player</th><th>Elims</th><th>Deaths</th><th>'+(flag?'Flags':'Streak')+'</th></tr></thead><tbody>'+
      players.map(a=>'<tr class="'+(!a.id?'self':ffa||a.team?'foe':'ally')+'"><td>'+a.name+(a.carrier?' ⚑':'')+'</td><td>'+a.kills+'</td><td>'+a.deaths+'</td><td>'+(flag?a.captures:a.best)+'</td></tr>').join('')+'</tbody></table>';
  }
  function end(){
    scene='result';release();
    const p=g.player,won=g.winner===0,first=won&&g.task&&!profile.done.includes(g.mission);
    const payout=won?Arsenal.victory(profile,g.mode,g.task):0;
    g.earned+=payout;
    if(first)profile.done.push(g.mission);
    const xp=20+10*p.kills+45*p.captures+(won?100:0)+(first?g.task.xp:0);
    profile.xp+=xp;profile.played++;profile.wins+=won?1:0;
    profile.kills+=p.kills;profile.deaths+=p.deaths;profile.flags+=p.captures;
    profile.headshots+=p.headshots;profile.best=Math.max(profile.best,p.best);
    save();cue(won?'success':'lost');
    const name=g.task?g.task.name:A.modes[g.mode].name;
    const summary=g.task?g.task.goal+' · '+progress()+(won?' · +'+payout+' mission coins':''):g.mode===2?'Leader · '+A.scoreboard(g)[0].name+' · '+A.scoreboard(g)[0].kills+' eliminations':'Blue '+g.scores[0]+' &nbsp; / &nbsp; Orange '+g.scores[1];
    const actions=[['restart',won?'Play again':'Retry'],['menu','Main menu']];
    if(g.task&&won&&g.mission<5)actions.unshift(['next','Next mission']);
    const available=Arsenal.ready(profile).length;
    if(available)actions.push(['rewards','Quests ('+available+')']);
    dialog('result',name+' / '+A.maps[g.map],g.result,
      '<p>'+summary+'</p>'+stats([['Elims',p.kills],['Accuracy',percent(p.hits,p.shots)],['XP','+'+xp],['Coins','+'+g.earned]])+scoreboard(),actions);
  }
  function pauseDialog(){
    const name=g.task?g.task.name:A.modes[g.mode].name;
    const rule=g.task?g.task.brief:A.modes[g.mode].rule+'.'+(g.mode===1?' Stand over the enemy flag, then carry it to your base while the blue flag is home.':'');
    dialog('pause',name+' / '+A.maps[g.map],'Paused','<p>'+rule+'</p>'+scoreboard(),
      [['resume','Resume'],['restart','Restart'],['menu','Main menu'],['controls','Controls'],['settings','Settings']]);
  }
  function pause(){
    if(scene==='play'){scene='paused';release()}
    if(scene==='paused')pauseDialog();
  }
  function close(){
    if(scene==='result'){menu();return}
    if(scene==='paused'){if(modal==='pause')resume();else pauseDialog();return}
    panel.close();modal='';
  }
  function menu(){
    scene='menu';release();panel.close();modal='';
    $('lobby').hidden=false;$('match').hidden=true;
    updateMenu();selectTab(tab);
  }
  function deploy(i=-1){
    g=A.create({map:profile.map,tier:profile.tier,mode:profile.mode,mission:i,loadout:profile.loadout});
    document.title=(g.task?.name||A.modes[g.mode].name)+' · Echo Strike';
    locker.belt(g);$('toast').hidden=true;
    mission=i;scale=1;slow=0;feed=[];noticeUntil=0;head=false;killer='';
    $('feed').replaceChildren();text('notice','');$('match').hidden=false;$('lobby').hidden=true;
    $('match').classList.toggle('touch',isTouch());renderer.resize(1);renderer.prepare(g);
    text('matchLabel',g.task?g.task.name:g.mode===2?'FFA · 15':g.mode===1?'CTF · 3':'TDM · 30');
    resume();
  }
  function resume(){
    panel.close();modal='';scene='play';resetInput();
    unlockAudio();view.focus({preventScroll:true});lock();
    renderer.draw(g,profile.reduce);hud();last=performance.now();hudAt=last;
    frameId=requestAnimationFrame(frame);
  }
  function release(){
    cancelAnimationFrame(frameId);resetInput();
    if(document.pointerLockElement===view)document.exitPointerLock();
  }
  function lock(){
    if(isTouch()||!view.requestPointerLock||document.pointerLockElement===view)return;
    try{view.requestPointerLock()?.catch(()=>{})}catch{/* Drag and arrow keys stay available. */}
  }
  function announce(msg,duration=1.6){
    text('notice',msg);noticeUntil=g.time+duration;
    $('notice').animate?.([{opacity:0,transform:'translate(-50%,9px)'},{opacity:1,transform:'translate(-50%,0)'}],{duration:140});
  }
  function events(){
    for(const e of g.events){
      if(['shot','hit','hurt','reload','dash','switch','slash'].includes(e.type))cue(e.type);
      const reward=Arsenal.award(profile,e);
      if(reward){g.earned+=reward;save()}
      if(e.type==='hit')head=e.head;
      if(e.type==='elimination'){
        const a=g.actors[e.by],b=g.actors[e.who];
        const label=o=>'<b class="'+(o===g.player?'self':A.hostile(g,g.player,o)?'foe':'ally')+'">'+o.name+'</b>';
        feed.unshift({at:g.time,html:'<div>'+label(a)+(e.head?' ◎ ':' › ')+label(b)+'</div>'});
        if(!a.id){announce((e.head?'Headshot':e.slot===2?'Melee':'Eliminated')+' · '+b.name+'  +'+reward,1.1);cue('success')}
        if(!b.id)killer=a.name;
      }
      if(e.type==='flag'||e.type==='objective'){announce(e.label);cue('success')}
      if(e.type==='capture'){announce(g.actors[e.by].name+' captured the flag'+(reward?'  +'+reward:''));cue(e.team?'lost':'success')}
      if(e.type==='heal')announce([e.healed?'Health restored':'',e.ammo?'+'+e.ammo+' ammo':''].filter(Boolean).join(' · '),.9);
      if(e.type==='spawn')announce('Back in action',.8);
    }
    g.events.length=0;
  }
  function progress(){
    if(g.task.key==='cores')return g.count>=4?'Extracted':g.count===3?'Extract now':g.count+' / 3';
    return Math.floor(g.count)+' / '+g.task.amount+(g.task.key==='hold'?'s':'');
  }
  function hud(){
    const p=g.player,ffa=g.mode===2;
    text('clock',clock(g.left));text('friendly',ffa?p.kills:g.scores[0]);
    text('enemy',ffa?Math.max(...g.actors.slice(1).map(a=>a.kills)):g.scores[1]);
    const w=p.item;
    text('earned','+'+g.earned);text('weaponName',w.name+'  /  '+Arsenal.slots[p.slot]);
    text('health',Math.ceil(p.hp));text('ammo',p.slot===0?p.ammo:p.slot===1?'∞':w.damage);
    text('reserve',p.slot===0?'/ '+p.reserve:p.slot===1?'Unlimited':'Damage');
    $('hpBar').style.width=p.hp+'%';
    $('magBar').style.width=p.slot?percent(Math.max(0,w.interval-p.cool),w.interval):percent(p.ammo,w.mag);
    $('magBar').style.background=w.color;
    for(const button of $('belt').children){
      const active=Number(button.dataset.switch)===p.slot;
      if(button.getAttribute('aria-pressed')!==String(active))button.setAttribute('aria-pressed',active);
    }
    if($('belt').dataset.active!==String(p.slot)){
      $('belt').dataset.active=String(p.slot);
      document.querySelector('[data-hold="aim"]').hidden=p.slot===2;
      document.querySelector('[data-hold="reload"]').hidden=p.slot!==0;
      const attack=document.querySelector('[data-hold="fire"]');
      attack.innerHTML=icon(p.slot===2?'knife':'target');
      attack.setAttribute('aria-label',p.slot===2?'Swing':'Fire');
    }
    $('hpBar').style.background=p.hp<30?'#ff6240':'#52ddff';
    text('dash',p.dash?'Dash  '+p.dash.toFixed(1)+'s':'Dash ready');
    $('dash').style.color=p.dash?'#cbd8e6':'#6ee2ff';
    $('damage').style.opacity=String(!p.hp?.65:Math.max(g.shake*1.48,p.hp<30?.27:0));
    $('reticle').hidden=!p.hp;$('reticle').classList.toggle('focus',p.focus);
    $('hitmark').hidden=!(g.flash&&p.hp);$('hitmark').style.color=head?'#ff9848':'white';
    if(g.time>noticeUntil)text('notice','');
    if(!p.hp){text('killedBy','Eliminated by '+killer);text('count',Math.max(1,Math.ceil(p.died)))}
    $('respawn').hidden=!!p.hp;
    let task=g.task?g.task.goal+'  ·  '+progress():g.mode===1?'Capture the orange flag':g.time<5?A.modes[g.mode].rule:'';
    if(g.mode===1&&p.carrier)task=A.home(g.flags[0])?'Return to your blue base':'Recover the blue flag to score';
    if(g.task?.key==='hold'&&g.contested)task+='  ·  Contested';
    text('task',task);
    text('status',!p.hp?'':p.reload?'Reloading  '+Math.max(0,p.reload).toFixed(1)+'s':p.shield?'Spawn shield':p.slot?'':!p.ammo?'Out of ammo · Switch to secondary':p.ammo<7?'Low ammo':'');
    feed=feed.filter(x=>g.time-x.at<4).slice(0,4);
    const html=feed.map(x=>x.html).join('');
    if($('feed').innerHTML!==html)$('feed').innerHTML=html;
    let tip='';
    if(profile.hints&&g.time<9&&p.hp&&g.time>noticeUntil){
      if(isTouch())tip='Move with the stick  /  Tap a weapon to switch';
      else tip=g.time>4.5?'1  Primary   •   2  Infinite sidearm   •   3  Melee   •   R  Reload':document.pointerLockElement===view?'WASD  Move   •   Click  Fire   •   Space  Dash   •   P  Pause':'Drag or arrows  Look   •   WASD  Move   •   Click or F  Fire   •   P  Pause';
    }
    text('hints',tip);
    if(!$('scores').hidden)$('scores').innerHTML='<h3>'+A.modes[g.mode].name+'</h3>'+scoreboard();
    renderer.minimap(g);
  }

  function resetInput(){
    requestedSlot=undefined;
    keys.clear();held.clear();pressed.clear();firstClick=false;opt.look=null;opt.stick=null;opt.forward=opt.side=0;
    document.querySelector('#stick b').style.transform='';
    $('scores').hidden=true;
    for(const el of all('#touch .down'))el.classList.remove('down');
  }
  const down=code=>Number(keys.has(code));
  function frame(now){
    if(scene!=='play')return;
    frameId=requestAnimationFrame(frame);
    const elapsed=now-last;
    if(elapsed<14)return;
    last=now;
    if(elapsed>550){pause();return}
    if(elapsed>24)slow++;else slow=Math.max(0,slow-1);
    if(slow>=18&&scale>.69){scale*=.82;renderer.resize(scale);slow=0}
    const active=new Set(held.values());
    input.forward=down('KeyW')-down('KeyS')+opt.forward;
    input.side=down('KeyD')-down('KeyA')+opt.side;
    input.turn=down('ArrowRight')-down('ArrowLeft');
    input.look=(down('ArrowUp')-down('ArrowDown'))*(profile.invert?-1:1);
    input.aim=keys.has('KeyE')||active.has('aim');
    input.sprint=keys.has('ShiftLeft')||keys.has('ShiftRight')||opt.forward>.93;
    input.fire=keys.has('KeyF')||active.has('fire')||firstClick;
    input.slot=requestedSlot;
    input.dash=pressed.has('dash');input.reload=pressed.has('reload');
    const t=g.time;
    A.advance(g,input,elapsed/1000);
    if(g.time>t){firstClick=false;pressed.clear();requestedSlot=undefined}
    events();
    if(g.trails.some(s=>s.id&&s.life>.07&&A.distance(s,g.player)<7)&&now-lastEnemy>115){cue('enemy');lastEnemy=now}
    renderer.draw(g,profile.reduce);
    if(now-hudAt>49||g.over){hud();hudAt=now}
    if(g.over)end();
  }
  let lastEnemy=0;
  function look(dx,dy){
    if(scene!=='play'||!g.player.hp)return;
    const p=g.player,s=profile.sensitivity*.00238/(p.focus?p.item.zoom:1)*(isTouch()?1.8:1);
    p.yaw=A.wrap(p.yaw+dx*s);
    p.pitch=A.clamp(p.pitch-dy*s*(profile.invert?-1:1),-.45,.45);
  }
  function stick(e){
    const el=$('stick'),rect=el.getBoundingClientRect();
    const x=(e.clientX-rect.left)/rect.width*2-1,y=(e.clientY-rect.top)/rect.height*2-1;
    const len=Math.max(.72,Math.hypot(x,y));
    opt.side=x/len;opt.forward=-y/len;
    el.firstElementChild.style.transform='translate('+opt.side*76+'%,'+ -opt.forward*76+'%)';
  }
  $('match').addEventListener('pointerdown',e=>{
    if(scene!=='play'||e.target.closest('#pauseButton'))return;
    const weapon=e.target.closest('[data-switch]');
    if(weapon){requestedSlot=Number(weapon.dataset.switch);e.preventDefault();return}
    if(e.pointerType==='touch'||e.pointerType==='pen'){
      touchMode=true;$('match').classList.add('touch');
      const b=e.target.closest('[data-hold]');
      if(b){
        held.set(e.pointerId,b.dataset.hold);b.classList.add('down');
        if(b.dataset.hold==='fire')firstClick=true;
        else pressed.add(b.dataset.hold);
      }else if(e.target.closest('#stick')){opt.stick=e.pointerId;stick(e)}
      else if(opt.look===null){opt.look=e.pointerId;opt.x=e.clientX;opt.y=e.clientY}
      e.target.setPointerCapture(e.pointerId);
    }else{
      if(document.pointerLockElement!==view)lock();
      if(e.button===0){held.set('primary','fire');firstClick=true}
      if(e.button===2)held.set('secondary','aim');
    }
    if(e.pointerType!=='mouse')e.preventDefault();
  });
  document.addEventListener('mousemove',e=>{
    if(document.pointerLockElement===view||e.buttons&&e.target===view&&!isTouch())look(e.movementX||0,e.movementY||0);
  });
  document.addEventListener('pointermove',e=>{
    if(scene!=='play'||e.pointerType==='mouse')return;
    if(e.pointerId===opt.stick)stick(e);
    else if(e.pointerId===opt.look||held.get(e.pointerId)==='fire'){
      if(e.pointerId===opt.look){look(e.clientX-opt.x,e.clientY-opt.y);opt.x=e.clientX;opt.y=e.clientY}
      else look(e.movementX||0,e.movementY||0);
    }
  });
  function pointerUp(e){
    if(e.pointerType==='mouse'){
      if(!(e.buttons&1))held.delete('primary');
      if(!(e.buttons&2))held.delete('secondary');
    }
    if(e.pointerId===opt.stick){opt.stick=null;opt.side=opt.forward=0;$('stick').firstElementChild.style.transform=''}
    if(e.pointerId===opt.look)opt.look=null;
    if(held.has(e.pointerId)){
      const b=document.querySelector('[data-hold="'+held.get(e.pointerId)+'"]');
      b?.classList.remove('down');held.delete(e.pointerId);
    }
  }
  document.addEventListener('pointerup',pointerUp);
  document.addEventListener('pointercancel',pointerUp);
  // Browsers report only the first mouse button as a pointerdown. Track
  // individual buttons too so a player can hold aim and fire simultaneously.
  view.addEventListener('mousedown',e=>{
    if(scene!=='play'||isTouch())return;
    if(e.button===0){held.set('primary','fire');firstClick=true}
    if(e.button===2)held.set('secondary','aim');
  });
  document.addEventListener('mouseup',e=>{
    if(e.button===0)held.delete('primary');
    if(e.button===2)held.delete('secondary');
  });
  $('match').addEventListener('contextmenu',e=>e.preventDefault());
  let scrolledAt=-200;
  $('match').addEventListener('wheel',e=>{
    if(scene!=='play'||!e.deltaY)return;
    e.preventDefault();
    if(performance.now()-scrolledAt<160)return;
    requestedSlot=(g.player.slot+Math.sign(e.deltaY)+3)%3;scrolledAt=performance.now();
  },{passive:false});
  let captured=false;
  document.addEventListener('pointerlockchange',()=>{
    const locked=document.pointerLockElement===view;
    if(captured&&!locked&&scene==='play')pause();
    if(locked&&scene!=='play')document.exitPointerLock();
    captured=locked;
  });
  window.addEventListener('blur',()=>{if(scene==='play')pause()});
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&scene==='play')pause()});
  window.addEventListener('resize',()=>{
    if(scene==='play'||scene==='paused'){renderer.resize(scale);renderer.draw(g,profile.reduce)}
  });
  function toggleSound(){
    profile.sound=!profile.sound;save();unlockAudio();cue('menu');updateMenu();
    const b=document.querySelector('[data-pref="sound"]');if(b)b.checked=profile.sound;
  }
  window.addEventListener('keydown',e=>{
    if(e.metaKey||e.ctrlKey||e.altKey)return;
    if(e.code==='KeyM'&&!e.repeat){toggleSound();return}
    if(scene==='paused'&&modal==='pause'&&e.code==='KeyP'&&!e.repeat){e.preventDefault();resume();return}
    if(scene!=='play')return;
    e.preventDefault();
    if(e.code==='Escape'||e.code==='KeyP'){if(!e.repeat)pause();return}
    if(e.code==='Tab')$('scores').hidden=false;
    if(/^(Digit|Numpad)[123]$/.test(e.code)&&!e.repeat)requestedSlot=Number(e.code.slice(-1))-1;
    if(e.code==='KeyF'&&!e.repeat)firstClick=true;
    if(e.code==='Space'&&!e.repeat)pressed.add('dash');
    if(e.code==='KeyR'&&!e.repeat)pressed.add('reload');
    keys.add(e.code);
  });
  window.addEventListener('keyup',e=>{keys.delete(e.code);if(e.code==='Tab')$('scores').hidden=true});
  panel.addEventListener('cancel',e=>{e.preventDefault();close()});
  panel.addEventListener('input',e=>{
    const b=e.target,key=b.dataset.pref;
    if(!key)return;
    profile[key]=b.type==='range'?Number(b.value):b.checked;
    if(key==='sensitivity')text('sensitivity',profile[key].toFixed(1)+'×');
    if(key==='sound'){unlockAudio();cue('menu')}
    save();updateMenu();
  });
  const actions={settings,controls,close,pause,resume,menu,rewards:()=>{menu();selectTab('quests')},deploy:()=>deploy(),launch:()=>deploy(mission),
    restart:()=>deploy(g.mission),next:()=>brief(g.mission+1)};
  document.addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b)return;
    if(b.id==='audio'){toggleSound();return}
    if(b.dataset.hold)return;
    if(b.dataset.switch!==undefined){if(scene==='play')requestedSlot=Number(b.dataset.switch);return}
    unlockAudio();cue('menu');
    const d=b.dataset;
    if(d.tab)selectTab(d.tab);
    if(d.action&&actions[d.action])actions[d.action]();
    else locker.handle(d);
    if(d.mission!==undefined)brief(Number(d.mission));
    if(d.mode!==undefined||d.arena||d.delta){
      if(d.mode!==undefined)profile.mode=Number(d.mode);
      if(d.arena)profile.map=(profile.map+Number(d.arena)+A.maps.length)%A.maps.length;
      if(d.delta)profile.tier=(profile.tier+Number(d.delta)+A.difficulty.length)%A.difficulty.length;
      save();updateMenu();
    }
  });
  $('modes').innerHTML=A.modes.map((m,i)=>'<button class="mode" data-mode="'+i+'">'+icon(m.icon)+
    '<span class="mode-info"><strong>'+m.name+'</strong><span>'+m.rule+'</span></span><span class="size">'+m.players+'</span></button>').join('');
  updateMenu();
  selectTab('play');
  return {get scene(){return scene},get game(){return g}};
})();
