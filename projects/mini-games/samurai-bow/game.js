(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const engine = BowGame;
  const canvas = $('arena');
  const scene = BowScene(canvas, $('rock'));
  const overlay = $('overlay');
  const touch = matchMedia('(any-pointer:coarse)');
  const held = new Set();
  const touches = new Map();
  let match = null, screen = 'menu', pointer = null, audio, saveFailed = false;
  let frameId = 0, last = 0, debt = 0, menuTime = 0;
  let prefs;
  try { prefs = engine.readProfile(localStorage); } catch { prefs = engine.profile(); }

  function save() {
    try {
      const saved = engine.readProfile(localStorage);
      for (const mode of ['rush','survival']) prefs[mode] = Math.max(saved[mode],prefs[mode]);
      localStorage.setItem(engine.key, JSON.stringify(prefs));
      saveFailed = false;
    } catch { saveFailed = true; }
  }

  function unlock() {
    if (!prefs.sound) return;
    try {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!audio && Context) audio = new Context();
      if (audio?.state === 'suspended') audio.resume().catch(() => {});
    } catch { /* Sound is optional. */ }
  }
  // Short synthesized bowstring, impact and menu sounds, with no audio downloads.
  function sound(type) {
    if (!prefs.sound || !audio || audio.state !== 'running') return;
    const types = {
      fire:[340,66,.115,.093], enemy:[192,48,.15,.05], hurt:[114,33,.29,.145],
      hit:[780,214,.13,.089], victory:[270,990,.34,.12], apple:[460,1080,.19,.07],
      block:[1520,375,.13,.055], boss:[132,42,.5,.11], click:[430,290,.084,.05]
    };
    const [from,to,span,loud] = types[type] || types.click;
    const source = audio.createOscillator(), gain = audio.createGain();
    source.type = type==='block' ? 'square' : 'triangle';
    const now = audio.currentTime;
    source.frequency.setValueAtTime(from,now);
    source.frequency.exponentialRampToValueAtTime(to,now+span);
    gain.gain.setValueAtTime(.0001,now);
    gain.gain.exponentialRampToValueAtTime(loud,now+.007);
    gain.gain.exponentialRampToValueAtTime(.0001,now+span);
    source.connect(gain).connect(audio.destination);
    source.start(now);
    source.stop(now+span+.01);
  }

  function setText(id, value) {
    if ($(id).textContent !== String(value)) $(id).textContent = value;
  }
  function icon(id, symbol, label) {
    const el = $(id);
    el.querySelector('use').setAttribute('href','#'+symbol);
    el.setAttribute('aria-label',label);
    el.title = label;
  }
  function syncSound() {
    icon('sound',prefs.sound?'audio':'silent',prefs.sound?'Mute sound':'Enable sound');
  }
  function fullLabel() {
    const expanded = document.fullscreenElement || document.webkitFullscreenElement;
    icon('full',expanded?'shrink':'expand',expanded?'Exit full screen':'Full screen');
  }
  async function fullscreen() {
    const stage = $('game');
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (document.webkitFullscreenElement) document.webkitExitFullscreen();
      else if (stage.requestFullscreen) await stage.requestFullscreen();
      else if (stage.webkitRequestFullscreen) stage.webkitRequestFullscreen();
    } catch { $('full').hidden = true; }
    fullLabel();
    if (screen==='play') canvas.focus({preventScroll:true});
  }

  function clearInput() {
    held.clear();
    touches.clear();
    pointer = null;
    debt = last = 0;
  }
  function changeScreen(next) {
    clearInput();
    screen = next;
    $('game').dataset.screen = next;
    $('menu').hidden = next !== 'menu' && next !== 'guide';
    $('hud').hidden = !match;
    $('pause').hidden = !match;
    if (overlay.open) overlay.close();
    if (next === 'play') canvas.focus({preventScroll:true});
    draw();
    schedule();
  }
  function menu() {
    match = null;
    scene.reset();
    setText('record',prefs.survival.toLocaleString());
    changeScreen('menu');
  }
  function start(mode) {
    unlock();
    sound('click');
    scene.reset();
    match = engine.create(mode);
    $('life').hidden = mode === 'rush';
    $('charge').hidden = mode === 'rush';
    $('touch').hidden = !touch.matches;
    updateHUD();
    changeScreen('play');
  }
  function panel(type) {
    const guide = type === 'guide', end = type === 'end';
    const rush = match?.mode === 'rush';
    const heading = guide ? 'How to play' : end ? (rush ? 'Time’s up' : 'Game over') : 'Paused';
    setText('kicker',guide ? 'Samurai Bow' : rush ? 'Target Rush' : 'Survival  ·  Wave ' + match.wave);
    setText('heading',heading);
    $('rules').hidden = !guide;
    $('results').hidden = !end;
    $('options').hidden = guide;
    $('restart').hidden = end;
    setText('continue',guide ? 'Got it' : end ? 'Play again' : 'Resume');
    changeScreen(type);
    overlay.showModal();
    overlay.scrollTop = 0;
    (guide ? $('dismiss') : $('continue')).focus({preventScroll:true});
  }
  function pause() {
    if (screen === 'play') panel('paused');
  }
  function resume() {
    if (screen === 'paused') {
      unlock();
      changeScreen('play');
    } else if (screen === 'end') start(match.mode);
    else if (screen === 'guide') {
      menu();
      $('guide').focus({preventScroll:true});
    }
  }
  function closePanel() {
    if (screen === 'end') menu();
    else resume();
  }
  function finish() {
    const {score,mode,perfect,defeated,hits,blocks} = match;
    const best = score > prefs[mode];
    if (best) {
      prefs[mode] = score;
      save();
    }
    setText('total',score.toLocaleString());
    setText('high',(best ? 'New best' : 'Best')+'  ·  '+prefs[mode].toLocaleString() + (saveFailed ? ' (this tab)' : ''));
    setText('stats',mode === 'rush' ? hits+' targets  ·  '+perfect+' bullseyes' :
      defeated+' defeated  ·  '+blocks+' blocked  ·  '+perfect+' perfect');
    panel('end');
  }

  for (let i=0;i<5;i++) {
    const heart = document.createElementNS('http://www.w3.org/2000/svg','svg');
    const use = document.createElementNS(heart.namespaceURI,'use');
    use.setAttribute('href','#heart');
    heart.append(use);
    $('life').append(heart);
  }
  function updateHUD() {
    const g = match;
    setText('points',g.score.toLocaleString());
    if (g.mode === 'rush') {
      const seconds = Math.ceil(g.remaining);
      setText('stage',seconds === 60 ? '1:00' : '0:' + String(seconds).padStart(2,'0'));
      setText('mission',g.hits + (g.hits === 1 ? ' target' : ' targets'));
    } else {
      setText('stage','Wave ' + g.wave);
      setText('mission',g.cleared === engine.quota(g) ? 'Bow Master' : g.cleared+' / '+engine.quota(g)+' archers');
      if ($('life').dataset.hp !== String(g.hp)) {
        $('life').dataset.hp = g.hp;
        $('life').setAttribute('aria-label',g.hp+' hearts remaining');
        [...$('life').children].forEach((el,i) => el.classList.toggle('empty',i>=g.hp));
      }
      if ($('charge').dataset.value !== String(g.power)) {
        $('charge').dataset.value=g.power;
        $('charge').classList.toggle('ready',g.power===3);
        setText('charge-label',g.power===3 ? 'Triple ready!' : 'Triple shot');
        document.querySelectorAll('.marks i').forEach((el,i)=>el.classList.toggle('lit',i<g.power));
      }
    }
    let hint = '';
    if (!g.shots || g.time < 4) hint = touch.matches ? 'Drag to aim · Release to shoot' : 'Click to shoot   ·   W / S to aim   ·   Space to fire';
    else if (g.mode === 'rush' && g.time < 8) hint = 'Bullseyes score double';
    else if (g.apple && g.time < 10) hint = 'Hit the green apple to heal';
    else if (g.enemy?.boss && g.wave === 1 && g.enemy.age<3.4) hint = 'Shoot down incoming arrows';
    setText('tip',hint);
  }

  function draw() {
    scene.render(match,match ? match.time : menuTime);
  }
  function schedule() {
    const active = screen === 'play' || (screen === 'menu' && !scene.motion.matches);
    if (active && !document.hidden && !frameId) frameId = requestAnimationFrame(frame);
  }
  function frame(now) {
    frameId = 0;
    if (screen !== 'play' && screen !== 'menu') return;
    if (!last) last = now;
    const delta = now - last;
    if (delta>0 && delta<(match ? 14 : 1000/30-1)) {schedule();return;}
    last = now;
    if (match) {
      debt = Math.min(.1,debt + delta/1000);
      const controls = [...touches.values()];
      const active = name => held.has(name) || controls.includes(name);
      const aim = Number(active('down')) - Number(active('up'));
      if (aim) match.range = match.target ? match.target.x-engine.player.x : 828;
      while (debt >= engine.step && !match.over) {
        if (active('shoot')) engine.fire(match);
        engine.tick(match,aim);
        debt -= engine.step;
      }
      for (const event of match.events) {
        if (event.text) setText('live',event.text);
        sound(event.type);
        scene.effect(event,match.time);
      }
      match.events.length = 0;
      updateHUD();
      if (match.over) {finish();return;}
    } else menuTime += Math.min(delta/1000,.1);
    draw();
    schedule();
  }

  function aimEvent(event) {
    const [x,y] = scene.point(event.clientX,event.clientY);
    if (x > engine.player.x + 42) engine.aimAt(match,x,y);
  }
  canvas.addEventListener('pointerdown',e => {
    if (screen !== 'play' || pointer !== null || e.button!==0) return;
    unlock();
    canvas.focus({preventScroll:true});
    pointer = e.pointerId;
    canvas.setPointerCapture(pointer);
    aimEvent(e);
  });
  canvas.addEventListener('pointermove',e => {
    if (screen !== 'play' || (pointer!==e.pointerId && (pointer!==null || e.pointerType!=='mouse'))) return;
    aimEvent(e);
  });
  canvas.addEventListener('pointerup',e => {
    if (pointer!==e.pointerId || screen!=='play') return;
    pointer = null;
    aimEvent(e);
    engine.fire(match);
  });
  canvas.addEventListener('lostpointercapture',e=>{if (pointer===e.pointerId) pointer=null;});
  canvas.addEventListener('contextmenu',e=>e.preventDefault());
  for (const button of document.querySelectorAll('[data-control]')) {
    const action = button.dataset.control;
    button.addEventListener('pointerdown',e=>{
      if (screen!=='play') return;
      button.setPointerCapture(e.pointerId);
      touches.set(e.pointerId,action);
      if (action==='shoot') engine.fire(match);
      else match.slope += action==='up' ? -.008 : .008;
    });
    button.addEventListener('lostpointercapture',e=>touches.delete(e.pointerId));
    button.addEventListener('click',e=>{
      if (screen!=='play'||e.detail) return;
      if (action==='shoot') engine.fire(match);
      else match.slope += action==='up' ? -.02 : .02;
    });
  }
  const keys = new Map([['Space','shoot'],['KeyW','up'],['KeyS','down'],['ArrowUp','up'],['ArrowDown','down']]);
  document.addEventListener('keydown',e=>{
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.code==='KeyP' && (screen==='play' || screen==='paused')) {
      e.preventDefault();
      if (!e.repeat) screen==='play' ? pause() : resume();
    } else if (e.code==='Escape' && screen==='play') {
      e.preventDefault();
      pause();
    } else if (screen==='play' && keys.has(e.code)) {
      if (e.code==='Space' && e.target.closest?.('button')) return;
      e.preventDefault();
      const action = keys.get(e.code);
      held.add(action);
      if (action==='shoot' && !e.repeat) engine.fire(match);
    }
  });
  document.addEventListener('keyup',e=>held.delete(keys.get(e.code)));
  document.addEventListener('visibilitychange',()=>{
    if (document.hidden) pause();
    else {last=0;schedule();}
  });
  window.addEventListener('blur',pause);
  window.addEventListener('pagehide',pause);
  window.addEventListener('pageshow',()=>{last=0;schedule();});
  overlay.addEventListener('cancel',e=>{e.preventDefault();closePanel();});
  $('play').onclick=()=>start('survival');
  $('rush').onclick=()=>start('rush');
  $('pause').onclick=pause;
  $('guide').onclick=()=>panel('guide');
  $('continue').onclick=resume;
  $('dismiss').onclick=closePanel;
  $('return').onclick=menu;
  $('restart').onclick=()=>start(match.mode);
  $('sound').onclick=()=>{
    prefs.sound=!prefs.sound;
    unlock();
    sound('click');
    syncSound();
    save();
    if (screen==='play') canvas.focus({preventScroll:true});
  };
  $('full').onclick=fullscreen;
  $('full').hidden = !(document.fullscreenEnabled || document.webkitFullscreenEnabled);
  for (const name of ['fullscreenchange','webkitfullscreenchange']) document.addEventListener(name,fullLabel);
  new ResizeObserver(()=>{scene.resize();draw();}).observe(canvas);
  scene.motion.addEventListener('change',()=>{draw();schedule();});
  touch.addEventListener('change',()=>{$('touch').hidden=!touch.matches;});
  syncSound();
  menu();
})();
