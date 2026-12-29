/** Original local vector art and fictional arcade perspective renderer. */
(function(root,factory){'use strict';const r=factory(root.SkylineCore);root.SkylineRender=r;})(globalThis,function(G){
'use strict';
function make(canvas){
 const c=canvas.getContext('2d',{alpha:true}),sky=document.createElement('canvas'),bg=sky.getContext('2d'),scenery=document.getElementById('scenery');
 let w=0,h=0,dpr=1,devicePixel=1,quality=1,slowTime=0,region=-1,paintedRegion=-1,lastScene='',particles=[],trail=[],lastTime=0;
 const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
 const art=['canyon','coast','aurora','night','jet'].map(name=>{const im=new Image();im.src=(rootAsset(name));return im;});
 function rootAsset(name){return globalThis.SKYLINE_INLINE_ART?.[name]||'assets/'+name+'.webp';}
 const preload=Promise.all(art.map(im=>new Promise(resolve=>{if(im.complete){resolve(im.naturalWidth>0);return;}im.addEventListener('load',()=>resolve(true),{once:true});im.addEventListener('error',()=>resolve(false),{once:true});}))).then(result=>result.every(Boolean));
 const ready=im=>im.complete&&im.naturalWidth>0;
 function scenic(s){
  const im=art[s.cfg.region];if(!ready(im)||!scenery)return false;
  if(paintedRegion!==s.cfg.region){scenery.className='scenery scene-'+s.cfg.region+(quality<=.65?' economy':'');paintedRegion=s.cfg.region;}scenery.classList.toggle('economy',quality<=.65);
  const motion=!reduced?.matches&&quality>.65;
  // Quantize camera movement to avoid costly subpixel background re-raster.
  // The full-resolution art stays in a compositor layer, not the foreground.
  const x=motion?Math.round(-s.x*Math.min(w,h)*.035):0,y=motion?Math.round(-s.y*Math.min(w,h)*.040):0;
  const scale=motion?Math.round((1.02+.025*Math.sin(s.z*.025)+(s.boosting?.045:0))*100)/100:1;
  const transform='translate3d('+x+'px,'+y+'px,0) scale('+scale+')';
  if(lastScene!==transform){scenery.style.transform=transform;lastScene=transform;}
  return true;
 }
 const clamp=G.clamp,TAU=Math.PI*2;
 function rand(n){const x=Math.sin(n*127.1+78.233)*43758.5453;return x-Math.floor(x);}
 function poly(ctx,points,fill,stroke=null,width=1){
  ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}
 }
 function line(ctx,points,col,width=1){ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.strokeStyle=col;ctx.lineWidth=width;ctx.stroke();}
 function ellipse(ctx,x,y,rx,ry,color){ctx.beginPath();ctx.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),0,0,TAU);ctx.fillStyle=color;ctx.fill();}
 function sprite(size,draw){const im=document.createElement('canvas');im.width=im.height=size;draw(im.getContext('2d'),size);return im;}
 const ringSprite=active=>sprite(192,(g,n)=>{
  const center=n/2,r=73,glow=g.createRadialGradient(center,center,48,center,center,95);
  glow.addColorStop(0,'#6cfef300');glow.addColorStop(.68,active?'#61ffcf31':'#b8f4ff1f');glow.addColorStop(1,'#6cfef300');g.fillStyle=glow;g.fillRect(0,0,n,n);
  g.beginPath();g.arc(center,center,r,0,TAU);g.strokeStyle=active?'#093b42e5':'#3b637dbb';g.lineWidth=10;g.stroke();g.strokeStyle=active?'#3dedd9d8':'#a3dbde90';g.lineWidth=7;g.stroke();g.strokeStyle=active?'#80ffed':'#a4dded';g.lineWidth=3;g.stroke();
  for(let j=0;j<8;j++){const angle=j*TAU/8+.12;g.beginPath();g.arc(center,center,r+3,angle,angle+.18);g.strokeStyle=j%2?'#f9ffea':'#ffda89';g.lineWidth=5;g.stroke();}
 });
 const rings=[ringSprite(false),ringSprite(true)],fogSprites=['#fff7dc39','#d2f5ff2a'].map(col=>sprite(96,(g,n)=>{const r=g.createRadialGradient(n/2,n/2,0,n/2,n/2,n/2);r.addColorStop(0,col);r.addColorStop(1,'#fff0');g.fillStyle=r;g.fillRect(0,0,n,n);}));
 const hazardGlow=sprite(96,(g,n)=>{const r=g.createRadialGradient(n/2,n/2,0,n/2,n/2,n/2);r.addColorStop(0,'#ff623b50');r.addColorStop(1,'#ff623b00');g.fillStyle=r;g.fillRect(0,0,n,n);});
 function sizeLayer(){
  dpr=Math.min(clamp(devicePixel,1,1.5)*quality,Math.sqrt(2400000/(w*h)));
  canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);c.setTransform(dpr,0,0,dpr,0,0);
  // The painted panorama remains full-resolution. Only moving foreground
  // effects lower raster resolution when the actual frame cadence is slow.
  sky.width=canvas.width;sky.height=canvas.height;region=-1;trail=[];particles=[];
 }
 function resize(width,height,pixel=1){
  w=Math.max(200,Math.round(width));h=Math.max(200,Math.round(height));devicePixel=pixel;sizeLayer();
 }
 function adapt(dt){
  if(dt<=0)return;if(dt>.038)slowTime+=dt;else slowTime=Math.max(0,slowTime-dt*2);
  if(slowTime>=.60&&quality>.45){quality=quality>.85?.76:quality>.65?.60:quality>.51?.48:.45;slowTime=0;sizeLayer();}
 }
 function backdrop(index){
  if(index===region)return;region=index;const p=G.PALETTES[index];bg.setTransform(dpr,0,0,dpr,0,0);
  const grad=bg.createLinearGradient(0,0,0,h);p.sky.forEach((col,i)=>grad.addColorStop([0,.15,.34,.62][i],col));grad.addColorStop(1,p.floor);bg.fillStyle=grad;bg.fillRect(0,0,w,h);
  const sx=w*.77,sy=h*.19,r=Math.min(w,h)*.056;
  let sun=bg.createRadialGradient(sx,sy,r*.3,sx,sy,r*3.3);sun.addColorStop(0,p.sun+'cc');sun.addColorStop(.4,p.sun+'66');sun.addColorStop(1,p.sun+'00');ellipse(bg,sx,sy,r*3.3,r*3.3,sun);ellipse(bg,sx,sy,r,r,p.sun);
  if(index>=2){for(let i=0;i<85;i++){let x=rand(i*3+99)*w,y=rand(i*5+3)*h*.35;ellipse(bg,x,y,.55+rand(i)*1.2,.55+rand(i)*1.2,'#e6f4ff'+(i%3?'71':'c2'));}}
  // Soft high-altitude atmospheric ribbons, long silhouettes, and layered
  // independently faceted distant formations. Cached, not redrawn per frame.
  for(let j=0;j<8;j++){
   const y=h*(.055+j*.032),x=w*(rand(j+21)*.85+.05),len=w*(.17+rand(j+40)*.35);
   for(let k=0;k<9;k++){const cx=x+(k-4)*len/9,cy=y+rand(j*17+k)*h*.011,rx=len*(.11+rand(k+j)*.07),ry=Math.max(3,h*(.012+rand(k*9+j)*.011));
    const fog=bg.createRadialGradient(cx,cy,0,cx,cy,rx);fog.addColorStop(0,index>=2?'#a4d9ef3e':'#ffecd354');fog.addColorStop(.45,index>=2?'#b6e6ff26':'#fff0d22c');fog.addColorStop(1,'#fff0');ellipse(bg,cx,cy,rx,ry,fog);
   }
  }
  if(index===2){for(let i=0;i<3;i++){bg.beginPath();bg.moveTo(-w*.05,h*(.12+i*.04));bg.bezierCurveTo(w*.25,h*(i*.035),w*.65,h*(.38+i*.03),w*1.05,h*(.1+i*.05));bg.lineWidth=h*.014;bg.strokeStyle=['#72ffcb35','#9c75ff45','#57baff35'][i];bg.stroke();}}
  for(let layer=0;layer<4;layer++){
   const baseline=h*(.42+layer*.049),points=[[0,h],[0,baseline]];
   const segments=14-layer;
   for(let i=0;i<=segments;i++){
    const x=w*i/segments,y=baseline-h*(.015+rand(i*4+layer*97)*(.055+layer*.024));points.push([x,y]);
   }
   points.push([w,h]);poly(bg,points,[p.far,p.far,p.mid,p.near][layer]);
   if(layer===1||layer===2)for(let i=2;i<points.length-2;i++){
    const a=points[i],b=points[i+1],m=(a[0]+b[0])/2;
    poly(bg,[a,b,[m,baseline+h*.05]],layer===1?'#fff0dc13':'#111b3a19');
   }
  }
  const haze=bg.createLinearGradient(0,h*.31,0,h*.61);haze.addColorStop(0,'#fff0');haze.addColorStop(.35,index===3?'#e38fda35':'#ffdbb84c');haze.addColorStop(1,'#fff0');bg.fillStyle=haze;bg.fillRect(0,h*.31,w,h*.3);
 }
 function span(){return Math.min(w*.41,h*.34);}
 function transform(s,x,y,d){
  const f=1/(1+Math.max(0,d)/20);
  const centerX=w*(.5-s.x*.026)*(1-f)+w*.5*f,centerY=h*.34+h*.27*f-s.y*h*.025*(1-f);
  return {x:centerX+x*span()*f,y:centerY+y*span()*f,scale:f,rx:span()*f,ry:span()*f};
 }
 function player(s){return {x:w*.5+s.x*span(),y:h*.61+s.y*span()};}
 function color(p,opacity){return p+opacity;}
 function terrain(s,p){
  const phase=s.z%13,layer=Math.floor(s.z/13),hor=h*.345;
  const ground=c.createLinearGradient(0,hor,0,h);ground.addColorStop(0,p.far+'00');ground.addColorStop(.18,p.far+'ac');ground.addColorStop(.40,p.floor);ground.addColorStop(1,p.near);c.fillStyle=ground;c.fillRect(0,hor,w,h-hor);
  function map(d,x,y){const f=1/(1+d/15);return [w*(.5-s.x*.025)+w*.42*x*f,hor+h*.67*y*f];}
  // Fast depth bands. Each strip contains two irregular wall faces, a
  // rim and a narrow valley floor. Different terrain palettes read as
  // canyon, coast, glacial ridges or a neon city corridor.
  for(let k=20;k>=0;k--){
   const a=Math.max(0,k*13-phase),b=(k+1)*13-phase,idx=layer+k;
   if(b<=0)continue;
   for(const side of [-1,1]){
    const r0=rand(idx+101*side),r1=rand(idx+1+101*side),top0=.11+r0*.44,top1=.11+r1*.44;
    const inner0=(1.08+rand(idx*4+43)*.4)*side,inner1=(1.08+rand((idx+1)*4+43)*.4)*side;
    const outer0=2.55*side,outer1=2.55*side;
    const floor0=map(a,inner0,1.12),floor1=map(b,inner1,1.12),rim0=map(a,inner0,top0),rim1=map(b,inner1,top1);
    const far=clamp(k/22,0,1);
    const wall=c.createLinearGradient(rim0[0],rim0[1],floor0[0],floor0[1]);wall.addColorStop(0,p.floor);wall.addColorStop(.14,p.mid);wall.addColorStop(.58,p.mid);wall.addColorStop(1,p.near);poly(c,[floor1,rim1,rim0,floor0],wall);
    for(let strata=1;strata<=4;strata++){const f=strata/5,jitter=(rand(idx*7+strata*13)-.5)*.10,t0=f+(.05*side),t1=clamp(f+jitter,0,1);
     const qa=[rim0[0]+(floor0[0]-rim0[0])*t0,rim0[1]+(floor0[1]-rim0[1])*t0],qb=[rim1[0]+(floor1[0]-rim1[0])*t1,rim1[1]+(floor1[1]-rim1[1])*t1];
     line(c,[qa,qb],strata%2?p.sun+'2b':p.near+'65',Math.max(.45,1.6*(1-far)));
    }
    const topA=map(a,outer0,top0-.21),topB=map(b,outer1,top1-.22);
    const topGrad=c.createLinearGradient(rim0[0],rim0[1],topA[0],topA[1]);topGrad.addColorStop(0,p.floor);topGrad.addColorStop(.3,p.mid);topGrad.addColorStop(1,p.near);
    poly(c,[rim1,rim0,topA,topB],topGrad);
    poly(c,[rim0,rim1,[(topA[0]+topB[0])/2,(topA[1]+topB[1])/2]],p.sun+'15');
    poly(c,[floor1,rim1,rim0,floor0],side<0?'#ffc58e15':'#0c0b2725');
    poly(c,[rim1,rim0,map(a,outer0,top0-.21),map(b,outer1,top1-.22)],indexGlow(s.cfg.region,side));
    // Facet edge/light glints and long shadows.
    line(c,[rim1,rim0],p.sun+(k<10?'68':'26'),Math.max(.5,2.4*(1-far)));
    if(k<9&&idx%3===0)line(c,[floor1,rim1],p.near+'c2',1.4);
   }
   const a0=map(a,-1.08,1.15),a1=map(a,1.08,1.15),b0=map(b,-1.08,1.15),b1=map(b,1.08,1.15);
   if(idx%2===0)poly(c,[a0,a1,b1,b0],s.cfg.region===1?'#a9f6ef1c':'#fae2bc12');
   if(k<15){for(let g=0;g<3;g++){
    const x=rand(idx*13+g)*1.7-.85,m=map(a+rand(idx*17+g*3)*Math.max(1,b-a),x,1.12),scale=(1/(1+a/15))*Math.min(w,h);
    line(c,[[m[0],m[1]],[m[0]+scale*.012,m[1]+scale*.004]],p.sun+'28',Math.max(.5,scale*.0015));
   }}
   if(s.cfg.region===3&&idx%2===0){line(c,[a0,b0],'#42e6f180',2.0);line(c,[a1,b1],'#c98bff80',2.0);line(c,[b0,b1],'#8d70ff25',1.0);}
  }
  // A shallow bright path reads as motion without obscuring the hoops.
  const trailGrad=c.createLinearGradient(0,hor,0,h);trailGrad.addColorStop(0,'#d9faff00');trailGrad.addColorStop(.45,'#effaff23');trailGrad.addColorStop(1,'#fffaf400');
  poly(c,[[w*.49,hor],[w*.51,hor],[w*.76,h],[w*.24,h]],trailGrad);
 }
 function indexGlow(idx,side){return idx===1?'#b1fff019':idx===2?'#deefff1b':idx===3?(side<0?'#8e5eff28':'#26dbff25'):(side<0?'#ffd0a42e':'#ea739b13');}
 function cloudWisp(s,p){
  const im=fogSprites[s.cfg.region>=2?1:0];
  for(let i=0;i<8;i++){let z=20+((i*23-s.z*.54)%165+165)%165,f=1/(1+z/28);
   const side=i%2?1:-1,x=w*.5+side*w*(.27+rand(i+71)*.38)*f,y=h*.27+h*.16*f+rand(i*9)*h*.09,r=w*.11*f;
   c.drawImage(im,x-r,y-r*.24,r*2,r*.48);
  }
 }
 function hoops(s,p){
  const visible=s.items.filter(e=>!e.done&&e.z>=s.z-.15&&e.z-s.z<(quality<=.65?110:160));
  const next=visible.find(e=>e.type==='ring');
  for(let i=visible.length-1;i>=0;i--){
   const e=visible[i],d=e.z-s.z,point=G.at(e,s.t),v=transform(s,point.x,point.y,d);
   if(e.type==='bonus'||e.type==='repair'){
    const rr=v.rx*.17,col=e.type==='bonus'?'#ffe486':'#9affec',y=v.y+Math.sin(s.t*4+e.id)*rr*.12;

    if(e.type==='bonus')poly(c,[[v.x,y-rr],[v.x+rr*.82,y],[v.x,y+rr],[v.x-rr*.82,y]],'#b48337b0',col,Math.max(1,3*v.scale));
    else{ellipse(c,v.x,y,rr,rr,'#135d60d5');c.beginPath();c.arc(v.x,y,rr,0,TAU);c.strokeStyle=col;c.lineWidth=Math.max(1,3*v.scale);c.stroke();}
    c.font='900 '+Math.max(8,Math.round(rr*1.1))+'px system-ui';c.textAlign='center';c.fillStyle='#f9ffed';c.fillText(e.type==='bonus'?'★':'+',v.x,y+rr*.35);continue;
   }
   if(e.type==='barrier'){
    const rx=v.rx*(e.r+.09),ry=v.ry*(e.r+.09);c.drawImage(hazardGlow,v.x-rx*1.5,v.y-ry*1.5,rx*3,ry*3);
    poly(c,[[v.x-rx,v.y-ry*.54],[v.x-rx*.55,v.y-ry],[v.x+rx*.55,v.y-ry],[v.x+rx,v.y-ry*.54],[v.x+rx,v.y+ry*.54],[v.x+rx*.55,v.y+ry],[v.x-rx*.55,v.y+ry],[v.x-rx,v.y+ry*.54]],'#98372fc8','#ffb17d',Math.max(1,3*v.scale));
    line(c,[[v.x-rx*.5,v.y-ry*.5],[v.x+rx*.5,v.y+ry*.5]],'#fff0d9',Math.max(1,2.5*v.scale));line(c,[[v.x+rx*.5,v.y-ry*.5],[v.x-rx*.5,v.y+ry*.5]],'#fff0d9',Math.max(1,2.5*v.scale));continue;
   }
   const rx=v.rx*e.r,ry=v.ry*e.r,active=e===next,scale=192/146;
   c.drawImage(rings[active?1:0],v.x-rx*scale,v.y-ry*scale,rx*scale*2,ry*scale*2);
   if(active){c.beginPath();c.ellipse(v.x,v.y,rx*.35,ry*.35,0,0,TAU);c.strokeStyle='#e8ffef7a';c.lineWidth=Math.max(.7,1.5*v.scale);c.setLineDash([3,4]);c.stroke();c.setLineDash([]);
    const textY=v.y-ry-Math.max(5,10*v.scale);c.font='800 '+Math.max(9,Math.round(15*v.scale))+'px system-ui';c.textAlign='center';c.fillStyle='#ebfff5';c.fillText('NEXT GATE',v.x,textY);
    if(d>.5){
     // The alignment reticle is at the approaching ring's expected screen-plane
     // position, so players can steer without guessing perspective depth.
     const future=G.at(e,s.t+d/(s.cfg.speed*(s.boosting?1.5:1))),aim=transform(s,future.x,future.y,0),guided=s.mode==='practice'||(s.mode==='course'&&s.cfg===G.COURSES[0]&&s.rings<5);
     c.strokeStyle=guided?'#e5fff3b8':'#e5fff375';c.lineWidth=1.5;c.setLineDash([5,7]);c.beginPath();c.moveTo(v.x,v.y);c.lineTo(aim.x,aim.y);c.stroke();c.setLineDash([]);c.beginPath();c.arc(aim.x,aim.y,Math.max(8,span()*.055),0,TAU);c.stroke();c.font='800 10px system-ui';if(guided&&Math.hypot(s.x-future.x,s.y-future.y)>.15)c.fillText('ALIGN HERE',aim.x,aim.y-Math.max(17,span()*.075));
    }
   }
  }
 }
 function jet(s){
  const v=player(s),size=clamp(Math.min(w*.18,h*.20),58,136),scale=size/100,roll=s.bank*.20;
  c.save();c.translate(v.x,v.y);c.rotate(roll);
  if(ready(art[4])){
   const sw=size*1.42,sh=sw*art[4].naturalHeight/art[4].naturalWidth,dy=sh*.285;
   for(const nx of [-.067,.067]){
    const ex=nx*sw,long=sw*(s.boosting?.80:.38)+Math.sin(s.t*12)*4,fw=sw*.055;
    const flare=c.createLinearGradient(0,dy,0,dy+long);flare.addColorStop(0,'#ddfff6');flare.addColorStop(.14,'#83ffef');flare.addColorStop(.46,'#38f4ffab');flare.addColorStop(1,'#2dc5ff00');

    poly(c,[[ex-fw,dy-2],[ex+fw,dy-2],[ex+fw*.76,dy+long*.36],[ex,dy+long],[ex-fw*.9,dy+long*.35]],flare);
   }
   c.drawImage(art[4],-sw/2,-sh*.49,sw,sh);c.restore();return;
  }
  c.scale(scale,scale);
  const drift=Math.sin(s.t*12)*3;
  // Twin exhausts flare in a stylized amber/cyan bloom.
  for(const x of [-12,12]){
   const long=(s.boosting?85:32)+drift,fire=c.createLinearGradient(0,22,0,22+long);fire.addColorStop(0,'#fff9da');fire.addColorStop(.18,'#54f3ff');fire.addColorStop(.55,s.boosting?'#677affc2':'#57d5ff66');fire.addColorStop(1,'#35acff00');
   poly(c,[[x-5,22],[x+5,22],[x+10,38],[x+3,22+long],[x-4,22+long*.72],[x-10,38]],fire);
  }
  // Dark silhouette, split diamond wings, raised center section, reflective
  // cockpit glass, swept twin tails, silver panel seams. Original fantasy jet.
  const outline=[[-1,-48],[8,-26],[15,-8],[49,14],[47,24],[20,19],[24,35],[15,41],[4,32],[0,39],[-4,32],[-15,41],[-24,35],[-20,19],[-47,24],[-49,14],[-15,-8],[-8,-26]];
  poly(c,outline,'#151f30','#0a1528',4);
  const left=c.createLinearGradient(-49,-26,9,34);left.addColorStop(0,'#f2f6fa');left.addColorStop(.45,'#99bccb');left.addColorStop(1,'#30485b');
  const right=c.createLinearGradient(9,-26,49,39);right.addColorStop(0,'#f5f6ef');right.addColorStop(.4,'#9bafc9');right.addColorStop(1,'#35445d');
  poly(c,[[-10,-14],[-49,14],[-47,24],[-19,17],[-13,8]],left,'#dcefff',.9);poly(c,[[10,-14],[49,14],[47,24],[19,17],[13,8]],right,'#dcefff',.9);
  poly(c,[[-13,8],[-20,19],[-24,35],[-15,41],[-6,24]],'#486478','#b8cdd8',.8);poly(c,[[13,8],[20,19],[24,35],[15,41],[6,24]],'#576e84','#d7dae3',.8);
  poly(c,[[-49,14],[-40,14],[-20,10],[-36,20],[-47,24]],'#fe8c58');poly(c,[[49,14],[40,14],[20,10],[36,20],[47,24]],'#fe8c58');
  const fus=c.createLinearGradient(-15,0,15,0);fus.addColorStop(0,'#465d70');fus.addColorStop(.38,'#eef7f6');fus.addColorStop(.62,'#bcd4e3');fus.addColorStop(1,'#425976');
  poly(c,[[0,-48],[8,-26],[15,-8],[12,18],[4,32],[0,39],[-4,32],[-12,18],[-15,-8],[-8,-26]],fus,'#d5e9ec',1);
  const glass=c.createLinearGradient(0,-34,0,2);glass.addColorStop(0,'#9bf7ff');glass.addColorStop(.25,'#338bad');glass.addColorStop(.65,'#112f56');glass.addColorStop(1,'#9ad5eb');
  poly(c,[[0,-36],[7,-18],[6,-4],[0,1],[-6,-4],[-7,-18]],glass,'#b7f5ff',1);
  poly(c,[[-1,-33],[-4,-17],[-1,-8],[1,-23]],'#ecffff88');
  poly(c,[[-17,5],[-21,25],[-15,33],[-10,17]],'#8ba8bb','#dde9f0',.9);poly(c,[[17,5],[21,25],[15,33],[10,17]],'#8ba8bb','#dde9f0',.9);
  line(c,[[-40,17],[-16,6],[-7,7]],'#30485f',1);line(c,[[40,17],[16,6],[7,7]],'#30485f',1);
  line(c,[[0,1],[0,28]],'#829caf',1);
  ellipse(c,-44,19,2.4,2.4,'#ff9c80');ellipse(c,44,19,2.4,2.4,'#85ffdf');
  for(const x of [-11,11]){ellipse(c,x,24,6.5,3.7,'#162b43');ellipse(c,x,25,4.6,2.7,'#b7ffff');}
  c.restore();
 }
 function speedFX(s){
  const q=player(s);if(lastTime!==s.t){trail.push({x:q.x,y:q.y,t:s.t});if(trail.length>17)trail.shift();lastTime=s.t;}
  if(trail.length>2)for(const side of [-1,1]){c.beginPath();for(let i=0;i<trail.length;i++){const p=trail[i],age=s.t-p.t,x=p.x+side*(w*.06+age*6),y=p.y+h*.043+age*h*.32;i?c.lineTo(x,y):c.moveTo(x,y);}c.strokeStyle=s.boosting?'#8dffee88':'#fff9db44';c.lineWidth=s.boosting?3:1.4;c.stroke();}
  const count=quality<=.65?(s.boosting?9:3):(s.boosting?22:8);for(let i=0;i<count;i++){const r=((s.z*.055+rand(i*7+9))%1),angle=rand(i+76)*TAU,dx=Math.cos(angle),dy=Math.sin(angle),cx=w*.5,cy=h*.36;
   const x=cx+dx*r*w*.7,y=cy+dy*r*h*.78;line(c,[[x,y],[x+dx*(8+r*(s.boosting?65:23)),y+dy*(8+r*(s.boosting?65:23))]],s.boosting?'#d0ffef76':'#ffffff24',s.boosting?1.7:.8);
  }
 }
 function burst(s,event){
  const q=player(s),col=event==='hit'?'#ff9b70':event==='perfect'?'#ffedb4':'#80ffee';for(let i=0,n=quality<=.65?12:25;i<n;i++){const a=i*TAU/n;particles.push({x:q.x,y:q.y,vx:Math.cos(a)*(40+rand(i+s.t)*115),vy:Math.sin(a)*(40+rand(i+s.t)*115),life:.4+rand(i)*.35,color:col});}particles=particles.slice(quality<=.65?-32:-90);
 }
 function paint(s,dt=0){
  if(!w||!h)return;adapt(dt);c.clearRect(0,0,w,h);if(!scenic(s)){backdrop(s.cfg.region);c.drawImage(sky,0,0,w,h);terrain(s,G.PALETTES[s.cfg.region]);}if(!reduced?.matches&&quality>.65)cloudWisp(s,G.PALETTES[s.cfg.region]);hoops(s,G.PALETTES[s.cfg.region]);speedFX(s);jet(s);
  particles=particles.filter(p=>p.life>0);for(const p of particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt;c.globalAlpha=Math.max(0,p.life*1.5);ellipse(c,p.x,p.y,2.1,2.1,p.color);}c.globalAlpha=1;

 }
 function inputPoint(px,py){return {targetX:clamp((px-w*.5)/span(),-1,1),targetY:clamp((py-h*.61)/span(),-.82,.82)};}
 function reset(){trail=[];particles=[];lastTime=0;}
 return {resize,paint,burst,inputPoint,reset,preload};
}
return {make};
});
