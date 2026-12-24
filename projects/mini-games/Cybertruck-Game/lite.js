// Project the same route and simulation into a single 2D canvas. The local
// vehicle sheets come from the game's own meshes (see tools/bake.js).
const Lite = (()=>{
  const R=Road,{rand,clamp,mix}=R,TAU=2*Math.PI;
  const themes=[
    // Sky, horizon, distant hills, grass, road and verge.
    ['#4689d0','#ffe1bb','#8399ac','#86a274','#465263','#95a096'],
    ['#2883c8','#ffdeb1','#bc7043','#dca76d','#b87646','#fac784'],
    ['#3384b2','#ffe5be','#557c72','#71915a','#886950','#bf9b6d'],
    ['#5389c5','#f5fbff','#8ea7c2','#e7f1fa','#95aabe','#c2d7e7'],
    ['#040b2a','#8944a2','#34355c','#1a2944','#202940','#526990']
  ];
  function bitmap(w,h,paint){
    const el=document.createElement('canvas');el.width=w;el.height=h;
    paint(el.getContext('2d'),w,h);return el;
  }
  function polygon(c,fill,...points){
    c.fillStyle=fill;c.beginPath();c.moveTo(points[0],points[1]);
    for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
    c.closePath();c.fill();
  }
  function dot(c,x,y,w,h,fill){
    c.fillStyle=fill;c.beginPath();c.ellipse(x,y,w,h,0,0,TAU);c.fill();
  }
  function sky(a){
    return bitmap(1120,390,(c,w,h)=>{
      const colors=themes[a],night=a===4;
      const shade=c.createLinearGradient(0,0,0,300);
      shade.addColorStop(0,colors[0]);shade.addColorStop(.72,night?'#443579':'#9bc3ef');shade.addColorStop(1,colors[1]);
      c.fillStyle=shade;c.fillRect(0,0,w,h);
      if(night)for(let i=0;i<210;i++){
        c.fillStyle=i%4?'#c4deff77':'#fff';c.fillRect(rand(i*4)*w,rand(i+9)*230,1.5,1.5);
      }
      const glow=c.createRadialGradient(715,155,11,715,155,117);
      glow.addColorStop(0,'#fff8eeb0');glow.addColorStop(1,'#fff8ee00');
      c.fillStyle=glow;c.fillRect(596,35,240,240);
      dot(c,715,155,17,17,'#fffdf1');
      for(let i=0;i<27;i++){
        const x=i*47-71,y=305-rand(i+13)*90-(a===3?50:0);
        const col=colors[2];c.globalAlpha=.5+rand(i)*.5;
        if(a===1){
          polygon(c,col,x-110,318,x-58,y+32,x-49,y,x+27,y,x+38,y+48,x+92,318);
          polygon(c,'#d38c59',x-49,y,x+27,y,x+31,y+19,x-55,y+19);
        }else{
          polygon(c,col,x-155,332,x,y,x+120,332);
          polygon(c,'#10294640',x,y,x+120,332,x+34,332);
          if(a===3)polygon(c,'#ffffffdd',x-61,y+(332-y)*.4,x,y,x+49,y+(332-y)*.41,x+7,y+25,x-6,y+38,x-21,y+24);
        }
      }
      c.globalAlpha=1;
      if(!a||night)for(let i=0;i<113;i++){
        const x=i*10,y=300-rand(i+37)*90;
        c.fillStyle=night?'#23346d':'#7f9ab9';c.fillRect(x,y,15,316-y);
        c.fillStyle=night?'#40b6ff91':'#c2d4e0';
        for(let j=y+4;j<300;j+=6)c.fillRect(x+3,j,5,2);
      }
      c.fillStyle=colors[3];c.fillRect(0,319,w,71);
    });
  }
  function tower(night,n){
    return bitmap(104,264,(c,w,h)=>{
      c.fillStyle=night?'#142447':'#90a6bf';c.fillRect(0,10,w,254);
      for(let i=0;i<12;i++)for(let j=0;j<30;j++){
        const r=rand(n+13*i+j*16);
        c.fillStyle=night?r>.76?(r>.95?'#ffc183':'#4aa4f5'):'#091831':r>.74?'#bdd7e9':'#6e8eab';
        c.fillRect(2+i*8.45,14+j*8.4,7,night?4:7);
      }
      c.fillStyle='#12214464';c.fillRect(0,10,28,254);
      c.fillStyle=night?(n?'#29ceff':'#ef66d2'):'#dbe5f0';
      c.fillRect(0,9,w,3);c.fillRect(27,10,2,254);c.fillRect(83,10,2,254);
      c.fillStyle=night?'#425782':'#879bb9';c.fillRect(14,4,46,5);
    });
  }
  function pine(snow){
    return bitmap(92,164,c=>{
      c.fillStyle='#574136';c.fillRect(42,98,9,66);
      for(let i=0;i<3;i++){
        const x=i*7+2,y=144-i*32;
        polygon(c,['#174135','#215840','#2d7054'][i],x,y,46,66-i*32,92-x,y);
        polygon(c,'#081b2c36',46,66-i*32,92-x,y,51,y);
        if(snow)polygon(c,'#effaff',x+2,y-4,46,66-i*32,90-x,y-4,60,y-16,41,y-11,31,y-20);
      }
    });
  }
  function sign(name,color){
    return bitmap(320,72,c=>{
      c.fillStyle=color;c.fillRect(0,0,320,72);
      c.strokeStyle='#effaff';c.lineWidth=3;c.strokeRect(4,4,312,64);
      c.fillStyle='#fff';c.textAlign='center';c.font='900 40px Arial';c.fillText(name,160,51,291);
    });
  }
  function pickup(blue){
    return bitmap(100,100,c=>{
      const color=blue?'#4ee4ff':'#54ff9f',glow=c.createRadialGradient(50,50,6,50,50,50);
      glow.addColorStop(0,color);glow.addColorStop(1,color+'00');
      c.fillStyle=glow;c.fillRect(0,0,100,100);
      c.translate(50,50);c.strokeStyle=color;c.lineWidth=4;
      if(blue){
        c.rotate(Math.PI/4);c.strokeRect(-21,-21,42,42);c.rotate(-Math.PI/4);
        for(const y of [-12,0])polygon(c,'white',-13,y+11,0,y,13,y+11,13,y+17,0,y+6,-13,y+17);
      }else{
        c.beginPath();c.arc(0,0,28,0,TAU);c.stroke();
        polygon(c,'white',7,-22,-14,2,-3,2,-7,21,14,-4,3,-4);
      }
    });
  }
  function art(){
    const rock=bitmap(100,90,c=>{
      polygon(c,'#785847',1,66,14,23,42,5,74,14,96,42,94,74,60,89,20,82);
      polygon(c,'#a77a56',14,23,42,5,74,14,61,37,32,41);
      polygon(c,'#563e38',32,41,61,37,94,74,60,89);
    });
    const cactus=bitmap(68,136,c=>{
      c.strokeStyle='#437754';c.lineWidth=13;c.lineCap='round';
      c.beginPath();c.moveTo(34,136);c.lineTo(34,7);c.moveTo(8,39);c.lineTo(8,76);c.lineTo(34,76);
      c.moveTo(60,28);c.lineTo(60,61);c.lineTo(34,61);c.stroke();
    });
    const shadow=bitmap(110,110,c=>{
      const grad=c.createRadialGradient(55,55,12,55,55,55);
      grad.addColorStop(0,'#030815b0');grad.addColorStop(.52,'#03081568');grad.addColorStop(1,'#03081500');
      c.fillStyle=grad;c.fillRect(0,0,110,110);
    });
    const grit=bitmap(128,128,(c,w,h)=>{
      const dots=c.createImageData(w,h);
      for(let n=0;n<dots.data.length;n+=4)dots.data[n+3]=Math.floor(rand(n)*16);
      c.putImageData(dots,0,0);
    });
    return {shadow,grit,pine:pine(false),snow:pine(true),rock,cactus,sky:[],towers:[tower(false,0),tower(false,1),tower(true,0),tower(true,1)],
      battery:pickup(false),nitro:pickup(true),station:sign('⚡ CHARGE','#078452'),
      finish:sign('FINISH','#e56218'),checkpoint:sign('CHECKPOINT','#176ab1'),exit:sign('TRAIL ↗','#037658')};
  }
  function view(canvas,invalidate){
    const c=canvas.getContext('2d',{alpha:false});
    const stats={render:{frame:0,calls:0,triangles:0}};
    const assets=art(),grain=c.createPattern(assets.grit,'repeat');
    function load(file){
      const image=new Image();
      image.decoding='async';
      image.onload=invalidate;image.src=file+'.webp';return image;
    }
    const truck=load('player'),traffic=load('traffic');
    let garage,angle=0,w=0,h=0,F,camS,camX,camY,horizon,dir,slope,first=true,mode,shake=0,bank=0;
    let course=null,block=null,lastMark=0,turn=0;
    const rows=[],decor=[],visible=[],marks=[],sparks=[],tags=new Map();
    function nameplate(name){
      if(!tags.has(name))tags.set(name,bitmap(136,56,ctx=>{
        ctx.fillStyle='#09172bef';ctx.fillRect(1,1,134,40);
        ctx.fillStyle='#ffcf57';ctx.fillRect(1,39,134,3);
        polygon(ctx,'#ffcf57',55,42,81,42,68,55);
        ctx.textAlign='center';ctx.font='bold 27px Arial';ctx.fillText(name.toUpperCase(),68,31);
      }));
      return tags.get(name);
    }
    function resize(x,y){
      if(x===w&&y===h)return;
      canvas.width=w=x;canvas.height=h=y;first=true;
    }
    function menu(){
      if(!garage)garage=load('garage');
      if(!garage.naturalWidth)return false;
      const small=(innerWidth<740&&innerHeight>530)||innerWidth/innerHeight<1.04;
      const x=w*(small?.5:.692),y=h*(small?.393:.564);
      const bg=assets.sky[4]??=sky(4);
      const wide=Math.max(w,h*1.8);
      c.drawImage(bg,(w-wide)*.5,0,wide,wide*.35);
      const ground=c.createLinearGradient(0,h*.48,0,h);
      ground.addColorStop(0,'#223957');ground.addColorStop(1,'#020915');
      c.fillStyle=ground;c.fillRect(0,h*.48,w,h*.52);
      const W=small?Math.min(w*1.1,h*.61):Math.min(w*.64,h*1.04);
      dot(c,x,y+W*.134,W*.59,W*.105,'#38cdfb');
      dot(c,x,y+W*.134,W*.59,W*.101,'#172c45');
      c.drawImage(assets.shadow,x-W*.51,y+W*.045,W*1.02,W*.18);
      const i=(Math.round(angle*24/TAU)%24+24)%24;
      c.drawImage(garage,i%6*432,Math.floor(i/6)*204,432,204,x-W/2,y-W*102/432,W,W*204/432);
      return true;
    }
    // Keep the road samples and nearby scenery between frames.
    function build(g){
      const next=Math.floor(g.p.s/32);
      if(course===g&&block===next)return;
      if(course!==g){marks.length=sparks.length=0;first=true}
      course=g;block=next;rows.length=decor.length=0;
      for(let s=32*next-112;s<=32*next+304;s+=4){
        const a=R.profile(g,s).a,x=R.center(g,s),y=R.height(g,s),road=R.width(g,s);
        rows.push({x,s,y,road,a,exit:R.exit(g,s),paved:R.offroad(g,s)<.55});
        if(s%12)continue;
        for(const k of [-1,1]){
          const n=s/12+k*.13+(g.race?.phase||0),r=rand(n),v=rand(n+33);
          const add=(img,off,width,height)=>decor.push({img,s,x:k*off,width,height});
          if(a===0||a===4){
            if(s%24===0)add(assets.towers[(a===4?2:0)+(r>.5?1:0)],38+r*20,15+v*11,19+v*51);
            if(r>.33)add(assets.pine,25+r*5,2+v,5+v*3);
          }else if(a===1){
            add(assets.rock,32+r*25,10+v*24,7+r*10);
            if(v>.4)add(assets.cactus,15+r*8,1.8,3+v*2);
          }else{
            const tree=a===3?assets.snow:assets.pine;
            add(tree,17+r*6,4+v*5,7+v*12);add(tree,29+v*12,9,12+r*14);
          }
        }
      }
    }
    // Fill each continuous surface in one path. Independent four-metre tiles
    // produced moving seams and made WebKit rasterize hundreds of tiny shapes.
    const ribbon=[];
    function band(start,end,left,right,fill){
      c.fillStyle=fill;c.beginPath();
      for(let i=start;i<=end;i++){
        const r=ribbon[i];c.lineTo(r.sx+left(r)*r.k*dir,r.sy);
      }
      for(let i=end;i>=start;i--){
        const r=ribbon[i];c.lineTo(r.sx+right(r)*r.k*dir,r.sy);
      }
      c.closePath();c.fill();
    }
    function pavement(lo,hi){
      const first=ribbon[lo],last=ribbon[hi],theme=themes[first.a],night=first.a===4;
      c.fillStyle=theme[3];c.fillRect(0,first.sy-.5,w,last.sy-first.sy+1);
      band(lo,hi,r=>-r.road-.46,r=>r.road+.46,theme[5]);
      band(lo,hi,r=>-r.road,r=>r.road,theme[4]);
      if(first.paved){
        band(lo,hi,r=>r.road+1,r=>r.road+1+10*r.exit,'#b38b62');
        band(lo,hi,r=>-r.road+.24,r=>-r.road+.39,night?'#c881ff':'#ffcc69');
        band(lo,hi,r=>r.road-.39,r=>r.road-.24,night?'#37dbff':'#f3f6ff');
        c.fillStyle='#f4f7ff';c.beginPath();
        for(let i=lo+1;i<=hi;i++){
          const r=ribbon[i],b=ribbon[i-1];
          if(r.s%12!==0||r.z>165)continue;
          for(let x=-4;x<=4;x+=4){
            c.moveTo(r.sx+(x-.074)*r.k,r.sy);c.lineTo(r.sx+(x+.074)*r.k,r.sy);
            c.lineTo(b.sx+(x+.074)*b.k,b.sy);c.lineTo(b.sx+(x-.074)*b.k,b.sy);c.closePath();
          }
        }
        c.fill();
      }else{
        for(const x of [-3.6,-1,1,3.6])band(lo,hi,()=>x-.16,()=>x+.16,'#52382216');
      }
    }
    function road(){
      ribbon.length=0;
      for(let i=dir>0?rows.length-1:0;i>=0&&i<rows.length;i-=dir){
        const r=rows[i],z=r.z=(r.s-camS)*dir;
        if(z<=-4)break;
        r.k=F/Math.max(.55,z);
        r.sx=w*.5+(dir*(r.x-camX)-slope*z)*r.k;
        r.sy=horizon+(camY-r.y)*r.k;
        // A nearer hill hides the lower part of the road behind it.
        while(ribbon.length&&ribbon[ribbon.length-1].sy>=r.sy)ribbon.pop();
        ribbon.push(r);
        if(z<=.55)break;
      }
      let start=0;
      for(let i=1;i<ribbon.length;i++){
        const r=ribbon[i],b=ribbon[start];
        if(r.a!==b.a||r.paved!==b.paved||i===ribbon.length-1||r.sy>=h){
          pavement(start,i);start=i;
          if(r.sy>=h)break;
        }
      }
    }
    function rails(){
      let prev=null;
      for(let i=dir>0?rows.length-1:0;i>=0&&i<rows.length;i-=dir){
        const r=rows[i],z=(r.s-camS)*dir;
        if(z<1)break;
        if(z>138)continue;
        for(const side of [-1,1]){
          const lateral=side*(r.road+4.8)+(side>0?r.exit*9:0);
          const x=r.sx+dir*lateral*r.k,y=r.sy-.65*r.k;
          if(prev&&z<110){
            const x2=prev.sx+dir*(side*(prev.road+4.8)+(side>0?prev.exit*9:0))*prev.k;
            const y2=prev.sy-.65*prev.k;
            if(Math.min(x,x2)<w&&Math.max(x,x2)>0){
              polygon(c,r.a===4?'#40d0ff':r.paved?'#7b8692':'#695745',x,y,x2,y2,x2,y2+prev.k*.24,x,y+r.k*.24);
              c.fillStyle='#394453';c.fillRect(x,y,r.k*.16,.75*r.k);
              c.fillStyle=side<0?'#ffcc59':'#ff6943';c.fillRect(x,y-.14*r.k,.18*r.k,.18*r.k);
            }
          }
          if(r.paved&&r.s%36===0){
            const k=r.k;
            c.fillStyle=r.a===4?'#516697':'#566271';
            c.fillRect(x,y-k*7,Math.max(.7,k*.105),k*7.6);
            c.fillRect(x,y-k*7,-side*dir*k*3.4,Math.max(1,k*.13));
            c.fillStyle=r.a===4?'#79efff':'#edf8ff';
            c.fillRect(x-side*dir*2*k,y-k*6.87,-side*dir*k*1.4,.13*k);
          }
        }
        prev=r;
      }
    }
    function xy(g,s,offset){
      const z=(s-camS)*dir,k=F/Math.max(.7,z);
      return {x:w*.5+(dir*(R.center(g,s)+offset-camX)-slope*z)*k,
        y:horizon+(camY-R.height(g,s,offset))*k,k};
    }
    function drawItem(g,o){
      const z=dir*(o.s-camS);
      if(z<1.7||z>250)return;
      const {x,y,k}=xy(g,o.s,o.x);
      const t=o.type;
      if(o.img){
        const iw=k*o.width,ih=k*o.height;
        if(x+iw*.5<0||x-iw*.5>w)return;
        c.globalAlpha=clamp((230-z)/155,.09,1);
        c.drawImage(o.img,x-iw*.5,y-ih,iw,ih);c.globalAlpha=1;
        return;
      }
      if(t==='track'){
        if(z<60)dot(c,x,y,k*.12,k*.38,'#1c213969');
        return;
      }
      if(t==='ramp'){
        const base=xy(g,o.s-9,o.x),r=o.r;
        const X=base.x,Y=base.y,K=base.k;
        if(dir<0||base.y<y){c.fillStyle='#343941';c.fillRect(x-k*r,y-1.35*k,2*k*r,1.35*k);return}
        const top=y-1.35*k;
        polygon(c,'#33373d',x-r*k,top,x+r*k,top,X+r*K,Y,X-r*K,Y);
        for(let i=0;i<3;i++){
          const f=i*.29+.06,m=mix(x,X,f),p=mix(top,Y,f),len=r*mix(k,K,f),d=(Y-top)*.11;
          polygon(c,'#ffbd23',m-len*.82,p+d,m,p,m+len*.82,p+d,m+len*.82,p+d*1.66,m,p+d*.66,m-len*.82,p+d*1.66);
        }
        return;
      }
      if(x<-12*k||x>w+12*k)return;
      if(o.w){
        if(!traffic.naturalWidth)return;
        const row=t==='car'?0:t==='truck'?1:2;
        const size=k*5.55;
        c.drawImage(assets.shadow,x-1.72*k,y-.44*k,3.44*k,1.48*k);
        c.save();c.translate(x,y-k*(1.4+(o.disabled?Math.abs(Math.sin(o.disabled*4))*1.7:0)));
        if(o.disabled)c.rotate(o.angle);
        c.drawImage(traffic,o.color*144,row*144,144,144,-size*.5,-size*.5,size,size);
        if(o.braking&&!o.disabled){
          c.fillStyle='#ff3933';
          for(const d of [-1,1])c.fillRect(k*(d*o.w*.72-.21),k*.71,.42*k,.18*k);
        }else if(o.burst>0&&!o.disabled&&!o.finished){
          c.fillStyle='#20baff88';c.fillRect(-k,k*.95,2*k,k*.24);
          c.fillStyle='#a0faff';c.fillRect(-k*.79,k*.96,1.58*k,k*.11);
        }
        c.restore();
        if(o.rival&&!o.disabled&&!o.finished&&z<100){
          const scale=clamp(k*3.25,32,62);
          c.drawImage(nameplate(o.rival),x-scale*.5,y-k*2.1-scale*.42,scale,scale*.412);
        }
        return;
      }
      if(t==='tree'){c.drawImage(R.profile(g,o.s).a===3?assets.snow:assets.pine,x-2.5*k,y-9*k,5*k,9*k)}
      else if(t==='rock')c.drawImage(assets.rock,x-k*o.r,y-k*o.r*1.8,k*o.r*2,k*o.r*1.8);
      else if(t==='battery'||t==='nitro'){
        const lift=Math.sin(g.time*3+o.s)*.16;
        c.drawImage(assets[t],x-k*1.7,y-(3.24+lift)*k,3.4*k,3.4*k);
      }else if(t==='checkpoint'||t==='finish'||t==='station'||t==='exit'){
        const station=t==='station',exit=t==='exit',r=station?o.r:exit?0:10;
        const high=station?4:exit?3.6:6.45,top=y-high*k;
        c.fillStyle=station?'#30efa0':'#34485b';
        for(const side of [-1,1])c.fillRect(x+k*(r*side-.12),top,.24*k,high*k);
        c.fillRect(x-k*r,top,2*k*r,k*.31);
        const width=(exit?5:station?r*2.15:9)*k;
        c.drawImage(assets[t],x-width*.5,top-width*.105,width,width*.22);
        if(station){
          c.fillStyle='#58ffbd86';c.fillRect(x-k*r,y-k*.2,2*r*k,.24*k);
        }
      }else if(t==='mud')dot(c,x,y,k*o.r,k*.67,'#503627');
      else if(t==='log'){
        c.fillStyle='#62452e';c.fillRect(x-o.r*k,y-k,2*o.r*k,k);
        dot(c,x+o.r*k,y-k*.5,k*.18,k*.5,'#e5a76d');
      }else if(t==='barrier'){
        c.fillStyle='#ededec';c.fillRect(x-k*1.57,y-k,3.14*k,k);
        c.fillStyle='#fe6329';
        for(let i=-1;i<=1;i++)c.fillRect(x+k*(i-.24),y-k,.48*k,k);
      }
    }
    function vehicle(g,dt){
      const p=g.p,loc=xy(g,p.s,p.x),k=loc.k,x=loc.x;
      const lift=p.lift+p.ramp;
      const y=loc.y-k*(.76+lift+p.suspension);
      const spin=p.spin?1-p.spin/R.SPIN:0;
      let yaw=p.heading+p.slide+spin*TAU+(dir<0?Math.PI:0);
      const delta=((yaw/TAU%1+1.5)%1-.5)*360;
      const d=Math.abs(delta);
      let frame=(Math.round(yaw*48/TAU)%48+48)%48;
      if(d>1&&d<13.2&&Math.abs(d-7.5)>1.1)frame=48+(delta<0?4:0)+(d<3?0:d<5?1:d<9?2:3);
      const side=Math.abs(Math.sin(yaw)),wide=k*(2.08+2.54*side),deep=k*(2.08-.76*side);
      c.drawImage(assets.shadow,x-wide,loc.y+k*(.58-p.ramp)-deep,wide*2,deep*2);
      if(!truck.naturalWidth)return;
      c.save();c.translate(x,y);
      const roll=-(p.roll+p.bank)+(g.flip?Math.min(Math.PI,(2-g.respawn)*6):0);
      bank=mix(bank,roll,1-Math.exp(-dt*15));c.rotate(bank);
      const size=7.24*k;
      c.drawImage(truck,frame%8*256,Math.floor(frame/8)*192,256,192,-size*.5,-size*.375,size,size*.75);
      if(d<18){
        if(p.braking)dot(c,-yaw*3*k,.77*k,1.25*k,.16*k,'#ff202d9c');
        if(p.boosting)for(const side of [-1,1]){
          dot(c,(side*.79-delta*.053)*k,k*1.82,.64*k,.29*k,'#15baff88');
          dot(c,(side*.79-delta*.053)*k,k*1.8,.36*k,.09*k,'#b6faff');
        }
      }
      c.restore();
    }
    function burst(g,e){
      shake=e.kind==='land'?.15:.4;
      if(e.kind==='land')return;
      for(let i=0;i<13;i++)sparks.push({s:e.s??g.p.s,x:e.x??g.p.x,
        vx:(rand(i+37)-.5)*16,vy:rand(i*3)*9,age:0});
      if(sparks.length>32)sparks.splice(0,sparks.length-32);
    }
    function effects(g,dt,reduce){
      if(reduce){sparks.length=0;return}
      if(g.p.drift||g.p.spin){
        const {x,y,k}=xy(g,g.p.s,g.p.x);
        for(let i=0;i<6;i++){
          const offset=((g.time*2+i/6)%1);
          dot(c,x+k*(i%2?1:-1)*(.78+offset),y+k*(.64+offset*.4),k*(offset+.15),k*offset*.68,'#e7efff44');
        }
      }
      for(let i=sparks.length-1;i>=0;i--){
        const b=sparks[i],t=b.age+=dt;
        if(t>.48){sparks.splice(i,1);continue}
        const q=xy(g,b.s,b.x+b.vx*t);
        c.fillStyle=i%2?'#ffd565':'#fff4ce';c.fillRect(q.x,q.y-q.k*(1+b.vy*t-10*t*t),q.k*.15,2);
      }
    }
    function draw(g,dt,options){
      if(!g){if(!menu())return false;stats.render.frame++;return true}
      build(g);
      const p=g.p,prof=R.profile(g,p.s),a=prof.a;
      const reverse=p.v<-.5?-1:1,view=options.camera===2&&(p.spin||g.respawn)?0:options.camera;
      if(mode!==view||dir!==reverse)first=true;
      mode=view;dir=reverse;
      const hood=mode===2,back=hood?-1.18:mode===1?13:9.75;
      const height=hood?1.9:mode===1?6.4:4.23;
      const damp=first?1:1-Math.exp(-dt*14);
      const surface=R.height(g,p.s,p.x),base=R.center(g,p.s);
      const grade=(R.height(g,p.s+dir*20,p.x)-surface)/20;
      const lift=p.lift+p.ramp;
      const lens=h*(w<h?.71:.845)*(hood?.87:1)*(p.boosting&&!options.reduce?.85:1);
      F=first?lens:mix(F,lens,damp);
      camS=p.s-dir*back;
      const heading=R.tangent(g,p.s)+p.heading*.44;
      turn=first?heading:mix(turn,heading,1-Math.exp(-dt*20));
      camX=base+p.x-dir*back*turn;
      slope=dir*turn;
      const ground=surface-grade*back;
      const target=ground+height+lift*(hood?1:.6);
      camY=first?target:mix(camY,target,damp);
      const aim=h*(hood?.465:.405)+F*grade;
      horizon=first?aim:mix(horizon,aim,damp);
      if(!options.reduce&&shake>0){horizon+=Math.sin(g.time*96)*shake*h*.028;shake=Math.max(0,shake-dt*2)}
      first=false;
      const skyWidth=Math.max(w*1.32,h*2.16),skyHeight=skyWidth*390/1120;
      const skyY=horizon-skyHeight*.77;
      c.fillStyle=themes[a][3];c.fillRect(0,0,w,h);
      const backdrop=i=>{
        const img=assets.sky[i]??=sky(i);
        c.drawImage(img,w*.5-skyWidth*(w<h?.56:.5)-w*clamp(slope,-.6,.6)*.24,skyY,skyWidth,skyHeight);
      };
      if(prof.t>.005){backdrop(prof.b);c.globalAlpha=1-prof.t}
      backdrop(a);c.globalAlpha=1;
      road();
      c.fillStyle=grain;c.fillRect(0,horizon,w,h-horizon);
      rails();
      visible.length=0;
      for(const item of decor)visible.push(item);
      for(const o of g.objects){
        if(o.used&&o.type!=='station'&&o.type!=='ramp')continue;
        if(g.mode==='adventure'&&o.type==='checkpoint'&&Math.abs(o.s-g.finish)<60)continue;
        visible.push(o);
      }
      if(g.mode==='adventure')visible.push({type:'finish',x:0,s:g.finish});
      for(const car of g.cars)if(Math.abs(car.s-p.s)<270)visible.push(car);
      if(!options.reduce&&p.lift===0&&(p.drift||p.braking&&p.v>8)&&Math.abs(p.s-lastMark)>1.4){
        lastMark=p.s;
        for(const sign of [-1,1])marks.push({type:'track',s:p.s-1.8,x:p.x+sign});
        if(marks.length>30)marks.splice(0,2);
      }
      for(const mark of marks)visible.push(mark);
      visible.sort((l,r)=>dir*(r.s-l.s));
      for(const item of visible)drawItem(g,item);
      if(a===4){
        // Reuse a soft beam rather than relighting the whole road.
        const glow=assets.beam??=bitmap(192,96,c=>{
          const grad=c.createRadialGradient(96,48,8,96,48,48);
          grad.addColorStop(0,'#acdfff42');grad.addColorStop(1,'#acdfff00');
          c.fillStyle=grad;c.fillRect(0,0,192,96);
        });
        for(const offset of [-1,1]){
          const spot=xy(g,p.s+9,p.x+offset+p.heading*9);
          c.drawImage(glow,spot.x-spot.k*6,spot.y-spot.k*1.25,spot.k*12,spot.k*2.5);
        }
      }
      if(!hood)vehicle(g,dt);
      effects(g,dt,options.reduce);
      if(a===3&&!options.reduce){
        c.fillStyle='#ffffffbb';
        for(let i=0;i<46;i++)c.fillRect(rand(i)*w,(rand(i*3)+g.time*.48)%1*h,2,2);
      }
      if(p.boosting&&!options.reduce){
        c.strokeStyle='#80ddff9e';c.lineWidth=1.5;c.beginPath();
        for(let i=0;i<36;i++){
          const phase=rand(i)*TAU,r=.78+(g.time*2+i*.13)%1*.5;
          const dx=Math.cos(phase)*w*.5,dy=Math.sin(phase)*h*.5;
          c.moveTo(w*.5+r*dx,h*.5+r*dy);c.lineTo(w*.5+(r+.15)*dx,h*.5+(r+.15)*dy);
        }
        c.stroke();
      }
      stats.render.frame++;
      return true;
    }
    function reset(){first=true;bank=shake=lastMark=0;marks.length=sparks.length=0}
    return {draw,resize,stats,burst,reset,orbit(delta){angle+=delta},
      park(){reset();angle=0;course=null},
      dispose(){for(const img of [truck,traffic,garage])if(img)img.onload=null}
    };
  }
  return {view};
})();
