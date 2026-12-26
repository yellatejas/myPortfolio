const Game=(()=>{
  'use strict';
  const engine=Olympiad;
  const {icon,math,escape:esc,levels,grades,labels,emblem,modal,actions}=View;
  const $=sel=>document.querySelector(sel);
  const app=$('#app'),dialog=$('#dialog');
  const storageKey='science-olympiad.v1';
  const data={decks:{},history:[],best:{},prefs:{sound:true,motion:matchMedia('(prefers-reduced-motion: reduce)').matches,large:false}};
  const banks={},loading={};
  let offline,labRows=[],labLevel="easy",labGroup=0,labIndex=0,dragToken=null;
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
        offline??=(async()=>{
          for(const file of ['source','plates','instruments','charts','field'])await script('questions/'+file+'.js');
        })().catch(e=>{offline=null;throw e});
        await offline;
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
    const question={id:'sample',type:'experiment',category:'Engineering',difficulty:'easy',title:'Rover training',
      question:'Slide the drive time until this rover reaches 12 m. It travels 2 m every second. Then submit your setting.',
      hints:['Speed tells you the distance covered per second.','Follow the rover to its stop and read the distance below the track.','Divide the target of 12 m by the 2 m it covers each second.'],
      answer:'6',visual:{kind:'experiment',instrument:'rover',rule:'rover',control:'Drive time',unit:'s',output:'Travel',outUnit:'m',values:[1,2,3,4,5,6,7,8,9,10],initial:1,params:{speed:2}},
      fact:'A rover can count wheel rotations to estimate travel.',application:'Engineers give robots timed commands when communication is delayed.',
      solution:['Use time = distance ÷ speed. The rover needs 12 ÷ 2 = 6 seconds.','Set the drive time to 6 s. The distance meter confirms 2 × 6 = 12 m.']};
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
    resetActivity(s,p);
    if(p.type==='order'&&s.choiceOrder.join(' | ')===p.answer)s.choiceOrder.push(s.choiceOrder.shift());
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
    if(p.type==='choice')return `<div class="choices" role="group" aria-label="Choose one answer">${session.choiceOrder.map((v,i)=>`<button class="choice" data-answer="${esc(v)}" aria-pressed="false"><kbd>${'1234'[i]}</kbd>${math(v)}${icon('check')}</button>`).join('')}</div>`;
    if(p.type==='number'){
      const fractional=p.answer.includes('/');
      return `<label class="number-field"><span>Answer</span><input name="response" id="response" type="text" maxlength="32" inputmode="${fractional?'text':'decimal'}" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${fractional?'Fraction or exact decimal':'Enter a number'}" aria-describedby="validation"></label>`;
    }
    if(p.type==='experiment')return Experiments.controls(p,session);
    if(p.type==='match'||p.type==='order')return `<div id="arrange">${arrangement(p)}</div>`;
    return `<div class="selection"><span aria-live="polite" id="selection">Tap a letter on the diagram</span><button class="ghost" data-action="clear">${icon('reload')}Clear</button></div>`;
  }
  function resetActivity(s,p){
    s.index=p.visual.initial??0;s.hints=0;s.value='';s.observation=null;
    s.aligned=false;s.closed=false;s.slots=['','',''];s.token='';dragToken=null;
  }
  function arrangement(p){
    const s=session,order=p.type==='order';
    return `<p class="place-help">${order?'Arrange from first to last.':'Match each label to its letter.'} Drag or tap a label, then a slot.</p>
      <div class="tokens">${s.choiceOrder.map(name=>`<button class="token" draggable="true" data-token="${esc(name)}" aria-pressed="${s.token===name}" ${s.slots.includes(name)?'disabled':''}>${name}</button>`).join('')}</div>
      <div class="slots">${s.slots.map((name,i)=>`<button data-slot="${i}" class="slot ${name?'filled':''}"><b>${order?i+1:'ABCDE'[p.visual.picks[i]]}</b>${name||'Place label'}${name?icon('close'):''}</button>`).join('')}</div>`;
  }
  function place(i,token){
    const s=session;
    if(token&&s.choiceOrder.includes(token)){
      const existing=s.slots.indexOf(token);
      if(existing!==-1)s.slots[existing]='';
      s.slots[i]=token;
    }else s.slots[i]='';
    s.token='';s.value=s.slots.every(Boolean)?s.slots.join(' | '):'';
    updateSelection();
    document.querySelectorAll('.slot')[i]?.focus({preventScroll:true});
  }
  function hints(){
    const s=session,p=current(),n=s.hints;
    return `<div class="hint-controls">${labels.map((name,i)=>`<button data-hint="${i}" ${n===i?'':'disabled'} class="${i<n?'used':''}" aria-label="Hint ${i+1}, ${name}">${icon(i<n?'check':i===n?'idea':'lock')}Hint ${i+1}</button>`).join('')}</div>
      ${n?`<ol class="hint-text">${p.hints.slice(0,n).map((h,i)=>`<li><b>${labels[i]}</b> ${math(h)}</li>`).join('')}</ol>`:
        `<p class="hint-tip">${s.practice?'Use any hint for free.':'Try it first. Each hint costs 1 mark.'}</p>`}`;
  }
  function questionScreen(locked=false,review=false){
    const s=session,p=current(),a=s.answers[viewIndex],graphic=p.type!=='choice'&&p.type!=='number';
    const diagram=Diagrams.draw(p,s,locked);
    const description={label:'Identify',match:'Label diagram',order:'Order stages',choice:'Choose one',number:'Number entry',experiment:'Experiment'}[p.type];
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
  function displayAnswer(p,value){
    if(p.type==='experiment')return esc(Science.input(p.visual,value));
    if(p.type==='label')return esc(value+' · '+p.visual.parts['ABCDE'.indexOf(value)].name);
    if(p.type==='order'||p.type==='match')return value.split(' | ').map((v,i)=>esc((p.type==='order'?(i+1)+'. ':'ABCDE'[p.visual.picks[i]]+' · ')+v)).join('<br>');
    return math(value);
  }
  function feedback(p,a){
    const title=a.expired?'Time’s up':a.correct?'Correct!':'Not quite';
    return `<div class="feedback ${a.correct?'yes':'no'}" role="status">
      <h2>${icon(a.correct?'check':a.expired?'timer':'close')}${title}<span>+${a.marks} marks</span></h2>
      <div class="answer-row"><span>Correct answer</span><b>${displayAnswer(p,p.answer)}</b></div>
      ${a.correct?'':`<div class="answer-row"><span>${a.expired?'At timeout':'Your answer'}</span><b>${a.value?displayAnswer(p,a.value):'—'}</b></div>`}
      <div class="answer-row"><span>Hints used</span><b>${a.hints} / 3</b></div></div>`;
  }
  function solution(p,a,review){
    const s=session,last=viewIndex===s.questions.length-1;
    return `<section class="solution">
      <h3>${icon('book')}What happened?</h3>
      <ol>${p.solution.map((step,i)=>`<li style="--i:${i}">${math(step)}</li>`).join('')}</ol>
      <div class="insights"><p><b>${icon('sparkle')}Did you know?</b>${math(p.fact)}</p><p><b>${icon('target')}In the real world</b>${math(p.application)}</p></div>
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
    if(p.type==='label'){
      area.querySelectorAll('[data-pick]').forEach(el=>{
        el.classList.toggle('selected',el.dataset.pick===s.value);
        el.setAttribute('aria-pressed',String(el.dataset.pick===s.value));
      });
      $('#selection').textContent=s.value?'Selected marker '+s.value:'Tap a letter on the diagram';
    }
    if(p.type==='match'||p.type==='order'){
      $('#arrange').innerHTML=arrangement(p);
      area.querySelectorAll('[data-slot]').forEach(b=>b.classList.toggle('filled',!!s.slots[+b.dataset.slot]));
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
    if(index===1)replay();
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
  const medals=['Scientist in Training','Bronze Scientist','Silver Scientist','Gold Scientist'];
  function subjectResults(answers){
    const groups=new Map();
    for(const a of answers){
      if(!groups.has(a.category))groups.set(a.category,[]);
      groups.get(a.category).push(a.marks);
    }
    const rows=Array.from(groups,([name,marks])=>[name,marks.reduce((a,b)=>a+b,0)/marks.length]);
    const scores=rows.map(r=>r[1]),top=Math.max(...scores),low=Math.min(...scores);
    const names=k=>rows.filter(row=>row[1]===k).map(row=>esc(row[0])).join(', ');
    return top===low?`<p class="subject-summary">All subjects tied at ${top} / 5.</p>`:
      `<div class="subject-summary"><p><b>Strongest</b>${names(top)}</p><p><b>Weakest</b>${names(low)}</p></div>`;
  }
  function results(from){
    if(from)origin=from;
    const s=session,t=engine.stats(s.answers);
    const summary=[
      [t.right,'Correct'],[t.wrong,'Incorrect'],[t.accuracy+'%','Accuracy'],[t.hints,'Hints used'],[t.average+'s','Avg. time']
    ];
    const award=medals.indexOf(t.award);
    const title=t.award;
    setScreen('results',`<section class="results wrap ${s.level}"><nav>${origin==='history'?back('history','History'):back()}<b class="difficulty">${displayMode(s)}</b></nav>
      <article class="panel result-panel">
        <header class="result-hero medal-${award}">
          ${emblem()}<div><h1>${title}</h1><p>${s.newBest&&origin!=='history'?`New personal best · ${best(s)} / 25`:`Personal best &nbsp; ${best(s)} / 25`}</p></div>
          <div class="result-score">${t.score}<small> / 25</small></div>
        </header>
        <dl class="summary">${summary.map(([n,k])=>`<div><dt>${k}</dt><dd>${n}</dd></div>`).join('')}</dl>
        ${subjectResults(s.answers)}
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
  function replay(){
    const q=current(),locked=scene==='review'||scene==='solution';
    const section=$('#diagram');
    section.innerHTML=Diagrams.draw(q,session,locked);
    section.classList.remove('replaying');
    void section.offsetWidth;
    section.classList.add('replaying');
  }
  function adjust(idx,toggled=false){
    const s=session,q=current(),v=q.visual;
    if(!['playing','lab'].includes(scene)||v.kind!=='experiment')return;
    s.index=Math.max(0,Math.min(v.values.length-1,idx));
    const val=v.values[s.index];
    const range=$('#adjust');
    range.value=s.index;
    range.setAttribute('aria-valuetext',Science.input(v,val));
    $('#setting').textContent=Science.input(v,val);
    if(toggled){
      const btn=$('.toggle-switch');
      btn.setAttribute('aria-pressed',String(s.closed));
      btn.innerHTML=(s.closed?'Open':'Close')+' switch <i></i>';
    }
    s.value=v.rule==='circuit'&&!s.closed?'':String(val);
    $('#diagram .scene-content').innerHTML=Experiments.visual(q,s,false);
    if(scene==='playing')updateSelection();
  }
  const labSymbols=['lever','solar','rain','poles','phase','zoom','states','rover','circuit','water','offspring','orbit','gear','mirror','seismic','wind','drop','gas','carbon','decay','gravity','induction','acid','motor'];
  async function lab(level){
    if(busy)return;
    busy=true;
    try{
      const bank=await loadBank(level);
      labLevel=level;
      const experiments=bank.filter(p=>p.type==='experiment');
      labRows=labSymbols.map(rule=>{
        const setups=new Map();
        for(const p of experiments){
          if(p.visual.rule!==rule)continue;
          const key=JSON.stringify(p.visual.params);
          if(!setups.has(key))setups.set(key,p);
        }
        return [...setups.values()];
      }).filter(g=>g.length);
      showInstrument(0,0);
    }catch(e){console.error(e);showDialog(modal('Lab unavailable','<p>Could not load the local experiments. Try again.</p>'))}
    finally{busy=false}
  }
  function showInstrument(i,j){
    labGroup=i;labIndex=j;viewIndex=0;
    const group=labRows[i],q=group[j],v=q.visual;
    session={questions:[q],level:labLevel,free:true,practice:true,answers:[]};
    resetActivity(session,q);
    const setupName=(p,n)=>{
      const param=p.visual.params;
      return param.resistance?`${param.turns?'Coil':'Lamp'} · ${param.resistance} Ω`:`${n+1} / ${group.length}`;
    };
    const info=Object.entries(v.params).map(([k,val])=>({
      load:'Left weights',right:'Right weights',watts:'W per panel',hours:'Hours',eye:'Eyepiece ×',speed:'Speed in m/s',resistance:'Resistance in Ω',ratio:'Dominant squares',driver:'Driver teeth',driven:'Output teeth',p:'P speed in km/s',s:'S speed in km/s',base:'W at 1 m/s',g:'Gravity in m/s²',constant:'Pressure × volume in kPa·L',rate:'Carbon gain in g/h',cost:'Daily loss in g',primary:'Primary turns',volts:'Input in V',eff:'Efficiency in %'
    })[k]?.concat(' · ',val)).filter(Boolean);
    const moon=v.rule==='phase';
    const settings=moon?'<button class="toggle-switch" data-eclipse aria-pressed="false">Eclipse alignment <i></i></button>':
      group.length>1?`<label class="setup">Setup <select id="scenario">${group.map((item,n)=>`<option value="${n}" ${j===n?'selected':''}>${setupName(item,n)}</option>`).join('')}</select></label>`:'';
    setScreen('lab',`<section class="lab-page ${labLevel}">
      <nav>${back()}<span>${icon('flask')}Free exploration</span></nav>
      <header><h1>Virtual Science Lab</h1><div class="mode-tabs">${levels.map(l=>`<button data-lab-level="${l}" aria-pressed="${labLevel===l}">${grades[l][0]}</button>`).join('')}</div></header>
      <div class="bench"><div class="instruments" aria-label="Experiments">${labRows.map(([row],index)=>`<button data-instrument="${index}" aria-pressed="${i===index}"><span>${String(index+1).padStart(2,'0')}</span>${row.title}${icon('right')}</button>`).join('')}</div>
      <article class="panel lab-panel"><div class="diagram experiment" id="diagram">${Diagrams.draw(q,session,false)}</div>
        <div class="settings-line">${settings}<button data-action="reset" class="ghost">${icon('reload')}Reset</button></div>
        ${info.length?`<div class="conditions">${info.map(s=>`<span>${esc(s)}</span>`).join('')}</div>`:''}
        ${Experiments.controls(q,session)}
        <section class="lab-note"><h3>${icon('idea')}What to look for</h3><p>${math(q.hints[1])} ${math(q.hints[0])}</p><p>${moon?'The Moon’s tilted orbit usually makes the shadows miss. Turn on eclipse alignment, then compare steps 0 and 4 to see whose shadow falls where.':math(q.application)}</p></section>
      </article></div></section>`);
    const active=$('[data-instrument="'+i+'"]'),shelf=$('.instruments');
    if(shelf.scrollWidth>shelf.clientWidth)shelf.scrollLeft=active.offsetLeft-shelf.offsetLeft-8;
  }
  app.addEventListener('dragstart',e=>{
    const el=e.target.closest('[data-token]');
    if(!el||el.disabled||scene!=='playing')return;
    dragToken=el.dataset.token;
    e.dataTransfer.effectAllowed='move';
    e.dataTransfer.setData('text/plain',dragToken);
  });
  app.addEventListener('dragover',e=>{
    if(!dragToken)return;
    const slot=e.target.closest('[data-slot]');
    if(slot){e.preventDefault();slot.classList.add('drag-hover')}
  });
  app.addEventListener('dragleave',e=>e.target.closest('[data-slot]')?.classList.remove('drag-hover'));
  app.addEventListener('drop',e=>{
    const slot=e.target.closest('[data-slot]');
    if(!slot||!dragToken||scene!=='playing')return;
    e.preventDefault();place(Number(slot.dataset.slot),dragToken);
    dragToken=null;
  });
  app.addEventListener('dragend',()=>{dragToken=null;document.querySelectorAll('.drag-hover').forEach(el=>el.classList.remove('drag-hover'))});

  function exit(){
    if(scene==='playing'&&!session.sample||scene==='solution'&&!session.sample&&session.answers.length<5){
      showDialog(modal('Leave this set?',`<p>This unfinished score won’t be saved. Questions you’ve seen still count as attempted.${scene==='playing'&&!session.practice?' The timer is still running.':''}</p>
        <div class="dialog-actions">${button('close','Keep playing','play')}${button('menu','Leave set','back',true)}</div>`));
    }else menu();
  }
  const handlers={
    menu,exit,close,history:()=>history(),practice:()=>showDialog(View.practice()),
    settings:()=>showDialog(View.settings(data.prefs)),tutorial:()=>showDialog(View.tutorial()),sample,
    submit,clear:()=>{session.value='';updateSelection()},
    replay,lab:()=>lab('easy'),switch:()=>{session.closed=!session.closed;adjust(session.index,true)},
    reset:()=>showInstrument(labGroup,labIndex),
    next:()=>viewIndex===4?results('results'):ask(viewIndex+1),
    again:()=>start(session.level,session.practice),
    results:()=>results(),review:()=>review(0),prev:()=>review(viewIndex-1),'review-next':()=>review(viewIndex+1)
  };
  document.addEventListener('click',e=>{
    const b=e.target.closest('button');
    if(!b||b.disabled||busy)return;
    const d=b.dataset;
    if(d.labLevel)return lab(d.labLevel);
    if(d.eclipse!==undefined){
      session.aligned=!session.aligned;
      b.setAttribute('aria-pressed',String(session.aligned));
      replay();return;
    }
    if(d.instrument!==undefined)return showInstrument(+d.instrument,0);
    if(d.step!==undefined)return adjust(session.index+Number(d.step));
    if(d.observe!==undefined){
      session.observation=Number(d.observe);
      if(scene==='playing'&&current().type==='choice'){
        session.value=current().visual.samples[session.observation][0];updateSelection();
      }
      replay();
      $('#diagram [data-observe="'+d.observe+'"]')?.focus({preventScroll:true});
      return;
    }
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
    if(d.token!==undefined){
      session.token=session.token===d.token?'':d.token;
      document.querySelectorAll('[data-token]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.token===session.token)));
      return;
    }
    if(d.slot!==undefined)return place(+d.slot,session.token);
    if(d.answer||d.pick){
      session.value=d.answer||d.pick;
      if(d.answer){
        session.observation=current().visual.samples.findIndex(row=>row[0]===d.answer);
        replay();
      }
    }
    else return;
    updateSelection();
  });
  document.addEventListener('input',e=>{
    if(e.target.id==='adjust')return adjust(Number(e.target.value));
    if(e.target.id==='scenario')return showInstrument(labGroup,Number(e.target.value));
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
    if(scene==='playing'&&current().type==='label'&&/^[a-e]$/i.test(e.key)){
      document.querySelector('[data-pick="'+e.key.toUpperCase()+'"]')?.click();
    }
    if(scene==='playing'&&current().type==='choice'){
      const n='1234'.indexOf(e.key);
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
