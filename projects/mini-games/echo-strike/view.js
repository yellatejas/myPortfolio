// A bounded Canvas 2D renderer. The depth buffer is shared by wall strips,
// combatants and the pickups. Textures and animation frames are baked once.
const ArenaView=(()=>{
  const A=Arena,blue='#4ad9ff',red='#ff6947',gold='#ffd150';
  function surface(w,h){
    const c=document.createElement('canvas');c.width=w;c.height=h;
    return c.getContext('2d');
  }
  function image(file,format='png'){
    const im=new Image();im.src='art/'+file+'.'+format;return im;
  }
  const sky=image('arenas'),rifle=image('carbine'),squads=image('squads');
  const held=['primary','secondary','melee'].map(name=>image('held-'+name,'webp'));
  function box(c,col,x,y,w,h){c.fillStyle=col;c.fillRect(x,y,w,h)}
  function poly(c,col,...p){
    c.beginPath();c.moveTo(p[0],p[1]);
    for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
    c.closePath();c.fillStyle=col;c.fill();
  }
  function line(c,col,width,...p){
    c.beginPath();c.moveTo(p[0],p[1]);
    for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
    c.strokeStyle=col;c.lineWidth=width;c.stroke();
  }
  function gradient(c,top,bottom,a=0,b=256){
    const s=c.createLinearGradient(0,a,0,b);s.addColorStop(0,top);s.addColorStop(1,bottom);return s;
  }
  function texture(map,tile,side,variant){
    const c=surface(256,256),night=map===2,sand=map===1;
    const ink=night?'#10192f':'#1f2932',accent=night?'#24ddff':sand?'#ffb431':'#fd611c';
    const light=night?'#567196':sand?'#ecd4ad':'#dce4e5',shade=night?'#263855':sand?'#a0826b':'#859299';
    const iron=gradient(c,night?'#3c486d':sand?'#7b6759':'#5e707f',night?'#12182c':sand?'#372b27':'#26303b');
    box(c,ink,0,0,256,256);
    if(tile===2){
      box(c,gradient(c,night?'#90496b':sand?'#d98137':'#ef672a',night?'#321e4a':sand?'#843d22':'#9b3215'),3,3,250,250);
      for(let x=12;x<248;x+=19){
        box(c,'#140c1c55',x,18,10,218);box(c,'#ffddd844',x+10,18,2,218);
        box(c,'#10162955',x,18,2,218);
      }
      for(const y of [8,236]){box(c,ink,5,y,246,11);box(c,'#bfc4cb88',7,y,242,2)}
      for(const x of [7,222])for(const y of [10,202]){
        poly(c,ink,x,y,x+26,y,x+26,y+24,x+14,y+36,x,y+36);
        box(c,'#677883',x+6,y+6,14,10);
      }
      box(c,'#15222bdd',41,52,77,42);box(c,'#fbf6e8',45,58,68,4);
      c.font='bold 21px monospace';c.fillStyle='#ebeae4';c.fillText('X-'+(variant?'71':'28'),48,85);
      for(let n=0;n<3;n++){const x=146+n*23;poly(c,'#ffe7bbaa',x,183,x+18,153,x+33,153,x+15,183)}
      box(c,'#fff0c64a',8,20,240,4);
    }else if(tile===1){
      box(c,gradient(c,light,shade),3,4,250,244);
      poly(c,'#ffffff30',4,5,248,5,248,36,206,76,4,76);
      const y=variant?158:74;
      box(c,accent,4,y,248,18);box(c,'#121a25aa',4,y+20,248,5);
      for(const i of [5,227]){
        poly(c,ink,i,2,i+24,2,i+24,36,i+14,48,i+14,175,i+24,186,i+24,252,i,252);
        box(c,'#819099',i+4,7,6,175);
      }
      line(c,'#12233699',3,30,26,178,26,200,48,225,48);
      line(c,'#e3e9ea77',1,30,28,178,28,200,50,225,50);
      box(c,ink,35,189,72,22);box(c,night?accent:'#a6efff',40,193,45,4);
      for(let n=0;n<7;n++)box(c,ink,130+n*11,191,7,16);
      if(variant){
        c.fillStyle=ink;c.font='bold 64px Arial';c.fillText(['A','B','C'][map]+'1',47,132);
        box(c,ink,49,70,40,6);
      }else{
        for(let j=0;j<2;j++){const u=50+j*44;poly(c,ink,u,117,u+26,117,u+47,141,u+26,165,u,165,u+21,141)}
      }
    }else{
      box(c,iron,3,3,250,240);
      for(let j=0;j<7;j++){
        const y=26+j*28;
        box(c,ink,20,y,216,15);box(c,'#cadfef40',20,y+15,216,2);
        box(c,'#0004',20,y,216,6);
      }
      for(const x of [6,222]){
        box(c,iron,x,12,28,245);box(c,'#101522',x+10,24,8,160);
        box(c,accent,x+11,30,6,tile===3?75:24);
      }
      if(tile===4){
        box(c,iron,30,68,196,148);box(c,accent,30,75,196,5);
        box(c,'#13223599',40,92,176,78);
        c.fillStyle=light;c.font='bold 25px Arial';c.fillText(A.maps[map].toUpperCase(),51,134);
        box(c,'#0007',35,196,184,8);
      }else{
        poly(c,iron,14,13,57,13,244,209,244,242,202,242,14,45);
        line(c,'#9eafb977',3,55,14,244,211);
        for(let j=0;j<4;j++)box(c,accent,183+j*10,27,6,14);
      }
    }
    for(let n=0;n<2100;n++){
      const x=(n*43.769+n*n*.02)%256,y=(n*n*3.272+n*61.31)%256;
      box(c,n%2?'#fff1':'#0d182221',x,y,n%41===0?9:1.6,1.5);
    }
    for(const x of [9,238])for(const y of [7,224]){
      box(c,'#0e141b',x,y,7,7);box(c,'#b3b7b9',x+1,y+1,4,4);
    }
    box(c,ink,0,243,256,13);box(c,'#fcfded60',0,2,256,3);
    box(c,gradient(c,'#05091300','#04091777',207,256),0,207,256,49);
    if(side)box(c,night?'#060f2855':sand?'#321a134a':'#0a203a55',0,0,256,256);
    return c.canvas;
  }

  function create(canvas,radar){
    const ctx=canvas.getContext('2d',{alpha:false}),r=radar.getContext('2d');
    let w,h,depth,textures,tiles,map=-1,floor,quality=1;
    const hit={};
    function resize(q=quality){
      quality=q;
      const ww=canvas.clientWidth||innerWidth,hh=canvas.clientHeight||innerHeight;
      const scale=Math.min(1.35,1136/ww,Math.sqrt(670000/(ww*hh)))*q;
      w=canvas.width=Math.round(ww*scale);h=canvas.height=Math.round(hh*scale);
      depth=new Float32Array(w);floor=null;
    }
    function prepare(g){
      if(!w)resize();
      if(map===g.map)return;
      map=g.map;floor=null;
      textures=[];
      for(let j=0;j<16;j++)textures.push(texture(map,1+(j>>2),j&2,j&1));
      const mini=surface(A.W*12,A.H*12);
      box(mini,'#050f1bbe',0,0,324,228);
      for(let i=0;i<g.grid.length;i++){
        const x=i%A.W*12,y=Math.floor(i/A.W)*12;
        if(g.grid[i])box(mini,g.grid[i]===4?'#758594':'#708697cc',x,y,12,12);
        else if(i%2===0)box(mini,'#b9e1ff0d',x,y,12,12);
      }
      tiles=mini.canvas;
    }
    function minimap(g){
      const p=g.player;
      r.clearRect(0,0,324,228);r.drawImage(tiles,0,0);r.save();r.scale(12,12);
      for(const kit of g.kits)if(!kit.timer){
        box(r,'#61eba8',kit.x-.3,kit.y-.09,.6,.18);box(r,'#61eba8',kit.x-.09,kit.y-.3,.18,.6);
      }
      if(g.mode===1)for(const f of g.flags){
        const col=f.team?red:blue;
        box(r,col,f.x-.48,f.y-1,1,.6);box(r,col,f.x-.48,f.y-.4,.12,.83);
      }
      for(const t of A.markers(g)){
        const x=t.x,y=t.y;
        poly(r,gold,x,y-.65,x+.65,y,x,y+.65,x-.65,y);
        if(g.task.key==='hold'){r.beginPath();r.arc(x,y,1.6,0,A.TAU);r.lineWidth=.12;r.strokeStyle=gold;r.stroke()}
      }
      for(const a of g.actors){
        if(a===p||!a.hp)continue;
        const foe=A.hostile(g,p,a);
        if(foe&&!a.spotted&&!a.carrier&&!(Math.abs(A.wrap(A.angle(p,a)-p.yaw))<.78&&A.clear(g,p,a)))continue;
        r.beginPath();r.arc(a.x,a.y,.36,0,A.TAU);r.fillStyle=foe?red:blue;r.fill();
      }
      r.translate(p.x,p.y);r.rotate(p.yaw);poly(r,'#dffaff29',0,0,4,-3,4,3);
      poly(r,'#01101f',1.06,0,-.69,-.75,-.48,0,-.69,.75);
      poly(r,'#fff',.88,0,-.5,-.57,-.3,0,-.5,.57);r.restore();
    }
    function draw(g,reduce){
      prepare(g);
      const p=g.player,cs=Math.cos(p.yaw),sn=Math.sin(p.yaw),cx=w/2;
      const kick=reduce?0:p.flash/.085,bob=reduce?0:Math.min(1,p.travel*.35);
      const zoom=reduce?Number(p.focus):p.zoom;
      const focal=Math.max(w*.569,h*.606)*(1+zoom*(p.item.zoom-1))*(g.dashTime>0&&!reduce?.91:1);
      const shake=reduce?0:g.shake*Math.sin(g.time*106)*4;
      const hz=h*.5+p.pitch*focal+Math.sin(p.walk*2)*bob*1.6+shake+kick*h*.005;
      const eye=p.hp?A.EYE:.31;
      const skyColor=['#8aabc9','#ce8561','#101838'][map];
      box(ctx,skyColor,0,0,w,h);
      if(sky.naturalWidth){
        const strip=sky.naturalHeight/3;
        const sh=Math.max(w*.43,h*.69),sw=sh*3;
        const slide=Math.sin(p.yaw)*.38*(sw-w);
        ctx.drawImage(sky,0,strip*map+1,sky.naturalWidth,strip-2,(w-sw)*.5+slide,hz-sh*.72,sw,sh);
      }
      if(!floor){
        const ink=[['#afb6bb','#46505a'],['#c9a381','#674432'],['#394e75','#10172c']][map];
        floor=gradient(ctx,ink[0],ink[1],h*.44,h*1.025);
      }
      box(ctx,floor,0,Math.floor(hz),w,Math.max(0,h-hz+1));
      // Clip floor markings and objective rings at the near plane before projecting.
      function ground(ax,ay,bx,by,col,width,z=0){
        const x=ax-p.x,y=ay-p.y,u=bx-p.x,v=by-p.y;
        let d=cs*x+sn*y,e=cs*u+sn*v,a=cs*y-sn*x,b=cs*v-sn*u;
        const near=.22;
        if(d<near&&e<near)return;
        if(d<near){a+=(b-a)*(near-d)/(e-d);d=near}
        if(e<near){b+=(a-b)*(near-e)/(d-e);e=near}
        const f=(eye-z)*focal;
        line(ctx,col,width,cx+a*focal/d,hz+f/d,cx+b*focal/e,hz+f/e);
      }
      for(let i=1;i<A.W;i++)ground(i,1,i,A.H-1,'#0a162c45',1);
      for(let j=1;j<A.H;j++)ground(1,j,A.W-1,j,'#0a162c45',1);
      for(const y of [8.18,10.82]){
        ground(1,y,A.W-1,y,map===2?'#61e9ffad':'#fff7daac',2);
        for(let x=1;x<A.W-1;x+=2)ground(x,y+.082,x+1.2,y+.082,map===2?'#7af6ff':'#e47e27',2);
      }
      function ring(o,radius,color){
        for(let j=0;j<32;j++){
          const a=j*A.TAU/32,b=(j+1)*A.TAU/32;
          ground(o.x+Math.cos(a)*radius,o.y+Math.sin(a)*radius,o.x+Math.cos(b)*radius,o.y+Math.sin(b)*radius,color,3);
        }
      }
      if(g.mode===1){ring({x:2.5,y:9.5},.81,blue);ring({x:24.5,y:9.5},.81,red)}
      const markers=A.markers(g);
      for(const m of markers)ring(m,g.task.key==='hold'?1.6:.72,gold);
      // Use perpendicular depth so verticals remain straight at the edge of the view.
      const heights=[0,1.3,.97,1.5,1.07];
      ctx.imageSmoothingEnabled=false;
      for(let i=0;i<w;i++){
        const q=(i+.5-cx)/focal;
        const d=depth[i]=A.cast(g,p.x,p.y,cs-sn*q,sn+cs*q,hit);
        const scale=focal/d,base=hz+eye*scale;
        const top=Math.floor(base-heights[hit.tile]*scale),bottom=Math.ceil(base);
        if(top>h||bottom<0)continue;
        const tex=textures[(hit.tile-1)*4+hit.side*2+((hit.i+hit.j)&1)];
        ctx.drawImage(tex,Math.min(255,Math.floor(256*hit.u)),0,1,256,i,top,1,bottom-top);
        if(d>4){
          ctx.globalAlpha=Math.min(.37,(d-4)*.021);
          box(ctx,skyColor,i,top,1,bottom-top);ctx.globalAlpha=1;
        }
        if(bottom<h)box(ctx,'#080f1a36',i,bottom,1,Math.max(1,scale*.032));
      }
      ctx.imageSmoothingEnabled=true;
      const sprites=[];
      function project(obj,type){
        const x=obj.x-p.x,y=obj.y-p.y,d=cs*x+sn*y;
        if(d<.08)return;
        const scale=focal/d,u=cx+(cs*y-sn*x)*scale;
        if(u+scale*.48<0||u-scale*.48>w)return;
        sprites.push({obj,type,d,u,scale,v:hz+eye*scale});
      }
      for(const a of g.actors)if(a!==p&&a.hp)project(a,'bot');
      for(const k of g.kits)if(!k.timer)project(k,'kit');
      if(g.mode===1)for(const f of g.flags)if(f.carrier<0)project(f,'flag');
      for(const m of markers)project(m,'marker');
      const tags=[];
      for(const {obj:a,type,d,u,scale:s,v} of sprites.sort((a,b)=>b.d-a.d)){
        const start=Math.max(0,Math.floor(u-s*.36)),end=Math.min(w,Math.ceil(u+s*.42));
        ctx.save();ctx.beginPath();
        let seen=false;
        for(let i=start;i<end;){
          if(depth[i]<d-.01){i++;continue}
          const x=i;
          while(i<end&&depth[i]>=d-.01)i++;
          ctx.rect(x,0,i-x,h);seen=true;
        }
        if(!seen){ctx.restore();continue}
        ctx.clip();ctx.translate(u,v);ctx.scale(s,s);
        ctx.beginPath();ctx.ellipse(0,0,.24,.054,0,0,A.TAU);ctx.fillStyle='#0005';ctx.fill();
        if(type==='bot'){
          const enemy=A.hostile(g,p,a),col=enemy?red:blue;
          const back=Math.cos(a.yaw-p.yaw)>.32;
          // The two rows contain enemy and allied armor. Alternate the
          // leading foot with a mirrored stride between the ready poses.
          const phase=a.travel>.1?Math.floor(a.walk*1.19)%4:0;
          const colIndex=(back?2:0)+(phase&1);
          ctx.save();
          if(a.shield)ctx.globalAlpha=.61;
          if(!enemy&&d<1.45&&Math.abs(u-cx)<s*.17)ctx.globalAlpha*=A.clamp(d-.48,.16,.85);
          if(phase===3)ctx.scale(-1,1);
          if(squads.naturalWidth){
            ctx.drawImage(squads,colIndex*384+40,enemy?2:514,304,502,-.241,-.77,.482,.793);
          }else{
            box(ctx,col,-.13,-.73,.26,.68);
          }
          ctx.restore();
          if(a.hit)line(ctx,'#fff',.017,-.14,-.62,0,-.53,.13,-.6);
          if(a.flash&&!back){
            poly(ctx,'#ffd868',0,-.68,.024,-.54,.135,-.58,.049,-.5,.071,-.43,-.02,-.48,-.115,-.45,-.056,-.54);
            box(ctx,'#fff',-.025,-.545,.05,.05);
          }
          if(a.carrier){
            line(ctx,'#ece7cc',.016,.14,-.48,.14,-1.13);
            poly(ctx,enemy?blue:red,.14,-1.13,.4,-1.1,.4,-.92,.14,-.98);
          }
          if(u>=0&&u<w&&depth[Math.floor(u)]>=d-.02)tags.push({a,u,v:v-.81*s,col,d});
        }else if(type==='kit'){
          box(ctx,'#173841',-.16,-.24,.32,.22);box(ctx,'#31bd82',-.15,-.22,.3,.16);
          box(ctx,'#f8fff5',-.06,-.15,.12,.036);box(ctx,'white',-.018,-.194,.036,.12);
          box(ctx,'#defff4',-.08,-.26,.16,.026);
        }else if(type==='flag'){
          const col=a.team?red:blue;
          box(ctx,'#23334a',-.2,-.07,.4,.07);box(ctx,col,-.16,-.09,.32,.04);
          box(ctx,'#e1ecff',-.018,-1.23,.036,1.2);
          poly(ctx,col,0,-1.23,.4,-1.17,.34,-1.02,.4,-.9,0,-.94);
          box(ctx,'#fff',.1,-1.11,.155,.029);
        }else{
          box(ctx,'#ffbb372e',-.17,-1.45,.34,1.45);box(ctx,gold,-.2,-.06,.4,.05);
          const y=-.51+.045*Math.sin(g.time*3);
          poly(ctx,gold,0,y-.18,.135,y,0,y+.18,-.135,y);
          poly(ctx,'#462c09',0,y-.08,.06,y,0,y+.08,-.06,y);
        }
        ctx.restore();
      }
      for(const {a,u,v,col,d} of tags){
        if(v<0||d>17)continue;
        const bar=A.clamp(focal*.4/d,21,55);
        box(ctx,'#07101bc7',u-bar/2-1,v-5,bar+2,5);box(ctx,col,u-bar/2,v-4,bar*a.hp/100,3);
        if(d<9||a.carrier){
          ctx.font='bold 12px DM, sans-serif';ctx.textAlign='center';
          const label=a.shield?'SHIELD':a.name;
          ctx.strokeStyle='#07101cd9';ctx.lineWidth=3;ctx.strokeText(label,u,v-9);
          ctx.fillStyle='white';ctx.fillText(label,u,v-9);
        }
      }
      for(const t of g.trails){
        const ax=t.toX-p.x,ay=t.toY-p.y,d=cs*ax+sn*ay;
        if(d<.1)continue;
        const x=cx+(cs*ay-sn*ax)*focal/d,y=hz+(eye-t.z)*focal/d;
        if(x<0||x>=w||depth[Math.floor(x)]+.12<d)continue;
        ctx.globalAlpha=t.life/.09;
        if(t.wall){
          const size=Math.min(9,1+.027*focal/d);
          line(ctx,'#ffbd57',1,x-size,y+size,x+size,y-size);
          line(ctx,'#ffecb2',1,x-size*1.6,y-size,x+size*.5,y+size*.5);
        }
        if(!t.id&&t.life>.052)line(ctx,p.item.tier>0?p.item.color+'99':'#ffe8af77',1,cx+w*.07,h*.66,x,y);
        ctx.globalAlpha=1;
      }
      if(p.hp){
        weapon(ctx,w,h,p,bob,kick,g.time,zoom,reduce);
        if(g.shake>.1){
          ctx.save();ctx.translate(cx,h*.5);ctx.rotate(g.hitDir);ctx.translate(0,-Math.min(h,w)*.19);
          poly(ctx,'#ff3a22',-15,5,0,-5,15,5,0,2);ctx.restore();
        }
      }
      const goals=[];
      if(g.mode===1){
        const own=g.flags[0],foe=g.flags[1];
        if(!A.home(own))goals.push([own,own.carrier<0?'RETURN':'INTERCEPT',blue]);
        if(p.carrier)goals.push([{x:2.5,y:9.5},'BASE',blue]);
        else goals.push([foe,foe.carrier>=0?'ESCORT':'STEAL',red]);
      }
      if(markers.length){
        const k=g.task.key;
        const nearest=markers.reduce((a,b)=>A.distance(a,p)<A.distance(b,p)?a:b);
        goals.push([nearest,k==='cores'?(g.count===3?'EXTRACT':'CORE'):k==='hold'?'ZONE':'RELAY',gold]);
      }
      const positions=[];
      for(const [o,label,col] of goals){
        const bearing=A.wrap(A.angle(p,o)-p.yaw);
        const x=A.clamp(cx+Math.tan(A.clamp(bearing,-1.42,1.42))*focal,61,w-61);
        const left=x<=62,right=x>=w-62;
        const y=h*.327+positions.filter(u=>Math.abs(u-x)<118).length*37;
        positions.push(x);
        const text=(left?'◀  ':'')+label+'  '+Math.round(A.distance(p,o)*2.6)+'m'+(right?'  ▶':'');
        ctx.font='800 12px DM, sans-serif';ctx.textAlign='center';
        const size=ctx.measureText(text).width+14;
        box(ctx,'#081221c9',x-size/2,y-17,size,24);ctx.fillStyle=col;ctx.fillText(text,x,y);
        poly(ctx,col,x-6,y+8,x,y+14,x+6,y+8);
      }
    }
    return {draw,minimap,resize,prepare};
  }
  // The sight is centered on the same projection as the weapon ray.
  // Bake it at high resolution once so zooming adds only one draw call.
  let optic;
  function reflexSight(){
    const c=surface(520,680);
    c.translate(260,145);
    const black='#0c1019',edge='#637181',orange='#f76b24';
    const body=gradient(c,'#59606b','#161720',99,450);
    const lens=[-110,100,-110,-62,-74,-102,74,-102,110,-62,110,100,-110,100];
    poly(c,body,-135,104,135,104,185,530,-185,530);
    poly(c,black,-112,138,112,138,145,528,-145,528);
    for(let i=0;i<7;i++){
      const y=188+i*48,x=98+4*i;
      box(c,'#414955',-x,y,x*2,28);box(c,'#7b7d7e',-x,y,x*2,5);
      box(c,'#232834',-x,y+12,x*2,15);
    }
    for(const sign of [-1,1]){
      c.save();c.scale(sign,1);
      poly(c,black,119,105,165,114,199,229,259,530,169,530);
      poly(c,'#c7c4b9',138,147,162,150,204,365,175,355);
      poly(c,orange,155,245,184,251,190,278,161,272);
      line(c,'#ebe0c5',4,141,148,177,354);
      box(c,black,124,-26,33,99);box(c,edge,129,-18,25,81);
      for(let i=0;i<10;i++)box(c,black,132,-12+7*i,22,4);
      c.restore();
    }
    c.lineJoin='round';
    poly(c,gradient(c,'#4590b328','#e7beb60d',-97,98),...lens);
    line(c,black,54,...lens);line(c,'#96928c',42,...lens);
    line(c,'#333844',38,...lens);line(c,'#191c24',23,...lens);
    line(c,'#070c13',10,...lens);line(c,'#b7e7ec5c',3,-88,-54,-62,-77,42,-77);
    poly(c,'#232b35',-144,83,144,83,144,146,103,173,-103,173,-144,146);
    line(c,'#72767c',5,-138,86,138,86);
    box(c,black,-79,101,158,51);box(c,orange,-65,113,130,23);
    for(let i=0;i<5;i++)box(c,'#ffce62',-56+i*24,118,16,13);
    for(const x of [-112,112]){
      box(c,black,x-12,109,24,24);box(c,edge,x-8,113,16,16);box(c,black,x-6,119,12,4);
    }
    return c.canvas;
  }
  // Separate first-person sprites use their own authoring gutters. Read just
  // one cell on each frame, keeping the weapon art out of the wall pass.
  const rowHeight=[307,304,304];
  function inHand(c,item,x,y,width,height){
    const atlas=held[item.slot],stride=rowHeight[item.slot];
    if(atlas.naturalWidth)c.drawImage(atlas,item.index%2*512,item.tier*stride+2,512,stride-4,x,y,width,height);
  }
  function blade(c,w,h,p,bob,drop,reduce){
    const width=Math.min(w*.89,Math.max(.70*h,Math.min(.88*h,.455*w))),height=.59*width;
    const t=p.swing>0?1-p.swing/.29:0;
    const arc=Math.sin(t*Math.PI),motion=arc*(reduce?.18:1);
    if(arc>.15){
      // A short slash on the reticle makes the timing readable on touch.
      c.save();c.translate(w*.5,h*.49);c.globalAlpha=arc*.68;
      const reach=Math.min(w,h)*.235;
      c.beginPath();c.moveTo(-reach,reach*.18);
      c.quadraticCurveTo(0,-reach*.14,reach,-reach*.38);
      c.quadraticCurveTo(0,-reach*.04,-reach,reach*.18);
      c.fillStyle=p.item.color;c.fill();c.restore();
    }
    c.save();
    c.translate(w*.5+width*(.74-motion*.43)+Math.sin(p.walk)*bob*5,
      h+height*(.11+drop+motion*.06)+Math.cos(p.walk*2)*bob*3);
    c.rotate(.115+motion*(.5-t)*1.23);
    inHand(c,p.item,-width*.72,-height,width,height);
    c.restore();
  }
  function weapon(c,w,h,p,bob,kick,time,zoom,reduce){
    const item=p.item,drop=reduce?0:p.swap/.14*.56;
    if(p.slot===2){blade(c,w,h,p,bob,drop,reduce);return}
    if(zoom>=.5){
      optic=optic||reflexSight();
      const scale=Math.max(h*.00098,Math.min(h*.001075,w*.00155));
      const cy=h/2-kick*4+(1-zoom)*h*.48;
      c.drawImage(optic,w/2-260*scale,cy-145*scale,520*scale,680*scale);
      if(item.tier)box(c,item.color,w/2-scale*62,cy+114*scale,124*scale,21*scale);
      return;
    }
    const reload=p.reload?Math.sin(Math.PI*p.reload/item.reload):0;
    const starter=item.id===0,pistol=p.slot===1;
    const width=pistol?Math.min(w*.92,Math.max(h*.61,Math.min(h*.78,w*.41))):Math.max(.8*h,w*.56);
    const height=width*(starter?2/3:.594);
    const offset=starter?.015:pistol?-.122:-.063;
    const x=w*.5+(offset-zoom*.19)*width+Math.sin(p.walk)*bob*6;
    const rest=starter?h*.526:h-height*(pistol?.928:.84);
    const y=rest+zoom*h*.41+(reload*.54+drop)*height+Math.cos(p.walk*2)*bob*3;
    c.save();c.translate(x+kick*8,y-kick*7);c.rotate(reload*.22+kick*.02);
    if(starter&&rifle.naturalWidth)c.drawImage(rifle,0,0,width,height);
    else inHand(c,item,0,0,width,height);
    if(p.flash>.036){
      c.translate(width*(starter?.081:pistol?.22:.18),height*(pistol?.105:.19));c.rotate(time*50);
      const z=h*.052;
      poly(c,item.tier?item.color+'cb':'#ff9d1ba3',-z*1.7,0,-z*.3,-z*.2,0,-z*1.2,z*.23,-z*.24,z,0,z*.24,z*.2,0,z,-z*.23,z*.2);
      poly(c,'#fff9ba',-z*.45,0,0,-z*.6,z*.7,0,0,z*.46);
    }
    c.restore();
  }
  return {create};
})();
