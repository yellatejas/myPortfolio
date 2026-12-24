// All meshes are authored in metres. Forward is local -Z.
const Garage = (() => {
  const T=THREE, boxGeo=new T.BoxGeometry(), materials=new Map();
  const lit=(color)=>new T.MeshLambertMaterial({color,side:T.DoubleSide});
  const basic=color=>new T.MeshBasicMaterial({color,side:T.DoubleSide});
  function mat(m){
    if(m.isMaterial)return m;
    if(!materials.has(m))materials.set(m,lit(m));
    return materials.get(m);
  }
  function mesh(parent,geo,m,x=0,y=0,z=0){
    const obj=new T.Mesh(geo,mat(m));
    obj.position.set(x,y,z);parent.add(obj);return obj;
  }
  function box(parent,m,x,y,z,w,h,l){
    const o=mesh(parent,boxGeo,m,x,y,z);
    o.scale.set(w,h,l);return o;
  }
  function face(parent,m,...points){
    const pos=[];
    for(let i=1;i<points.length-1;i++)pos.push(...points[0],...points[i],...points[i+1]);
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.computeVertexNormals();
    return mesh(parent,geo,m);
  }
  function line(parent,m,a,b,w,h=w){
    const delta=new T.Vector3(...b).sub(new T.Vector3(...a));
    const o=box(parent,m,0,0,0,w,h,delta.length());
    o.position.set(...a).addScaledVector(delta,.5);
    o.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),delta.normalize());return o;
  }
  // Merge rigid parts once. A wheel or a traffic car then costs just a few draws.
  // Put the different solid paint colours into the vertex buffer. Wheels,
  // traffic and signs share two palette materials regardless of colour.
  const diffuse=lit(0xffffff),unlit=basic(0xffffff);
  diffuse.vertexColors=unlit.vertexColors=true;
  function bake(root){
    const groups=new Map();
    root.updateMatrixWorld(true);
    const inv=root.matrixWorld.clone().invert();
    const keep=[];
    for(const o of root.children){
      if(!o.isMesh||o.material.map){keep.push(o);continue}
      const source=o.material;
      const m=source.isMeshLambertMaterial?diffuse:source.isMeshBasicMaterial?unlit:source;
      if(!groups.has(m))groups.set(m,{pos:[],norm:[],col:[]});
      const {pos,norm,col}=groups.get(m), geo=o.geometry;
      const transform=new T.Matrix4().multiplyMatrices(inv,o.matrixWorld);
      const nmat=new T.Matrix3().getNormalMatrix(transform);
      const v=new T.Vector3(),a=geo.attributes;
      for(let i=0;i<(geo.index?.count||a.position.count);i++){
        if(m.vertexColors)col.push(source.color.r,source.color.g,source.color.b);
        const j=geo.index?geo.index.getX(i):i;
        v.fromBufferAttribute(a.position,j).applyMatrix4(transform);pos.push(v.x,v.y,v.z);
        v.fromBufferAttribute(a.normal,j).applyNormalMatrix(nmat);norm.push(v.x,v.y,v.z);
      }
    }
    root.clear();
    for(const o of keep)root.add(o);
    groups.forEach(({pos,norm,col},m)=>{
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
      g.setAttribute('normal',new T.Float32BufferAttribute(norm,3));
      if(col.length)g.setAttribute('color',new T.Float32BufferAttribute(col,3));
      mesh(root,g,m);
    });
    return root;
  }
  function texture(draw,w=128,h=w){
    const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
    draw(canvas.getContext('2d'),w,h);
    const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;return tex;
  }
  const halo=texture((c,w)=>{
    const grad=c.createRadialGradient(64,64,0,64,64,64);
    for(const [t,a] of [[0,1],[.15,.74],[.4,.27],[.7,.07],[1,0]])grad.addColorStop(t,'rgba(255,255,255,'+a+')');
    c.fillStyle=grad;c.fillRect(0,0,w,w);
  });
  function glow(group,color,x,y,z,w,h,opacity=.7){
    const light=new T.Sprite(new T.SpriteMaterial({map:halo,color,transparent:true,opacity,depthWrite:false,blending:T.AdditiveBlending}));
    light.scale.set(w,h,1);light.position.set(x,y,z);group.add(light);return light;
  }
  const shade=texture((c,w)=>{
    for(let i=0;i<32;i++){
      c.fillStyle='rgba(0,0,0,.071)';c.fillRect(i*.88,i*.65,w-i*1.76,w-i*1.3);
    }
  });
  function shadow(group,w,l){
    const o=mesh(group,new T.PlaneGeometry(w,l),new T.MeshBasicMaterial({transparent:true,map:shade,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}),0,.045,0);
    o.rotation.x=-Math.PI/2;return o;
  }
  const glass=lit(0x102337),black=0x10151c,trim=0x252b32;
  const white=basic(0xe7fcff),red=basic(0xae0c22),stop=basic(0xff3b32);
  const paints=[0x1588db,0xe73536,0xf5b92b,0xe2ebed,0x4a5668,0x24ae95,0xd65a27];
  function traffic(type,color){
    const m=new T.Group(),bus=type==='bus',truck=type==='truck',w=bus||truck?2.4:1.93;
    const l=bus?9.9:truck?7.15:4.42,paint=paints[color];
    box(m,black,0,.445,0,w*.9,.38,l*.95);
    if(bus||truck){
      box(m,paint,0,1.343,0,w,1.62,l);
      box(m,bus?paint:0xe4e7ea,0,2.36,truck?1:0,w-.06,1.62,truck?l-2:l);
      box(m,glass,0,2,-l/2+.4,w+.02,1.045,.86);
      if(bus){
        box(m,glass,0,2.246,0,w+.024,1.045,l+.014);
        for(let j=-4;j<=4;j++)box(m,trim,0,2.243,j*1.093,w+.04,1.056,.071);
        box(m,0xd3eefc,0,1.49,0,w+.027,.16,l+.03);
      }else{
        box(m,0xc9d2db,0,1.52,1.085,w+.02,1.56,l-2.1);
        box(m,trim,0,1.89,l/2,.03,2.41,.047);
        for(const k of [-1,1])box(m,trim,k*.9,1.91,l/2,.035,2.36,.046);
      }
    }else{
      box(m,paint,0,.746,0,w,.603,l);
      box(m,paint,0,1.045,-.02,w-.056,.087,l-.15);
      box(m,paint,0,1.501,.118,1.52,.059,1.6);
      for(const k of [-1,1]){
        const a=[k*.875,1.069,-1.43],b=[k*.754,1.503,-.675],
          c=[k*.754,1.503,.915],d=[k*.879,1.067,1.688];
        face(m,glass,a,b,c,d);
        line(m,paint,a,b,.068);line(m,paint,b,c,.072);line(m,paint,c,d,.125);
        line(m,trim,[k*.884,1.082,.151],[k*.772,1.481,.177],.074);
        box(m,paint,k*.969,1.128,-.978,.204,.111,.164);
        box(m,trim,k*.97,.5,0,.018,.078,2.47);
        for(const z of [-.04,.984])box(m,trim,k*.969,.926,z,.018,.036,.168);
      }
      face(m,glass,[-.875,1.069,-1.43],[.875,1.069,-1.43],[.754,1.503,-.675],[-.754,1.503,-.675]);
      face(m,glass,[-.879,1.067,1.688],[.879,1.067,1.688],[.754,1.503,.915],[-.754,1.503,.915]);
      box(m,paint,0,1.08,2.056,w-.057,.047,.156);
      box(m,trim,0,.728,l/2+.024,.656,.236,.044);
      box(m,trim,0,.512,l/2+.032,w-.072,.052,.026);
    }
    box(m,black,0,.467,l/2,w,.18,.062);
    box(m,0xf4f4e8,0,.719,l/2+.057,.415,.127,.02);
    for(const k of [-1,1]){
      box(m,red,w*.361*k,.92,l/2+.028,w*.238,.148,.074);
      box(m,white,w*.36*k,.876,-l/2-.02,w*.247,.13,.062);
      for(const axle of [-1,1]){
        const z=axle*l*.315;
        mesh(m,new T.CylinderGeometry(.39,.39,.25,10),black,k*w*.458,.4,z).rotation.z=Math.PI/2;
        mesh(m,new T.CylinderGeometry(.228,.228,.28,10),0x778795,k*w*.46,.4,z).rotation.z=Math.PI/2;
      }
    }
    bake(m);shadow(m,w*1.6,l*1.29);
    const lamps=new T.Group();lamps.name='brakes';
    for(const k of [-1,1])box(lamps,stop,w*.361*k,.92,l/2+.07,w*.225,.122,.01);
    box(lamps,stop,0,bus||truck?3.05:1.454,bus||truck?l/2+.02:1.028,.489,.04,.026);
    bake(lamps);lamps.visible=false;m.add(lamps);
    return m;
  }
  return {box,mesh,face,line,bake,texture,glow,shadow,basic,lit,traffic,halo};
})();
