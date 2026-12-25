// Shared by the JSON exporter and the direct-from-disk version of the game.
// Each family supplies five different cases. Eight families form one rung.
const Bank=(()=>{
  const data={};
  function gcd(a,b){return b?gcd(b,a%b):Math.abs(a)}
  function frac(a,b){
    const g=gcd(a,b);
    return b===g?String(a/g):a/g+'/'+b/g;
  }
  const sum=a=>a.reduce((s,v)=>s+v,0);
  const seq=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
  const join=a=>a.join(', ');
  const line=(start,end,step=1,mark=null)=>({kind:'line',start,end,step,mark});
  const tiles=(rows,cols)=>({kind:'tiles',rows,cols});
  const plane=(points,size=6)=>({kind:'plane',points,size});
  const rect=(width,height)=>({kind:'rect',width,height});
  const clock=hour=>({kind:'clock',hour});
  const dice=(test,value)=>({kind:'dice',test,value});
  const track=(a,b,opposite=true)=>({kind:'track',a,b,opposite});
  // Separate the three hints and the successive solution steps with vertical bars.
  function q(question,answer,guide,visual={kind:'steps'},alternative='',choices=[]){
    const parts=guide.split('|');
    return {question,answer:String(answer),hints:parts.slice(0,3),solution:parts.slice(3),
      visual,alternative,choices:choices.map(String)};
  }
  // Shuffle choices deterministically for stable exports. The game shuffles again on display.
  function options(p,seed){
    const values=[p.answer,...p.choices];
    const n=Number(p.answer);
    for(const d of [1,-1,2,-2,3,-3,4]){
      if(values.length>=4)break;
      const offset=d*(1+seed%Math.max(1,Math.floor(Math.abs(n)/8)));
      if(Number.isFinite(n)&&n+offset>=0&&!values.includes(String(n+offset)))values.push(String(n+offset));
    }
    if(values.length!==4||new Set(values).size!==4)throw Error('Invalid choices for '+p.question);
    const position=(seed*7+Math.floor(seed/5))%4;
    [values[position],values[0]]=[values[0],values[position]];
    return values;
  }
  function level(difficulty,make){
    const out=data[difficulty]=[];
    function f(key,category,type,create){
      const rank=1+Math.floor(out.length/40);
      for(let i=0;i<5;i++){
        const p=create(i);
        if(type==='choice')p.choices=options(p,out.length);
        out.push({id:`${difficulty}-${key}-${i+1}`,difficulty,rank,category,type,...p});
      }
    }
    make({f,q,gcd,frac,sum,seq,join,line,tiles,plane,rect,clock,dice,track});
  }
  return {level,data};
})();
if(typeof module!=='undefined')module.exports=Bank;
