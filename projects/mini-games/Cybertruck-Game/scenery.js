// Procedural scenery. Static props share instanced meshes; only the visible
// stretch of road is tessellated, even on an endless run.
const Landscape = (() => {
  const T=THREE, R=Road, G=Garage, {mix,clamp,rand}=R;
  const C=hex=>new T.Color(hex);
  const palette=[
    [0x4285cc,0xffddb1,0x9ab2c5,0x566370,0x809868,0x7185a4],
    [0x258cd7,0xffe1a8,0xe1a474,0xc9915c,0xe1a066,0xc36c44],
    [0x3b8abb,0xffedbb,0xa9bfa3,0x998564,0x69844a,0x617a6e],
    [0x638cbf,0xe1efff,0xd1e5f8,0x9babbd,0xe0edfa,0x8aacca],
    [0x030920,0x8747b2,0x27336a,0x29354d,0x212d45,0x484079]
  ].map(row=>row.map(C));
  const point=(g,s,x=0,h=0)=>[R.center(g,s)+x,R.height(g,s,x)+h,-s];
  function sky(scene){
    const material=new T.ShaderMaterial({
      side:T.BackSide,depthWrite:false,fog:false,
      uniforms:{top:{value:C(0x061437)},horizon:{value:C(0x6591c0)},night:{value:1},sun:{value:new T.Vector3(.34,.24,-1).normalize()}},
      vertexShader:`varying vec3 dir;
        void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec3 dir;uniform vec3 top,horizon,sun; uniform float night;
        float hash(vec2 p){return fract(sin(dot(p,vec2(113.1,17.3)))*43758.54);}
        void main(){
          vec3 d=normalize(dir);float h=max(0.,d.y);
          vec3 col=mix(horizon,top,smoothstep(-.045,.46,h));
          col+=vec3(.14,.045,.006)*exp(-abs(h-.04)*19.)*(1.-night*.8);
          float a=distance(d,sun);vec3 shine=mix(vec3(1.,.84,.58),vec3(.56,.85,1.),night);
          col+=shine*(.22*exp(-a*6.)+.4*exp(-a*27.)+1.5*(1.-smoothstep(.034,.036,a)));
          if(night>.02){
          vec2 uv=d.xy*290.;
          col+=step(.996,hash(floor(uv)))*(1.-smoothstep(.04,.31,distance(fract(uv),vec2(.5))))*night*smoothstep(.04,.23,h)*.72;
          }
          gl_FragColor=vec4(col,1.);
          #include <colorspace_fragment>
        }`
    });
    const dome=new T.Mesh(new T.SphereGeometry(625,16,10),material);dome.renderOrder=10;
    scene.add(dome);return dome;
  }
  function asphalt(){
    const tex=G.texture((c,w,h)=>{
      const image=c.createImageData(w,h),pixels=image.data;
      for(let j=0;j<pixels.length;j+=4){
        const shade=202+Math.random()*34;
        pixels[j]=pixels[j+1]=pixels[j+2]=shade;
        pixels[j+3]=255;
      }
      c.putImageData(image,0,0);
    },256);
    tex.wrapS=tex.wrapT=T.RepeatWrapping;
    return tex;
  }
  const buildingMap=night=>G.texture((c,w,h)=>{
    c.fillStyle=night?'#203356':'#aec3d6';c.fillRect(0,0,w,h);
    for(let x=0;x<16;x++)for(let y=0;y<44;y++){
      const v=rand(x*56+y+134);
      c.fillStyle=night?(v>.69?(v>.92?'#ffca94':'#87dcff'):v>.5?'#31588a':'#101e3e')
        :(v>.95?'#ebf4ff':v>.65?'#7f9ebb':'#6288a8');
      c.fillRect(x*16+2,y*12+2,12,night?6:8);
    }
    for(let x=0;x<4;x++){
      c.fillStyle=night?'#0c1832':'#dde8f6';c.fillRect(x*64,0,3,h);
    }
  },256,528);
  const buildings=[buildingMap(false),buildingMap(true)];
  function instances(scene){
    const pool={},dummy=new T.Object3D();
    function add(key,geo,material,max){
      const o=new T.InstancedMesh(geo,material,max);
      o.count=0;o.frustumCulled=false;
      o.instanceMatrix.setUsage(T.DynamicDrawUsage);
      pool[key]=o;scene.add(o);
    }
    const box=new T.BoxGeometry();
    add('block',box,G.lit(0xffffff),1700);add('light',box,G.basic(0xffffff),1300);
    add('fir',new T.ConeGeometry(.5,1,7),G.lit(0xffffff),1450);
    add('peak',new T.ConeGeometry(.5,1,6),G.lit(0xffffff),320);
    add('rock',new T.DodecahedronGeometry(.5,0),G.lit(0xffffff),470);
    for(let i=0;i<2;i++)add('tower'+i,box,new T.MeshBasicMaterial({map:buildings[i]}),310);
    const col=C(0);
    function put(key,color,x,y,z,w,h,l,rx=0,ry=0,rz=0){
      const batch=pool[key],i=batch.count;
      if(i>=batch.instanceMatrix.count)return;
      dummy.position.set(x,y,z);dummy.scale.set(w,h,l);dummy.rotation.set(rx,ry,rz);
      dummy.updateMatrix();batch.setMatrixAt(i,dummy.matrix);
      batch.setColorAt(i,col.set(color));batch.count++;
    }
    function clear(){for(const b of Object.values(pool))b.count=0}
    function update(){
      for(const b of Object.values(pool)){
        if(!b.count)continue;
        for(const attr of [b.instanceMatrix,b.instanceColor]){
          attr.clearUpdateRanges();attr.addUpdateRange(0,b.count*attr.itemSize);
          attr.needsUpdate=true;
        }
      }
    }
    return {put,clear,update};
  }
  function tower(put,x,y,z,w,h,d,n,night){
    const tint=night?[0x9ac4ff,0x858cca,0x6685ad,0xaccdff]:[0xa8acb7,0xe3f2ff,0xefebe1,0xb4cbe1];
    put(night?'tower1':'tower0',tint[n%4],x,y+h/2-2,z,w,h+4,d);
    put('block',night?0x1c2745:0x989da4,x,y+h+.4,z,w*.81,1,d*.79);
    if(n%3===0){
      put('block',0x4c627a,x,y+h+4,z,.235,8,.235);
      put('light',0xff355a,x,y+h+8,z,.52,.5,.52);
    }
    if(night){
      const neon=[0x21d9ff,0xff4c9f,0x739bff,0xb469ff][n%4];
      put('light',neon,x,y+h,z,w+.15,.29,d+.18);
      if(n%3!==1)put('light',neon,x+w*.49,y+h*.54,z+d*.5,.22,h*.88,.22);
    }
  }
  function showcase(scene){
    const pool=instances(scene),put=pool.put;
    for(let i=0;i<110;i++){
      const a=i*2.40,r=71+rand(i)*105,x=r*Math.sin(a),z=r*Math.cos(a);
      tower(put,x,-9,z,6+rand(i+4)*12,9+rand(i+12)**2*20,8+rand(i+6)*9,i,true);
    }
    for(let i=0;i<54;i++){
      const a=i*Math.PI/27;
      put('peak',0x253e6a,Math.cos(a)*180,-12,Math.sin(a)*180,110,39+rand(i)*22,114,0,a);
    }
    for(let i=-11;i<=11;i++){
      put('light',i%5?0x3a5579:0x759cbb,i*2,.01,0,.014,.01,100);
      put('light',i%5?0x3a5579:0x759cbb,0,.01,i*2,100,.01,.014);
    }
    for(let i=0;i<140;i++){
      const a=i*Math.PI/70,r=17;
      put('block',0x131f32,r*Math.cos(a),.31,r*Math.sin(a),.35,.64,.83,0,-a);
      put('light',i%10===0?0xffffff:0x24caff,r*Math.cos(a),.65,r*Math.sin(a),.37,.045,.83,0,-a);
    }
    pool.update();
    const floor=G.mesh(scene,new T.PlaneGeometry(160,160),new T.MeshPhongMaterial({color:0x15243b,specular:0x456894,shininess:18,transparent:true,opacity:.88}),0,-.018,0);
    floor.rotation.x=-Math.PI/2;floor.renderOrder=-2;
    const pad=G.mesh(scene,new T.CircleGeometry(4.74,120),new T.MeshPhongMaterial({color:0x223149,specular:0x8096bc,shininess:36,transparent:true,opacity:.71}),0,.022,0);
    pad.rotation.x=-Math.PI/2;pad.renderOrder=-1;
    for(const [radius,thickness,color] of [[4.67,.044,0x35dbff],[4.78,.012,0x48b9ef],[5.16,.012,0x6689ad],[3.89,.012,0x658cb9]]){
      const o=G.mesh(scene,new T.RingGeometry(radius,radius+thickness,160),G.basic(color),0,.03,0);o.rotation.x=-Math.PI/2;
    }
    const rim=new T.PointLight(0x009aff,45,11);rim.position.set(1.8,1,3);scene.add(rim);
    const key=new T.PointLight(0xa2dfff,42,10);key.position.set(-3,3.1,-4);scene.add(key);
  }
  function terrain(scene){
    // One vertex-coloured indexed mesh: shoulders, verge, dirt and pavement.
    const rows=96, stride=31;
    const geo=new T.BufferGeometry(),indices=[];
    for(let i=0;i<rows;i++)for(let j=0;j<stride-1;j++){
      const a=i*stride+j;indices.push(a,a+1,a+stride,a+1,a+stride+1,a+stride);
    }
    geo.setIndex(indices);
    for(const [name,n] of [['position',3],['color',3],['uv',2]])
      geo.setAttribute(name,new T.BufferAttribute(new Float32Array((rows+1)*stride*n),n));
    const road=G.mesh(scene,geo,new T.MeshBasicMaterial({map:asphalt(),vertexColors:true,side:T.DoubleSide}));
    road.frustumCulled=false;
    const tmp=C(0),pave=C(0),grass=C(0);
    let lastStart;
    return function build(g,start,reset){
      const {position,color,uv}=geo.attributes;
      // Slide the retained strip and compute just the eight new rows ahead.
      const shift=(start-lastStart)/4;
      let first=0;
      if(!reset&&shift>0&&shift<=rows){
        for(const attr of [position,color,uv])attr.array.copyWithin(0,shift*stride*attr.itemSize);
        first=rows+1-shift;
      }
      lastStart=start;
      for(let i=first;i<=rows;i++){
        const s=start+i*4,center=R.center(g,s),w=R.width(g,s),e=R.exit(g,s);
        const {a,b,t}=R.profile(g,s);
        pave.copy(palette[a][3]).lerp(palette[b][3],t);
        grass.copy(palette[a][4]).lerp(palette[b][4],t);
        const offsets=[-240,-91,-44,-24,-16,-w-4,-w-1.1,-w-.04,-w,-w*.88,-w*.73,-w*.56,-w*.36,-w*.18,0,
          w*.18,w*.36,w*.56,w*.73,w*.88,w,w+.04,w+1.1,w+3.8*e+1.2,w+3.9*e+1.22,w+10*e+1.4,w+10*e+1.46,25,44,91,240];
        for(let j=0;j<stride;j++){
          const x=offsets[j],index=i*stride+j;
          const rough=Math.abs(x)>25?(Math.abs(x)-25)*.075*Math.sin(s/36+x*.5):0;
          position.setXYZ(index,center+x,R.height(g,s,x)+rough,-s);
          if(j>=8&&j<=20)tmp.copy(pave).multiplyScalar(1-(j%2)*.035);
          else if(j===24||j===25)tmp.copy(grass).lerp(C(0xb68e64),e);
          else if(j===7||j===21||j===6||j===22)tmp.copy(pave).multiplyScalar(1.18);
          else tmp.copy(grass).multiplyScalar(.86+rand(i+start/4+j)*.23);
          color.setXYZ(index,tmp.r,tmp.g,tmp.b);
          uv.setXY(index,x/14,s/14);
        }
      }
      position.needsUpdate=color.needsUpdate=uv.needsUpdate=true;
    };
  }
  function props(scene){
    const pool=instances(scene),put=pool.put,build=terrain(scene);
    let last=null;
    return function update(g,reset,tier){
      const base=Math.floor(g.p.s/32)*32;
      if(!reset&&last===base)return;
      last=base;pool.clear();build(g,base-64,reset);
      const end=base+(tier===0?240:316);
      const span=(key,col,s,len,x,y,w,h,x2=x)=>{
        const from=point(g,s,x,y),to=point(g,s+len,x2,y);
        const dx=to[0]-from[0],dy=to[1]-from[1];
        put(key,col,(from[0]+to[0])/2,(from[1]+to[1])/2,-s-len/2,w,h,Math.hypot(len,dx,dy)+.045,
          Math.atan2(dy,len),-Math.atan2(dx,len));
      };
      for(let s=base-60;s<end;s+=4){
        const a=R.profile(g,s).a,off=R.offroad(g,s),w=R.width(g,s),night=a===4;
        if(off<.65){
          for(const sign of [-1,1]){
            const x=sign*(w-.37);
            span('light',sign===-1?0xf9bf54:0xf5f7ec,s,4,x,.036,.132,.014,sign*(R.width(g,s+4)-.37));
          }
          if(s%12===0)for(const x of [-4,0,4])span('light',0xefefe4,s,4,x,.04,.14,.019);
          if(R.exit(g,s)>.05)span('light',0xffce53,s,4,w+1.1+R.exit(g,s)*4,.074,.155,.019,R.width(g,s+4)+1.1+R.exit(g,s+4)*4);
        }
        for(const k of [-1,1]){
          const j=k<0?0:1,x=R.limits(g,s)[j],x2=R.limits(g,s+4)[j];
          span('block',off>.55?0x6b5846:0x9098a4,s,4,x,.53,.18,.29,x2);
          const [px,y,z]=point(g,s,x);
          put('block',0x475364,px,y+.36,z,.16,.84,.18);
          if(s%12===0)put('light',night?0x26dfff:k<0?0xffb933:0xff6a39,px,y+.81,z,.19,.11,.12);
          if(night)span('light',k<0?0xb667ff:0x2dcaff,s,4,x,.732,.184,.067,x2);
          if(s%36===0&&off<.42){
            put('block',0x384454,px,y+4.25,z,.145,8.52,.145);
            put('block',0x495361,px-1.8*k,y+8.5,z,3.8,.155,.165);
            put('light',0xd7faff,px-3.3*k,y+8.39,z,1.9,.118,.44);
            if(night)put('light',0x6edeff,px,y+6,z,.175,4,.182);
          }
        }
      }
      for(let s=Math.floor((base-60)/12)*12;s<end+16;s+=12){
        const a=R.profile(g,s).a,urban=a===0||a===4;
        for(const k of [-1,1]){
          const n=Math.abs(Math.floor(s/12)+900)*2+(k+1)/2, r=rand(n),q=rand(n+30);
          const [x,y,z]=point(g,s,k*(24+q*18));
          if(urban){
            if(s%24===0){
              const h=11+rand(n*3.13)**2*(a===4?102:65);
              tower(put,x+k*6,y-3,z,10+q*9,h,12+r*8,n,a===4);
              tower(put,x+k*(35+q*53),y-5,z+16,20,23+r*75,21,n+17,a===4);
            }
            if(r>.43)pine(put,x,y,z,4+r*3,false);
          }else if(a===1){
            if(r>.33){
              put('rock',0xb05b39,x,y-1,z,7+r*14,6+r*12,9+r*5,0,q*4);
              put('rock',0xe58b52,x,y+1.9+r*4,z,6+r*10,2+r*5,7+r*4);
            }
            const cx=x-k*7;
            put('block',0x508447,cx,y+1.9,z,.48,4.2,.5);
            put('block',0x567e39,cx+.4,y+2,z,1.25,.41,.41);
            put('block',0x508447,cx+1,y+2.5,z,.41,1.3,.41);
          }else{
            for(let j=0;j<(tier===0?2:3);j++){
              const f=rand(n+j*.26);
              pine(put,x+k*(j*9-6),y-1,z+f*10,6+f*12,a===3);
            }
          }
          if(!urban&&s%24===0){
            const h=27+q*85,px=x+k*(59+q*48);
            put('peak',palette[a][5],px,y-1,z,85,h,109,0,q);
            if(a===3)put('peak',0xf4f8ff,px,y+h*.35,z,27,h*.32,35,0,q);
          }
          if(!urban)put('rock',a===3?0xd4e4f0:a===1?0xb97942:0x616e5f,x-k*8,y,z,2+q,1.3+r*4,3,0,n);
        }
      }
      pool.update();
    };
  }
  function pine(put,x,y,z,h,snow){
    put('block',0x5e4935,x,y+h*.22,z,h*.063,h*.52,h*.068);
    for(let j=0;j<3;j++){
      const w=h*(.47-.074*j);
      put('fir',snow?[0x30565c,0xc4d9ef,0xf3f8ff][j]:[0x194840,0x226449,0x36845c][j],x,y+h*(.415+j*.176),z,w,h*.495,w);
    }
  }
  const labelCache=new Map();
  function sign(parent,text,color,w,h,x,y,z){
    const key=color+text;
    if(!labelCache.has(key)){
      const map=G.texture((c,a,b)=>{
        c.fillStyle=color;c.fillRect(0,0,a,b);c.strokeStyle='#e5f6ff';c.lineWidth=8;
        c.strokeRect(11,11,a-22,b-22);c.textBaseline='middle';c.textAlign='center';
        c.fillStyle='#ffffff';c.font='bold 80px Arial';c.fillText(text,a/2,b*.53,a-45);
      },512,128);
      labelCache.set(key,new T.MeshBasicMaterial({map,side:T.DoubleSide}));
    }
    return G.mesh(parent,new T.PlaneGeometry(w,h),labelCache.get(key),x,y,z);
  }
  const prototypes=new Map();
  function model(o){
    const key=o.type+(o.color??'')+(o.r?.toFixed(1)??'')+(o.rival||'');
    if(prototypes.has(key))return prototypes.get(key).clone();
    const root=new T.Group(),box=(...v)=>G.box(root,...v);
    const light=G.basic(0x8cfcff),green=G.basic(0x48ff9b),hot=G.basic(0xffb735);
    const type=o.type;
    if(['truck','bus','car'].includes(type)){
      const v=G.traffic(type,o.color);
      if(o.rival){
        sign(v,o.rival.toUpperCase(),'#ad6500',2.65,.68,0,2.68,1.4).name='rival';
        G.box(v,light,0,.38,2.24,1.6,.11,.08).name='boost';
      }
      prototypes.set(key,v);return v.clone();
    }
    if(type==='tree'){
      G.mesh(root,new T.CylinderGeometry(.34,.55,6,7),0x624033,0,3,0);
      for(let i=0;i<3;i++)G.mesh(root,new T.ConeGeometry(2.25-i*.36,4,8),[0x1c543b,0x21784b,0x358c5a][i],0,4+i*1.6,0);
    }else if(type==='log'){
      G.mesh(root,new T.CylinderGeometry(.6,.6,o.r*2,10),0x643820,0,.55,0).rotation.z=Math.PI/2;
      for(const k of [-1,1])G.mesh(root,new T.CylinderGeometry(.53,.53,.073,10),0xdc9956,k*o.r,.55,0).rotation.z=Math.PI/2;
    }else if(type==='mud'){
      G.mesh(root,new T.CylinderGeometry(1,1,.095,12),0x523826,0,.052,0).scale.set(o.r,1,5);
    }else if(type==='barrier'){
      box(0xdadada,0,.56,0,3.16,1.12,1);
      for(let j=-1;j<=1;j++)box(0xef501c,j,.64,.02,.48,.96,1.05).rotation.z=-.29;
      box(hot,0,1.24,0,.21,.27,.22);
    }else if(type==='rock'){
      G.mesh(root,new T.DodecahedronGeometry(o.r,0),0x785544,0,.47,0).scale.set(1,1.24,1.13);
    }else if(type==='ramp'){
      const w=o.r;
      for(const k of [-1,1]){
        G.face(root,0x212733,[k*w,0,9],[k*w,0,0],[k*w,1.36,0]);
        G.line(root,hot,[w*k,.1,9],[w*k,1.4,0],.147);
      }
      G.face(root,0x343b48,[-w,0,9],[w,0,9],[w,1.35,0],[-w,1.35,0]);
      for(let i=0;i<3;i++)for(const k of [-1,1]){
        const z=1+i*2.4;
        G.line(root,hot,[0,1.42-.15*z,z],[k*w*.72,1.21-.15*z,z+1.4],.32,.119);
      }
    }else if(type==='station'){
      for(const k of [-1,1]){
        box(0x10353a,k*o.r,2,0,.37,4,.5);box(green,k*o.r,2,.268,.124,4,.04);
      }
      box(0x10353a,0,4,0,o.r*2+.52,1.44,.43);
      sign(root,'⚡ CHARGE','#007452',o.r*2+.3,1.36,0,4,.254);
      for(let i=0;i<4;i++)box(green,0,.145,1.58-i,o.r*1.86,.045,.094);
    }else if(type==='checkpoint'||type==='finish'){
      const finish=type==='finish';
      for(const k of [-1,1]){
        box(0x192a3d,k*10,3.24,0,.32,6.5,.42);
        box(finish?hot:light,k*10,3.24,.24,.133,6.5,.06);
      }
      box(0x152132,0,6.48,0,20,.38,.35);
      sign(root,finish?'FINISH':'CHECKPOINT',finish?'#de5711':'#126697',9.1,1.91,0,6.49,.28);
      if(finish)for(let i=0;i<28;i++)for(let j=0;j<2;j++)box((i+j)%2?0xf8f6e3:0x171a20,i*.68-9.18,.119,j*.62,.685,.04,.622);
    }else if(type==='exit'){
      box(0x627681,0,1.8,0,.14,3.6,.21);
      sign(root,'TRAIL  ↗','#00684e',4.75,1.36,0,3.58,.14);
    }else{
      const energy=type==='battery',m=energy?green:light;
      const ring=G.mesh(root,new T.TorusGeometry(.891,.067,6,energy?30:4),m,0,1.46,0);
      ring.rotation.z=energy?0:Math.PI/2;
      if(energy){
        G.face(root,m,[.21,2.15,0],[-.39,1.365,0],[.12,1.365,0]);
        G.face(root,m,[-.15,.77,0],[.387,1.58,0],[-.109,1.58,0]);
      }else for(let j=0;j<2;j++)for(const k of [-1,1])
        G.line(root,m,[0,1.92-j*.36,0],[k*.39,1.57-j*.36,0],.134);
      G.glow(root,energy?0x05ff76:0x00aaff,0,1.46,-.1,3.7,3.8,.77);
    }
    G.bake(root);prototypes.set(key,root);return root.clone();
  }
  // A decal conforming to the road works on both the unlit road material
  // and the dirt shoulder. Two short beams spread into one low beam.
  function headlights(scene){
    const pattern=G.texture((c,w,h)=>{
      for(let row=0;row<h;row++){
        const t=1-row/h,spread=.056+.32*t;
        for(const side of [-1,1]){
          const center=w*(.5+side*(.067+t*.035)),r=w*spread;
          const band=c.createLinearGradient(center-r,0,center+r,0);
          const alpha=Math.sin(Math.PI*Math.pow(t,.57))**2;
          band.addColorStop(0,'rgba(255,255,255,0)');
          band.addColorStop(.5,'rgba(255,255,255,'+alpha+')');
          band.addColorStop(1,'rgba(255,255,255,0)');
          c.fillStyle=band;c.fillRect(0,row,w,1);
        }
      }
    },256,256);
    const plane=new T.PlaneGeometry(1,1,6,14);
    const light=G.mesh(scene,plane,new T.MeshBasicMaterial({color:0xb5dfff,map:pattern,
      transparent:true,side:T.DoubleSide,blending:T.AdditiveBlending,depthWrite:false}));
    light.frustumCulled=false;
    return function project(g,yaw,strength){
      const p=g.p;
      light.visible=strength>.04&&p.lift<.92&&!g.flip;
      if(!light.visible)return;
      light.material.opacity=strength*.56*(1-p.lift);
      const x0=R.center(g,p.s)+p.x,dx=-Math.sin(yaw),ds=Math.cos(yaw);
      const {position,uv}=plane.attributes;
      for(let i=0;i<position.count;i++){
        const z=2.48+uv.getY(i)*21, lateral=(uv.getX(i)-.5)*10;
        const s=p.s+ds*z-dx*lateral,x=x0+dx*z+ds*lateral;
        position.setXYZ(i,x,R.height(g,s,x-R.center(g,s))+.055,-s);
      }
      position.needsUpdate=true;
    };
  }
  function view(canvas){
    const renderer=new T.WebGLRenderer({canvas,antialias:false,alpha:false,powerPreference:'low-power'});
    const scene=new T.Scene(),cam=new T.PerspectiveCamera(60,1,.08,800),dome=sky(scene);
    const uniforms=dome.material.uniforms;
    const sun=new T.DirectionalLight(0xfff1d9,2.1);
    sun.position.set(-52,76,-38);
    const ambient=new T.HemisphereLight(0xe4f4ff,0xc1b8c8,1.76);
    scene.add(ambient,sun);
    scene.fog=new T.FogExp2(0x7287bd,.0034);
    const car=Truck.build();scene.add(car.group);
    const lot=new T.Group();scene.add(lot);
    const parked={suspension:0,wheel:0,steer:0,roll:0,lift:0};
    const driving=new T.Group();scene.add(driving);
    const world=new T.Group();driving.add(world);
    let build=null,beam=null,lastGame=null,lastCam=-1,first=true,shake=0,tier=1,previousTier=-1;
    const nodes=new Map(),driveFX=new T.Group();driving.add(driveFX);
    const effects=[];
    const debris=new T.BoxGeometry(.07,.07,.48),rubber=new T.PlaneGeometry(.17,1);
    const skid=new T.MeshBasicMaterial({color:0x171920,transparent:true,opacity:.65,depthWrite:false,side:T.DoubleSide});
    const marks=new T.InstancedMesh(rubber,skid,48),mark=new T.Object3D();
    marks.frustumCulled=false;marks.count=0;driving.add(marks);
    let nextMark=0;
    const sparkMat=G.basic(0xffbb3b);
    const tireSmoke=new T.SpriteMaterial({map:G.halo,color:0xede7dc,transparent:true,depthWrite:false,opacity:.45});
    const weather=new T.BufferGeometry(),flakes=new Float32Array(420*3);
    for(let i=0;i<flakes.length;i++)flakes[i]=(Math.random()-.5)*44;
    weather.setAttribute('position',new T.BufferAttribute(flakes,3));
    const snow=new T.Points(weather,new T.PointsMaterial({color:0xffffff,size:.104,transparent:true,opacity:.78}));
    snow.frustumCulled=false;driving.add(snow);
    function resize(width,height){
      if(canvas.width===width&&canvas.height===height&&cam.aspect===innerWidth/innerHeight)return;
      renderer.setSize(width,height,false);
      cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();first=true;
    }
    const target=new T.Vector3(),eye=new T.Vector3(),look=new T.Vector3();
    function position(g,s,x=0,h=0){return new T.Vector3(...point(g,s,x,h))}
    const parkedAngle=.845;
    let angle=parkedAngle;
    function orbit(delta){angle+=delta}
    function menu(){
      if(!lot.children.length)showcase(lot);
      lot.visible=true;driving.visible=false;
      const narrow=(innerWidth<740&&innerHeight>530)||innerWidth/innerHeight<1.04;
      const ratio=innerWidth/innerHeight;
      const a=angle;
      let dist=narrow?Math.max(13.8,10.5/ratio):Math.max(10.65,16.9/ratio);
      // Fit the projected corners of the body within the available menu space.
      for(const x of [-1.09,1.09])for(const z of [-2.71,3]){
        const horizontal=Math.abs(z*Math.sin(a)-x*Math.cos(a));
        const depth=x*Math.sin(a)+z*Math.cos(a);
        const fit=horizontal/(Math.tan(16*Math.PI/180)*ratio*(narrow?.88:.555))-depth;
        dist=Math.max(dist,fit+.2);
      }
      cam.fov=32;cam.position.set(-Math.sin(a)*dist,2.83,-Math.cos(a)*dist);
      cam.setViewOffset(innerWidth,innerHeight,narrow?0:-innerWidth*.192,narrow?innerHeight*.107:-innerHeight*.064,innerWidth,innerHeight);
      cam.lookAt(0,.95,0);cam.updateProjectionMatrix();
      uniforms.top.value.set(0x010420);uniforms.horizon.value.set(0x72b7ef);
      uniforms.sun.value.set(.41,.24,1).normalize();uniforms.night.value=1;
      scene.fog.color.set(0x1c4173);scene.fog.density=.0072;
      sun.intensity=2;ambient.intensity=1.58;
      car.group.visible=true;car.group.position.set(0,.032,0);car.group.rotation.set(0,0,0);
      car.pose(parked);
      lastCam=-1;
    }
    // Keep a single terrain buffer and one set of instance batches. New
    // stages only swap the visible items and refill the same buffers.
    function clearWorld(g){
      for(const node of nodes.values())world.remove(node);
      nodes.clear();driveFX.clear();effects.length=marks.count=nextMark=0;
      lastGame=g;first=true;shake=0;lastCam=-1;markPos=0;
    }
    function traffic(g){
      const all=[...g.cars,...g.objects];
      if(g.mode==='adventure'){
        if(g.destination?.s!==g.finish)g.destination={type:'finish',s:g.finish,x:0};
        all.push(g.destination);
      }
      const keep=new Set();
      for(const o of all){
        if(o.s<g.p.s-48||o.s>g.p.s+(tier===0?196:272)||(o.used&&o.type!=='station'&&o.type!=='ramp')||
          (o.type==='checkpoint'&&Math.abs(o.s-g.finish)<60&&g.mode==='adventure'))continue;
        keep.add(o);
        let node=nodes.get(o);
        if(!node){
          node=model(o);nodes.set(o,node);world.add(node);
          if(o.w)node.brakes=node.getObjectByName('brakes');
          if(o.rival){node.tag=node.getObjectByName('rival');node.boost=node.getObjectByName('boost')}
        }
        node.position.set(...point(g,o.s,o.x));
        node.rotation.y=-Math.atan(R.tangent(g,o.s))+(o.angle||0);
        node.rotation.x=Math.atan((R.height(g,o.s+2,o.x)-R.height(g,o.s-2,o.x))*.25);
        if(o.w)node.brakes.visible=!!o.braking&&!o.disabled;
        if(node.tag){
          node.tag.visible=!o.disabled&&!o.finished;
          node.boost.visible=node.tag.visible&&o.burst>0&&!o.braking;
        }
        node.rotation.z=0;
        if(o.disabled){
          node.position.y+=Math.max(0,Math.sin(Math.min(Math.PI,o.disabled*4)))*1.35;
          node.rotation.z=Math.min(1.5,o.disabled*2)*o.sign;
        }
        if(o.type==='nitro'||o.type==='battery'){
          node.position.y+=Math.sin(g.time*3+o.s)*.136;
          node.rotation.y+=Math.sin(g.time*2+o.s)*.46;
        }
      }
      for(const [o,node] of nodes)if(!keep.has(o)){world.remove(node);nodes.delete(o)}
    }
    function particle(pos,vel,life,smoke){
      if(effects.length>=(tier===0?10:24))return;
      const o=smoke?new T.Sprite(tireSmoke):new T.Mesh(debris,sparkMat);
      o.position.copy(pos);if(!smoke)o.lookAt(pos.clone().add(vel));
      driveFX.add(o);effects.push({o,vel,life,smoke});
    }
    function burst(g,e){
      shake=e.kind==='land'?.25:e.kind==='take'?.48:.76;
      if(e.kind==='land')return;
      for(let i=0;i<(tier===0?5:12);i++)particle(position(g,e.s??g.p.s,e.x??g.p.x,1),
        new T.Vector3((Math.random()-.5)*17,Math.random()*8,(Math.random()-.3)*19),.38+Math.random()*.41,false);
    }
    let markPos=0;
    function particles(g,dt,reduce){
      const p=g.p;
      if(!reduce&&(p.drift||p.braking&&p.v>8)&&p.lift<.15&&Math.abs(p.s-markPos)>(tier===0?2.4:1.4)){
        const length=clamp(Math.abs(p.s-markPos),.85,3.2);
        markPos=p.s;
        for(const k of [-1,1]){
          const x=p.x+k-p.slide*1.6,s=p.s-1.95;
          particle(position(g,s,x,.31),new T.Vector3(k*1.2,1.35,1.6),.6,true);
          mark.position.set(...point(g,s,x,.09));
          mark.rotation.set(-Math.PI/2,-Math.atan(R.tangent(g,s))-p.heading,0,'YXZ');
          mark.scale.y=length*1.28;mark.updateMatrix();
          marks.setMatrixAt(nextMark,mark.matrix);
          nextMark=(nextMark+1)%48;marks.count=Math.min(48,marks.count+1);
          marks.instanceMatrix.needsUpdate=true;
        }
      }
      for(let i=effects.length-1;i>=0;i--){
        const e=effects[i];e.life-=dt;
        if(e.life<=0){driveFX.remove(e.o);effects.splice(i,1);continue}
        e.o.position.addScaledVector(e.vel,dt);
        if(e.smoke)e.o.scale.setScalar(.3+3*Math.sin(e.life*4));
        else e.vel.y-=13*dt;
      }
    }
    function race(g,dt,options){
      const reset=lastGame!==g;
      if(reset)clearWorld(g);
      if(!build)build=props(world);
      driving.visible=true;lot.visible=false;
      const p=g.p,s=p.s,reduce=options.reduce,mode=options.camera;
      build(g,reset||previousTier!==tier,tier);previousTier=tier;traffic(g);particles(g,dt,reduce);
      const {a,b,t}=R.profile(g,s), night=(a===4?1-t:0)+(b===4?t:0);
      const dusk=clamp((s%R.MILE/R.MILE-.72)*3.45,0,1)*(a===3?.85:.22);
      uniforms.top.value.copy(palette[a][0]).lerp(palette[b][0],t).lerp(C(0x392b64),dusk);
      uniforms.horizon.value.copy(palette[a][1]).lerp(palette[b][1],t).lerp(C(0xff9071),dusk);
      uniforms.night.value=night;uniforms.sun.value.set(.43,.32-dusk*.3,-1).normalize();
      ambient.intensity=1.86-night*.77;sun.intensity=2.05-night*1.49;
      scene.fog.color.copy(palette[a][2]).lerp(palette[b][2],t);
      scene.fog.density=(tier===0?.008:.0056)+night*.0012;
      snow.visible=a===3&&!reduce;
      if(snow.visible){
        const count=tier===0?90:tier===1?180:420;
        weather.setDrawRange(0,count);
        for(let i=1;i<count*3;i+=3){flakes[i]-=dt*6;if(flakes[i]<-8)flakes[i]=20}
        snow.position.set(R.center(g,s),R.height(g,s),-s-8);weather.attributes.position.needsUpdate=true;
      }
      const spin=p.spin?1-p.spin/R.SPIN:0,baseYaw=-Math.atan(R.tangent(g,s));
      const crash=g.respawn?(2-g.respawn):0;
      car.pose(p);
      const lift=p.lift+p.ramp;
      car.group.position.set(...point(g,s,p.x,lift+(g.flip?Math.min(.95,crash*2):0)));
      car.group.rotation.order='YXZ';
      car.group.rotation.set(p.pitch+Math.min(1,p.ramp*3)*.149,baseYaw-p.heading-p.slide-spin*2*Math.PI+crash*.6,
        p.roll+p.bank+(g.flip?Math.min(Math.PI,crash*6):0));
      const lamps=Math.max(night,dusk*.32);
      if(lamps>.04&&!beam)beam=headlights(driving);
      if(beam)beam(g,car.group.rotation.y,lamps);
      car.group.visible=mode!==2||!!p.spin||!!g.respawn;
      const reversing=p.v<-.5,dir=reversing?-1:1;
      const back=(mode===2&&!p.spin&&!g.respawn?-1.05:mode===1?12.9:9.64)+Math.min(1,Math.abs(p.v)*.012);
      const h=mode===2&&!p.spin&&!g.respawn?1.91:mode===1?6.7:4.32;
      const y=R.height(g,s,p.x);
      const sx=R.center(g,s)+p.x;
      const side=R.tangent(g,s)+p.heading*.56;
      eye.set(sx-dir*back*side,y+h+lift*(mode===2?1:.61),-s+dir*back);
      eye.y=Math.max(eye.y,R.height(g,s-dir*back,p.x)+1.37);
      const ahead=mode===2?25:16;
      look.copy(position(g,s+dir*ahead,p.x*.94,mode===2?1.45:1.1));
      look.y=mix(look.y,y+1.25,.36)+lift*.46;
      look.x+=p.heading*dir*2.2;
      const snap=first||lastCam!==mode||Math.abs(cam.position.z-eye.z)>35;
      if(snap){cam.clearViewOffset();cam.position.copy(eye);target.copy(look)}
      // Follow forward travel directly so boost and a rough landing cannot
      // pull the camera many metres behind the truck.
      const damp=1-Math.exp(-dt*(mode===2?22:11));
      cam.position.lerp(eye,damp);cam.position.z=eye.z;
      target.lerp(look,damp);target.z=look.z;
      if(!reduce&&shake>0){cam.position.x+=shake*(Math.random()-.5);cam.position.y+=shake*(Math.random()-.5)}
      shake=Math.max(0,shake-dt*2.3);
      cam.lookAt(target);
      const fov=(mode===2?72:61)+(p.boosting&&!reduce?10:0)+Math.min(5,Math.abs(p.v)*.07)+(innerWidth<innerHeight?10:0);
      cam.fov=snap?fov:mix(cam.fov,fov,1-Math.exp(-dt*5));cam.updateProjectionMatrix();
      first=false;lastCam=mode;
    }
    return {
      draw(g,dt,options,detail){
        tier=detail;
        if(g)race(g,dt,options);else menu();
        dome.position.copy(cam.position);renderer.render(scene,cam);
      },
      burst, orbit, resize, reset(){first=true},park(){angle=parkedAngle;clearWorld(null)},
      dispose(){renderer.dispose();renderer.forceContextLoss()},
      stats:renderer.info
    };
  }
  return {view};
})();
