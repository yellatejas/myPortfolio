const Game = (() => {
  const $ = id => document.getElementById(id), R=Road,C=Campaign;
  const numbers=new Intl.NumberFormat('en-US');
  const fmt=n=>numbers.format(Math.floor(n));
  const mi=n=>(n/R.MILE).toFixed(2)+' mi';
  const key='beyond-the-road.v1';
  const defaults={unlocked:0,won:false,high:{rush:0,adventure:0},level:1,miles:0,
    sound:true,renderer:'Lite',graphics:'Eco',reduce:matchMedia('(prefers-reduced-motion: reduce)').matches,camera:0};
  let data=defaults;
  try{data={...defaults,...JSON.parse(localStorage.getItem(key))}}catch{}
  const book=data.campaign=C.load(data);
  let selected=book.selected;
  function save(){try{localStorage.setItem(key,JSON.stringify(data))}catch{}}
  const panel=$('panel');
  // Previous saves keep their scores and controls, and start on the new
  // Canvas renderer. WebGL is opt-in and has its own quality settings.
  const lite=()=>data.renderer!=='3D';
  const budget=new RenderBudget.Budget(lite()?'Lite':data.graphics);
  delete data.quality;
  let world=null,blocked=false,frameId=0,resizeId=0;
  let canvas=$('world'),engine=null;
  function load3D(){
    if(engine)return engine;
    // Classic local scripts also work from a file:// URL. Only load these
    // when the player explicitly selects Full 3D.
    engine=Promise.all(['vendor/three.min.js','vehicles.js','truck.js','scenery.js'].map(src=>
      new Promise((resolve,reject)=>{
        const script=document.createElement('script');
        script.async=false;script.src=src+'?v=3.1';script.onload=resolve;script.onerror=reject;
        document.head.append(script);
      }))).then(()=>typeof Landscape!=='undefined').catch(()=>false);
    return engine;
  }
  if(!lite())load3D();
  function resize(){
    if(world)world.resize(...budget.size(innerWidth,innerHeight));
  }
  function switchRenderer(renderer){
    stopDrawing();
    canvas.removeEventListener('webglcontextlost',graphicsFailure);
    world?.dispose();world=null;
    // Browsers bind the canvas to its first context type.
    const next=canvas.cloneNode(false);
    next.hidden=true;next.width=300;next.height=150;
    canvas.replaceWith(next);canvas.width=canvas.height=1;canvas=next;
    $('poster').hidden=false;
    data.renderer=renderer;budget.set(lite()?'Lite':data.graphics);save();
    $('build').textContent=lite()?'Lite · v3.1':'Full 3D · v3.1';
  }
  function graphicsFailure(){
    if(!lite()){
      switchRenderer('Lite');
      if(scene==='drive'&&prepare()){wake();toast('LITE GRAPHICS',0,2)}
      return;
    }
    blocked=true;home();$('failure').hidden=false;
  }
  function prepare(){
    if(blocked)return false;
    try{
      if(!world){
        if(lite())world=Lite.view(canvas,requestDraw);
        else{
          canvas.addEventListener('webglcontextlost',graphicsFailure);
          world=Landscape.view(canvas);
        }
      }
      resize();return true;
    }catch(error){
      if(!lite()){switchRenderer('Lite');return prepare()}
      console.error(error);graphicsFailure();return false;
    }
  }
  let display=null,g=null,scene='menu',dialog='',prior=null,waiting=0,doneStep=false,started=false;
  let last=performance.now(),time=0,popUntil=0,popRank=0,epic=0,screenUpdate=0;
  const controls={};
  let mapUpdate=0,audioUpdate=0;
  const names=['Chase','High chase','Hood'];
  const buttons={adventure:'Adventure Mode',rush:'Infinite Rush',tutorial:'Tutorial',scores:'High Scores',
    settings:'Settings & Controls',startRush:'Start run',startLesson:'Start tutorial',home:'Main menu',
    restart:'Restart',resume:'Resume',back:'Back',retry:'Play again',next:'Next race',replay:'Replay tutorial',
    raceMap:'Race map',race:'Start race'};
  const sounds={};
  for(const id of ['motor','road','skid','impact']){
    const a=new Audio('audio/'+id+'.wav');
    a.loop=id!=='impact';a.preload='none';a.preservesPitch=false;a.webkitPreservesPitch=false;
    sounds[id]=a;
  }
  function soundButton(){
    $('sound-icon').setAttribute('href',data.sound?'#volume':'#mute');
    $('sound').setAttribute('aria-pressed',data.sound);
  }
  function quiet(){
    for(const a of Object.values(sounds))a.pause();
  }
  function play(a){a.play().catch(()=>{})}
  function engage(){
    if(!data.sound)return;
    for(const id of ['motor','road','skid']){
      const a=sounds[id];
      if(lite()&&a.playbackRate!==1)a.playbackRate=1;
      a.volume=0;play(a);
    }
  }
  function updateSound(p){
    if(!data.sound)return;
    const speed=Math.abs(p.v),ratio=Math.min(1,speed/67);
    // Keep media playback at a fixed rate in Lite. Reconfiguring the
    // decoder on every speed change can interrupt playback in WebKit.
    if(!lite()){
      const pitch=.61+ratio*1.1+(p.boosting?.21:0);
      if(Math.abs(pitch-sounds.motor.playbackRate)>.055)sounds.motor.playbackRate=pitch;
    }
    sounds.motor.volume=(controls.up?.185:.09)*ratio+.024+(p.boosting?.084:0);
    sounds.road.volume=p.lift>0?0:ratio*(p.surface==='Asphalt'?.29:.42);
    sounds.skid.volume=p.lift>0?0:(p.drift||p.spin||controls.brake)&&speed>5?.27:0;
  }
  function impact(){
    if(!data.sound)return;
    sounds.impact.volume=.57;sounds.impact.currentTime=0;play(sounds.impact);
  }
  const row=(a,b)=>'<div class="row"><span>'+a+'</span><b>'+b+'</b></div>';
  const button=(id,text=buttons[id],cls='')=>'<button class="'+cls+'" data-action="'+id+'">'+text+'</button>';
  function modal(id,label,title,html,actions,close=true){
    dialog=id;clearInput();
    panel.dataset.screen=id;
    $('eyebrow').textContent=label;$('heading').textContent=title;
    $('content').innerHTML=html;
    $('actions').innerHTML=actions.map((a,i)=>typeof a==='string'?button(a,buttons[a],i===0?'primary':''):button(...a)).join('');
    $('close').hidden=!close;
    if(!panel.open)panel.showModal();
    panel.scrollTop=0;
    panel.querySelector('.primary:enabled')?.focus({preventScroll:true});
  }
  function hide(){if(panel.open)panel.close();dialog=''}
  function home(){
    if(g)record();
    stopDrawing();clearInput();quiet();hide();
    g=display=null;scene='menu';prior=null;
    $('menu').hidden=$('shade').hidden=false;$('hud').hidden=true;
    canvas.hidden=true;$('poster').hidden=false;
    $('lines').classList.remove('on');
    $('build').textContent=lite()?'Lite · v3.1':'Full 3D · v3.1';
    soundButton();world?.park();
  }
  function adventure(id=book.selected,focus){
    selected=id;
    const open=C.available(book,id);
    const title=open?(book.records[id]?'Race again':'Start race')+' '+Tour.icon('arrow'):
      Tour.icon('lock')+' Clear '+C.races[id-1].name+' first';
    const scroll=dialog==='adventure'?panel.scrollTop:0;
    modal('adventure','Adventure mode','Choose your race',Tour.html(book,id),
      [['back','Back'],['race',title,'primary']]);
    panel.querySelector('[data-action="race"]').disabled=!open;
    if(focus)panel.querySelector(focus)?.focus({preventScroll:true});
    panel.scrollTop=scroll;
    Tour.paint();
  }
  function selectWorld(i){
    const start=i*10;
    let id=start;
    while(id<start+9&&book.records[id])id++;
    adventure(id,'[data-world="'+i+'"]');
  }
  function rush(){
    modal('rush','Infinite Rush · 10 levels','One life. No limits.',
      '<p>Every mile brings tougher traffic and terrain. Reach <strong>Cyber Champion</strong> at mile 9 and see how far you can go.</p>'+
      '<p>A crash, rollover or empty battery ends your run. Press <strong>Q</strong> to spin through traffic. Roadside objects still hit you.</p>'+
      row('Best score',fmt(data.high.rush))+row('Farthest run',mi(data.miles)),['startRush','back']);
  }
  function tutorial(){
    modal('tutorial','Driving school · 10 exercises','Learn to drive',
      '<p>Each exercise advances when you complete it. Skip or replay any lesson from the pause menu.</p>'+
      '<p><strong>Adventure</strong> gives unlimited two-second checkpoint returns after major crashes. Rivals keep racing. Empty battery means retrying the race.</p>'+
      '<p><strong>Infinite Rush</strong> ends on the first crash, rollover or empty battery. A spinning takedown is safe in both modes.</p>',
      ['startLesson','back']);
  }
  function scores(){
    const total=C.totals(book);
    modal('scores','Personal records · This browser','High scores',
      row('Adventure',fmt(data.high.adventure))+row('Campaign',total.count+' / 50 races')+row('Stars',total.earned+' / 150')+
      row('Infinite Rush',fmt(data.high.rush))+row('Longest run',mi(data.miles))+
      row('Highest level',data.level+' · '+R.levels[data.level-1]),['back']);
  }
  async function renderer(){
    const control=panel.querySelector('[data-action="renderer"]');
    if(lite()){
      control.textContent='Loading…';control.disabled=true;
      const ready=await load3D();
      if(!control.isConnected||dialog!=='settings')return;
      if(!ready){control.textContent='3D unavailable';return}
    }
    switchRenderer(lite()?'3D':'Lite');settings();
  }
  function settings(){
    const toggle=(id,title,v)=>'<div class="row">'+title+button(id,v?'On':'Off','control-btn')+'</div>';
    const keys=[['W / ↑','Accelerate'],['S / ↓','Brake / reverse'],['A D / ← →','Steer'],['S + A / D','Drift'],['Q','360° spin'],['Shift','Nitro'],['Space','Handbrake'],['C','Camera'],['P','Pause'],['M','Sound']];
    const html=toggle('audio','Driving sounds',data.sound)+toggle('motion','Reduced effects',data.reduce)+
      '<div class="row">Renderer'+button('renderer',lite()?'Lite · Canvas':'Full 3D','control-btn')+'</div>'+
      (scene==='paused'&&budget.measured?row('Last 2 seconds',budget.measured+' FPS · '+canvas.width+' × '+canvas.height)+row('Longest frame gap',budget.longest+' ms'):'')+
      (lite()?'<p>Lite uses pre-rendered vehicles and aims for 60 FPS. It lowers resolution first when frames get slow. Select Full 3D to use WebGL.</p>':
      '<div class="row">3D quality'+button('graphics',budget.preset.name+' · '+budget.preset.fps+' FPS','control-btn')+'</div>'+
      '<p>Full 3D uses WebGL. Switch to Lite if steering feels delayed or your laptop gets hot.</p>')+
      '<div class="row">Camera'+button('camera',names[data.camera],'control-btn')+'</div>'+
      '<div class="keys">'+keys.map(([k,s])=>'<div><kbd>'+k+'</kbd> '+s+'</div>').join('')+'</div>'+
      '<p>Press Q once while driving forward at 10 mph or faster. Each spin has a 3-second cooldown. Hold S and steer above 25 mph, then release to bank a drift.</p>'+
      '<p>On touchscreens use W and S as pedals, H for the handbrake, 360° to spin and the lightning bolt for nitro.</p>'+
      '<p><strong>Map</strong> · Gold rivals, white traffic, red obstacles, yellow ramps, blue nitro, green battery and charging bays. Follow the arrow to the trail.</p>';
    const scroll=dialog==='settings'?panel.scrollTop:0;
    modal('settings','Garage','Settings & controls',html,['back']);panel.scrollTop=scroll;
  }
  function record(){
    if(!g||g.mode==='tutorial')return;
    data.high[g.mode]=Math.max(data.high[g.mode],g.score);
    if(g.mode==='rush'){
      data.miles=Math.max(data.miles,g.furthest);
      data.level=Math.max(data.level,g.level);
    }
    save();
  }
  async function begin(mode,raceId=0,carry=null,lesson=0){
    if(mode==='adventure'&&!C.available(book,raceId))return;
    if(!lite()&&typeof Landscape==='undefined'){
      const before=dialog;
      const ready=await load3D();
      if(dialog!==before)return;
      if(!ready)switchRenderer('Lite');
    }
    if(!prepare())return;
    budget.measured=budget.longest=0;
    stopDrawing();quiet();clearInput();hide();
    prior=carry;
    g=R.create(mode,raceId,carry,lesson);display=R.presentation(g);
    scene='drive';waiting=0;doneStep=started=false;epic=0;popUntil=popRank=0;
    $('menu').hidden=$('shade').hidden=true;$('hud').hidden=false;
    $('hud').classList.toggle('training',mode==='tutorial');
    $('hud').classList.toggle('racing',!!g.race);
    $('placing').hidden=$('goals').hidden=!g.race;
    if(g.race){
      selected=book.selected=raceId;
      $('field').textContent=' / '+(1+g.rivals.length);
      $('cutoff').textContent=g.race.focus==='place'?'':'Top '+g.race.cutoff+' needed';
      $('goals').innerHTML=g.race.goals.map((goal,i)=>
        '<div>'+Tour.star(false)+'<span>'+goal.label+'</span><b id="goal-'+i+'"></b></div>').join('');
    }
    $('instruction').hidden=mode!=='tutorial';$('status').hidden=mode==='tutorial';
    $('pop').textContent='';
    if(mode==='tutorial'){
      const [title,task,keys]=R.lessons[lesson];
      $('step').textContent='Lesson '+(lesson+1)+' / 10';
      $('lesson').textContent=title;$('task').textContent=task;
      $('keyhint').innerHTML='<kbd>'+keys+'</kbd>';
      $('instruction').querySelector('[data-action="skip"]').textContent=lesson===9?'Finish ›':'Skip step ›';
    }
    world.reset();mapUpdate=audioUpdate=screenUpdate=0;
    $('lines').hidden=lite();
    refresh();wake();
  }
  function pause(){
    if(scene!=='drive'||dialog)return;
    scene='paused';stopDrawing();quiet();clearInput();record();
    pauseMenu();
  }
  function pauseMenu(){
    const options=['resume','restart','settings','tutorial'];
    if(g.race)options.splice(3,1,'raceMap');
    if(g.mode==='tutorial')options.splice(3,1,'skip','replay');
    options.push('home');
    modal('pause',g.mode==='tutorial'?'Lesson '+(g.lesson+1):g.race?g.race.name:buttons[g.mode],'Paused',
      '<p>'+mi(R.distance(g))+' · '+fmt(g.score)+' points</p>'+
      (g.race?'<small>'+C.ordinal(g.place)+' place · '+C.clock(g.time)+'</small>'+Tour.objectives(g.race,null,g):''),options);
  }
  function resume(){
    if(!prepare())return;
    clearInput();hide();scene='drive';$('lines').hidden=lite();wake();if(started)engage();
  }
  function restart(){
    begin(g.mode,g.race?.id,prior,g.lesson);
  }
  function results(){
    scene='result';stopDrawing();clearInput();
    for(const id of ['skid','motor','road'])sounds[id].pause();
    if(g.mode==='tutorial'){
      modal('finish','Driving school','Tutorial complete','<p>Ready for the road? You can replay all ten exercises at any time.</p>',['replay','home'],false);
      return;
    }
    const newClear=g.race&&!book.records[g.race.id]&&g.clear;
    if(g.race)C.finish(book,g);
    record();
    const s=g.stats,level=g.level;
    const html='<div class="totals"><div><small>Final score</small><b>'+fmt(g.score)+'</b></div><div><small>Personal best</small><b>'+fmt(data.high[g.mode])+'</b></div></div>'+
      row('Distance',mi(R.distance(g)))+row(g.race?'Race reached':'Highest level',g.race?(g.race.id+1)+' / 50 · '+g.race.name:level+' · '+R.levels[level-1])+
      row('Overtakes / near misses',s.passes+' / '+s.near)+row('Drifts / 360° spins',s.drifts+' / '+s.spins)+
      row('Takedowns',s.takedowns)+row('Highest combo',s.combo+'×');
    if(!g.race){modal('finish','Infinite Rush · Results',g.end,html,['retry','home'],false);return}
    const r=g.race,totals=C.totals(book),next=C.races[r.id+1],finished=g.p.s>=g.finish;
    const standings=C.standings(g).map((entry,i)=>row(C.ordinal(i+1)+' · '+entry.name,
      entry.time?C.clock(entry.time):entry.left+' m to go')).join('');
    const options=g.clear&&next?[['next',r.number===10?'Next world':'Next race','primary'],'retry']:['retry'];
    options.push('raceMap','home');
    const summary='<div class="finish-line"><b>'+(finished?C.ordinal(g.place)+' / '+(1+g.rivals.length):'DNF')+'</b>'+
      '<span>'+C.clock(g.time)+'</span><span>'+totals.earned+' / 150 '+Tour.star(true)+'</span></div>'+
      '<p>'+(g.clear?(next?(newClear?'Unlocked · ':'Up next · ')+next.name:'Final race cleared')+' &nbsp;·&nbsp; '+C.stars(g.medals)+' / 3 stars':
        !finished?'Recharge at green bolts and charging bays.':
        g.place>r.cutoff?(r.cutoff===1?'Take first place to advance.':'You finished '+C.ordinal(g.place)+'. Finish in the top '+r.cutoff+' to advance.'):
        'Position secured. Complete the required goal to advance.')+'</p>'+
      Tour.objectives(r,null,g)+'<details><summary>Standings &amp; stats · '+fmt(g.score)+' points</summary>'+
      standings+'<br>'+html+'</details>';
    modal('finish',C.worlds[r.world].name+' · '+r.name,totals.count===50&&newClear?'Adventure complete':g.end,summary,options,false);
  }
  function skip(){
    if(g.lesson<9)begin('tutorial',0,null,g.lesson+1);
    else results();
  }
  function changeCam(){
    data.camera=(data.camera+1)%3;save();
    if(scene==='drive'){if(started)toast(names[data.camera],0,1);requestDraw()}
  }
  function toggleSound(){
    data.sound=!data.sound;save();soundButton();
    if(!data.sound)quiet();else if(scene==='drive'&&started)engage();
  }
  function back(){
    if(dialog==='finish')return;
    if(dialog==='pause')resume();
    else if(scene==='paused')pauseMenu();else hide();
  }
  const actions={adventure,rush,tutorial,scores,settings,home,resume,restart,back,skip,
    startRush:()=>begin('rush'),startLesson:()=>begin('tutorial'),replay:()=>begin('tutorial'),
    retry:restart,
    race:()=>begin('adventure',selected),
    raceMap:()=>{const id=g.race.id;home();adventure(id)},
    next:()=>begin('adventure',g.race.id+1,{score:g.score,distance:R.distance(g),stats:g.stats}),
    audio:()=>{toggleSound();settings()},
    motion:()=>{data.reduce=!data.reduce;save();settings()},
    renderer,
    graphics:()=>{
      const options=RenderBudget.tiers;
      data.graphics=options[(budget.tier+options.length-1)%options.length].name;
      budget.set(data.graphics);save();settings();
    },
    camera:()=>{changeCam();settings()}
  };
  buttons.skip='Skip exercise';
  document.addEventListener('click',e=>{
    const button=e.target.closest('button');
    if(!button||button.disabled)return;
    if(button.dataset.world!==undefined)selectWorld(Number(button.dataset.world));
    else if(button.dataset.race!==undefined)adventure(Number(button.dataset.race),'[data-race="'+button.dataset.race+'"]');
    else if(button.dataset.action)actions[button.dataset.action]();
  });
  panel.oncancel=e=>{e.preventDefault();back()};
  $('sound').onclick=toggleSound;
  $('pause-btn').onclick=pause;
  $('cam').onclick=changeCam;
  $('close').onclick=back;
  // Orbit the showroom camera, keeping the reflected environment stationary.
  const showroom=$('menu');
  let drag=null;
  function orbit(delta){
    if(!delta||scene!=='menu'||dialog||(!lite()&&typeof Landscape==='undefined')||!prepare())return;
    world.orbit(delta);requestDraw();
  }
  $('rotate').onclick=()=>orbit(Math.PI/4);
  showroom.onpointerdown=e=>{
    if(e.button!==0||e.target.closest('a,button')||drag)return;
    drag={id:e.pointerId,x:e.clientX};
    showroom.setPointerCapture(e.pointerId);showroom.classList.add('turning');
  };
  showroom.onpointermove=e=>{
    if(drag?.id!==e.pointerId)return;
    orbit((drag.x-e.clientX)*2*Math.PI/Math.min(920,innerWidth));
    drag.x=e.clientX;
  };
  showroom.onlostpointercapture=()=>{drag=null;showroom.classList.remove('turning')};

  const binding={KeyW:'up',ArrowUp:'up',KeyS:'down',ArrowDown:'down',KeyA:'left',ArrowLeft:'left',
    KeyD:'right',ArrowRight:'right',KeyQ:'spin',ShiftLeft:'boost',ShiftRight:'boost',Space:'brake'};
  const held=new Map();
  function clearInput(){
    held.clear();
    for(const k in controls)controls[k]=false;
    document.querySelectorAll('.held').forEach(el=>el.classList.remove('held'));
  }
  function press(id,action){
    if(scene!=='drive'||held.has(id)||g.end)return;
    if(!started){started=true;engage();wake()}
    held.set(id,action);
    if(action==='spin'){
      // Trigger on the press itself, even if released before the next frame.
      if(!R.spin(g)&&!g.p.spin&&!g.respawn){
        toast(g.p.cool>0?'SPIN COOLING':'REACH 10 MPH TO SPIN',0,1);
      }
      return;
    }
    controls[action]=true;
  }
  function release(id){
    const action=held.get(id);if(!action)return;
    held.delete(id);
    if([...held.values()].includes(action))return;
    controls[action]=false;
  }
  addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey)return;
    const k=e.key?.toLowerCase()==='q'?'KeyQ':e.code;
    if(!e.repeat&&k==='KeyP'&&dialog==='pause'){resume();return}
    if(dialog)return;
    if(k==='KeyM'&&!e.repeat){toggleSound();return}
    if(scene==='menu'&&(k==='ArrowLeft'||k==='ArrowRight')){
      e.preventDefault();orbit(k==='ArrowLeft'?-.12:.12);return;
    }
    if(scene!=='drive')return;
    if(k in binding||k==='Escape')e.preventDefault();
    if(e.repeat)return;
    if(k==='KeyP'||k==='Escape')pause();
    else if(k==='KeyC')changeCam();
    else if(binding[k])press(k,binding[k]);
  });
  addEventListener('keyup',e=>release(e.key?.toLowerCase()==='q'?'KeyQ':e.code));
  for(const b of document.querySelectorAll('[data-hold]')){
    b.onpointerdown=e=>{
      e.preventDefault();b.setPointerCapture(e.pointerId);
      press(e.pointerId,b.dataset.hold);b.classList.add('held');
    };
    b.onpointercancel=b.onpointerup=b.onlostpointercapture=e=>{release(e.pointerId);b.classList.remove('held')};
    b.oncontextmenu=e=>e.preventDefault();
  }
  addEventListener('blur',pause);
  function suspend(){
    stopDrawing();quiet();pause();
  }
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden)suspend();
    else if(scene==='menu'&&!canvas.hidden)requestDraw();
  });
  addEventListener('pagehide',()=>{suspend();record()});
  addEventListener('resize',()=>{
    clearTimeout(resizeId);
    resizeId=setTimeout(()=>{
      if(!world||canvas.hidden||document.hidden||!['drive','menu'].includes(scene))return;
      resize();requestDraw();
    },140);
  });

  const map=$('map').getContext('2d');
  function radar(){
    const p=g.p, s=p.s;
    map.clearRect(0,0,300,396);
    const offset=x=>150+x*5.15;
    function xPos(z,x){return offset(x+R.center(g,z)-R.center(g,s))}
    const yPos=z=>358-(z-s)*1.37;
    map.lineJoin='round';
    for(const k of [-1,0,1]){
      map.beginPath();
      for(let i=-25;i<=260;i+=5){
        const z=s+i;
        const x=k===0?0:R.limits(g,z)[k>0?1:0];
        map.lineTo(xPos(z,x),yPos(z));
      }
      map.strokeStyle=k===0?'#91a4be70':'#c1d7ed94';map.lineWidth=k===0?2:4;
      map.setLineDash(k===0?[8,10]:[]);map.stroke();
    }
    map.textAlign='center';map.textBaseline='middle';map.font='bold 26px Arial';
    for(const o of [...g.objects,...g.cars]){
      if(o.disabled||o.finished||o.s<s-15||o.s>s+250||o.type==='checkpoint'||o.used&&o.type!=='ramp')continue;
      const x=xPos(o.s,o.x),y=yPos(o.s);
      const color={station:'#6aff9c',nitro:'#22ceff',battery:'#53ffa4',ramp:'#ffd55f',exit:'#c2f6ff',mud:'#e8a671'};
      map.fillStyle=o.rival?'#ffcb52':color[o.type]||(o.w?'#fafcff':'#ff6362');
      if(o.type==='exit'||o.type==='station'||o.type==='ramp')map.fillText(o.type==='exit'?'↗':o.type==='ramp'?'▲':'+',x,y);
      else if(o.rival){map.beginPath();map.moveTo(x,y-13);map.lineTo(x+10,y+9);map.lineTo(x-10,y+9);map.fill()}
      else if(o.w)map.fillRect(x-5,y-8,10,16);
      else{map.beginPath();map.arc(x,y,7,0,Math.PI*2);map.fill()}
    }
    map.save();map.translate(offset(p.x),358);map.rotate(p.heading);
    map.beginPath();map.moveTo(0,-18);map.lineTo(13,14);map.lineTo(0,8);map.lineTo(-13,14);map.closePath();
    map.fillStyle='#52e9ff';map.strokeStyle='#062139';map.lineWidth=4;map.stroke();map.fill();map.restore();
  }
  function toast(text,points=0,duration=1.3,rank=1){
    if(time<popUntil-.55&&rank<popRank)return;
    popUntil=time+duration;popRank=rank;
    const el=$('pop');el.textContent=text;
    if(points){const b=document.createElement('em');b.textContent='+'+fmt(points);el.append(b)}
    if(!data.reduce)el.animate([{scale:'.8',opacity:0},{scale:'1.06',opacity:1},{scale:'1'}],{duration:230});
  }
  function processEvents(){
    for(const e of g.events){
      switch(e.kind){
        case 'award':toast(e.name,e.earned,1.35,e.name.includes('TAKEDOWN')?5:2);break;
        case 'notice':toast(e.name);if(e.name==='CHECKPOINT')record();break;
        case 'level':toast(e.name,0,2.2,6);record();break;
        case 'epic':epic=time+2;break;
        case 'take':case 'impact':
          impact();world.burst(g,e);
          break;
        case 'land':if(!data.reduce)world.burst(g,{kind:'land',s:g.p.s-1,x:g.p.x});break;
        case 'recover':world.reset();break;
        case 'end':
          if(g.mode==='tutorial'){
            toast('EXERCISE COMPLETE',0,1.2,8);waiting=time+1.24;doneStep=true;
          }else results();
          break;
      }
    }
    g.events.length=0;
  }
  function text(id,v){if($(id).textContent!==String(v))$(id).textContent=v}
  function bar(id,f){
    const el=$(id),value='scaleX('+R.clamp(f,0,1).toFixed(3)+')';
    if(el.style.transform!==value)el.style.transform=value;
  }
  function hidden(id,value){
    const el=$(id);if(el.hidden!==value)el.hidden=value;
  }
  function refresh(){
    const p=g.p,rush=g.mode==='rush',tut=g.mode==='tutorial';
    text('mode',rush?'Infinite Rush · Level '+g.level:tut?'Tutorial':'World '+(g.stage+1)+' · Race '+g.level+'/10');
    text('route',rush?R.levels[g.level-1]:tut?R.lessons[g.lesson][0]:g.race.name);
    const miles=g.furthest/R.MILE;
    bar('progress',rush?g.level===10?1:miles%1:tut?(g.lesson+1)/10:g.p.s/g.finish);
    text('miles',g.race?C.clock(g.time):mi(R.distance(g)));
    if(rush)text('target',g.level<10?(g.level-miles).toFixed(2)+' mi to L'+(g.level+1):'MAX LEVEL');
    else if(tut)text('target','Practice');
    else{
      text('place',C.ordinal(g.place));
      $('placing').classList.toggle('qualified',g.place<=g.race.cutoff);
      text('target',Math.max(0,Math.ceil(g.finish-p.s))+' m to go');
      for(let i=0;i<3;i++){
        const goal=g.race.goals[i];
        text('goal-'+i,goal.value(g));
        $('goals').children[i].classList.toggle('met',goal.met(g)&&(i>0||g.place<=g.race.cutoff));
      }
    }
    text('score',fmt(g.score));text('best',tut?'Practice':'Best '+fmt(Math.max(g.score,data.high[g.mode])));
    text('speed',started?Math.round(Math.abs(p.v)*2.23694):0);text('gear-label',p.v<0?'R':controls.brake?'H':'D');
    text('charge',Math.ceil(p.charge)+'%');text('hp',p.hp+'%');text('n2',Math.ceil(p.nitro)+'%');
    $('power').style.color=p.charge<18?'#ff7766':'';
    bar('nitro',p.nitro/100);
    text('cool',p.spin?'ACTIVE':p.cool>0?p.cool.toFixed(1)+' s':p.v<R.SPIN_SPEED?'10 MPH':'READY');
    hidden('streak',!g.chain);
    text('multi',(time<epic?'EPIC COMBO · ':'')+g.combo+'×');bar('chain',g.chain/4);
    $('lines').classList.toggle('on',!lite()&&p.boosting&&!data.reduce);
    $('lines').classList.toggle('animated',budget.tier===2);
    hidden('respawn',!g.respawn);
    text('seconds',Math.ceil(g.respawn));text('impact-type',g.flip?'Rollover':'Crash');
    hidden('pop',time>=popUntil||!!g.respawn);
    text('warn',p.protection>0?'Shield · '+p.protection.toFixed(1)+' s':Math.abs(p.bank)>.55?'COUNTERSTEER TO LEVEL OUT':
      p.charge<18?'LOW BATTERY · FIND GREEN BOLTS':p.drift>.32?'Release to bank drift':'');
    text('status',!started?'W / ↑ to drive':p.lift>.1?'AIRBORNE':p.boosting?'NITRO ACTIVE':p.surface||'Asphalt');
    if(tut&&g.lesson===0){
      const t=g.task;
      text('task',!t.fast?'Accelerate past 20 mph.':!t.steer?'Steer left or right.':'Press S to brake.');
    }
    if(tut&&g.lesson===3)text('task',g.task.battery?'Now pass through the charging bay.':'Collect a green battery bolt. Stay centered.');
    if(tut&&g.lesson===8)text('task',!g.task.boost?'Hold Shift while moving to boost.':'Collect a blue nitro diamond to recharge.');
    if(time>=mapUpdate){radar();mapUpdate=time+.12}
  }
  // No display callbacks while paused, hidden, waiting for the first input
  // or looking at the parked truck. Dragging schedules only the frames used.
  function requestDraw(){
    if(!frameId&&!blocked&&!document.hidden)frameId=requestAnimationFrame(frame);
  }
  function stopDrawing(){
    if(frameId)cancelAnimationFrame(frameId);
    frameId=0;budget.restart();
  }
  function wake(){last=performance.now();budget.restart();requestDraw()}
  function frame(now){
    frameId=0;
    if(document.hidden||blocked||dialog||!world)return;
    const menu=scene==='menu';
    if(!menu&&scene!=='drive')return;
    if(!budget.due(now,menu)){requestDraw();return}
    const elapsed=Math.max(0,(now-last)/1000);last=now;
    const dt=budget.delta(elapsed);
    if(!menu&&started){
      time+=dt;
      if(doneStep&&time>=waiting){skip();return}
      R.advance(g,controls,g.respawn?elapsed:dt,display);
      processEvents();
      if(scene!=='drive')return;
      if(time>=screenUpdate||g.end){refresh();screenUpdate=time+.06}
      if(time>=audioUpdate){updateSound(g.p);audioUpdate=time+.09}
      // Commit records at checkpoints, on pause, on exit and at results.
      // Avoid synchronous storage access in the drawing loop.
      if(budget.sample(now))resize();
    }
    if(world.draw(menu?null:display.read(),dt,data,budget.tier)!==false&&canvas.hidden){
      canvas.hidden=false;$('poster').hidden=true;
    }
    if(!menu&&started)requestDraw();
  }
  home();
  return {get game(){return g},get scene(){return scene},get stats(){return world?.stats.render},
    get graphics(){return budget.preset.name},get fpsLimit(){return budget.preset.fps}};
})();
