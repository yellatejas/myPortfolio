// Check self-contained arithmetic equalities in the hints and worked steps.
// Ignore symbolic fragments (for example, "x − 2") and prose. The separate
// prompt tests solve each entire problem, including the symbolic questions.
const test=require('node:test');
const assert=require('node:assert/strict');
function calculate(s){
  const text=s.replaceAll('°','').replace(/\s+/g,'').replaceAll('²','^2').replaceAll('³','^3');
  let i=0;
  function take(c){
    if(text[i]!==c)return false;
    i++;
    return true;
  }
  function atom(){
    let n;
    if(take('(')){
      n=add();
      if(!take(')'))return NaN;
    }else{
      const digits=text.slice(i).match(/^\d+/);
      if(!digits)return NaN;
      i+=digits[0].length;n=Number(digits[0]);
    }
    if(take('^'))n=n**atom();
    if(take('!')){
      let f=1;
      if(n>100)return NaN;
      for(let k=2;k<=n;k++)f*=k;
      n=f;
    }
    return n;
  }
  function mul(){
    let n=atom();
    while(i<text.length){
      if(take('×'))n*=atom();
      else if(take('÷')||take('/'))n/=atom();
      else break;
    }
    return n;
  }
  function add(){
    let n=mul();
    while(i<text.length){
      if(take('+'))n+=mul();
      else if(take('−'))n-=mul();
      else break;
    }
    return n;
  }
  const value=add();
  return i===text.length?value:NaN;
}
for(const level of ['easy','medium','hard']){
  test(level+' · check numeric equalities and diagram data',t=>{
    let checked=0;
    for(const p of require('../questions/'+level+'.json')){
      for(const step of [...p.hints,...p.solution,p.alternative]){
        for(const match of step.matchAll(/[0-9²³°^!()=×÷+−/ ]+/g)){
          if(!match[0].includes('='))continue;
          const terms=match[0].split('=').map(calculate);
          // A number or parenthesized expression immediately following a
          // variable can be a function argument, as in f(2) = 5.
          if(/[a-z]/i.test(step[match.index-1]||'')&&!match[0].startsWith(' '))terms[0]=NaN;
          for(let i=1;i<terms.length;i++){
            if(!Number.isFinite(terms[i-1])||!Number.isFinite(terms[i]))continue;
            assert(Math.abs(terms[i-1]-terms[i])<1e-8,p.id+' '+step);
            checked++;
          }
        }
      }
      const v=p.visual;
      if(v.kind==='plane'){
        for(const point of v.points)assert(point.every(x=>Number.isInteger(x)&&x>=0&&x<=v.size),p.id);
        if(v.rotation){
          const [a,b]=v.points[0].map((value,i)=>value-v.pivot[i]);
          const rad=-v.rotation*Math.PI/180;
          const dx=Math.round(a*Math.cos(rad)-b*Math.sin(rad))+v.pivot[0];
          const dy=Math.round(a*Math.sin(rad)+b*Math.cos(rad))+v.pivot[1];
          assert.equal(p.answer,'('+(v.mirror?2*v.mirror-dx:dx)+', '+dy+')',p.id);
        }
      }
      if(v.kind==='clock')assert.equal((v.hour+v.turns)%12||12,Number(p.answer),p.id);
      if(v.kind==='matrix'){
        const m=v.cells.map(n=>n??Number(p.answer));
        const sums=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]].map(row=>row.reduce((s,i)=>s+m[i],0));
        assert.equal(new Set(sums).size,1,p.id);
      }
    }
    assert(checked>100,level+' numeric steps checked '+checked);
    t.diagnostic(checked+' numeric equalities verified');
  });
}
