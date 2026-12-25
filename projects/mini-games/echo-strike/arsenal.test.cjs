// Run with node --test arena.test.cjs arsenal.test.cjs.
const test=require('node:test');
const assert=require('node:assert/strict');
const A=require('./arena.js'),S=require('./arsenal.js');
const account=overrides=>S.restore({...overrides});
function range(loadout){
  const g=A.create({seed:9,loadout});
  for(const b of g.actors.slice(1)){b.hp=0;b.died=500}
  return g;
}
function steps(g,n,input={}){
  for(let i=0;i<n;i++)A.advance(g,input,1/60);
}
function enemy(g,x,y=9.5){
  const a=g.actors[4];
  Object.assign(a,{x,y,think:999,hp:100,shield:0,died:0,target:null,destination:null});
  return a;
}

test('all three slots have ten distinct weapons, five pairs of tiers and one free starter each',()=>{
  assert.equal(S.catalog.length,30);
  assert.equal(new Set(S.catalog.map(i=>i.name)).size,30);
  for(let slot=0;slot<3;slot++){
    const items=S.catalog.filter(w=>w.slot===slot);
    assert.equal(items.length,10);
    assert.deepEqual(items.filter(w=>!w.cost).map(w=>w.id),[S.starters[slot]]);
    for(const rank of S.rarities)assert.equal(items.filter(w=>w.rarity===rank).length,2);
    for(let i=1;i<10;i++){
      const a=items[i-1],b=items[i];
      assert.ok(b.cost>a.cost&&b.damage>a.damage&&b.rpm>a.rpm);
      if(!slot)assert.ok(b.mag>a.mag&&b.reload<a.reload);
      if(slot===2)assert.ok(b.reach>a.reach);
    }
  }
  const highestGunHit=Math.max(...S.catalog.filter(i=>i.slot!==2).map(i=>i.head));
  assert.ok(S.catalog.filter(i=>i.slot===2).every(i=>i.damage>highestGunHit));
});
test('existing saves keep their prior XP and missions, with free weapons and valid loadouts',()=>{
  const p=account({xp:861,done:[2,3],owned:[30,1,1],loadout:[16,4,24],coins:-9});
  assert.equal(p.xp,861);assert.deepEqual(p.done,[2,3]);assert.deepEqual(p.loadout,[0,10,20]);
  assert.deepEqual(p.owned,[0,10,20,1]);assert.equal(p.coins,0);
  assert.equal(S.equip(p,29),false);assert.equal(S.equip(p,1),true);
});
test('five kills cannot buy any upgrade and bots do not earn coins for the player',()=>{
  const p=account();
  for(let i=0;i<5;i++)S.award(p,{type:'elimination',slot:2,by:0});
  S.award(p,{type:'elimination',by:3});S.award(p,{type:'capture',by:1});
  assert.equal(p.coins,25);assert.deepEqual(S.ready(p),[]);
  for(const item of S.catalog)assert.equal(S.buy(p,item.id),false);
  assert.equal(p.coins,25);assert.deepEqual(p.owned,S.starters);
});
test('only the weapon that lands the killing blow earns its primary rarity multiplier',()=>{
  for(const w of S.catalog){
    const loadout=[9,19,29];loadout[w.slot]=w.id;
    const g=range(loadout),p=account({owned:loadout,loadout});
    const target=enemy(g,3.2);
    steps(g,1,{fire:true}); // First hit with the primary, including when switching away.
    assert.ok(target.hp>0);
    steps(g,16,{slot:w.slot});
    steps(g,90,{fire:true});
    const event=g.events.find(e=>e.type==='elimination');
    assert.equal(event.weaponId,w.id);
    const expected=w.slot===0?[5,5,10,10,15,15,25,25,50,50][w.id]:5;
    assert.equal(S.award(p,event),expected,w.name);
    assert.equal(p.coins,expected);
    assert.equal(p.quest.kills,1);
  }
});
test('a Mythic primary does not multiply other payouts or quest progress',()=>{
  const p=account({owned:[9],loadout:[9,10,20],quest:{kills:19}});
  assert.equal(S.award(p,{type:'elimination',by:0,slot:0,head:true}),50);
  assert.equal(p.quest.heads,1);assert.equal(p.quest.kills,20);
  assert.equal(S.claim(p,'kills'),75);
  assert.equal(S.award(p,{type:'capture',by:0}),20);
  assert.equal(S.victory(p,1,A.missions[3]),100);
  assert.equal(p.coins,245);
});
test('every mission pays its own tier on both the first clear and replay',()=>{
  const amounts=[50,100,100,100,300,500];
  A.missions.forEach((mission,i)=>{
    const p=account();
    for(let clear=1;clear<=2;clear++){
      const g=A.create({mission:i,tier:(mission.tier+1)%4});
      assert.equal(S.victory(p,g.mode,g.task),amounts[i],mission.name);
      assert.equal(p.coins,clear*amounts[i]);
      assert.equal(p.quest.missions,clear);assert.equal(p.quest.wins,clear);
      assert.equal(p.quest.solo,0);
    }
  });
});
test('quick match wins pay 45 coins at every difficulty',()=>{
  const p=account();
  for(let tier=0;tier<4;tier++){
    const g=A.create({mode:2,tier});
    assert.equal(S.victory(p,g.mode,g.task),45);
  }
  assert.equal(p.coins,180);assert.equal(p.quest.missions,0);
});
test('buying charges once, equips the correct slot, and survives save and restore',()=>{
  for(const w of S.catalog.filter(w=>w.cost)){
    const p=account({coins:w.cost});
    assert.equal(S.buy(p,w.id),true);assert.equal(p.coins,0);
    assert.equal(p.loadout[w.slot],w.id);p.coins=w.cost;
    assert.equal(S.buy(p,w.id),false);assert.equal(p.coins,w.cost);
    const copy=S.restore(JSON.parse(JSON.stringify(p)));
    assert.ok(S.equip(copy,S.starters[w.slot]));assert.ok(S.equip(copy,w.id));
    assert.deepEqual(copy.loadout,p.loadout);
  }
});
test('each of the thirty items uses its catalog damage and firing or swing cadence in the simulation',()=>{
  for(const w of S.catalog){
    const loadout=S.starters.slice();loadout[w.slot]=w.id;
    const g=range(loadout),p=g.player;
    steps(g,16,{slot:w.slot});
    assert.equal(p.item,w);
    const b=enemy(g,3.2);
    steps(g,1,{fire:true});assert.equal(b.hp,Math.max(0,100-w.damage),w.name);
    steps(g,59,{fire:true});
    assert.ok(Math.abs(p.shots-w.rpm/60)<=1,w.name);
    assert.equal(p.ammo,w.slot===0?w.mag-p.shots:S.catalog[0].mag);
  }
});
test('secondary fires indefinitely, even after the primary runs out of all four magazines',()=>{
  const g=range(),p=g.player;
  steps(g,1400,{fire:true});assert.equal(p.ammo,0);assert.equal(p.reserve,0);
  assert.equal(p.shots,4*A.MAG);
  steps(g,16,{slot:1});const start=p.shots;
  steps(g,1900,{fire:true,reload:true});
  assert.ok(p.shots-start>120);assert.equal(p.reload,0);assert.equal(p.ammo,0);
  steps(g,16,{slot:0});const final=p.shots;steps(g,60,{fire:true});assert.equal(p.shots,final);
  Object.assign(p,g.kits[0]);steps(g,100);assert.equal(p.ammo,A.MAG);assert.equal(p.reserve,0);
});
test('swapping interrupts reload without refilling the primary or resetting attack cooldown',()=>{
  const g=range([3,14,25]),p=g.player;
  steps(g,1,{fire:true});const ammo=p.ammo,reserve=p.reserve;
  steps(g,10,{reload:true});assert.ok(p.reload>0);
  steps(g,100,{slot:1});assert.equal(p.reload,0);assert.equal(p.ammo,ammo);
  steps(g,12,{slot:2});steps(g,1,{fire:true});const shots=p.shots;
  steps(g,12,{slot:1,fire:true});assert.equal(p.shots,shots);
  steps(g,30,{slot:0});assert.equal(p.ammo,ammo);assert.equal(p.reserve,reserve);
  steps(g,100,{reload:true});assert.equal(p.ammo,p.item.mag);assert.equal(p.reserve,reserve-1);
});
test('a blade cannot hit through cover, out of range, behind the player, or through a shield',()=>{
  const g=range([0,10,29]),p=g.player;steps(g,20,{slot:2});
  const b=enemy(g,4);steps(g,1,{fire:true});assert.equal(b.hp,100);
  b.x=2;steps(g,30,{fire:true});assert.equal(b.hp,100);
  b.x=3;b.shield=2;steps(g,30,{fire:true});assert.equal(b.hp,100);
  // Slice diagonally across the corner of the orange container at (4,7).
  Object.assign(p,{x:3.76,y:7.74,yaw:Math.PI/4});
  Object.assign(b,{x:4.49,y:8.2,shield:0});assert.equal(A.clear(g,p,b),false);
  steps(g,30,{fire:true});assert.equal(b.hp,100);
  p.y=8.26;p.yaw=0;steps(g,30,{fire:true});assert.equal(b.hp,0);
  const event=g.events.find(e=>e.type==='elimination');assert.equal(event.slot,2);
  const profile=account();assert.equal(S.award(profile,event),5);assert.equal(profile.quest.blade,1);
});
test('respawn restores the purchased primary, correct ammo and reserve',()=>{
  const g=range([8,17,26]),p=g.player;
  steps(g,15,{slot:1});p.hp=0;p.died=.05;steps(g,5);
  assert.equal(p.slot,0);assert.equal(p.item.id,8);
  assert.equal(p.ammo,60);assert.equal(p.reserve,180);assert.ok(p.shield>0);
});
test('quest overflow is retained across saves and already claimed rewards cannot be paid twice',()=>{
  const p=account();
  for(let i=0;i<43;i++)S.award(p,{type:'elimination',slot:1,by:0,head:true});
  assert.equal(p.coins,215);assert.equal(S.claim(p,'kills'),75);assert.equal(p.quest.kills,23);
  const copy=account(JSON.parse(JSON.stringify(p)));
  assert.equal(S.claim(copy,'kills'),75);assert.equal(S.claim(copy,'kills'),0);
  assert.equal(copy.quest.kills,3);assert.equal(copy.claims,2);assert.equal(copy.coins,365);
  assert.equal(copy.quest.heads,43);assert.equal(copy.quest.sidearm,43);
});
test('all eight quest types can be completed through their intended events',()=>{
  const p=account();
  for(let i=0;i<12;i++)S.award(p,{type:'elimination',slot:1,by:0,head:true});
  for(let i=0;i<8;i++)S.award(p,{type:'elimination',slot:2,by:0});
  for(let i=0;i<3;i++)S.award(p,{type:'capture',by:0});
  for(let i=0;i<4;i++)S.victory(p,2,A.missions[2]);
  assert.equal(p.quest.solo,0);assert.equal(p.coins,560);
  S.victory(p,2);S.victory(p,2);
  assert.equal(S.ready(p).length,8);assert.equal(p.coins,650);
  for(const q of S.quests)assert.equal(S.claim(p,q.id),q.reward);
  assert.deepEqual(S.ready(p),[]);
});
