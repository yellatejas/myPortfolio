// Solve from the printed givens, independently of the family parameters and
// the answer key. Review this adapter if the wording of a puzzle changes.
const test=require('node:test');
const assert=require('node:assert/strict');
const range=n=>Array.from({length:n},(_,i)=>i+1);
const sum=a=>a.reduce((n,x)=>n+x,0);
const product=a=>a.reduce((n,x)=>n*x,1);
const factorial=n=>product(range(n));
const choose=(n,k)=>factorial(n)/factorial(n-k)/factorial(k);
const point=(a,b)=>'('+a+', '+b+')';
const dice=predicate=>sum(range(6).map(a=>range(6).filter(b=>predicate(a,b)).length));
const hours=x=>(x%12)||12;
const grid=(m,n)=>sum(range(Math.min(m,n)).map(k=>(m+1-k)*(n+1-k)));
const factors=n=>range(n).filter(d=>n%d===0);
const easy={
  pair:(...a)=>sum(a),garden:n=>n/2,frog:(a,b,c)=>c+b-a,gate:s=>s*3,
  lineup:(a,b)=>a+b+1,dozen:(n,b)=>n-12*b,age:(d,f)=>f-d-2,
  votes:(...a)=>Math.max(...a)-Math.min(...a),time:(a,b)=>hours(a+b),socks:n=>n+1,
  side:(p,w)=>p/2-w,outfits:(n,k)=>n*k,mirror:(x,y,a)=>point(2*a-x,y),machine:(a,b)=>(b-a)/2,
  marbles:n=>n-n/4,posts:(m,d)=>range(m).filter(x=>x%d===0).length+1,
  magic:function(...row){
    const cells=this.visual.cells,i=Math.floor(cells.indexOf(null)/3);
    return sum(row)-sum(cells.slice(i*3,i*3+3));
  },
  jump:(a,b)=>range(b+a).find(x=>x>b&&x%a===0),
  border:(w,h,x,y)=>x*y-w*h,shake:n=>choose(n,2),shells:(a,b)=>(a+b)/2,
  mosaic:n=>n*2/3,change:(n,a,b)=>n-2*a-b,mean:(n,a,b)=>3*n-a-b,
  farm:(a,l)=>range(a).find(r=>4*r+2*(a-r)===l),
  cycle:(a,b,c,d,n)=>[a,b,c,d][(n-1)%4],clockwise:(h,n)=>hours(h+3*n),
  consecutive:n=>range(n).find(k=>sum(range(5).map(x=>k+1-x))===n),
  work:(p,t,h)=>p*3*h/(4*t),squares:grid,moves:(x,y,d,u)=>point(x+d-1,y+u),club:(n,a,b)=>a+b-n,
  reverse:(s,d)=>range(99).find(x=>Math.floor(x/10)+x%10===s&&x-Number(String(x).split('').reverse().join(''))===d),
  paths:(a,b)=>choose(a+b,b),remainder:n=>n-(n/2)/2,bridge:(d,a,b)=>d/(a+b),
  tens:(a,b,k)=>range(b).join('').split(k).length-1,odds:(a,b,c,d,n)=>n**2,
  bags:(a,b)=>a*(b-1)+1,cut:(c,a,b)=>(a-c)+(b-c)+a+b+c+c
};
const medium={
  scale:(a,b,n)=>n/(a+b)*b,undo:(a,b,c)=>c/a+b,
  midpoint:(x,y,u,v)=>point((x+u)/2,(y+v)/2),discount:(n,p)=>n*(1-p/100),
  gap:(d,a,b,c,e,f)=>f+(f-e)+d,median:(...a)=>sum(a.sort((a,b)=>a-b).slice(2,4))/2,
  multiple:(a,b)=>range(a*b).find(n=>n%a===0&&n%b===0),die:n=>dice((a,b)=>a+b===n),
  original:(a,b)=>a/(1-b/100),cross:(a,b,c)=>(c+b)/a,packs:(a,b)=>Math.max(...factors(a).filter(k=>b%k===0)),
  triangle:a=>90-a/2,win:(a,b)=>(b/(a+b))**2,turn:(x,y,a,b)=>point(2*a-x,2*b-y),
  relay:n=>choose(n,2)*2,chase:(a,d,b)=>d/(b-a),total:(s,d,n)=>n*(s+d)/2,
  units:(a,n)=>Number(BigInt(a)**BigInt(n)%10n),mix:n=>n*3/4*(1-1/3),three:n=>choose(n,3),ratio:(a,b,n)=>(a+b)*n/(b-a),
  mean:(m,a,b,c)=>4*m-a-b-c,sums:n=>dice((a,b)=>a+b===n)/36,
  frame:(a,b,d)=>2*(a*d+b*d)-4*d*d,divisors:n=>factors(n).length,
  direction:(x,y,angle,a,b)=>point(a+y-b,b-x+a),work:(a,b)=>1/(1/a+1/b),
  product:(s,p)=>s*s-2*p,tiles:(a,b)=>choose(a+1,2)*choose(b+1,2),
  abs:(d,a)=>a+d,coin:n=>1-0.5**n,roundtrip:(d,a,b)=>2*d/(d/a+d/b),
  productend:(a,n)=>range(n).reduce((m,k)=>m*BigInt(k),1n).toString().match(/0+$/)[0].length,
  ballot:(p,n)=>100*n/(p-(100-p)),reflection:(x,y)=>point(y+1,x),seats:n=>2*factorial(n-1),
  apples:(a,b,c,d)=>(b+d)/(c-a),polygon:a=>360/(180-a),marbles:(a,b)=>a*b/choose(a+b,2),
  sum:(...a)=>sum(range(a.at(-1)).map(k=>k%2?k:-k))
};
const hard={
  vieta:(s,p)=>p+s+1,axes:(a,b,c)=>point((c-a)/(b-1),a-(c-a)/(b-1)),
  diagonals:n=>choose(n,2)-n,maxdie:n=>dice((a,b)=>Math.max(a,b)===n)/36,
  progression:(a,b)=>(a+b)*9/2,residue:(n,k,d)=>(n*n+k)%d,circle:n=>(n/2)**2,
  reflect:(a,b)=>-a-b,reciprocal:(_,one,n)=>{const x=(n+Math.sqrt(n*n-4))/2;return x**3+x**(-3)},
  mods:(n,k,d)=>(n*n+k)%d,permute:n=>choose(n+2,2),tangent:(a,b)=>Math.sqrt(a*a-b*b),toss:n=>choose(n,2)/(2**n),
  vertex:(a,b)=>point(a/2,b-a*a/4),series:(...a)=>sum(range(a.at(-2)).map(k=>1/(k*(k+1)))),
  average:n=>5*n-10,gcd:(d,m,a)=>d*m/a,
  integral:(a,b)=>range(a+1).filter(k=>k*k-a*k+b<0).at(-1),
  paths:(x,y,a,b,u,v)=>choose(a+b,a)-choose(u+v,u)*choose(a+b-u-v,a-u),
  condition:(n,m)=>dice((a,b)=>(a===n||b===n)&&a+b>m)/dice((a,b)=>a===n||b===n),
  centroid:(a,b,c,d,e,f)=>point((a+c+e)/3,(b+d+f)/3),
  sequence:(a,k,b,n)=>range(n-1).reduce(v=>k*v+b,a),grid:(a,b)=>a*b,
  inclusion:(_,n,a,b,c)=>range(n).filter(x=>(x%a===0||x%b===0)&&x%c!==0).length,
  maxarea:n=>n/4,zeros:(a,n)=>{let x=range(n).reduce((p,k)=>p*BigInt(k),1n),i=0;while(x%BigInt(a)===0n){i++;x/=BigInt(a)}return i},
  arrange:n=>choose(n,2)-(n-1),power:(s,q)=>q*q-(s*s-q)**2/2,
  rotate:(x,y,angle,a,b,c)=>point(2*c-(a+b-y),b+x-a),expect:n=>(n-1)/2,
  inverse:(k,a,b,x)=>b/(1+k)-a*x/(1-k),paint:(a,b,c)=>4*(a+b+c-6),
  triples:(n,a)=>sum(range(n).filter(x=>x>=a).map(x=>Math.max(0,n-x-1))),
  roots:(a,b,c,d)=>Math.sqrt(d*d+4*b)/a,choose:(a,b,c,n)=>factors(n*n).length,
  independent:n=>(n-2)/choose(n,2),inradius:(a,b)=>(a+b-Math.hypot(a,b))/2,
  pigeon:(_,n,k)=>n-range(n).filter(x=>x<k-x&&k-x<=n).length+1,
  symmetric:(a,b,c)=>a+b+c+1,factor:(...a)=>product(range(a.at(-1)).slice(1).map(n=>1-1/(n*n)))
};
for(const [level,solvers] of Object.entries({easy,medium,hard})){
  test(level+' · recompute each answer from the visible prompt',()=>{
    for(const p of require('../questions/'+level+'.json')){
      const args=p.question.match(/\d+/g).map(Number);
      const got=solvers[p.id.split('-')[1]].call(p,...args);
      if(typeof got==='string')assert.equal(got,p.answer,p.id);
      else{
        const [a,b=1]=p.answer.split('/').map(Number);
        assert(Math.abs(got-a/b)<1e-8,p.id+' '+got+' vs '+p.answer);
      }
      const normalized=p.answer.replace('-','−');
      assert(p.solution.some(s=>s.includes(p.answer)||s.includes(normalized)),p.id+' missing answer in solution');
    }
  });
}
