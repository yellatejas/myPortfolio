// Single source for static JSON export and direct, offline file access.
const Bank=(()=>{
  const subjects={B:'Biology',C:'Chemistry',E:'Earth Science',P:'Physics',A:'Astronomy',G:'Engineering'};
  const data={easy:[],medium:[],hard:[]};
  const decks={},models={};
  const letters='ABCDE';
  const rows=s=>s.trim().split('\n').map(row=>row.trim().split('|'));
  function add(level,key,cat,index,type,rank,title,question,answer,visual,hints,solution,fact,application,choices=[]){
    const id=`${level}-${key}-${index+1}`;
    data[level].push({id,difficulty:level,category:subjects[cat],type,rank,title,question,answer:String(answer),
      choices:choices.map(String),visual,hints,solution,fact,application});
  }
  // A plate supports a single observation, plus matching or process ordering.
  function plate(level,key,cat,title,principle,fact,application,points,process=''){
    const parts=rows(points).map(([name,loc,clue,guide,why])=>({name,xy:loc.split(',').map(Number),clue,guide,why}));
    // Keep process order in the authoring file, without giving it away through A–E.
    const offset=key.charCodeAt(0)%5;
    const pin=i=>process?(offset+2*i)%5:i;
    const diagramParts=[];
    parts.forEach((part,i)=>{diagramParts[pin(i)]=part});
    const visual={kind:'plate',key,parts:diagramParts,process};
    decks[key]={level,cat,title,principle,fact,application,visual};
    parts.forEach((part,i)=>{
      const {name,clue,guide,why}=part;
      const missing=Boolean(process)&&i===2;
      const task=missing?`Which marker fills the missing step in this sequence? ${parts[1].name} → ? → ${parts[3].name}. ${clue}`:clue;
      const code=letters[pin(i)];
      add(level,key,cat,i,'label',missing?2:1+i%2,title,task,code,{...visual,missing,focus:[pin(i),pin((i+2)%5)]},
        [principle,'Compare the two glowing markers. '+guide,why],
        [`${code} · ${name}. ${guide}`,why+' '+principle],fact,application,[...letters]);
      const picks=[[0,1,3],[1,2,4],[0,2,4],[0,3,4],[1,2,3]][i].map(pin);
      const selected=picks.map(k=>diagramParts[k].name);
      const codes=picks.map(k=>letters[k]);
      const prompt=process?`Trace ${process}. Arrange the three stages in the order they occur. Use only the stages at ${codes.slice().sort().join(', ')}.`:
        `Match the names to the three marked locations ${codes.join(', ')} on the ${title.toLowerCase()} diagram.`;
      const mid=diagramParts[picks[1]];
      add(level,key+'-map',cat,i,process?'order':'match',3+i%2,title,prompt,selected.join(' | '),
        {...visual,picks,focus:[picks[1]]},[principle,`Look at the highlighted marker ${codes[1]}. ${mid.guide}`,
          process?`Think about what must happen first. ${diagramParts[picks[0]].why}`:mid.why],
        picks.map(k=>`${letters[k]} · ${diagramParts[k].name}. ${diagramParts[k].why}`),fact,application,selected);
    });
  }
  // The three other activity formats share the same model descriptions.
  const round=x=>Math.round(x*1000)/1000;
  function model(level,key,cat,title,kind,control,unit,range,output,outUnit,rule,setup,guide){
    const [principle,hint,reason,fact,application]=guide.split('|');
    const [min,max,step]=range;
    const values=Array.from({length:Math.round((max-min)/step)+1},(_,j)=>round(min+j*step));
    const visual={kind:'experiment',key,instrument:kind,control,unit,values,output,outUnit,rule};
    models[key]={level,title,cat,visual,principle,hint,reason,application,fact};
    for(let i=0;i<5;i++){
      const [params,index,prompt,calculation,notes]=setup(i);
      const v={...visual,params,initial:(index+Math.ceil(values.length/2))%values.length};
      const x=values[index],y=Science.read(v,x);
      const question=prompt.replaceAll('@',Science.format(v,y));
      const [idea,clue,step,trivia,use]=notes||[principle,hint,reason,fact,application];
      add(level,'lab-'+key,cat,i,'experiment',5,title,question,x,{...v,goal:y},
        [idea,clue,step],[`Set ${control.toLowerCase()} to ${Science.input(v,x)}. ${calculation}`,
        `The model shows ${Science.format(v,y)}. ${idea}`],trivia,use,values);
    }
  }
  function chart(level,key,cat,title,labels,unit,guide,build){
    const [concept,hint,reason,fact,application]=guide.split('|');
    for(let i=0;i<5;i++){
      const [values,question,answer,solution,focus=[0,values.length-1],names]=build(i);
      add(level,key,cat,i,'number',2+i%3,title,question,answer,
        {kind:'chart',labels:names||labels.split('/'),unit,values,focus},
        [concept,hint,reason],[solution,concept],fact,application);
    }
  }
  // Each row describes a candidate in an illustrated field observation.
  function field(level,key,cat,title,question,headers,guide,table){
    const [concept,hint,reason,fact,application]=guide.split('|');
    const cases=rows(table);
    cases.forEach(([target,a,b,goal,why],i)=>{
      const samples=[i,(i+1)%5,(i+2)%5,(i+3)%5].map(j=>cases[j].slice(0,3));
      samples.splice((i*3+1)%4,0,...samples.splice(0,1));
      const names=samples.map(r=>r[0]);
      const q=question.replaceAll('@',goal);
      add(level,key,cat,i,'choice',1+i%3,title,q,target,
        {kind:'field',key,headers:headers.split('/'),samples,focus:names.indexOf(target)},[concept,hint,reason],
        [`${target} fits the evidence. ${why}`,concept],fact,application,names);
    });
  }
  return {data,subjects,add,plate,decks,models,model,chart,field,round};
})();
if(typeof module!=='undefined')module.exports=Bank;
