const test=require('node:test');
const assert=require('node:assert/strict');
const bank=require('../tools/build.cjs');
const science=require('../science');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');

// Recalculate from the values students see, independently of the exporter.
const measures={
  sprout:([a,b,c,d])=>d-a,temperature:a=>Math.max(...a)-Math.min(...a),
  sky:([a,b,c])=>a+c,travel:([a,b])=>b-a,sound:([a,b,c,d])=>d-b,
  stone:([a,b])=>b-a,bridge:([a,b])=>b-a,sample:([a,b])=>b-a,
  chain:([a,b])=>100*b/a,climate:a=>a.reduce((n,x)=>n+x)/a.length,
  rift:([a,b,c])=>(c-a)/4,radio:([a,b])=>2*b,accel:([a,b,c,d])=>(d-a)/6,
  pitch:([a,b,c])=>c*4,salinity:([a,b])=>2*b,power:a=>a.reduce((n,x)=>n+x)*.8,
  allele:([a,b,c])=>(2*a+b)*50/(a+b+c),heat:([a,b],[mass,specific])=>(b-a)*mass*specific,
  treatment:([a,b])=>100-100*b/a,gradient:([a,b,c],[d])=>a+(b-a)*d,redshift:([a,b])=>100*(b/a-1),
  storage:([a,b,c])=>100*c/a,limiting:([a,b])=>Math.min(2*a,2*b/3),
  calibrate:([a,b,c])=>Math.abs((a+b+c)/3-50)*2
};
const labSolutions={
  lever:v=>v.params.right,solar:v=>v.goal/v.params.watts,rain:v=>v.goal/v.params.hours,
  poles:v=>({'Strong pull':0,'Medium pull':1,'Weak pull':2,'Weak push':3,'Medium push':4,'Strong push':5})[v.goal],
  phase:v=>({'Full moon':4,'First quarter':2,'New moon':0,'Last quarter':6,'Waxing gibbous':3})[v.goal],
  zoom:v=>v.goal/v.params.eye,states:(v,i)=>[-10,50,110,20,80][i],rover:v=>v.goal/v.params.speed,
  circuit:v=>v.goal*v.params.resistance,water:v=>v.goal/2,
  offspring:v=>v.goal/(v.params.ratio===3?.75:.5),orbit:v=>Math.round(Math.cbrt(v.goal*v.goal)),
  gear:v=>v.goal*v.params.driven/v.params.driver,mirror:v=>v.goal/2,seismic:v=>v.goal*6,wind:v=>Math.cbrt(v.goal/v.params.base),
  drop:v=>Math.sqrt(2*v.goal/v.params.g),gas:v=>v.params.constant/v.goal,carbon:v=>(v.goal+v.params.cost)/v.params.rate,
  decay:v=>Math.log2(100/v.goal),gravity:v=>Math.sqrt(v.params.g/v.goal),induction:v=>v.goal*v.params.primary/v.params.volts,
  acid:(v,i)=>[3,9,5,11,7][i],motor:v=>100*v.goal/v.params.eff
};
const context=vm.createContext({View:{escape:String,icon:()=>''},Science:science});
for(const file of ['draw','plates','experiments','diagrams']){
  vm.runInContext(fs.readFileSync(path.resolve(__dirname,'..',file+'.js'),'utf8'),context);
}
const diagram=vm.runInContext('Diagrams',context);
const processes={
  water:['Evaporation','Condensation','Precipitation','Runoff','Collection'],
  wind:['Moving air','Rotor','Generator','Power lines','Lamp'],
  food:['Grass','Grasshopper','Frog','Snake','Hawk'],
  still:['Heating plate','Boiling flask','Vapor outlet','Condenser','Receiver'],
  reflex:['Receptor','Sensory neuron','Interneuron','Motor neuron','Effector muscle'],
  hydro:['Reservoir','Penstock','Turbine','Generator','Transformer']
};
const seen=new Set();
for (const level of ['easy','medium','hard']){
  const list=require('../questions/'+level+'.json');
  test(level+' · all records, hints, science notes and offline parity',()=>{
    assert.equal(list.length,200);
    assert.deepEqual(list,bank.data[level]);
    assert.equal(new Set(list.map(q=>q.category)).size,6);
    assert.equal(new Set(list.map(q=>q.id)).size,200);
    for(const q of list){
      assert.equal(q.difficulty,level);
      assert(!seen.has(q.question),q.question);seen.add(q.question);
      assert.equal(new Set(q.hints).size,3);
      assert.equal(q.hints.length,3);
      assert(q.solution.length>=2);
      for(const s of [...q.hints,...q.solution,q.fact,q.application])assert(s.length>14&& !/undefined|NaN|Infinity|\$\{|@/.test(s),q.id+' '+s);
    }
  });
  test(level+' · data calculations, component labels, orders and observations',()=>{
    for(const q of list){
      const v=q.visual;
      if(v.kind==='chart'){
        const numbers=(q.question.match(/\d+/g)||[]).map(Number);
        const expected=measures[q.id.split('-')[1]](v.values,numbers);
        assert(Math.abs(expected-Number(q.answer))<1e-8,q.id+' '+expected+' vs '+q.answer);
        assert.equal(v.labels.length,v.values.length);
        assert(v.values.every(n=>n>=0&&Number.isFinite(n)));
        assert(v.focus.every(i=>i>=0&&i<v.values.length));
      }else if(v.kind==='field'){
        assert.equal(v.samples.length,4);assert.equal(v.samples[v.focus][0],q.answer);
        assert.equal(new Set(q.choices).size,4);
        assert(v.samples.every(r=>q.choices.includes(r[0])&&r.length===3));
        assert(q.solution[0].includes(q.answer));
      }else if(v.kind==='plate'){
        assert.equal(v.parts.length,5);
        assert(v.parts.every(({xy:[x,y]})=>x>=20&&x<=380&&y>=20&&y<=230));
        if(q.type==='label'){
          const k='ABCDE'.indexOf(q.answer);
          assert(v.focus.includes(k));
          assert(q.question.endsWith(v.parts[k].clue));
          assert(q.choices.includes(q.answer));
          if(v.missing){
            const steps=processes[v.key];
            assert(q.question.includes(steps[1]+' → ? → '+steps[3]));
            assert.equal(v.parts[k].name,steps[2]);
          }
          assert(q.solution[0].toLowerCase().includes(v.parts[k].name.toLowerCase()));
        }else{
          assert.equal(new Set(v.picks).size,3);
          assert.deepEqual(q.answer.split(' | '),v.picks.map(i=>v.parts[i].name));
          assert.deepEqual(q.choices,v.picks.map(i=>v.parts[i].name));
          if(q.type==='order'){
            const positions=q.answer.split(' | ').map(s=>processes[v.key].indexOf(s));
            assert(v.process&&positions.every((k,i)=>k>=0&&(!i||k>positions[i-1])));
          }
        }
      }
    }
  });
  test(level+' · every lab control, inverse solutions and targets',()=>{
    const labs=list.filter(q=>q.type==='experiment');
    assert.equal(labs.length,40);
    assert.equal(new Set(labs.map(q=>q.visual.rule)).size,8);
    for(const q of labs){
      const v=q.visual,expected=labSolutions[v.rule](v,Number(q.id.split('-').at(-1))-1);
      assert(Math.abs(Number(q.answer)-expected)<1e-8,q.id);
      assert.notEqual(v.values[v.initial],Number(q.answer));
      assert.equal(science.read(v,expected),v.goal,q.id);
      const matches=v.values.filter(x=>science.read(v,x)===v.goal);
      if(v.rule!=='states')assert.equal(matches.length,1,q.id);
      for(const [index,x] of v.values.entries()){
        const y=science.read(v,x);
        assert(typeof y==='string'||Number.isFinite(y));
        const html=diagram.draw(q,{index,hints:0,closed:true});
        assert(!/undefined|NaN|Infinity/.test(html),q.id);
      }
    }
  });
  test(level+' · every investigation renders both before and after answering',()=>{
    for(const q of list){
      for(const locked of [false,true]){
        const str=diagram.draw(q,{index:q.visual.initial,hints:2,value:'',slots:[]},locked);
        assert(!/undefined|NaN|Infinity/.test(str),q.id);
        assert(str.includes('data-action="replay"'),q.id);
        assert(str.includes('<svg')||str.includes('class="bars"'),q.id);
        if(q.type==='label'&&!locked)assert(str.includes('data-pick="'+q.answer+'"'));
      }
    }
  });
}
