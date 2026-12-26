const test=require('node:test');
const assert=require('node:assert/strict');

// Independently apply the requested constraints to every candidate, including distractors.
// Each row is [sample name, first measurement, second measurement].
const is=(first,second)=>r=>r[1]===String(first)&&r[2]===String(second);
const col=(i,...values)=>values.map(v=>r=>r[i]===String(v));
const num=n=>parseFloat(String(n).replace('−','-'));
const probes={
  beak:col(2,'Crush','Spear','Strain','Reach','Tear'),
  rock:col(1,'Gas holes','Sand grains','Big crystals','Thin sheets','Glassy'),
  year:[d=>4*d<365,d=>d>200&&d<250,d=>Math.abs(d-52*7)<3,d=>Math.abs(d-730)<60,d=>d>3650].map(f=>r=>f(num(r[1]))),
  eclipse:[is('Moon → Earth','Shadow hits Earth'),is('Earth → Moon','In Earth’s umbra'),is('Moon → Earth','Shadow misses'),is('Earth → Moon','Shadow misses'),is('Right angle','Moon off to side')],
  friction:[d=>d<=12,d=>d===20,d=>d>30&&d<40,d=>d>50&&d<60,d=>d===80].map(f=>r=>f(num(r[2]))),
  materials:[is('Clearly','No'),is('No','Yes'),is('No','No'),is('Clearly','Yes'),is('Blurry','No')],
  robots:[[3,0],[-2,0],[0,-4],[0,5],[6,0]].map(([x,y])=>r=>{
    const [u,v]={'No turn':[0,1],'Left 90°':[-1,0],'Right 90°':[1,0],'Half turn':[0,-1]}[r[1]];
    return u*num(r[2])===x&&v*num(r[2])===y;
  }),
  fair:[(a,b)=>a>6&&b===20,(a,b)=>a===6&&b>20,(a,b)=>a<6&&b===20,(a,b)=>a===6&&b<20,(a,b)=>a===8&&b>30]
    .map(f=>r=>f(num(r[1]),num(r[2]))),
  selection:col(2,1,3,50/10,6,6/3),
  electricity:[(w,h)=>w>=10&&h<=4,(w,h)=>w>=22&&h<=12,(_,h)=>h===2,w=>w>=35,(w,h)=>w>=17&&h<=6]
    .map(f=>r=>f(+r[1],+r[2])),
  weather:col(2,'Ice crystals falling','Low cloud at ground','Towering dark cloud','Drops on cool grass','Crystals on grass'),
  stars:[r=>+r[1]===3000,is(5800,1),r=>+r[1]>5800&&+r[2]===.01,r=>+r[1]===5800&&r[2]**2===100,r=>+r[1]===18000],
  mission:col(1,'Polar orbit','Surface rover','Flyby','Surface lander','Solar orbit'),
  bulb:[is('Closed','Copper wire'),is('Open','Copper wire'),is('Closed','Plastic strip'),is('Closed','10 Ω resistor'),is('Closed','20 Ω resistor')],
  ion:[1,-2,0,2,-1].map(charge=>r=>r[1]-r[2]===charge),
  structure:[3,5,2,4,6].map(ratio=>r=>r[2]/r[1]===ratio),
  diversity:[is(2,'50, 50'),is(3,'80, 10, 10'),is(4,'25, 25, 25, 25'),is(4,'70, 20, 5, 5'),is(5,'20 each')],
  sensor:[(m,w)=>m===20&&w===.2,(m,w)=>m===24&&w<1,(m,w)=>m===20&&w===12,(m,w)=>m===18&&w<1,(m,w)=>m>20&&w>12]
    .map(f=>r=>{const [lo,hi]=r[2].split(' to ').map(Number);return f(+r[1],Number((hi-lo).toFixed(2)))}),
  albedo:[.2,9*.1,1-90/300,.5,70/200].map(absorbed=>r=>Math.abs(1-r[1]-absorbed)<1e-10),
  mineral:[r=>+r[1]===1,r=>r[2]==='3 at 90°',r=>r[1]>2.5&&r[1]<4,r=>r[1]>6&&r[2]==='None',r=>r[1]>3&&r[1]<5],
  transit:[.1,.2,.05,.3,.15].map(radius=>r=>Math.abs(Math.sqrt(num(r[1])/100)-radius)<1e-10),
  escape:[1,2,.5,3,1.5].map(v=>r=>Math.sqrt(r[1]/r[2])===v),
  bond:col(2,'Malleable','Molten conducts','Melts at 40 °C','Very hard, high melt','Layers flake off'),
  periodic:[is(10,1),is(10,2),is(10,7),is(2,6),is(10,8)]
};
for(const level of ['easy','medium','hard']){
  const entries=require('../questions/'+level+'.json').filter(q=>q.type==='choice');
  test(level+' · exactly one observation meets each of the 40 requests',()=>{
    assert.equal(entries.length,40);
    for(const q of entries){
      const v=q.visual,match=probes[v.key][Number(q.id.split('-').at(-1))-1];
      assert.deepEqual(v.samples.filter(match).map(r=>r[0]),[q.answer],q.id);
    }
  });
}
