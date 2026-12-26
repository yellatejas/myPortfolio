// The catalog is shared by combat, the armory preview and saved loadouts.
// IDs 0–9 are primaries, 10–19 sidearms and 20–29 blades. Never reorder IDs.
const Arsenal=(()=>{
  const slots=['Primary','Secondary','Melee'];
  const rarities=['Common','Uncommon','Epic','Legendary','Mythic'];
  const primaryMultipliers=[1,2,3,5,10];
  const colors=['#d6e4ee','#89ec85','#c590ff','#ffc455','#ff635d'];
  const starters=[0,10,20];
  const catalog=[];
  function add(slot,name,type,cost,damage,rpm,mag=0,reload=0,spread=0,zoom=1,reach=0){
    const id=catalog.length,index=id%10,tier=Math.floor(index/2);
    const coinMultiplier=slot===0?primaryMultipliers[tier]:1;
    catalog.push({id,index,slot,name,type,cost,damage,rpm,interval:60/rpm,mag,reload,spread,zoom,reach,coinMultiplier,
      tier,rarity:rarities[tier],color:colors[tier],head:slot===2?0:Math.min(damage*2+1,76)});
  }
  // Damage per hit, rounds per minute, magazine, reload seconds, spread and optic magnification.
  add(0,'VX-28','Carbine',0,27,514,28,1.38,.006,1.48);
  add(0,'Jackal','Assault rifle',550,28,545,30,1.33,.0058,1.56);
  add(0,'Mantis','Submachine gun',950,29,590,32,1.29,.0056,1.32);
  add(0,'Basilisk','Assault rifle',1350,30,620,34,1.24,.0052,1.65);
  add(0,'Pulse','Bullpup',2000,31,650,36,1.19,.0048,1.46);
  add(0,'Specter','Precision rifle',2750,33,675,40,1.15,.0043,2.05);
  add(0,'Atlas-50','Drum-fed rifle',3900,34,710,50,1.10,.004,1.5);
  add(0,'Daybreak','Marksman rifle',5200,36,740,54,1.06,.0036,2.32);
  add(0,'Hellion','Arc rifle',7200,38,780,60,1,.0032,1.68);
  add(0,'Supernova','Plasma rifle',9500,41,825,66,.92,.0028,1.92);

  // Sidearms have unlimited shots with no magazine or reload.
  add(1,'Pioneer','Service pistol',0,18,240,0,0,.012,1.25);
  add(1,'Sparrow','Compact pistol',450,19,265,0,0,.011,1.28);
  add(1,'Switch','Machine pistol',800,20,295,0,0,.010,1.24);
  add(1,'Oxide','Heavy pistol',1150,22,315,0,0,.0094,1.35);
  add(1,'Ion','Arc pistol',1650,24,335,0,0,.0086,1.36);
  add(1,'Vesper','Auto pistol',2250,25,365,0,0,.0078,1.32);
  add(1,'High Noon','Revolver',3150,27,385,0,0,.007,1.6);
  add(1,'Solstice','Machine pistol',4300,29,420,0,0,.0062,1.45);
  add(1,'Twin Fang','Dual-port pistol',5900,31,455,0,0,.0053,1.52);
  add(1,'Rift','Plasma pistol',7800,34,500,0,0,.0044,1.65);

  // Melee attacks trade range for damage. Reach is measured in world tiles.
  function blade(name,type,cost,damage,rate,reach){add(2,name,type,cost,damage,rate,0,0,0,1,reach)}
  blade('Scout','Field knife',0,80,110,.81);
  blade('Talon','Tanto',500,84,115,.85);
  blade('Sidewinder','Hook knife',850,88,120,.89);
  blade('Razorback','Machete',1250,92,125,.94);
  blade('Amethyst','Energy dagger',1850,96,130,.99);
  blade('Void Edge','Shortsword',2500,100,135,1.04);
  blade('Dawnfang','Saber',3450,105,140,1.09);
  blade('Sovereign','Broadsword',4600,110,145,1.15);
  blade('Eclipse','Katana',6400,115,150,1.22);
  blade('Bloodstar','Greatsword',8500,125,155,1.30);

  // Mission payouts follow the difficulty order in Arena.difficulty.
  const rewards={kill:5,win:45,flag:20,mission:[50,100,300,500]};
  const killCoins=weapon=>rewards.kill*(weapon?.coinMultiplier??1);
  const quests=[
    {id:'kills',name:'On the hunt',goal:'Eliminate 20 opponents',target:20,reward:75,icon:'target'},
    {id:'wins',name:'Winning form',goal:'Win 4 matches or missions',target:4,reward:110,icon:'badge'},
    {id:'sidearm',name:'Backup plan',goal:'Get 12 secondary eliminations',target:12,reward:80,icon:'pistol'},
    {id:'blade',name:'Close quarters',goal:'Get 8 melee eliminations',target:8,reward:100,icon:'knife'},
    {id:'heads',name:'Dead center',goal:'Get 12 headshot eliminations',target:12,reward:90,icon:'target'},
    {id:'flags',name:'Flag thief',goal:'Personally capture 3 flags',target:3,reward:100,icon:'flag'},
    {id:'missions',name:'On assignment',goal:'Complete 4 missions',target:4,reward:85,icon:'bolt'},
    {id:'solo',name:'Lone wolf',goal:'Win 2 Free for All matches',target:2,reward:95,icon:'skull'}
  ];
  const natural=n=>Number.isSafeInteger(n)&&n>0?n:0;
  function restore(p){
    p.coins=natural(p.coins);
    const owned=Array.isArray(p.owned)?p.owned.slice(0,catalog.length).filter(id=>Number.isInteger(id)&&catalog[id]):[];
    p.owned=[...new Set([...starters,...owned])];
    p.loadout=starters.map((fallback,slot)=>{
      const id=p.loadout?.[slot];
      return p.owned.includes(id)&&catalog[id].slot===slot?id:fallback;
    });
    p.quest=Object.fromEntries(quests.map(q=>[q.id,natural(p.quest?.[q.id])]));
    p.claims=natural(p.claims);
    return p;
  }
  function restoreProfile(raw,arena){
    const s=raw??{};
    const index=(n,items,fallback=0)=>Number.isInteger(n)&&n>=0&&n<items.length?n:fallback;
    const p={
      sound:s.sound!==false,hints:s.hints!==false,reduce:s.reduce===true,invert:s.invert===true,
      tier:index(s.tier,arena.difficulty,1),map:index(s.map,arena.maps),mode:index(s.mode,arena.modes),
      sensitivity:Number.isFinite(s.sensitivity)&&s.sensitivity>=.3&&s.sensitivity<=2.4?s.sensitivity:1,
      done:Array.isArray(s.done)?[...new Set(s.done.slice(0,arena.missions.length)
        .filter(id=>index(id,arena.missions,-1)!==-1))]:[],
      coins:s.coins,owned:s.owned,loadout:s.loadout,quest:s.quest,claims:s.claims
    };
    for(const k of ['xp','played','wins','kills','deaths','best','flags','headshots'])p[k]=natural(s[k]);
    return restore(p);
  }
  function equip(p,id){
    if(!p.owned.includes(id)||!catalog[id])return false;
    p.loadout[catalog[id].slot]=id;return true;
  }
  function buy(p,id){
    const item=catalog[id];
    if(!item||!Number.isInteger(id)||p.owned.includes(id)||p.coins<item.cost)return false;
    p.coins-=item.cost;p.owned.push(id);return equip(p,id);
  }
  function credit(p,amount,...keys){
    p.coins+=amount;
    for(const k of keys)if(k)p.quest[k]++;
    return amount;
  }
  function award(p,e){
    if(e.type==='elimination'&&e.by===0){
      const primary=e.slot===0?catalog[e.weaponId??p.loadout[0]]:null;
      return credit(p,killCoins(primary),'kills',e.head&&'heads',e.slot===1?'sidearm':e.slot===2?'blade':null);
    }
    if(e.type==='capture'&&e.by===0)return credit(p,rewards.flag,'flags');
    return 0;
  }
  function victory(p,mode,mission){
    const coins=mission?rewards.mission[mission.tier]:rewards.win;
    return credit(p,coins,'wins',mission?'missions':mode===2?'solo':null);
  }
  function ready(p){return quests.filter(q=>p.quest[q.id]>=q.target)}
  function claim(p,id){
    const q=quests.find(q=>q.id===id);
    if(!q||p.quest[id]<q.target)return 0;
    // Bank overflow so extra progress survives a late visit to the quest board.
    p.quest[id]-=q.target;p.coins+=q.reward;p.claims++;return q.reward;
  }
  return {slots,rarities,colors,starters,catalog,quests,rewards,killCoins,restore,restoreProfile,equip,buy,award,victory,ready,claim};
})();
if(typeof module!=='undefined')module.exports=Arsenal;
