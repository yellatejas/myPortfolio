// A separate answer key. Literal values are in case order. For counting problems
// we can also enumerate the outcomes directly instead of using a closed formula.
const test = require('node:test');
const assert = require('node:assert/strict');
global.Bank = require('../questions/source.js');
const range = n => Array.from({length:n},(_,k)=>k+1);
const five = fn => range(5).map(fn);
const points = (...pairs) => pairs.map(s=>'('+s[0]+', '+s[1]+')');
const rolls = range(6).flatMap(a=>range(6).map(b=>[a,b]));
const keys = {
  easy:{
    pair:[47,48,49,50,51],garden:[3,4,5,6,7],frog:[7,11,15,19,23],gate:[12,18,24,30,36],
    lineup:[12,15,18,21,24],dozen:[9,8,7,6,5],age:[8,9,10,11,12],votes:[8,9,10,11,12],
    time:[1,3,5,7,5],socks:[4,5,6,7,8],side:[3,5,7,9,11],outfits:[6,12,12,20,18],
    mirror:points('51','42','53','44','55'),machine:[6,7,8,9,10],marbles:[9,12,15,18,21],posts:[6,7,8,9,10],
    magic:[8,8,9,15,15],jump:[16,20,24,28,32],border:[5,7,9,11,13],shake:[6,10,15,21,28],
    shells:[11,14,17,20,23],mosaic:[6,8,10,12,14],change:[46,39,32,25,18],mean:[8,9,10,11,12],
    farm:[3,4,5,6,7],cycle:[7,3,8,2,7],clockwise:[5,10,3,11,7],consecutive:[13,16,19,22,25],
    work:[45,60,75,90,105],squares:[8,11,14,17,20],moves:points('22','44','44','33','33'),club:[4,5,6,7,8],
    reverse:[41,52,63,71,82],paths:[10,15,21,28,36],remainder:[6,9,12,15,18],bridge:[4,5,6,7,8],
    tens:five(k=>range(10*k+15).join('').split('2').length-1),odds:[25,36,49,64,81],bags:[10,17,16,25,22],cut:[30,34,38,42,46]
  },
  medium:{
    scale:[12,20,30,42,56],undo:[7,9,11,13,15],midpoint:points('21','32','42','23','32'),discount:[34,48,60,70,78],
    gap:[32,33,34,35,36],median:[8,9,10,11,12],multiple:[12,20,30,42,56],
    die:five(k=>rolls.filter(([a,b])=>a+b===k+2).length),
    original:[60,80,100,120,140],cross:[7,6,5,4,3],packs:[4,5,6,7,8],triangle:[78,75,72,69,66],
    win:['1/9','9/64','4/25','25/144','9/49'],turn:points('55','44','31','24','12'),relay:[20,30,42,56,72],chase:[2,3,4,5,6],
    total:[22,26,30,34,38],units:five(k=>Number(2n**BigInt(12+3*k)%10n)),mix:[6,8,10,12,14],
    three:[4,10,20,35,56],ratio:[20,25,30,35,40],mean:[6,7,8,9,10],
    sums:['1/6','5/36','1/9','1/12','1/18'],frame:[26,52,34,68,42],
    divisors:five(k=>{const n=9*(2<<k);return range(n).filter(d=>n%d===0).length}),
    direction:points('45','54','13','12','21'),work:[4,6,8,10,12],product:[20,34,52,74,100],tiles:[18,30,45,63,84],
    abs:[5,7,9,8,10],coin:['7/8','15/16','31/32','63/64','127/128'],roundtrip:['36/5','48/5',12,'72/5','84/5'],
    productend:five(k=>range(20+k*6).reduce((a,b)=>a*BigInt(b),1n).toString().match(/0+$/)[0].length),
    ballot:[60,80,100,120,140],reflection:points('31','62','23','54','45'),seats:[12,48,240,1440,10080],
    apples:[4,5,6,7,8],polygon:[5,6,8,9,10],marbles:['4/7','5/9','6/11','7/13','8/15'],sum:[7,8,9,10,11]
  },
  hard:{
    vieta:[24,35,48,63,80],axes:points('13','25','34','41','52'),diagonals:[14,20,27,35,44],
    maxdie:['1/12','5/36','7/36','1/4','11/36'],progression:[99,144,189,234,279],residue:[2,3,4,5,6],
    circle:[16,25,36,49,64],reflect:[-4,-6,-8,-10,-12],reciprocal:[18,52,110,198,322],
    mods:[3,6,4,4,6],permute:[6,10,15,21,28],tangent:[4,8,12,16,20],
    toss:['3/8','5/16','15/64','21/128','7/64'],vertex:points('13','22','34','45','51'),
    series:['4/5','5/6','6/7','7/8','8/9'],average:[50,55,60,65,70],gcd:[18,24,30,36,42],
    integral:[3,4,5,6,7],paths:five(k=>{
      const walk=(x,y)=>x===1&&y===1?0:!x||!y?1:walk(x-1,y)+walk(x,y-1);
      return walk(k+2,3);
    }),condition:['9/11','7/11','5/11','3/11','1/11'],centroid:points('12','23','34','42','53'),
    sequence:five(k=>range(k+3).reduce(a=>2*a+1,k+1)),grid:[9,16,25,36,49],
    inclusion:five(k=>range(30*(k+1)).filter(n=>(n%2===0)!==(n%3===0)).length),
    maxarea:[5,6,7,8,9],zeros:[9,13,17,19,22],arrange:[6,10,15,21,28],
    power:five(k=>(k+1)**4+(k+3)**4),rotate:points('51','42','23','14','35'),expect:['3/2',2,'5/2',3,'7/2'],
    inverse:[7,10,13,16,19],paint:[24,36,48,60,72],
    triples:five(k=>range(7+k).flatMap(a=>range(7+k).filter(b=>a>=3&&a+b<7+k)).length),
    roots:[2,3,4,5,6],choose:five(k=>{
      const n=3*(2<<k);
      return range(n*n+n).filter(x=>x>n&&(n*x)%(x-n)===0).length;
    }),independent:['1/3','3/10','4/15','5/21','3/14'],inradius:[2,3,4,5,6],
    pigeon:[5,6,7,8,9],symmetric:[24,40,60,84,112],factor:['3/5','7/12','4/7','9/16','5/9']
  }
};
const unique = new Set();
for (const level of Object.keys(keys)) {
  require('../questions/'+level+'.js');
  const list=require('../questions/'+level+'.json');
  test(level+' · JSON parity, structure and answers',()=>{
    assert.deepEqual(list,Bank.data[level]);
    assert.equal(list.length,200);
    assert.equal(new Set(list.map(p=>p.id)).size,200);
    const errors=[];
    for (const [index,p] of list.entries()) {
      assert.equal(p.difficulty,level);
      assert.equal(p.rank,1+Math.floor(index/40));
      assert(!unique.has(p.question),p.id);unique.add(p.question);
      assert.equal(new Set(p.hints).size,3);
      assert.equal(p.hints.length,3);
      assert(p.solution.length>=2);
      for(const s of [p.question,...p.hints,...p.solution])assert(s.length>9&&!/NaN|undefined|Infinity|\$\{|\|/.test(s),p.id+' '+s);
      const [,key,n]=p.id.split('-');
      const expected=String(keys[level][key][n-1]);
      if(p.answer!==expected)errors.push([p.id,p.answer,expected]);
      if(p.type==='choice'){
        assert.equal(new Set(p.choices).size,4,p.id);
        assert(p.choices.includes(p.answer));
      }else assert.equal(p.choices.length,0);
      if(p.type==='graphic'){
        const v=p.visual,a=Number(p.answer);
        if(v.kind==='line')assert(a>=v.start&&a<=v.end&&(a-v.start)%v.step===0,p.id);
        else if(v.kind==='clock')assert(a>=1&&a<=12,p.id);
        else if(v.kind==='tiles')assert(a>0&&a<=v.rows*v.cols,p.id);
        else {assert.equal(v.kind,'plane');assert(/^\([0-6], [0-6]\)$/.test(p.answer),p.id)}
      }
    }
    assert.deepEqual(errors,[]);
  });
}
