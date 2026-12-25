const Game=(()=>{
  'use strict';
  const engine=Olympiad;
  const {icon,math,escape:esc,levels,grades,labels,emblem,modal,actions}=View;
  const $=sel=>document.querySelector(sel);
  const app=$('#app'),dialog=$('#dialog');
  const storageKey='math-olympiad.v1';
  const data={decks:{},history:[],best:{},prefs:{sound:true,motion:matchMedia('(prefers-reduced-motion: reduce)').matches,large:false}};
  const banks={},loading={};
  let scene,session,viewIndex=0,timer=0,audio,origin='results',busy=false;
  const current=()=>session.questions[viewIndex];
  const prefs=()=>{
    document.body.classList.toggle('quiet',data.prefs.motion);
    document.body.classList.toggle('large',data.prefs.large);
  };
  function warning(){
    $('#notice').hidden=false;
    $('#notice').textContent='Browser storage is unavailable. Progress in this tab will last until you reload.';
  }
  try{
    const stored=JSON.parse(localStorage.getItem(storageKey));
    if(stored){
      if(Array.isArray(stored.history))data.history=stored.history;
      if(stored.best)data.best=stored.best;
      if(stored.decks)data.decks=stored.decks;
      Object.assign(data.prefs,stored.prefs);
    }
  }catch{warning()}
  function save(){
    try{localStorage.setItem(storageKey,JSON.stringify(data))}
    catch{warning()}
  }
  function chime(kind){
    if(!data.prefs.sound)return;
    try{
      audio??=new (window.AudioContext||window.webkitAudioContext)();
      if(audio.state==='suspended')audio.resume().catch(()=>{});
      const t=audio.currentTime;
      const osc=audio.createOscillator(),gain=audio.createGain();
      const start=kind==='win'?600:kind==='right'?520:kind==='wrong'?320:590;
      osc.frequency.setValueAtTime(start,t);
      osc.frequency.exponentialRampToValueAtTime(start*(kind==='wrong'?.6:kind==='win'?2:1.35),t+.12);
      gain.gain.setValueAtTime(.0001,t);
      gain.gain.exponentialRampToValueAtTime(.055,t+.014);
      gain.gain.exponentialRampToValueAtTime(.0001,t+.23);
      osc.connect(gain);gain.connect(audio.destination);osc.start(t);osc.stop(t+.24);
    }catch{/* Sound is optional. */}
  }
  function script(src){
    return new Promise((resolve,reject)=>{
      const el=document.createElement('script');
      el.src=src;el.onload=resolve;el.onerror=reject;document.head.append(el);
    });
  }
  function loadBank(level){
    if(!levels.includes(level))throw Error('Unknown school level');
    return loading[level]??=(async()=>{
      if(location.protocol==='file:'){
        // Safari and other browsers often block fetch for local files.
        if(typeof Bank==='undefined')await script('questions/source.js');
        if(!Bank.data[level])await script('questions/'+level+'.js');
        return banks[level]=Bank.data[level];
      }
      const r=await fetch('questions/'+level+'.json');
      if(!r.ok)throw Error('Question file missing');
      const list=await r.json();
      if(!list.length||list.some(p=>p.difficulty!==level))throw Error('Invalid question bank');
      return banks[level]=list;
    })().catch(e=>{delete loading[level];throw e});
  }
  function showDialog(content){
    dialog.innerHTML=content;
    if(!dialog.open)dialog.showModal();
    dialog.scrollTop=0;
  }
  function close(){if(dialog.open)dialog.close()}
  function setScreen(name,html){
    close();clearInterval(timer);
    scene=name;
    document.body.dataset.scene=name;
    app.innerHTML=html;
    app.focus({preventScroll:true});
    window.scrollTo(0,0);
  }
  function menu(){session=null;setScreen('menu',View.menu())}
  const button=(action,label,glyph,secondary=false)=>actions(`data-action="${action}"`,label,glyph,secondary);
  const back=(action='menu',label='Main Menu')=>`<button data-action="${action}" class="nav-btn">${icon('back')}${label}</button>`;
  function sample(){
    const question={
      id:'sample',type:'graphic',category:'Fractions',difficulty:'easy',
      question:'The team needs three quarters of these 8 flags to be blue. Tap the tiles to shade the right number.',
      hints:['Think about how many equal parts are in a whole.','Divide the 8 tiles into four equal columns.','One quarter contains 2 tiles. You need three of those groups.'],
      answer:'6',visual:{kind:'tiles',cols:4,rows:2},
      solution:['Split the 8 flags into four equal groups. Each group has 8 ÷ 4 = 2 flags.','Three groups give 3 × 2 = 6 blue flags. You can choose any six tiles.']
    };
    session={level:'easy',practice:true,sample:true,questions:[question],answers:[]};
    ask(0);
  }
  async function start(level,practice=false,record=null){
    if(busy)return;
    busy=true;
    app.setAttribute('aria-busy','true');
    try{
      const bank=await loadBank(level);
      if(record){
        const questions=record.answers.map(a=>bank.find(p=>p.id===a.id));
        if(questions.includes(undefined))throw Error('Question not found');
        session={...record,questions};
        results('history');
        return;
      }
      const ids=new Set(bank.map(p=>p.id));
      let deck=data.decks[level]??=[];
      if(!Array.isArray(deck)||deck.flat().some(id=>!ids.has(id)))deck=data.decks[level]=[];
      session={level,practice,answers:[],questions:engine.draw(bank,deck)};
      ask(0);
    }catch(err){
      console.error(err);
      showDialog(modal('Unable to load',`<p>We couldn’t open this question set. Check that the questions folder is available and try again.</p>${button('close','Go back','back')}`));
    }finally{app.removeAttribute('aria-busy');busy=false}
  }
  function ask(index){
    viewIndex=index;
    const p=current(),s=session;
    if(!s.sample){
      engine.consume(data.decks[s.level],s.questions,index);
      save();
    }
    s.choiceOrder=engine.shuffle(p.choices||[]);
    s.cells=new Set();s.value='';s.hints=0;
    setScreen('playing',questionScreen());
    if(p.type==='number'&&matchMedia('(pointer:fine)').matches)$('#response').focus({preventScroll:true});
    s.started=performance.now();s.wall=Date.now();
    if(!s.practice){tick();timer=setInterval(tick,100)}
  }
  const elapsed=()=>Math.max(0,performance.now()-session.started,Date.now()-session.wall);
  function tick(){
    if(scene!=='playing'||session.practice)return;
    const ms=Math.max(0,60000-elapsed());
    if(!ms){submit();return}
    const t=$('.time');
    t.classList.toggle('urgent',ms<=10000);
    t.querySelector('b').textContent=Math.ceil(ms/1000)+'s';
    t.querySelector('i').style.transform='scaleX('+ms/60000+')';
  }
  function header(review=false){
    const s=session,totals=engine.stats(s.answers);
    const home=review?back('results','Results'):back('exit','Exit');
    const mode=s.sample?'Tutorial':(grades[s.level][0]+(s.practice?' · Practice':' Challenge'));
    return `<header class="game-head">${home}<div class="difficulty">${icon(s.practice?'infinity':'trophy')}${mode}</div>
      <div class="score">${icon('star','solid')}<b>${totals.score}</b><span>/ ${s.sample?5:25}</span></div></header>
      <div class="progress-row"><div class="progress" aria-label="Question ${viewIndex+1} of ${s.questions.length}">${
        s.questions.map((q,i)=>`<span class="${s.answers[i]?(s.answers[i].correct?'right':'wrong'):''} ${viewIndex===i?'active':''}"></span>`).join('')}</div>
      <div class="tally"><span>${icon('target')}${s.answers.length?totals.accuracy+'%':'—'} accuracy</span>
      <span>${icon('idea')}<b id="hints-used">${totals.hints+(s.answers[viewIndex]?0:s.hints)}</b> hints used</span></div></div>`;
  }
  function clock(locked,a){
    if(locked)return `<div class="stopped">${icon('timer')}${(a.ms/1000).toFixed(1)}s</div>`;
    if(session.practice)return `<div class="stopped">${icon('infinity')}Untimed</div>`;
    return `<div class="time" role="timer">${icon('timer')}<b>60s</b><span><i></i></span></div>`;
  }
  function answerArea(p){
    if(p.type==='choice')return `<div class="choices" role="group" aria-label="Choose one answer">${session.choiceOrder.map((v,i)=>`<button class="choice" data-answer="${esc(v)}" aria-pressed="false"><kbd>${'ABCD'[i]}</kbd>${math(v)}${icon('check')}</button>`).join('')}</div>`;
    if(p.type==='number'){
      const fractional=p.answer.includes('/');
      return `<label class="number-field"><span>Answer</span><input name="response" id="response" type="text" maxlength="32" inputmode="${fractional?'text':'decimal'}" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${fractional?'Fraction or exact decimal':'Enter a number'}" aria-describedby="validation"></label>`;
    }
    return `<div class="selection"><span aria-live="polite" id="selection">${selectionText()}</span><button class="ghost" data-action="clear">${icon('reload')}Clear</button></div>`;
  }
  function selectionText(){
    const tile=current().visual.kind==='tiles';
    return tile?session.cells.size+(session.cells.size===1?' tile shaded':' tiles shaded'):session.value?'Selected  '+session.value:current().visual.kind==='clock'?'Select an hour':'Select a point';
  }
  function hints(){
    const s=session,p=current(),n=s.hints;
    return `<div class="hint-controls">${labels.map((name,i)=>`<button data-hint="${i}" ${n===i?'':'disabled'} class="${i<n?'used':''}" aria-label="Hint ${i+1}, ${name}">${icon(i<n?'check':i===n?'idea':'lock')}Hint ${i+1}</button>`).join('')}</div>
      ${n?`<ol class="hint-text">${p.hints.slice(0,n).map((h,i)=>`<li><b>${labels[i]}</b> ${math(h)}</li>`).join('')}</ol>`:
        `<p class="hint-tip">${s.practice?'Use any hint for free.':'Try it first. Each hint costs 1 mark.'}</p>`}`;
  }
  function questionScreen(locked=false,review=false){
    const s=session,p=current(),a=s.answers[viewIndex],graphic=p.type==='graphic';
    const diagram=Diagrams.draw(p,locked?p.answer:'',locked);
    const description=graphic?'Interactive':p.type==='choice'?'Multiple choice':'Number entry';
    return `<section class="play ${s.level} ${locked?'solved':''}">${header(review)}
      <article class="panel question-card">
        <div class="q-meta"><div><span>${s.sample?'Sample':`Question ${viewIndex+1} / 5`}</span><b>${p.category}</b></div>${clock(locked,a)}</div>
        <h1 class="prompt">${math(p.question)}</h1>
        <div class="problem ${diagram?'with-art':''} ${graphic?'interactive':''}">
          ${diagram?`<div class="diagram ${p.visual.kind} ${locked?'locked':''}" id="diagram">${diagram}</div>`:''}
          ${locked?feedback(p,a):`<div class="response">
            <div class="answer-meta"><span>${description}</span><strong id="potential">5 marks available</strong></div>
            ${answerArea(p)}
            <span role="alert" id="validation"></span>
            <button class="primary submit" data-action="submit" disabled>Submit Answer ${icon('arrow')}</button>
          </div>`}
        </div>
        ${locked?solution(p,a,review):`<aside id="hints" aria-live="polite">${hints()}</aside>`}
      </article>
    </section>`;
  }
  function feedback(p,a){
    const title=a.expired?'Time’s up':a.correct?'Correct!':'Not quite';
    return `<div class="feedback ${a.correct?'yes':'no'}" role="status">
      <h2>${icon(a.correct?'check':a.expired?'timer':'close')}${title}<span>+${a.marks} marks</span></h2>
      <div class="answer-row"><span>Correct answer</span><b>${math(p.answer)}${p.visual.kind==='tiles'&&p.type==='graphic'?' tiles':''}</b></div>
      ${a.correct?'':`<div class="answer-row"><span>${a.expired?'At timeout':'Your answer'}</span><b>${a.value?esc(a.value):'—'}</b></div>`}
      <div class="answer-row"><span>Hints used</span><b>${a.hints} / 3</b></div></div>`;
  }
  function solution(p,a,review){
    const s=session,last=viewIndex===s.questions.length-1;
    return `<section class="solution">
      <h3>${icon('book')}Step-by-step solution</h3>
      <ol>${p.solution.map((step,i)=>`<li style="--i:${i}">${math(step)}</li>`).join('')}</ol>
      ${p.alternative?`<details><summary>Another approach</summary><p>${math(p.alternative)}</p></details>`:''}
      ${review?`<details><summary>All three hints</summary>${p.hints.map((h,i)=>`<p><b>${labels[i]}</b> · ${math(h)}</p>`).join('')}</details>`:''}
      </section><div class="solution-buttons">${
        review?`${viewIndex?button('prev','Previous','back',true):''}${button(last?'results':'review-next',last?'Back to Results':'Next Question','arrow')}`:
        s.sample?button('menu','Main Menu','home',true)+button('practice','Practice Mode','infinity'):
        button('next',last?'View Results':'Next Question','arrow')}</div>`;
  }

  function updateSelection(){
    const s=session,p=current();
    const area=$('#diagram');
    if(p.type==='choice'){
      for(const btn of document.querySelectorAll('[data-answer]'))btn.setAttribute('aria-pressed',String(btn.dataset.answer===s.value));
    }
    if(p.type==='graphic'){
      const wasFocused=area.contains(document.activeElement)?document.activeElement.dataset:null;
      area.innerHTML=Diagrams.draw(p,s.value,false,s.cells);
      if(wasFocused){
        const selector=wasFocused.cell!==undefined?`[data-cell="${wasFocused.cell}"]`:`[data-pick="${wasFocused.pick}"]`;
        area.querySelector(selector)?.focus({preventScroll:true});
      }
      $('#selection').textContent=selectionText();
    }
    $('#validation').textContent='';
    $('.submit').disabled=!s.value.trim();
  }
  function hint(index){
    if(scene!=='playing'||session.hints!==index||index>=3)return;
    tick();if(scene!=='playing')return;
    session.hints++;
    $('#potential').textContent=engine.remaining(session.hints,session.practice)+' marks available';
    $('#hints-used').textContent=engine.stats(session.answers).hints+session.hints;
    $('#hints').innerHTML=hints();
    $('.hint-text li:last-child').scrollIntoView({block:'nearest'});
  }
  function submit(){
    if(scene!=='playing')return;
    const s=session,p=current(),time=elapsed();
    if(s.practice||time<60000){
      if(!s.value.trim())return;
      if(p.type==='number'&&!engine.fraction(s.value)){
        $('#validation').textContent='Enter a number, like 12, 0.5 or 1/2.';
        $('#response').focus();return;
      }
    }
    const a=engine.grade(p,s.value,s.hints,s.practice,time);
    s.answers.push(a);
    if(!s.sample&&s.answers.length===5)record();
    setScreen('solution',questionScreen(true));
    chime(a.correct?'right':'wrong');
  }
  const bestKey=s=>s.level+(s.practice?'-practice':'');
  const best=s=>data.best[bestKey(s)]??0;
  const displayMode=s=>grades[s.level][0]+(s.practice?' Practice':' Challenge');
  function record(){
    const s=session;
    s.date=Date.now();
    const score=engine.stats(s.answers).score;
    s.newBest=score>best(s);
    data.best[bestKey(s)]=Math.max(best(s),score);
    data.history.unshift({level:s.level,practice:s.practice,date:s.date,answers:s.answers});
    data.history.length=Math.min(data.history.length,100);
    save();
  }
  const medals=['Keep Practicing','Bronze','Silver','Gold'];
  function results(from){
    if(from)origin=from;
    const s=session,t=engine.stats(s.answers);
    const summary=[
      [t.right,'Correct'],[t.wrong,'Incorrect'],[t.accuracy+'%','Accuracy'],[t.hints,'Hints used'],[t.average+'s','Avg. time']
    ];
    const award=medals.indexOf(t.award);
    const title=award?`${t.award} Medal`:t.award;
    setScreen('results',`<section class="results wrap ${s.level}"><nav>${origin==='history'?back('history','History'):back()}<b class="difficulty">${displayMode(s)}</b></nav>
      <article class="panel result-panel">
        <header class="result-hero medal-${award}">
          ${emblem()}<div><h1>${title}</h1><p>${s.newBest&&origin!=='history'?`New personal best · ${best(s)} / 25`:`Personal best &nbsp; ${best(s)} / 25`}</p></div>
          <div class="result-score">${t.score}<small> / 25</small></div>
        </header>
        <dl class="summary">${summary.map(([n,k])=>`<div><dt>${k}</dt><dd>${n}</dd></div>`).join('')}</dl>
        <h2>Performance by category</h2>
        <div class="category-list">${s.answers.map((a,i)=>`<button data-review="${i}"><span class="${a.correct?'yes':'no'}">${icon(a.correct?'check':a.expired?'timer':'close')}</span>
          ${esc(a.category)}<small>${(a.ms/1000).toFixed(1)}s</small>
          <b>${a.marks} / 5</b>${icon('right')}</button>`).join('')}</div>
        <div class="result-buttons">${button('menu','Main Menu','home',true)}${button('review','Review Questions','book',true)}${button('again','Play Again','reload')}</div>
      </article></section>`);
    if(from==='results'&&award)chime('win');
  }
  function review(i){
    viewIndex=i;
    setScreen('review',questionScreen(true,true));
  }
  function history(practice=false,level='all'){
    const filtered=data.history.map((r,i)=>({...r,i})).filter(r=>r.practice===practice&&(level==='all'||r.level===level));
    const date=new Intl.DateTimeFormat(undefined,{month:'short',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit'});
    setScreen('history',`<section class="history wrap"><nav>${back()}</nav><article class="panel">
      <header><h1>Performance History</h1><div class="mode-tabs">${[false,true].map(v=>`<button data-mode="${v}" aria-pressed="${practice===v}">${v?'Practice':'Timed'}</button>`).join('')}</div></header>
      <p>Personal bests · ${practice?'Practice':'Timed challenges'}</p><div class="bests">${levels.map(l=>{
        const value=data.best[bestKey({level:l,practice})];
        return `<button data-filter="${l}" class="${l}" aria-pressed="${l===level}">${icon('trophy')}${grades[l][0]}<b>${value??'—'} <small>/ 25</small></b></button>`;
      }).join('')}</div>
      <div class="log-heading"><h2>${level==='all'?'Recent sets':grades[level][0]+' sets'}</h2>${level==='all'?'':'<button class="ghost" data-filter="all">Show all</button>'}</div>
      ${filtered.length?`<div class="log">${filtered.map(r=>{
        const t=engine.stats(r.answers);
        return `<button data-record="${r.i}" class="${r.level}"><span><b>${grades[r.level][0]}</b><small>${date.format(r.date)}</small></span><span>${t.accuracy}% accuracy</span><strong>${t.score} / 25</strong>${icon('right')}</button>`;
      }).join('')}</div>`:`<div class="empty">${icon('bar')}<h3>No completed sets yet</h3><p>Finish a set to see your scores and review each solution here.</p>${button('menu','Main Menu','home')}</div>`}
    </article></section>`);
    app.dataset.practice=String(practice);app.dataset.filter=level;
  }
  function exit(){
    if(scene==='playing'&&!session.sample||scene==='solution'&&!session.sample&&session.answers.length<5){
      showDialog(modal('Leave this set?',`<p>This unfinished score won’t be saved. Questions you’ve seen still count as attempted.${scene==='playing'&&!session.practice?' The timer is still running.':''}</p>
        <div class="dialog-actions">${button('close','Keep playing','play')}${button('menu','Leave set','back',true)}</div>`));
    }else menu();
  }
  const handlers={
    menu,exit,close,history:()=>history(),practice:()=>showDialog(View.practice()),
    settings:()=>showDialog(View.settings(data.prefs)),tutorial:()=>showDialog(View.tutorial()),sample,
    submit,clear:()=>{session.value='';session.cells.clear();updateSelection()},
    experiment:()=>{$('#diagram').innerHTML=Diagrams.experiment(current().visual,true);$('[data-action="experiment"]').focus({preventScroll:true})},
    next:()=>viewIndex===4?results('results'):ask(viewIndex+1),
    again:()=>start(session.level,session.practice),
    results:()=>results(),review:()=>review(0),prev:()=>review(viewIndex-1),'review-next':()=>review(viewIndex+1)
  };
  document.addEventListener('click',e=>{
    const b=e.target.closest('button');
    if(!b||b.disabled||busy)return;
    const d=b.dataset;
    if(d.level)return start(d.level);
    if(d.practice)return start(d.practice,true);
    if(d.action)return handlers[d.action]?.();
    if(d.record!==undefined){
      const r=data.history[Number(d.record)];
      return start(r.level,r.practice,r);
    }
    if(d.mode!==undefined)return history(d.mode==='true',app.dataset.filter);
    if(d.filter)return history(app.dataset.practice==='true',d.filter===app.dataset.filter?'all':d.filter);
    if(d.review!==undefined)return review(Number(d.review));
    if(scene!=='playing')return;
    if(d.hint!==undefined)return hint(Number(d.hint));
    if(d.cell!==undefined){
      const i=Number(d.cell),cells=session.cells;
      if(cells.has(i))cells.delete(i);else cells.add(i);
      session.value=cells.size?String(cells.size):'';
    }else if(d.answer||d.pick)session.value=d.answer||d.pick;
    else return;
    updateSelection();
  });
  document.addEventListener('input',e=>{
    if(e.target.id==='response'&&scene==='playing'){
      session.value=e.target.value;
      updateSelection();
    }
  });
  dialog.addEventListener('change',e=>{
    const k=e.target.dataset.pref;
    if(!k)return;
    data.prefs[k]=e.target.checked;
    prefs();save();
    if(k==='sound'&&data.prefs.sound)chime('right');
  });
  dialog.addEventListener('click',e=>{if(e.target===dialog)close()});
  document.addEventListener('keydown',e=>{
    if(dialog.open||e.altKey||e.metaKey||e.ctrlKey||e.repeat)return;
    if(e.key==='Escape'){
      if(scene==='review')results();
      else if(scene==='playing'||scene==='solution')exit();
      else if(scene!=='menu')menu();
      return;
    }
    if(scene==='playing'&&current().type==='choice'){
      const n='abcd'.indexOf(e.key.toLowerCase());
      if(n>=0)document.querySelectorAll('[data-answer]')[n]?.click();
    }
    if(e.key==='Enter'&&!e.target.closest('button, summary, a')){
      e.preventDefault();
      if(scene==='playing')submit();
      else if(scene==='solution')$('[data-action="next"]')?.click();
    }
  });
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)tick()});
  window.addEventListener('pageshow',tick);
  prefs();menu();
  return {get scene(){return scene},get session(){return session},get index(){return viewIndex}};
})();
