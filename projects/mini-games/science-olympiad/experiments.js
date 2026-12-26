const Experiments=(()=>{
 const {cyan,blue,gold,pink,green,white,gray,navy,purple,red,n,c,e,b,p,t,l,a,g,ball,sun,leaf,coil,cloud,rotor,lamp,svg,guides,drop}=Draw;
 const plate=(x,y,txt)=>g(x,y,b(-62,-14,124,28,'#172856',9,'#42649e',1)+t(0,5,txt,14));
 const dim=(u,v,y,str)=>a(u,y,v,y,gold,2)+a(v,y,u,y,gold,2)+t((u+v)/2,y-10,str,15,gold);
 const meter=(name,x,max,y,color,u='')=>t(28,y,name,14,white,'start')+b(28,y+10,344,16,'#243966',7)+b(28,y+10,344*x/max,16,color,7,'none',0,'grow')+t(372,y,x+' '+u,15,color,'end');
 const clock=(sec,body,style='',cls='')=>`<g class="${cls}" style="--period:${sec}s;${style}">${body}</g>`;
 const gear=(x,r,count,cl,s,time)=>g(x,125,clock(time,n(count,i=>g(0,0,b(-3,-r-6,6,10,s,1),'','rotate('+360*i/count+')'))+
   c(0,0,r-1,'#1a345e',s,4)+n(5,i=>g(0,0,l(0,0,r-3,0,s,4),'','rotate('+72*i+')'))+ball(0,0,8,s),'',cl));
 const polar=(x,y,top)=>b(x,y,55,46,top?red:blue,5)+b(x+52,y,55,46,top?blue:red,5)+t(x+26,y+30,top?'N':'S',20)+t(x+80,y+30,top?'S':'N',20);
 const molecule=(x,y,water)=>g(x,y,water?ball(0,0,9,red)+ball(-9,9,5,white)+ball(9,9,5,white):ball(-7,0,9,red)+ball(7,0,9,red),'jostle');
 const view={
  lever:(x,m,y)=>{
    const angle=Math.max(-12,Math.min(12,(m.load*m.right-y)*1.3));
    const weight=(k,num)=>b(k*20-14,-41,28,34,k>0?gold:cyan,4)+t(k*20,-19,num,16,navy);
    return p('M200 141L158 215H242Z',gray,3,'#2a4671')+l(44,216,356,216,gray)+
      g(200,141,b(-181,-9,362,16,'#d18b4d',4)+n(17,i=>l(-160+i*20,-8,-160+i*20,-2,white,2)+t(-160+i*20,25,Math.abs(8-i),12))+
       weight(-x,m.load)+weight(m.load,m.right)+ball(0,0,6,white),'','rotate('+angle+')')+
      plate(200,36,angle===0?'Balanced':angle<0?'Left down':'Right down');
  },
  solar:(x,m)=>sun(200,42,24)+n(3,i=>a(172+i*28,69,120+i*80,100,gold,2,'flow'))+
    n(9,i=>g(44+i%3*107,108+Math.floor(i/3)*35,b(0,0,97,29,i<x?'url(#ocean)':'#203458',4,i<x?cyan:gray,1.5)+
    n(6,j=>l(10+j*15,0,10+j*15,29,'#99d4ff7a',1))+l(0,14,97,14,white,1)))+t(200,232,m.watts+' W per panel'),
  rain:(x,m,y)=>cloud(139,55,1.5)+n(x,i=>drop(61+i*17,95+(i*13)%82))+b(252,211-149*y/60,86,149*y/60,'url(#ocean)',0)+
    p('M249 45V214H341V45',cyan,4)+n(7,i=>l(321,211-i*24.83,341,211-i*24.83,white,1)+t(360,216-i*24.83,i*10,13))+t(295,31,'mm',14)+plate(137,215,m.hours+' hours'),
  poles:x=>{
    const gap=[40,90,152,152,90,40][x],u=200-gap/2,v=200+gap/2,pull=x<3;
    return polar(u-107,105,false)+polar(v,105,!pull)+n(4,i=>p(`M${u-19} 105Q${pull?200:u-18} ${33-i*9} ${pull?v+18:u-80} 105`,cyan,1.5,'none','flow'))+
      (pull?'':n(4,i=>p(`M${v+19} 105Q${v+18} ${33-i*9} ${v+80} 105`,cyan,1.5,'none','flow')))+
      a(u-54,184,u-54+(pull?1:-1)*(70-gap/4),184,gold,4)+a(v+54,184,v+54+(pull?-1:1)*(70-gap/4),184,gold,4)+t(200,232,'Identical magnets · relative force',14,gray);
  },
  phase:(x,m,y,s={})=>{
    const solar=s.aligned&&x===0,lunar=s.aligned&&x===4;
    const k=x*Math.PI/4,half=x<=4?1:0,rx=Math.max(.01,Math.abs(25*Math.cos(k)));
    const lit=x===0?'':x===4?c(0,0,25,white):p(`M0 -25A25 25 0 0 ${half} 0 25A${rx} 25 0 0 ${x===1||x===5?0:1} 0 -25Z`,'none',0,white);
    const shadow=solar?p('M239 111L168 123V129L239 141Z','#a2b2db',1,'#060e28db','shadow-cone'):
      lunar?p('M147 100L32 109V143L147 152Z','#a2b2db',1,'#060e28db','shadow-cone'):'';
    const disk=solar?sun(0,0,26)+c(0,0,25,navy):lunar?ball(0,0,25,'#ca6441'):c(0,0,25,'#273457',gray,1)+lit;
    return c(147,126,92,'none',gray,1.4)+n(8,i=>c(147+92*Math.cos(i*Math.PI/4),126-92*Math.sin(i*Math.PI/4),3,gray))+
    a(83,193,107,209,cyan)+shadow+ball(147,126,26,blue)+t(147,131,'Earth',13)+(solar?c(169,126,4,navy):'')+
    g(147+92*Math.cos(k),126-92*Math.sin(k),lunar?ball(0,0,15,'#ca6441'):c(0,0,15,'#283962',gray,1)+p('M0 -15a15 15 0 0 1 0 30Z','none',0,white),'appear')+
    sun(353,43,18)+a(340,70,244,70,gold,3,'flow')+t(323,98,'Earth view',14)+g(323,145,disk)+
    t(323,201,solar?'Solar eclipse':lunar?'Lunar eclipse':Math.round((1-Math.cos(k))*50)+'% lit',14,solar||lunar?gold:white);
  },
  zoom:(x,m)=>c(180,123,107,'#203b58',cyan,4)+c(180,123,98,'#145775',gray,1)+
    n(24,i=>c(180+Math.cos(i*7)*(81-i),123+Math.sin(i*7)*(81-i),i%3+1,'#affffd66'))+
    g(180,123,e(0,0,62,33,'#249783',green,3)+n(28,i=>l(58*Math.cos(i/14*Math.PI),32*Math.sin(i/14*Math.PI),65*Math.cos(i/14*Math.PI),37*Math.sin(i/14*Math.PI),green,2))+e(-12,0,16,11,purple,pink)+c(32,-8,9,cyan)+c(-35,10,6,gold),'drift',`rotate(-32) scale(${x*m.eye/180})`)+t(323,31,'Eye '+m.eye+'×',15)+t(324,217,'Pond ciliate',13,cyan),
  states:x=>b(79,25,242,178,'#1a3254',15,cyan,3)+n(40,i=>{
    const gas=x>100,solid=x<0;
    const u=gas?97+i%8*29:solid?127+i%8*21:99+i%8*28+Math.sin(i*6)*6;
    const v=gas?44+Math.floor(i/8)*33:solid?181-Math.floor(i/8)*21:183-Math.floor(i/8)*16+Math.cos(i*9)*4;
    return c(u,v,6,gas?gold:solid?white:cyan,'none',0,(gas?'drift':solid?'vibrate':'jostle')+' d'+i%3);
  })+t(200,230,'Equal particle counts · motion schematic',14,gray),
  rover:(x,m,y)=>sun(345,49,19)+p('M0 150L102 70 201 136 282 86 400 149V169H0Z','none',0,'#583251')+
    b(0,166,400,84,'url(#rock)',0)+l(36,188,364,188,gray,2)+n(11,i=>l(36+i*32.8,182,36+i*32.8,194,gray,1.5))+n(6,i=>t(36+65.6*i,215,2*i*m.speed,13))+t(200,239,'Distance in meters',13,gray)+
    clock(1+x*.16,g(36,155,b(-24,-27,48,23,gold,5)+b(-12,-40,28,12,blue,3)+l(0,-40,0,-55,white)+ball(0,-55,4,red)+c(-15,0,10,navy,gray)+c(15,0,10,navy,gray),'ride'),`--dx:${x*32.8}px`),

  circuit:(x,m,y,s)=>{
    const closed=s.closed;
    const device=m.turns?
      (closed?n(3,i=>e(330,125,29+i*10,52+i*9,'none',cyan,1+y*.6,'flow')):'')+
      b(324,82,12,86,gray,3)+n(m.turns,i=>e(330,90+i*3.6,18,3.4,'none',closed?gold:gray,2))+
      t(182,136,m.turns+' turns · '+m.resistance+' Ω',15)+t(182,162,(closed?Math.round(x*m.turns*100/m.resistance)/100:0)+' A·turns',16,gold):
      lamp(330,124,closed)+t(200,142,m.resistance+' Ω lamp',15);
    return p('M67 97V54H152M223 54H330V197H67V140',blue,5)+l(43,97,91,97,white,5)+l(55,140,79,140,white,6)+t(30,101,'+',18)+t(32,143,'−',18)+
      t(101,123,x+' V',15)+c(152,54,6,gold)+c(223,54,6,gold)+l(152,54,closed?223:211,closed?54:22,gold,5)+
      (closed?p('M67 95V54H330V197H67V141',cyan,3,'none','flow'):'')+device+
      t(200,100,closed?'Switch closed':'Switch open',17,closed?cyan:pink)+plate(200,196,(closed?y:0)+' A');
  },
  water:x=>t(200,28,'2H₂ + O₂ → 2H₂O',19)+t(73,62,'Oxygen',14,red)+t(200,62,'Hydrogen',14)+t(329,62,'Water',14,cyan)+
    n(x,i=>molecule(47+i%2*48,98+Math.floor(i/2)*48,false))+
    n(x*2,i=>g(166+i%3*33,94+Math.floor(i/3)*35,ball(-5,0,6,white)+ball(6,0,6,white),'vibrate'))+
    a(252,144,273,144,gold,3,'flow')+n(x*2,i=>g(0,0,molecule(294+i%3*34,90+Math.floor(i/3)*35,true),'assemble d'+i%3)),
  offspring:(x,m)=>t(200,25,'Expected inheritance · '+x+' offspring',15)+n(2,i=>t(170+i*85,56,i?'a':'A',20,gold)+t(99,107+72*i,m.ratio===2||i?'a':'A',20,gold))+
    n(4,i=>{const u=130+85*(i%2),v=64+72*Math.floor(i/2),gene=(i>=2||m.ratio===2?'a':'A')+(i%2?'a':'A');return b(u,v,78,65,gene==='aa'?'#463675':'#174c5a',8,gene==='aa'?purple:cyan,2,'appear d'+i%3)+t(u+39,v+40,gene==='aA'?'Aa':gene,23)})+t(200,232,'Each square has probability ¼',14,gray),
  orbit:(x,m,y)=>sun(154,126,14)+c(154,126,28+x*8.5,'none',gray,1.5)+g(154,126,clock(2+Math.log2(y)*1.2,ball(28+x*8.5,0,10,cyan),'','spin'))+
    l(154,126,182+x*8.5,126,gold,2,'dash')+t(325,98,x+' AU',22,gold)+t(325,127,'Radius',14)+t(325,179,'Time and size',13,gray)+t(325,196,'rescaled',13,gray),
  gear:(x,m,y)=>{
    const k=129/(m.driver+m.driven),u=m.driver*k,v=m.driven*k,mid=200+u-v;
    return gear(mid-u,u,m.driver,'spin',cyan,60/x)+gear(mid+v,v,m.driven,'reverse',gold,60/y)+
     t(74,25,m.driver+' teeth',15,cyan)+t(318,243,m.driven+' teeth',15,gold)+t(70,232,'Driver',15,cyan);
  },
  mirror:x=>{
    const dx=167*Math.sin(x*Math.PI/180),dy=167*Math.cos(x*Math.PI/180);
    return b(12,207,376,18,gray,3)+l(12,207,388,207,cyan,4)+l(200,25,200,207,gray,2,'dash')+
    a(200-dx,207-dy,200,207,gold,3,'flow')+a(200,207,200+dx,207-dy,cyan,3,'flow')+
    t(200,21,'Normal',14)+t(71,44,x+'° in',16,gold)+t(332,44,x+'° out',16,cyan);
  },
  seismic:(x,m)=>t(200,30,'Distance from source · '+x+' km',15)+
    ['P','S'].map((code,i)=>{
      const duration=x/(i?m.s:m.p),y=89+i*81;
      return t(32,y+4,code,17,i?gold:cyan)+l(60,y,350,y,gray,2)+
       p(`M${60+duration*6.8-13} ${y}l5 -11 5 25 5 -36 5 38 5 -16`,i?gold:cyan,3,'none','appear d'+i)+t(60+duration*6.8,y+37,duration+' s',15);
    }).join('')+t(200,235,'Arrival time after the event',13,gray),
  wind:(x,m)=>l(200,87,200,217,gray,10)+rotor(200,104,78,6/x)+n(4,i=>a(16,62+i*32,96,62+i*32,cyan,2,'flow'))+t(328,101,x+' m/s',21)+t(328,126,'Wind speed',14,gray)+l(97,218,303,218,green,5),

  drop:(x,m,y)=>t(100,56,'Gravity',14,gray)+t(100,84,m.g+' m/s²',22,gold)+a(100,107,100,172,gold,4)+l(201,29,201,222,gray,2,'dash')+
    n(x+1,i=>c(201,29+193*(i/x)**2,4,gray)+l(218,29+193*(i/x)**2,232,29+193*(i/x)**2,white,1.5))+
    clock(1+x*.25,g(201,29,ball(0,0,10,cyan),'freefall'))+
    t(304,32,'Start',15)+t(304,116,x+' s',18)+t(304,225,y+' m',17,cyan),
  gas:(x,m,y)=>{
    const h=x*18;
    return p('M79 24V220H301V24',cyan,4,'#172d4e')+b(81,219-h,218,h,'#3ea7cb30',0)+n(32,i=>c(97+i%8*27+Math.sin(i*7)*5,219-h+(Math.floor(i/8)+.5)*h/4,Math.min(3.5,h/9),gold,'none',0,(x<3?'vibrate':'jostle')+' d'+i%3))+
     b(180,4,20,211-h,gray,0)+b(78,207-h,224,13,white,4)+t(345,115,x+' L',18)+t(190,242,'Fixed amount · fixed temperature',13,gray);
  },
  carbon:(x,m,y)=>sun(38,36,15)+a(64,35,117,35,gold,3,'flow')+leaf(189,56,1.2,4)+leaf(195,56,1,-130)+l(191,52,191,72,green,5)+
    t(89,69,'CO₂',15,cyan)+a(113,62,159,51,cyan,2,'flow')+a(271,32,313,32,green,2,'flow')+t(338,37,'O₂',15,green)+
    meter('Gross fixation',m.rate*x,m.rate*16,92,green,'g C')+meter('Plant respiration',m.cost,m.rate*16,151,'#ff975e','g C')+t(200,226,x+' daylight hours',16,gold),
  decay:(x,m,y)=>n(64,i=>c(96+i%8*28,27+Math.floor(i/8)*28,9,i<64/2**x?gold:'#41527c','none',0,'appear d'+i%3))+t(339,78,'Parent',14,gold)+t(339,99,64/2**x+' / 64',15,white)+t(339,155,'Decayed',14,gray)+t(339,176,64-64/2**x+' / 64',15,white),
  gravity:(x,m,y)=>ball(56,134,37,blue)+p('M35 115l13 -10 16 18 -7 13 -14 3Z',green,1,green)+l(56,134,365,134,gray,1,'dash')+
   n(8,i=>l(93+37*i,127,93+37*i,141,gray)+t(93+37*i,165,i+1,13))+g(56+x*37,103,b(-9,-10,18,20,gold)+b(-29,-7,17,14,blue,0)+b(12,-7,17,14,blue,0),'breathe')+
   l(56+37*x,116,56+37*x,128,white,1.5,'dash')+dim(56,56+37*x,71,x+' R')+t(200,213,'Surface gravity '+m.g+' m/s²',15,gray),
  induction:(x,m,y)=>b(69,46,263,151,'none',25,gray,32)+b(69,46,263,151,'none',25,cyan,2,'flow')+
    n(2,i=>g(i?332:69,74,n((i?x:m.primary)/10,j=>e(0,j*10,27,7,'none',i?pink:gold,4))))+
    t(125,23,'Primary '+m.primary,15,gold)+t(285,23,'Secondary '+x,15,pink)+t(134,235,m.volts+' V AC',14,gold)+t(271,235,y+' V AC',14,pink)+
    p('M132 116q17 -49 34 0t34 0 34 0 34 0',cyan,3)+t(200,169,'1 ring = 10 turns',14,gray),
  acid:(x,m,y)=>{
    const colors=['#fa5659','#fe733d','#fa9b42','#ffd653','#cbdf5b','#8de56d','#4ace99','#3cc4be','#4fbbe1','#5f87ef','#7762e2','#a063d9','#d372d3'];
    return n(13,i=>b(19+i*28,37,25,23,colors[i],4)+t(31+i*28,78,i+1,13))+
      a(31+(x-1)*28,12,31+(x-1)*28,31,white)+p('M141 102V211Q141 227 156 227H244Q259 227 259 211V102',cyan,3)+
      b(146,143,108,78,colors[x-1],8)+t(200,184,'pH '+x,21,navy)+t(200,115,'Indicator',14,gray);
  },
  motor:(x,m,y)=>meter('Electrical input',x,120,37,blue,'W')+meter('Mechanical output',y,120,104,green,'W')+
    meter('Other energy transfers',x-y,120,171,pink,'W')+t(200,235,'Efficiency · '+m.eff+'%',15,white)
 };
 function current(q,s,locked){
   const v=q.visual,x=locked?Number(q.answer):v.values[s.index];
   const y=v.rule==='circuit'&&!s.closed&&!locked?0:Science.read(v,x);
   return {x,y};
 }
 function visual(q,s,locked){
   const v=q.visual,{x,y}=current(q,s,locked);
   const closed=locked||s.closed;
   const aligned=s.free&&s.aligned&&v.rule==='phase';
   const eclipse=aligned?(x===0?'The Moon casts a small shadow on Earth. People inside it see a solar eclipse.':
     x===4?'The full Moon passes into Earth’s shadow. Light filtered through our atmosphere makes it look red.':
     'No eclipse here. The Sun, Moon and Earth are out of line.'):'';
   return `<div class="stage">${svg(q.title+' · '+Science.input(v,x),view[v.instrument](x,v.params,y,{closed,aligned}))}</div>
     <div class="reading" aria-live="polite"><span>${v.output}</span><b>${Science.format(v,y)}</b></div>
     ${eclipse?`<p class="eclipse-note" role="status">${eclipse}</p>`:''}`;
 }
 function controls(q,s){
   const v=q.visual;
   return `<div class="experiment-controls">
     ${v.rule==='circuit'?`<button class="toggle-switch" data-action="switch" aria-pressed="${s.closed}">${s.closed?'Open':'Close'} switch <i></i></button>`:''}
     <label for="adjust">${v.control}<output id="setting">${Science.input(v,v.values[s.index])}</output></label>
     <div class="slider"><button aria-label="Decrease" data-step="-1">−</button><input id="adjust" type="range" min="0" max="${v.values.length-1}" value="${s.index}" step="1" aria-valuetext="${Science.input(v,v.values[s.index])}"><button aria-label="Increase" data-step="1">+</button></div>
   </div>`;
 }
 return {view,visual,controls,current};
})();
