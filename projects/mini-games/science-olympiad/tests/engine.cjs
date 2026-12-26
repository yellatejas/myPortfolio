const test=require('node:test');
const assert=require('node:assert/strict');
const game=require('../engine.js');
function rng(seed){
  return ()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296};
}
for(const level of ['easy','medium','hard']){
  const bank=require('../questions/'+level+'.json');
  test(level+' · full cycles use all 200 IDs once in balanced five-question sets',()=>{
    for(let seed=1;seed<=20;seed++){
      const deck=[],used=new Set(),random=rng(seed);
      for(let j=0;j<40;j++){
        const set=game.draw(bank,deck,random);
        assert(set.every((p,i)=>!i||set[i-1].rank<=p.rank));
        assert.equal(new Set(set.map(p=>p.category)).size,5);
        assert.equal(new Set(set.map(p=>p.type)).size,5);
        set.forEach((p,i)=>{game.consume(deck,set,i);used.add(p.id)});
      }
      assert.equal(used.size,200);
      assert.equal(deck.length,0);
    }
  });
  test(level+' · abandoning sets and restoring storage still exhausts the pool',()=>{
    let deck=[],seen=new Set();const random=rng(75);
    for(let j=0;j<270;j++){
      deck=JSON.parse(JSON.stringify(deck));
      const set=game.draw(bank,deck,random);
      assert.equal(new Set(set.map(p=>p.id)).size,5);
      for(let i=0,count=1+Math.floor(random()*5);i<count;i++){
        if(seen.size===200)seen.clear();
        const p=set[i];
        assert(!seen.has(p.id),p.id);
        seen.add(p.id);game.consume(deck,set,i);
      }
    }
  });
}
test('Exact numeric comparison accepts equivalent fractions, signed numbers and decimals',()=>{
  for(const value of ['-.5','-1/2',' -4 / 8 ','−0.5','-0,5','-0.500'])assert(game.sameNumber(value,'-1/2'));
  for(const value of ['','-','1/0','3/4/5','2 3','1e5','0.','1+1','1/','<b>7</b>','Infinity','NaN','1/-2','0x20']){
    if(value==='0.')assert(game.sameNumber('0.',0));
    else assert.equal(game.fraction(value),null,value);
  }
  assert(!game.sameNumber('0.333','1/3'));
  assert(game.sameNumber('2/6','1/3'));
  assert(game.sameNumber('5.75','23/4'));
});
test('Hint costs and deadline apply only to timed play',()=>{
  const p={type:'number',answer:'7'};
  for(let h=0;h<=3;h++){
    assert.equal(game.grade(p,'14/2',h,false,59999).marks,5-h);
    assert.equal(game.grade(p,'7',h,false,60000).marks,0);
    assert.equal(game.grade(p,'7',h,false,77777).ms,60000);
    assert.equal(game.grade(p,'7',h,true,123456).marks,5);
    assert.equal(game.grade(p,'6',h,false,4000).marks,0);
    assert.equal(game.grade(p,'6',h,true,12000).marks,0);
  }
});
test('Statistics and medal boundaries',()=>{
  const answers=[3,5,0,4,5].map((marks,i)=>({marks,correct:marks>0,hints:marks?5-marks:0,ms:1000*i}));
  assert.deepEqual(game.stats(answers),{score:17,right:4,wrong:1,hints:3,accuracy:80,average:2,award:'Bronze Scientist'});
  for(const [award,scores] of Object.entries({'Scientist in Training':[0,14],'Bronze Scientist':[15,18],'Silver Scientist':[19,22],'Gold Scientist':[23,25]}))
    for(const marks of scores)assert.equal(game.stats([{marks}]).award,award);
});
