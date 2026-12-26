const Diagrams=(()=>{
  const {icon,escape:esc}=View;
  function chart(v,s,locked){
    const max=Math.max(...v.values);
    const description=s.observation!=null?`${v.labels[s.observation]} · ${v.values[s.observation]} ${v.unit}`:'Select a bar to inspect it';
    return `<div class="plot"><span>${esc(v.unit)}</span><div class="bars">${v.values.map((value,i)=>`<button data-observe="${i}" class="bar ${v.focus.includes(i)&&(locked||s.hints>=2)?'focus':''}" aria-label="${v.labels[i]}, ${value} ${v.unit}" aria-pressed="${i===s.observation}" style="--h:${100*value/max}%;--seq:${i}"><i><b>${value}</b></i><span>${v.labels[i]}</span></button>`).join('')}</div>
      <div class="observation" aria-live="polite">${description}</div></div>`;
  }
  function glyph(v,row){
    const [name,a,b]=row, {c,l,t,p,g,n,cyan,green,white,gray,gold,pink,blue,navy,red,purple,ball}=Draw;
    const val=parseFloat(a);
    let body='';
    switch(v.key){
      case 'eclipse':{
        const x=a.startsWith('Moon')?23:40,y=b==='Shadow misses'?7:15;
        body=ball(5,15,5,gold)+l(10,15,49,15,gray,1)+ball(x===23?40:23,15,6,blue)+ball(a==='Right angle'?23:x,a==='Right angle'?3:y,3,white);
        break;
      }
      case 'robots':body=g(24,15,Draw.a(-9,0,10,0,cyan,3),'','rotate('+({'Right 90°':0,'Left 90°':180,'Half turn':90,'No turn':-90}[a])+')');break;
      case 'year':case 'stars':case 'escape':case 'transit':{
        const shade=v.key==='stars'?(val>9000?'#bcdcff':val>4000?gold:'#ff8c63'):blue;
        body=ball(24,15,11,shade);
        if(v.key==='transit')body+=c(24,14,11*Math.sqrt(val/100),navy);
        else if(v.key==='year')body+=Draw.e(24,15,21,5,'none',gold,1);
        break;
      }
      case 'ion':case 'periodic':{
        const ring=(count,r)=>c(24,15,r,'none',gray,1)+n(count,i=>c(24+r*Math.cos(i*2*Math.PI/count),15+r*Math.sin(i*2*Math.PI/count),1.7,cyan));
        body=v.key==='periodic'?ball(24,15,4,pink)+ring(+b,12):
          ball(24,15,2.8,pink)+ring(2,5)+ring(8,9)+(Number(b)>10?ring(b-10,13):'');
        break;
      }
      case 'friction':{
        const d=Number(b)*.45;
        body=l(1,23,47,23,gray,2)+`<g class="coast" style="--dx:${d}px;--period:${Number(b)/40}s">`+
          Draw.b(0,12,11,7,cyan,2)+Draw.b(3,9,5,4,blue,1)+c(2,20,2,gold)+c(9,20,2,gold)+'</g>';
        break;
      }
      case 'albedo':body=l(6,26,41,26,white)+Draw.a(8,2,21,23,gold,3)+Draw.a(21,23,35,23-22*val,cyan,2);break;
      case 'evidence':case 'sensor':body=l(5,15,43,15,gray)+l(22,4,22,26,green)+c(22+(val-20)*4,15,4,gold);break;
      case 'beak':body=ball(12,14,10,blue)+c(15,10,2,navy)+p(({Finch:'M20 10L34 16 20 21Z',Duck:'M19 12H44Q45 20 19 19Z',Hawk:'M19 10Q38 8 35 23L30 17 18 20Z',Heron:'M19 11L48 18 19 18Z',Hummingbird:'M20 14L48 13 20 16Z'})[name],gold,1,gold);break;
      case 'rock':{
        const base={Granite:'#ba9497',Pumice:'#d9bb91',Slate:'#617998',Sandstone:'#db9769',Obsidian:'#18213f'}[name];
        body=p('M4 20L9 8 23 3 39 10 44 24H10Z',gray,1,base);
        if(name==='Slate')body+=n(3,i=>l(10,12+i*5,38,10+i*5,navy,2));
        else if(name==='Obsidian')body+=p('M8 19l14 -12 -6 10 14 -8 -6 9',gray,2);
        else body+=n(name==='Sandstone'?22:10,i=>c(11+i*5%26,14+5*Math.sin(i*7),name==='Sandstone'?1:2.4,name==='Granite'&&i%2?white:navy));
        break;
      }
      case 'mineral':body=Draw.b(3,7,42,16,'#1b2950')+n(10,i=>Draw.b(4+i*4,10,3,10,i<val?gold:gray,1));break;
      case 'bulb':body=l(3,21,14,21,cyan)+l(14,21,32,a==='Open'?5:21,gold,3)+l(32,21,44,21,cyan)+c(32,21,3,gold);break;
      case 'diversity':body=n(val,i=>c(6+i*9,15,4,[green,pink,blue,gold,red][i]));break;
      case 'materials':body=l(25,3,25,27,blue,4)+l(3,15,a==='No'?22:45,15,gold,2,a==='Blurry'?'dash':'');break;
      case 'weather':{
        if(name==='Site B')body=n(4,i=>l(6+i%2*6,6+i*5,36+i%2*6,6+i*5,white,2));
        else if(name==='Site C')body=Draw.cloud(24,10,.53)+p('M25 13l-6 8h8l-5 7',gold,3);
        else body=(name==='Site A'?Draw.cloud(24,6,.4):l(3,25,46,25,green,3))+
          n(4,i=>name==='Site D'?c(8+i*10,20,3,cyan):g(9+i*10,18+i%2*4,p('M-3 0H3M-2 -3l4 6M-2 3l4 -6',white,1.4)));
        break;
      }
      case 'bond':{
        const linked=name==='Solid D',isIon=name==='Solid B';
        body=n(12,i=>{
          const x=8+i%4*10,y=6+Math.floor(i/4)*9;
          return (linked?p(`M${x} ${y}${i%4===3?'':'h10h-10'}${i>7?'':'v9'}`,cyan,1.3):'')+
            c(x+(name==='Solid C'?i%2*3:0),y,3.2,isIon&&(i+Math.floor(i/4))%2?pink:cyan);
        });
        if(name==='Solid E')body+=l(4,10,43,10,gray,1.4)+l(4,19,43,19,gray,1.4);
        break;
      }
      case 'mission':{
        body=name==='Eon'?Draw.sun(22,15,8):name==='Atlas'?ball(24,15,9,blue)+Draw.e(24,15,5,14,'none',gold,1.8):
          name==='Cinder'?ball(30,20,8,gray)+Draw.a(3,9,44,5,cyan,2):
          l(2,25,45,25,gold,2)+Draw.b(12,10,24,10,blue,2)+l(24,10,24,3,white,2)+
          (name==='Boreal'?c(15,21,4,gray)+c(33,21,4,gray):p('M8 25l8 -5h16l8 5',gray,3));
        break;
      }
      default:{
        const col=Number.isFinite(val)?1:2,vals=v.samples.map(r=>parseFloat(r[col]));
        body=vals.every(Number.isFinite)?Draw.b(2,9,44,12,'#384469')+Draw.b(2,9,44*parseFloat(row[col])/Math.max(...vals),12,cyan,5,'none',0,'grow'):
          n(3,i=>c(10+i*14,15,5,i%2?cyan:purple));
      }
    }
    return `<svg class="swatch" viewBox="0 0 48 30" aria-hidden="true">${body}</svg>`;
  }
  function field(v,s,locked){
    return `<div class="samples"><div class="sample-head"><b>Sample</b>${v.headers.map(h=>`<b>${esc(h)}</b>`).join('')}</div>${v.samples.map((row,i)=>`<button data-observe="${i}" class="sample-row ${locked&&v.focus===i?'correct-row':''}" aria-pressed="${s.observation===i}" style="--seq:${i}">
    <strong>${glyph(v,row)}${row[0]}</strong><span>${row[1]}</span><span>${row[2]}</span></button>`).join('')}</div>`;
  }
  function draw(q,s,locked=false){
    const v=q.visual;
    const body=v.kind==='plate'?Plates.draw(q,s,locked):v.kind==='experiment'?Experiments.visual(q,s,locked):v.kind==='chart'?chart(v,s,locked):field(v,s,locked);
    return `<div class="viz-head"><strong>${esc(q.title)}</strong><button class="replay" data-action="replay" aria-label="Replay animation">${icon('reload')}Replay</button></div><div class="scene-content ${s.hints>=2&&!locked?'guiding':''} ${locked?'explained':''}">${body}</div>`;
  }
  return {draw};
})();
