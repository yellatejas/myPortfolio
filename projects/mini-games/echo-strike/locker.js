// Menu UI for the three loadout slots, purchases and repeatable quests.
function createLocker(profile,save,dialog,icon){
  const $=id=>document.getElementById(id);
  const {catalog,quests,slots,rewards,killCoins}=Arsenal;
  const slotIcons=['rifle','pistol','knife'];
  const amount=n=>n.toLocaleString('en-US');
  const coins=n=>'<span class="coins">'+icon('coin')+amount(n)+'</span>';
  const paint=w=>'style="--rarity:'+w.color+'"';
  // Each sprite sheet has two columns and one row per rarity.
  function art(w){
    return '<i aria-hidden="true" class="gear-art sheet-'+w.slot+'" style="background-position:'+(w.index%2*100)+'% '+w.tier*25+'%"></i>';
  }
  let slot=0,selected=profile.loadout[0],toastId;
  function toast(note){
    const el=$('toast');el.textContent=note;el.hidden=false;clearTimeout(toastId);
    toastId=setTimeout(()=>{el.hidden=true},2100);
  }
  function update(){
    const ready=Arsenal.ready(profile).length;
    $('balance').textContent=amount(profile.coins);
    $('wallet').setAttribute('aria-label',amount(profile.coins)+' coins. View quests');
    $('questDot').hidden=!ready;
    $('equipped').textContent=profile.loadout.map(id=>catalog[id].name).join('   /   ');
    if(!$('armory').hidden)armory();
    if(!$('quests').hidden)questBoard();
  }
  function stat(label,value,max,unit='',factor=1){
    const width=Math.round(100*value/max);
    const display=Number((value*factor).toFixed(2));
    return '<div class="weapon-stat"><small>'+label+'</small><i><em style="width:'+width+'%"></em></i><b>'+display+unit+'</b></div>';
  }
  function details(w){
    const equipped=profile.loadout[slot]===w.id,owned=profile.owned.includes(w.id);
    let attrs=stat('Damage',w.damage,slot===2?125:45);
    if(slot===2){
      attrs+=stat('Swings / min',w.rpm,160)+stat('Reach',w.reach,1.3,' m',2.6);
    }else{
      attrs+=stat('Rounds / min',w.rpm,slot===1?500:850)+stat('Headshot',w.head,80);
      if(!slot)attrs+=stat('Magazine',w.mag,66);
      else attrs+=stat('Zoom',w.zoom,1.65,'×');
    }
    const info=slot===0?w.mag*3+' reserve rounds &nbsp; · &nbsp; '+w.reload.toFixed(2)+'s reload &nbsp; · &nbsp; '+w.zoom+'× zoom':
      slot===1?'Infinite ammo &nbsp; · &nbsp; No reload &nbsp; · &nbsp; 8% faster movement':'Close range &nbsp; · &nbsp; 17% faster movement &nbsp; · &nbsp; No ammo';
    let action='';
    if(equipped)action='<button class="item-action equipped" disabled>'+icon('check')+' Equipped</button>';
    else if(owned)action='<button class="item-action primary" data-equip="'+w.id+'">Equip '+slots[slot]+'</button>';
    else if(profile.coins>=w.cost)action='<button class="item-action primary" data-buy="'+w.id+'">Buy &amp; equip '+coins(w.cost)+'</button>';
    else action='<div class="locked-price">'+icon('lock')+coins(w.cost)+'<span>'+amount(w.cost-profile.coins)+' more needed</span><button data-tab="quests">Earn coins '+icon('right')+'</button></div>';
    const bonus=slot===0?' · '+w.coinMultiplier+'× coins':'';
    const payout=slot===0?'<div class="kill-rate">'+coins(killCoins(w))+' per kill</div>':'';
    return '<div class="detail" '+paint(w)+'>'+
      '<div class="detail-title"><div><small class="tier">'+w.rarity+bonus+'</small><h3>'+w.name+'</h3></div><div class="weapon-type">'+w.type+payout+'</div></div>'+
      '<div class="showcase">'+art(w)+'</div><div class="attributes">'+attrs+'</div><p class="gear-info">'+info+'</p>'+action+'</div>';
  }
  function armory(){
    $('ownedTotal').textContent=profile.owned.length+' / 30 owned';
    $('slots').innerHTML=slots.map((label,i)=>'<button data-slot="'+i+'" aria-pressed="'+(slot===i)+'">'+icon(slotIcons[i])+'<span>'+label+'<b>'+catalog[profile.loadout[i]].name+'</b></span></button>').join('');
    $('shelf').innerHTML=catalog.filter(w=>w.slot===slot).map(w=>{
      const equipped=profile.loadout[slot]===w.id,owned=profile.owned.includes(w.id);
      const status=equipped?'<span class="marked">'+icon('check')+' Equipped</span>':owned?'<span>Owned</span>':coins(w.cost);
      return '<button class="item" '+paint(w)+' data-inspect="'+w.id+'" aria-pressed="'+(selected===w.id)+'">'+
        art(w)+'<span class="item-copy"><small class="tier">'+w.rarity+'</small><strong>'+w.name+'</strong>'+status+'</span></button>';
    }).join('');
    $('preview').innerHTML='<button class="back-gear" data-action="collection">'+icon('back')+' All '+slots[slot].toLowerCase()+' weapons</button>'+details(catalog[selected]);
  }
  function questBoard(){
    const primary=catalog[profile.loadout[0]];
    const rates=[['Primary kill ('+primary.coinMultiplier+'×)',killCoins(primary)],['Other kills',rewards.kill],
      ['Quick match win',rewards.win],['Flag capture',rewards.flag],
      ['Mission clear',rewards.mission[0]+'–'+rewards.mission[rewards.mission.length-1]]];
    $('earnRates').innerHTML=rates.map(([name,n])=>'<div>'+coins(n)+'<span>'+name+'</span></div>').join('');
    $('questList').innerHTML=quests.map(q=>{
      const progress=profile.quest[q.id],ready=progress>=q.target;
      const count=Math.floor(progress/q.target);
      const reward=ready?'<button data-claim="'+q.id+'" aria-label="Claim '+q.name+' reward">Claim '+coins(q.reward)+'</button>':coins(q.reward);
      return '<article class="quest '+(ready?'ready':'')+'">'+
        '<div class="quest-icon">'+icon(q.icon)+'</div><div class="objective"><h3>'+q.name+'</h3><p>'+q.goal+'</p>'+
        '<div><div class="meter"><i style="width:'+Math.min(100,progress*100/q.target)+'%"></i></div><small>'+
        (count>1?count+' ready':Math.min(progress,q.target)+' / '+q.target)+'</small></div></div>'+reward+'</article>';
    }).join('');
  }
  function open(tab){
    $('toast').hidden=true;
    if(tab==='armory'){
      selected=profile.loadout[slot];$('armory').classList.remove('inspecting');armory();
    }
    if(tab==='quests')questBoard();
  }
  function changed(msg){
    save();update();toast(msg);
  }
  function handle(d){
    if(d.slot!==undefined){
      slot=Number(d.slot);selected=profile.loadout[slot];open('armory');
    }else if(d.inspect!==undefined){
      selected=Number(d.inspect);$('armory').classList.add('inspecting');armory();
      if(getComputedStyle($('shelf')).display==='none')$('armory').scrollTop=0;
    }else if(d.action==='collection'){
      $('armory').classList.remove('inspecting');
    }else if(d.equip!==undefined){
      const id=Number(d.equip);
      if(Arsenal.equip(profile,id))changed(catalog[id].name+' equipped');
    }else if(d.buy!==undefined){
      const w=catalog[Number(d.buy)];
      dialog('buy',w.rarity+' / '+slots[w.slot],'Buy '+w.name+'?',
        '<div class="confirm-art" '+paint(w)+'>'+art(w)+'</div><div class="row">Price '+coins(w.cost)+'</div>'+
        '<div class="row">Remaining balance '+coins(profile.coins-w.cost)+'</div><p>This equips '+w.name+' in your '+slots[w.slot].toLowerCase()+' slot. You can switch back anytime.</p>',
        [['purchase','Buy & equip'],['close','Cancel']]);
    }else if(d.action==='purchase'){
      $('panel').close();
      if(Arsenal.buy(profile,selected))changed(catalog[selected].name+' unlocked and equipped');
    }else if(d.claim){
      const n=Arsenal.claim(profile,d.claim);
      if(n)changed('Quest complete  ·  +'+n+' coins');
    }
  }
  function belt(g){
    $('belt').innerHTML=g.loadout.map(w=>'<button data-switch="'+w.slot+'" '+paint(w)+' aria-label="'+slots[w.slot]+', '+w.name+'"><span>'+(w.slot+1)+'</span>'+art(w)+'</button>').join('');
  }
  return {update,open,handle,belt};
}
