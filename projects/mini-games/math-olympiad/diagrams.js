const Diagrams=(()=>{
  const seq=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
  const canvas=(w,h,name,body,css='')=>`<svg class="sketch ${css}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${View.escape(name)}">${body}</svg>`;
  const box=(x,y,w,h,cls='base',r=3)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" class="${cls}"/>`;
  const txt=(x,y,s,cls='')=>`<text x="${x}" y="${y}" class="${cls}">${s}</text>`;
  const dot=(x,y,r,c='spot')=>`<circle cx="${x}" cy="${y}" r="${r}" class="${c}"/>`;
  const path=(d,c='stroke')=>`<path class="${c}" d="${d}"/>`;
  function pin(x,y,value,name,current,locked,label='',extra=''){
    const active=String(value)===current;
    const attrs=locked?'aria-hidden="true"':`data-pick="${value}" aria-label="${name}" aria-pressed="${active}"`;
    const tag=locked?'span':'button';
    return `<${tag} class="pin ${extra} ${active?'on':''}" style="left:${x}%;top:${y}%" ${attrs}>${label}</${tag}>`;
  }
  function grid(v,value,locked,cells){
    const {rows,cols}=v;
    const active=locked?new Set(Array.from({length:Number(value)||0},(_,i)=>i)):cells;
    if(cells){
      return `<div class="tile-board" style="--cols:${cols}" role="group" aria-label="${rows} by ${cols} tile grid">${seq(rows*cols,i=>{
        const attrs=locked?'':`data-cell="${i}" aria-label="Row ${1+Math.floor(i/cols)}, column ${i%cols+1}" aria-pressed="${active.has(i)}"`;
        const tag=locked?'span':'button';
        return `<${tag} class="tile ${active.has(i)?'on':''}" ${attrs}></${tag}>`;
      })}</div>`;
    }
    const d=Math.min(39,170/rows),w=cols*d,h=rows*d;
    return canvas(w+10,h+10,`Grid with ${cols} columns and ${rows} rows`,
      seq(cols*rows,i=>box(5+i%cols*d,5+Math.floor(i/cols)*d,d,d,(v.target&&i===(rows-1)*cols)||locked&&i<Number(value)?'lit':'base',0))+
      (v.blocked?dot(5+v.blocked[0]*d,5+(rows-v.blocked[1])*d,5,'warning')+dot(5,h+5,4)+dot(w+5,5,4):''));
  }
  function axis(v,selected,locked,graphic){
    const n=1+(v.end-v.start)/v.step,w=50*(n-1)+52;
    const diagram=canvas(w,78,`Number line from ${v.start} to ${v.end} in steps of ${v.step}`,
      path(`M8 30H${w-8}M14 24l-6 6 6 6M${w-14} 24l6 6-6 6`,'stroke')+
      seq(n,i=>{
        const a=v.start+i*v.step;
        return path(`M${26+i*50} 23v14`)+txt(26+i*50,59,a)+
          (a===v.mark?dot(26+i*50,30,6,'gold-fill'):'');
      }));
    return `<div class="pin-area axis" style="width:min(100%, ${w}px)">${diagram}${graphic?seq(n,i=>{
      const a=v.start+i*v.step;
      return pin(100*(26+i*50)/w,100*30/78,a,'Mark '+a,selected,locked,'',a===v.mark?'given':'');
    }):''}</div>`;
  }
  function clock(v,selected,locked){
    const xy=(a,r)=>[140+Math.sin(a*Math.PI/6)*r,140-Math.cos(a*Math.PI/6)*r];
    let content=dot(140,140,134,'base')+seq(60,i=>{
      const [a,b]=xy(i/5,86),[x,y]=xy(i/5,i%5?82:77);
      return path(`M${a} ${b}L${x} ${y}`,i%5?'minor':'stroke');
    });
    content+=path(`M140 140L${xy(v.hour,62).join(' ')}`,'hand old');
    if(locked&&v.turns){
      content+=path(`M${xy(v.hour,75).join(' ')}A75 75 0 ${v.turns>6?1:0} 1 ${xy(v.hour+v.turns,75).join(' ')}`,'trace');
    }
    if(selected)content+=path(`M140 140L${xy(Number(selected),70).join(' ')}`,'hand');
    content+=dot(140,140,6);
    return `<div class="pin-area clock">${canvas(280,280,`Clock pointer starts at ${v.hour}`,content)}${seq(12,i=>{
      const [x,y]=xy(i+1,107);
      return pin(x/2.8,y/2.8,i+1,'Hour '+(i+1),selected,locked,i+1,v.hour===i+1?'given':'');
    })}</div>`;
  }
  function plane(v,selected,locked) {
    const n=v.size,s=42,w=n*s+62,px=x=>38+x*s,py=y=>26+(n-y)*s;
    const toPoint=([x,y])=>px(x)+' '+py(y);
    let body=seq(n+1,i=>path(`M${px(i)} 26V${py(0)}M38 ${py(i)}H${px(n)}`,i?'minor':'stroke')+txt(px(i),w-12,i)+txt(13,py(i)+1,i));
    if(v.mirror)body+=path(`M${px(v.mirror)} 15V${py(0)+9}`,'dash');
    if(v.diagonal)body+=path(`M38 ${py(0)}L${px(n)} 26`,'dash');
    if(v.connect)body+=path('M'+v.points.map(toPoint).join('L')+(v.points.length>2?'Z':''),'shape');
    if(v.pivot)body+=txt(px(3),py(3),'★','pivot');
    if(locked&&v.points.length===1&&selected){
      const target=selected.match(/\d+/g).map(Number);
      const [x,y]=v.points[0];
      let route='M'+toPoint([x,y]);
      if(v.rotation){
        const radius=Math.hypot(x-3,y-3)*s;
        const end=v.mirror?[2*v.mirror-target[0],target[1]]:target;
        route+=`A${radius} ${radius} 0 0 ${v.rotation>0?1:0} ${toPoint(end)}`;
        if(v.mirror)route+='L'+toPoint(target);
      }else if(v.diagonal)route+='L'+toPoint([y,x])+'L'+toPoint(target);
      else route+='L'+toPoint(target);
      body+=path(route,'trace');
    }
    body+=v.points.map(([x,y],i)=>dot(px(x),py(y),7,'gold-fill')+txt(px(x)+11,py(y)-12,'ABC'[i],'gold-text')).join('');
    return `<div class="pin-area plane">${canvas(w,w,'Coordinate grid with horizontal x and vertical y axes',body)}${seq((n+1)**2,i=>{
      const x=i%(n+1),y=n-Math.floor(i/(n+1)),p=`(${x}, ${y})`;
      return pin(px(x)*100/w,py(y)*100/w,p,p,selected,locked,'',v.points.some(([a,b])=>x===a&&y===b)||v.pivot&&x===3&&y===3?'given':'');
    })}</div>`;
  }
  function rectangle(v){
    const d=Math.min(184/v.width,v.height==='?'?Infinity:155/v.height),h=v.height==='?'?102:d*v.height,w=d*v.width,c=(v.cut||0)*d,k=(v.inset||0)*d;
    return canvas(258,h+56,'Rectangle with dimensions '+v.width+' by '+v.height,
      `<g transform="translate(25,12)">${path(`M0 0H${w-c}V${c}H${w}V${h}H0Z`,'shape')}${
        c?path(`M${w-c} 0h${c}v${c}`,'dash'):''}${k?box(k,k,w-2*k,h-2*k,'inner',1):''}${
        txt(w/2,h+22,v.width)}${txt(w+24,h/2,v.height)}</g>`);
  }
  function geometry(v){
    let body='';
    if(v.kind==='triangle'){
      const m=v.angle*Math.PI/360,b=128*Math.tan(m);
      body=path(`M126 14L${126-b} 142H${126+b}Z`,'shape')+txt(126,105,v.angle+'°')+txt(115,68,'','gold-text');
    }
    if(v.kind==='right')body=path('M38 18V138H198Z','shape')+path('M38 124h14v14','stroke')+txt(20,78,v.a)+txt(116,154,v.b)+dot(78,98,40,'gold-ring');
    if(v.kind==='circle')body=dot(126,83,74,'base')+path('M52 83L126 9 200 83 126 157Z','shape')+path('M52 83H200','dash')+txt(126,66,v.diameter);
    if(v.kind==='tangent')body=dot(80,93,63,'base')+path('M80 93L117.8 42.6 185 93Z','shape')+txt(77,57,v.radius)+txt(113,112,v.distance)+txt(165,54,'?')+dot(80,93,4);
    return canvas(252,170,v.kind+' diagram',body);
  }
  function track(v){
    const a=12,b=v.opposite?348:340-328*v.b/v.a;
    const end=v.opposite?12+336*v.a/(v.a+v.b):340;
    const car=(x,y,cls,rate)=>`<g style="--move:${end-x}px" class="runner"><g transform="translate(${x},${y})">${dot(0,0,9,cls)}</g></g>${txt(180,y-17,rate+' km/h')}`;
    return canvas(360,118,'Two travelers moving '+(v.opposite?'toward each other':'in the same direction'),
      path('M12 36H348M12 92H348','minor')+car(a,36,'spot',v.a)+car(b,92,'gold-fill',v.b));
  }
  // A row is the first die and a column is the second. For conditional
  // probability, the crossed-out cells are outside the sample space.
  function sampleSpace(v){
    const n=v.value;
    let good=0,total=0;
    const axes=seq(6,i=>txt(51+i*27,15,i+1)+txt(19,44+i*27,i+1));
    const outcomes=seq(36,i=>{
      const a=1+Math.floor(i/6),b=1+i%6;
      const possible=v.test!=='given'||a===n||b===n;
      const match=v.test==='max'?Math.max(a,b)===n:v.test==='given'?possible&&a+b>=2*n:a+b===n;
      if(possible)total++;
      if(match)good++;
      const x=39+27*(b-1),y=32+27*(a-1);
      return box(x,y,24,24,match?'lit':possible?'base':'excluded')+
        (match?path('M'+(x+6)+' '+(y+12)+'l4 4 8-9','hit'):possible?'':path('M'+(x+6)+' '+(y+18)+'l12-12','minor'));
    });
    const summary=good+' matching outcomes out of '+total;
    return '<div class="outcomes">'+canvas(210,200,summary,axes+outcomes)+'<b>'+summary+'</b></div>';
  }
  function experiment(v,trial=false){
    const coin=v.kind==='coins',n=coin?v.count:2;
    const faces=Array.from({length:n},()=>1+Math.floor(Math.random()*(coin?2:6)));
    const face=(k,i)=>{
      const pos=[[0,0],[-1,-1],[1,1],[-1,1],[1,-1],[-1,0],[1,0]];
      return `<g transform="translate(${32+i*68},32)">${coin?dot(0,0,29,'gold-ring')+txt(0,0,trial?(k===1?'H':'T'):'?'):
        box(-29,-29,58,58,i?'die-b':'die-a',10)+(trial?pos.map(([x,y],j)=>((j===0?k%2:j<=2?k>=2:j<=4?k>=4:k===6)?dot(x*15,y*15,4,'pip'):'')).join(''):txt(0,0,'?'))}</g>`;
    };
    let label='';
    if(trial){
      const heads=faces.filter(k=>k===1).length;
      if(coin){
        const changes=faces.slice(1).filter((k,i)=>k!==faces[i]).length;
        label=v.test==='changes'?changes+' adjacent changes':heads+' heads · '+(n-heads)+' tails';
      }else{
        const total=faces[0]+faces[1];
        label=v.test==='max'?'Maximum '+Math.max(...faces):
          v.test==='given'&&!faces.includes(v.value)?'Outside the given condition':'Total '+total;
      }
    }
    return `<div class="experiment ${trial?'trial':''}">${canvas(n*68-4,64,label||'Probability experiment',faces.map(face).join(''))}
      <button data-action="experiment" class="ghost">${View.icon('reload')}${coin?'Flip coins':'Roll dice'}</button><span role="status">${label}</span></div>`;
  }
  function draw(p,value='',locked=false,cells=new Set()){
    const v=p.visual,active=p.type==='graphic';
    switch(v.kind){
      case 'line':return axis(v,value,locked,active);
      case 'clock':return clock(v,value,locked);
      case 'plane':return plane(v,value,locked);
      case 'tiles':return grid(v,value,locked,active?cells:null);
      case 'rect':return rectangle(v);
      case 'triangle':case 'right':case 'circle':case 'tangent':return geometry(v);
      case 'track':return track(v);
      case 'dice':return locked?sampleSpace(v):experiment(v);
      case 'coins':return experiment(v);
      case 'bars':return canvas(250,167,'Three bars showing '+v.values.join(', '),path('M12 146H238')+v.values.map((e,i)=>{
        const h=e*111/Math.max(...v.values);
        return box(27+70*i,146-h,52,h,i===1?'lit':'base')+txt(53+70*i,127-h,e);
      }).join(''));
      case 'matrix':return canvas(166,166,'Rows of the square. '+v.cells.map(n=>n||'blank').join(', '),v.cells.map((n,i)=>{
        const x=i%3*54+3,y=Math.floor(i/3)*54+3;
        return box(x,y,52,52,n?'base':'gold-ring',6)+txt(x+26,y+26,n||(locked?value:'?'));
      }).join(''));
      case 'ratio':return canvas((v.a+v.b)*25,56,'Two groups of '+v.a+' and '+v.b,seq(v.a+v.b,i=>dot(i*25+12,28,9,i<v.a?(v.colors?'warning':'spot'):(v.colors?'blue':'gold-fill'))));
      case 'array':return canvas(v.cols*42,v.rows*30,'One row for each hat and one column for each scarf',seq(v.rows*v.cols,i=>dot(20+(i%v.cols)*42,15+Math.floor(i/v.cols)*30,10,i%2?'gold-fill':'spot')));
      default:return '';
    }
  }
  return {draw,experiment};
})();
