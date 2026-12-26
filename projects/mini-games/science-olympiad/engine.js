// The engine is DOM-free so browsers and the Node test suite use identical rules.
const Olympiad = (() => {
  const formats = ['label','choice','number','match','experiment'];
  const format=p=>p.type==='order'?'match':p.type;
  function shuffle(values, random=Math.random) {
    const a = values.slice();
    for(let i=a.length-1;i>0;i--){
      const j = Math.floor(random()*(i+1));
      [a[i],a[j]]=[a[j],a[i]];
    }
    return a;
  }
  const family = p => p.id.substring(0,p.id.lastIndexOf('-'));
  const cost = row => 5-new Set(row.map(p=>p.category)).size;
  function swap(a,b,i){[a[i],b[i]]=[b[i],a[i]]}

  // Arrange eight sets at a time. Swapping within a column preserves the activity type and
  // makes it possible to balance categories and formats without losing a card.
  function arrange(columns,random) {
    let best,lowest=Infinity;
    for(let attempt=0;attempt<12;attempt++){
      const deck = columns.map(column=>shuffle(column,random));
      const rows = deck[0].map((_,i)=>deck.map(c=>c[i]));
      for(let step=0;step<60;step++){
        const scores=rows.map(cost);
        const total=scores.reduce((a,b)=>a+b,0);
        if(!total)return rows;
        if(total<lowest){lowest=total;best=rows.map(a=>a.slice())}
        const a=shuffle(rows.filter((_,j)=>scores[j]),random)[0];
        let choices=[],min=Infinity;
        rows.forEach((b,j)=>{
          if(a===b)return;
          a.forEach((_,i)=>{
            swap(a,b,i);
            const change=cost(a)+cost(b)-scores[j];
            swap(a,b,i);
            if(change<min){min=change;choices=[]}
            if(change===min)choices.push([b,i]);
          });
        });
        if(!choices.length)break;
        swap(a,...choices[Math.floor(random()*choices.length)]);
      }
    }
    return best;
  }
  function packs(bank,random=Math.random) {
    const groups=new Map();
    for(const p of bank){
      if(!groups.has(family(p)))groups.set(family(p),[]);
      groups.get(family(p)).push(p);
    }
    const all=Array.from(groups.values(),v=>shuffle(v,random));
    const rows=[];
    while(all.some(g=>g.length)){
      const batch=all.filter(g=>g.length).map(g=>g.pop());
      const cols=formats.map(k=>batch.filter(p=>format(p)===k));
      if(cols[0].length&&cols.every(c=>c.length===cols[0].length))
        rows.push(...arrange(cols,random));
      else rows.push(...shuffle(batch,random).map(p=>[p]));
    }
    return rows.map(r=>shuffle(r,random).sort((a,b)=>a.rank-b.rank).map(p=>p.id));
  }
  // Only remove a question when it is actually displayed. After an abandoned
  // set, keep its unplayed problems for the end of this cycle.
  function draw(bank,deck,random=Math.random) {
    const byId=new Map(bank.map(p=>[p.id,p]));
    if(!deck.length)deck.push(...packs(bank,random));
    const row=deck.find(r=>r.length===5);
    if(row)return row.map(id=>byId.get(id));
    const pending=deck.flat().map(id=>byId.get(id));
    const set=[],categories=new Set(),types=new Set();
    while(set.length<5&&pending.length){
      const score=p=>Number(!categories.has(p.category))*10+Number(!types.has(p.type))*3+Number(!set.some(q=>q.rank===p.rank));
      const best=shuffle(pending,random).sort((a,b)=>score(b)-score(a))[0];
      pending.splice(pending.indexOf(best),1);
      set.push(best);categories.add(best.category);types.add(best.type);
    }
    // The pool can run out partway through the final set after earlier exits.
    // Reserve the first problems of a new cycle but only commit on display.
    if(set.length<5){
      const fresh=packs(bank,random);
      const occupied=new Set(set.map(p=>p.id));
      const candidates=fresh.find(r=>r.length===5&&r.every(id=>!occupied.has(id)&&!categories.has(byId.get(id).category))) ||
        fresh.find(r=>r.length===5&&r.every(id=>!occupied.has(id))) || fresh.flat().filter(id=>!occupied.has(id));
      set.sort((a,b)=>a.rank-b.rank);
      for(const id of candidates){
        if(set.length===5)break;
        set.push(byId.get(id));
      }
      Object.defineProperty(set,'fresh',{value:fresh});
      return set;
    }
    return set.sort((a,b)=>a.rank-b.rank);
  }
  function consume(deck,set,index) {
    if(!deck.length&&set.fresh)deck.push(...set.fresh);
    const id=set[index].id;
    const i=deck.findIndex(r=>r.includes(id));
    if(i<0)throw Error('Question is missing from the draw');
    deck[i].splice(deck[i].indexOf(id),1);
    if(!deck[i].length)deck.splice(i,1);
  }
  // Compare decimal and rational inputs exactly. Exclude expressions, signed
  // denominators, multiple separators, infinities and empty strings.
  function fraction(value){
    const s=String(value).trim().replace(/\u2212/g,'-').replace(/,/g,'.');
    if(!s||s.length>32)return null;
    const ratio=s.match(/^([+-]?\d+)\s*\/\s*(\d+)$/);
    if(ratio&&BigInt(ratio[2])>0n)return [BigInt(ratio[1]),BigInt(ratio[2])];
    if(!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(s))return null;
    const digits=s.split('.')[1]?.length||0;
    return [BigInt(s.replace('.','')),10n**BigInt(digits)];
  }
  function sameNumber(a,b){
    const x=fraction(a),y=fraction(b);
    return Boolean(x&&y&&x[0]*y[1]===y[0]*x[1]);
  }
  function remaining(hints,practice){
    return practice?5:5-Math.max(0,Math.min(3,hints));
  }
  function grade(p,value,hints,practice,elapsed){
    const expired=!practice&&elapsed>=60000;
    const correct=!expired&&(p.type==='number'?sameNumber(value,p.answer):value===p.answer);
    // An unfinished response is never part of the saved review.
    return {id:p.id,category:p.category,value:expired?'':value,correct,expired,hints,
      ms:Math.round(expired?60000:Math.max(0,elapsed)),marks:correct?remaining(hints,practice):0};
  }
  function stats(answers){
    const total=key=>answers.reduce((n,r)=>n+Number(r[key]),0);
    const score=total('marks'),right=total('correct'),n=answers.length;
    return {score,right,wrong:n-right,hints:total('hints'),accuracy:n?Math.round(right*100/n):0,
      average:n?Number((total('ms')/(n*1000)).toFixed(1)):0,
      award:score>=23?'Gold Scientist':score>=19?'Silver Scientist':score>=15?'Bronze Scientist':'Scientist in Training'};
  }
  return {shuffle,packs,draw,consume,fraction,sameNumber,remaining,grade,stats};
})();
if(typeof module!=='undefined')module.exports=Olympiad;
