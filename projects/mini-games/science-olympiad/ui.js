const View=(()=>{
  const icons={
    flask:'M9 3h6M10 3v7L4 20q0 1 1 1h14q1 0 1-1l-6-10V3M8 14h8m-5 3h.2',
    back:'M20 12H4m7 7-7-7 7-7',
    arrow:'M4 12h16m-7-7 7 7-7 7',
    right:'m9 6 6 6-6 6',
    close:'M6 6l12 12M6 18 18 6',
    check:'M4 12l5 5L20 6',
    book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
    history:'M3 4v6h6M3.4 9a9 9 0 1 1 .6 8M12 7v5l3 2',
    settings:'M10 2h4l.6 2.7 1.9.8 2.4-1.4 2.9 3-1.5 2.3.8 1.9 2 .6v3l-2.4.6-.8 1.8 1.2 2-2.6 2.4-2.3-1.3-1.6.6-.6 2h-4l-.7-2.4-1.7-.6-2.2 1.3-2.7-2.8 1.4-2.1-.8-1.9L1 14v-4l2.5-.6.7-1.7L3 5.4l2.6-2.1 2.2 1.4 1.6-.6ZM16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
    layers:'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
    timer:'M9 2h6m-3 0v3m6 2 2-2M12 9v5l3 1M21 13.5a9 8.5 0 1 1-18 0 9 8.5 0 1 1 18 0',
    star:'m12 2 3.1 6.4 7 1-5.1 5 1.2 7-6.2-3.3-6.2 3.3 1.2-7-5.1-5 7-1Z',
    infinity:'M12 12C7 3 2 7 2 12s5 9 10 0 10-5 10 0-5 9-10 0Z',
    idea:'M9 18v-2a7 7 0 1 1 6 0v2Zm1 4h4M9 10l3 3 3-3m-3 3v5',
    lock:'M5 11h14v10H5zM8 11V7a4 4 0 1 1 8 0v4m-4 4v2',
    play:'M6 3l14 9-14 9Z',
    trophy:'M6 3h12v5a6 6 0 0 1-12 0V3m0 2H2q0 7 6 7m10-7h4q0 7-6 7m-4 2v6m-5 1h10',
    reload:'M3 11a9 9 0 1 1 2 7M3 4v7h7',
    target:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0m-5 0h.1',
    bar:'M4 21V11h4v10zm7 0V4h4v17zm7 0V8h4v13z',
    sound:'M3 9v6h4l6 5V4L7 9Zm14-1q4 4 0 8m3-11q6 7 0 14',
    sparkle:'M10 4q1 9 9 10-8 1-9 9-1-8-9-9 8-1 9-10Zm9-3v6m-3-3h6',
    home:'M2 11 12 3l10 8m-17-2v12h5v-7h4v7h5V9',
    medal:'m4 2 5 9m0-9 3 5m8-5-5 9m0-9-4 8m7 6a6 6 0 1 1-12 0 6 6 0 1 1 12 0',
    eye:'M2 12q10-15 20 0-10 15-20 0Zm13 0a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  };
  const icon=(id,cls='')=>`<svg class="icon ${cls}" aria-hidden="true" viewBox="0 0 24 24"><path d="${icons[id]}"/></svg>`;
  const escape=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
  const math=s=>escape(s).replace(/(\d|[a-z)])\^(\d+|k)/g,'$1<sup>$2</sup>').replace(/(^|[ (+=×÷])-(\d)/g,'$1−$2');
  const grades={
    easy:['Easy','Elementary School'], medium:['Medium','Middle School'], hard:['Hard','High School']
  };
  const levels=Object.keys(grades);
  const labels=['Scientific concept','Visual guidance','Guided reasoning'];
  function emblem(){
    return `<div class="emblem" aria-hidden="true"><img src="art/cup.webp" alt=""></div>`;
  }
  function menu(){
    return `<nav class="global"><a href="../index.html" class="nav-btn">${icon('back')}Mini Games</a>
      <div><button data-action="tutorial" class="nav-btn">${icon('book')}Tutorial</button>
      <button data-action="history" class="nav-btn" aria-label="Performance History">${icon('history')}History</button>
      <button data-action="settings" class="nav-btn icon-btn" aria-label="Settings">${icon('settings')}</button></div>
    </nav>
    <div class="home">
      <header class="brand">${emblem()}
        <h1><span>Science Olympiad</span><small>Challenge</small></h1>
        <div class="rules"><span>${icon('layers')}5 questions</span><i></i><span>${icon('timer')}60s each</span><i></i><span>${icon('star','solid')}25 marks</span></div>
      </header>
      <div class="worlds">${levels.map(l=>`<button class="world ${l}" data-level="${l}" aria-label="${grades[l][0]} Challenge, ${grades[l][1]}">
        <span class="world-info"><strong>${grades[l][0]}</strong><span>${grades[l][1]}</span></span>
        <span class="island" aria-hidden="true"></span>
        <span class="cta">Start Challenge ${icon('arrow')}</span></button>`).join('')}</div>
      <div class="modes">
        <button class="practice" data-action="practice">${icon('infinity')} <strong>Practice Mode</strong><small>Untimed · Free hints</small>${icon('right')}</button>
        <button class="practice lab-mode" data-action="lab">${icon('flask')}<strong>Virtual Science Lab</strong><small>Explore 24 experiments</small>${icon('right')}</button>
      </div>
    </div>`;
  }
  function modal(title,inner,cls=''){
    return `<div class="popup ${cls}"><header><h2 id="dialog-title">${title}</h2><button data-action="close" class="icon-btn ghost" aria-label="Close">${icon('close')}</button></header>${inner}</div>`;
  }
  const actions=(attr,label,glyph,secondary=false)=>`<button ${attr} class="${secondary?'secondary':'primary'}">${label} ${icon(glyph)}</button>`;
  function practice(){
    return modal('Practice Mode',`<p>Take your time. All three hints are free, and practice scores stay separate from timed challenges.</p>
      <div class="practice-levels">${levels.map(l=>`<button class="${l}" data-practice="${l}"><span class="island"></span>
        <span><b>${grades[l][0]}</b>${grades[l][1]}</span>${icon('arrow')}</button>`).join('')}</div>`);
  }
  function settings(settings){
    return modal('Settings',`<div class="switches">${[
      ['sound','sound','Sound effects','Play a chime for answers and awards.'],
      ['motion','sparkle','Reduce motion','Limit animations and moving diagrams.'],
      ['large','eye','Larger text','Enlarge questions, hints and explanations.']
    ].map(([k,g,title,desc])=>`<label>${icon(g)}<span><b>${title}</b><small>${desc}</small></span><input type="checkbox" role="switch" data-pref="${k}" ${settings[k]?'checked':''}></label>`).join('')}</div>
      <p class="fine">Your settings, recent results and question progress are saved in this browser.</p>
      ${actions('data-action="close"','Done','check')}`);
  }
  function tutorial(){
    return modal('How to play',`<ol class="guide">
      <li><b>Take on five questions</b>Each question gets 60 seconds. You’ll investigate diagrams, compare evidence, read graphs, place labels and adjust an experiment. Submit one answer at a time.</li>
      <li><b>Try the controls, then ask for a hint</b>Start with 5 marks. Each hint costs 1 mark and the clock keeps running. Wrong or late answers earn 0.</li>
      <li><b>Learn with every answer</b>The timer stops for the solution. Replay the animation or read the steps. Practice has no time limit or hint cost.</li>
      </ol><div class="awards">${['Gold 23–25','Silver 19–22','Bronze 15–18'].map(n=>`<span>${icon('medal')}${n}</span>`).join('')}</div>
      ${actions('data-action="sample"','Try a sample question','arrow')}`);
  }
  return {icon,escape,math,grades,levels,labels,emblem,menu,modal,actions,practice,settings,tutorial};
})();
