// Static artwork for the race picker. Draw only when selecting a world.
// The small previews are cropped from the banners and never enter the game loop.
const Tour=(()=>{
  const C=Campaign;
  const icon=(id,cls='')=>'<svg aria-hidden="true" class="'+cls+'"><use href="#'+id+'"/></svg>';
  const star=earned=>icon('star',earned?'lit':'');
  const pad=n=>String(n).padStart(2,'0');
  const colors=[
    ['#2278c3','#ffda98','#667f9a','#213552','#ffe79e'],
    ['#2877a3','#ffbc73','#ce6142','#7b382b','#ffe699'],
    ['#21849d','#ffdc99','#48867b','#123d43','#ffefbc'],
    ['#4268ae','#f3ccca','#7e9cc3','#354d84','#ffede2'],
    ['#150c43','#e94992','#61379a','#121743','#55e2ff']
  ];
  function landscape(canvas,id){
    const c=canvas.getContext('2d'),[sky,horizon,far,near,sun]=colors[id],rand=Road.rand;
    const small=canvas.width<500;
    if(small)c.setTransform(1,0,0,1,-393,-4);
    else c.setTransform(2,0,0,2,0,0);
    function rect(col,x,y,w,h){c.fillStyle=col;c.fillRect(x,y,w,h)}
    function poly(col,...points){
      c.fillStyle=col;c.beginPath();
      for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
      c.closePath();c.fill();
    }
    const bg=c.createLinearGradient(0,0,0,112);
    bg.addColorStop(0,sky);bg.addColorStop(1,horizon);rect(bg,0,0,640,160);
    if(id===4)for(let i=0;i<106;i++)rect('#c7e5ff',rand(i)*640,rand(i*1.5)*78,.9,.9);
    c.fillStyle=id===4?'#ff91a9':sun;c.beginPath();c.arc(462,53,24,0,Math.PI*2);c.fill();
    if(id===4)for(let i=0;i<6;i++)rect(bg,435,52+i*4,54,1+i*.27);
    for(let i=0;i<26;i++){
      const x=i*28,y=96-37*rand(i+23);
      poly(far,x-70,119,x,y,x+73,119);
    }
    if(id===0||id===4){
      for(let i=0;i<62;i++){
        const x=i*11,y=94-65*rand(i+id*33)*(Math.abs(x-462)<40?.34:1);
        rect(i%3?near:far,x,y,13,116-y);
        rect('#07112d66',x+9,y,4,116-y);
        if(i%4===0)rect(near,x+2,y-6,6,7);
        if(id===4){rect(i%2?sun:'#fa76bf',x,y,1,116-y);rect(sun,x,y,13,1)}
        for(let j=y+3;j<110;j+=4)if(rand(j+i)>.4)rect(id===4?sun:'#f4d3a0aa',x+2,j,5,1);
      }
      if(!id){
        for(const x of [369,550]){
          rect('#e48b64',x,19,6,99);rect('#f5bd89',x,19,2,99);
          for(let i=-3;i<=3;i++)poly('#ffc79e',x+2,21,x+i*26,101,x+i*26+1.6,101);
        }
        rect('#d58b69',250,100,390,3);
      }
    }else if(id===1){
      for(const [x,y,size] of [[375,21,62],[507,43,35],[567,14,78],[327,58,56]]){
        poly(near,x-35,118,x-4,y+42,x,y+4,x+size*.23,y,x+size,y+3,x+size+3,y+42,x+size+42,118);
        poly(far,x,y+4,x+size*.23,y,x+size*.63,y+2,x+size*.41,y+30,x+size*.37,y+52,x-30,116,x-4,y+42);
        rect('#f8a453',x,y+6,size*.8,2);
      }
      for(const x of [358,421,551,604]){
        const y=62+rand(x)*31;
        rect('#293d33',x,y,4,118-y);
        rect('#293d33',x-6,y+13,18,4);rect('#293d33',x-6,y+5,3,10);rect('#293d33',x+9,y+9,3,7);
      }
    }else{
      if(id===3)for(const [x,y] of [[388,8],[515,18],[598,4]]){
        poly(near,x-103,120,x,y,x+116,121);
        poly('#becde1',x-103,120,x,y,x-13,66);
        poly('#f9fbff',x-51,y+55,x,y,x+53,y+50,x+12,y+29,x+8,y+39,x-9,y+22,x-17,y+43);
      }
      for(let j=0;j<2;j++)for(let i=0;i<80;i++){
        const x=i*8,y=112-(16+rand(i+41*j)*73)*(Math.abs(x-456)<57?.48:1)*(id===3?.56:1);
        for(let k=0;k<3;k++){
          const b=y+(118-y)*(.53+.25*k),w=(b-y)*.28;
          poly(j?near:'#2a595d',x-w,b,x,y+k*8,x+w,b);
        }
      }
    }
    rect(id===3?'#d4e4ff':near,0,114,640,46);
    poly('#192231',459,112,498,112,700,160,37,160);
    poly(sun,459,112,460,112,139,160,100,160);
    poly(sun,496,112,497,112,664,160,648,160);
    poly('#ffffff99',476,117,480,117,471,122,463,122);
    poly('#ffffffa6',447,129,459,129,403,159,371,159);
    if(id===4)rect(sun,0,113,640,1);
  }
  const thumbs=[];
  function paint(){
    document.querySelectorAll('[data-landscape]').forEach(canvas=>{
      const id=Number(canvas.dataset.landscape);
      if(canvas.width>=500){landscape(canvas,id);return}
      if(!thumbs[id]){
        const image=document.createElement('canvas');
        image.width=140;image.height=140;landscape(image,id);thumbs[id]=image;
      }
      canvas.getContext('2d').drawImage(thumbs[id],0,0);
    });
  }
  function objectives(race,record,g){
    return race.goals.map((goal,i)=>{
      const passed=g?(!g.end||g.clear)&&goal.met(g)&&(i>0||g.place<=race.cutoff):record?.mask&(1<<i);
      const rank=i===0&&race.focus!=='place'?'<span class="race-cutoff">Finish in the top '+race.cutoff+'</span>':'';
      return '<div class="objective">'+star(passed)+'<span>'+rank+goal.label+'</span>'+
        (g?'<b>'+goal.value(g)+'</b>':i===0?'<small>Required</small>':'')+'</div>';
    }).join('');
  }
  function html(book,id){
    const r=C.races[id],w=C.worlds[r.world],record=book.records[id],all=C.totals(book);
    const worlds=C.worlds.map((world,i)=>{
      const n=C.totals(book,i).count,open=C.available(book,i*10);
      return '<button data-world="'+i+'" aria-pressed="'+(i===r.world)+'" aria-label="'+world.name+', '+n+' of 10 races cleared" style="--accent:'+world.color+'">'+
        '<canvas data-landscape="'+i+'" width="140" height="140" aria-hidden="true"></canvas>'+
        '<span><small>World '+pad(i+1)+'</small>'+world.name+'<span class="world-meter"><i style="width:'+n*10+'%"></i></span></span>'+
        '<b>'+world.short+'</b>'+(open?'<em>'+n+'/10</em>':icon('lock'))+'</button>';
    }).join('');
    const races=C.races.slice(r.world*10,r.world*10+10).map(race=>{
      const mask=book.records[race.id]?.mask,open=C.available(book,race.id);
      return '<button data-race="'+race.id+'" aria-label="Race '+race.number+', '+race.name+', '+
        (open?C.stars(mask)+' stars':'locked')+'" aria-pressed="'+(race.id===id)+'"><b>'+pad(race.number)+'</b>'+
        (open?'<span>'+[1,2,4].map(bit=>star(mask&bit)).join('')+'</span>':icon('lock'))+'</button>';
    }).join('');
    const info=record?'<div class="race-record">Best '+C.ordinal(record.place)+' · '+C.clock(record.time)+'</div>':'';
    return '<div class="tour-count">'+all.count+' / 50 races <span>'+star(true)+all.earned+' / 150</span></div>'+
      '<div class="tour" style="--accent:'+w.color+'"><div class="worlds">'+worlds+'</div><div class="round">'+
      '<div class="destination"><canvas width="1280" height="320" data-landscape="'+r.world+'" aria-hidden="true"></canvas><i></i>'+
      '<div><small>'+w.name+' &nbsp; / &nbsp; '+pad(r.number)+'</small><h3>'+r.name+'</h3>'+
      '<span>'+(r.length/Road.MILE).toFixed(2)+' mi &nbsp; · &nbsp; '+(r.rivals+1)+' racers</span></div></div>'+
      '<div class="rounds">'+races+'</div><div class="race-goals">'+objectives(r,record)+'</div>'+info+
      '</div></div>';
  }
  return {html,paint,objectives,star,icon,pad};
})();
