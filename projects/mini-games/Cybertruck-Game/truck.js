// Production wheelbase and overhangs, in metres. The body is built from
// folded sheets around open wheel wells, on a separately sprung chassis.
const Truck = (() => {
  const T=THREE, G=Garage;
  const TRACK=.886, AXLE=1.8175, FRONT=-2.696, REAR=2.987;
  const coal=0x11151b, liner=0x080a0d,clad=0x262930,strip=0x191b20;
  const pearl=G.basic(0xf8ffff),red=G.basic(0xff1835),ice=G.basic(0x83f3ff);
  const lens=G.basic(0x47030b), marker=G.basic(0xff7a16);
  // A procedural horizon follows the view vector. No cubemap renders,
  // extra scene passes or per-pixel multi-tap blur are needed.
  function skin(kind){
    return new T.ShaderMaterial({
      side:T.DoubleSide,transparent:kind===2,depthWrite:kind!==2,uniforms:{kind:{value:kind}},
      vertexShader:`
        varying vec3 world, n, local;
        void main(){
          local=position;
          world=(modelMatrix*vec4(position,1.)).xyz;
          n=normalize(vec3(vec4(normalMatrix*normal,0.)*viewMatrix));
          gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
        }`,
      fragmentShader:`
        uniform float kind;
        varying vec3 world, n, local;
        float grain(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
        float band(float v,float a,float b,float f){return smoothstep(a-f,a+f,v)*(1.-smoothstep(b-f,b+f,v));}
        void main(){
          vec3 view=normalize(cameraPosition-world);
          vec3 N=normalize(n);
          if(dot(N,view)<0.) N=-N;
          float grazing=pow(1.-max(0.,dot(N,view)),3.);
          vec3 r=reflect(-view,N);
          float skyline=smoothstep(-.055,.22,r.y+.06*sin(r.z*13.));
          vec3 scene=mix(vec3(.019,.029,.05),vec3(.11,.19,.32),skyline);
          vec3 color;
          if(kind>1.5){
            float dark=kind>2.5?.42:.73;
            float glow=band(r.y+.17*r.x,.26,.52,.16);
            color=dark*(vec3(.004,.009,.014)+scene*(.24+.47*grazing)+
              vec3(.043,.086,.14)*(max(0.,r.y)+glow*.34));
            float building=band(r.z+.4*r.x+.36*local.y,.75,1.07,.035);
            float horizon=1.-smoothstep(.31,.78,r.y);
            color*=.61+.28*building+.27*horizon;
            color+=vec3(.13,.17,.24)*grazing;
            color+=vec3(.048,.064,.087)*band(r.x+r.y*.4,-.57,-.43,.024);
            color+=vec3(.046,.062,.068)*band(r.y-.29*r.z,.882,.892,.006);
          }else{
            float axis=local.x+local.z;
            float wave=sin(axis*5.+local.y*.7)*.008+sin(axis*17.+local.y*2.)*.002;
            r.y+=wave;
            float h=r.y+r.x*.09+r.z*.045;
            float value=.23+.23*smoothstep(-.24,.45,h)+.18*band(h,-.11,.15,.13)
              +.14*band(h,.45,.96,.2)-.115*band(h,-.42,-.25,.116);
            float strip=band(r.x*.79+r.z*.55+.05*local.y,-.64,-.36,.12)
              +band(r.x*.53-r.z*.88,.13,.26,.085);
            value+=.164*strip+.075*sin(4.6*r.z+local.y*2.3);
            value+=.11*band(h+.11*axis,.09,.19,.13)-.088*band(h-.07*axis,-.16,-.12,.116);
            value+=.034*sin(local.y*5.5+axis*.16);
            float streak=grain(vec2(floor(axis*12.),floor(local.y*1580.)));
            value+=(streak-.5)*.016+(grain(gl_FragCoord.xy)-.5)*.011;
            color=vec3(.96,.98,1.)*value+scene*.29;
            color*=.69+.36*smoothstep(.35,1.15,local.y);
            color+=vec3(.14,.17,.2)*grazing;
            if(kind>.5)color*=.72;
            else if(kind<-.5)color*=1.4;
          }
          gl_FragColor=vec4(color,kind==2.0 ? 0.74 : 1.0);
          #include <colorspace_fragment>
        }`
    });
  }
  function makeWheel(){
    const tire=new T.Group(),spokes=0x31363c,lip=0x424851;
    const rubber=new T.MeshPhongMaterial({color:0x15171a,specular:0x303339,shininess:12});
    function ring(inner,outer,x,m,segments=28){
      const o=G.mesh(tire,new T.RingGeometry(inner,outer,segments),m,x);
      o.rotation.y=Math.PI/2;return o;
    }
    // Revolve a rounded cross-section for tread shoulders and raised sidewall.
    const profile=[[.256,-.153],[.388,-.149],[.439,-.114],[.439,.114],
      [.404,.151],[.352,.16],[.256,.155]];
    const belt=G.mesh(tire,new T.LatheGeometry(profile.map(([r,x])=>new T.Vector2(r,x)),28),rubber);
    belt.rotation.z=-Math.PI/2;
    const radial=(r,a,x)=>[x,r*Math.cos(a),r*Math.sin(a)];
    // A segmented shoulder gives the tread a silhouette at driving scale.
    for(let j=0;j<24;j++){
      const a=j*Math.PI/12;
      const o=G.box(tire,0x222529,...radial(.418,a,.132),.044,.05,.054);
      o.rotation.set(a,.14,0);
    }
    ring(.35,.358,.162,0x25282d);
    ring(0,.268,.105,liner);ring(.099,.208,.115,0x585b5f);
    ring(.235,.265,.148,spokes,28);ring(.249,.255,.154,lip,28);
    ring(.078,.112,.158,strip,14);ring(0,.078,.163,clad,14);ring(.066,.072,.166,lip,14);
    for(let j=0;j<7;j++){
      const a=j*2*Math.PI/7;
      const loc=(r,t,x)=>radial(r,a+t,x);
      const spoke=[loc(.078,-.29,.171),loc(.218,-.224,.147),loc(.259,-.206,.154),
        loc(.259,.206,.154),loc(.218,.224,.147),loc(.078,.29,.171)];
      G.face(tire,spokes,...spoke);
      G.face(tire,0x22272c,loc(.106,-.193,.17),loc(.232,-.149,.155),loc(.232,.149,.155),loc(.106,.193,.17));
      for(const k of [-1,1]){
        G.line(tire,lip,loc(.093,k*.29,.173),loc(.24,k*.217,.156),.01,.009);
        G.line(tire,strip,loc(.107,k*.29,.15),loc(.248,k*.298,.143),.018,.025);
      }
      G.line(tire,0x515962,loc(.253,-.19,.159),loc(.253,.19,.159),.006);
    }
    for(let j=0;j<6;j++){
      const a=j*Math.PI/3;
      G.face(tire,0x626872,radial(.043,a,.168),radial(.055,a-.21,.168),
        radial(.067,a,.168),radial(.055,a+.21,.168));
    }
    return G.bake(tire);
  }
  function build(){
    const steel=skin(0),fold=skin(1),bright=skin(-1),glass=skin(2),roof=skin(3);
    const group=new T.Group(),body=new T.Group(),wheels=[],wheel=makeWheel();
    const box=(...args)=>G.box(body,...args),face=(...args)=>G.face(body,...args);
    const line=(...args)=>G.line(body,...args);
    const crease=z=>1.012+(z+2.55)*.048;
    const top=z=>1.81+(z+.305)*(z<-.305?.355:-.161);
    const width=z=>.983;
    const ridge=z=>.798+Math.abs(z+.305)*(z<-.305?.078:.055);
    const left=-2.56,right=2.933,apex=-.305;
    // Shape the flanks around each wheel opening, without a solid box
    // crossing the tire. Each thin return has its own highlight.
    for(const k of [-1,1]){
      const v=(x,y,z)=>[k*x,y,z],upper=z=>v(width(z),crease(z),z);
      const foot=z=>v(width(z),.538,z),bottom=z=>v(width(z)-.073,.355,z);
      const peak=z=>v(ridge(z),top(z),z);
      const windowPoint=(z,t,offset=.009)=>{
        const h=crease(z)+.066,ht=top(z)-.06;
        const y=h+(ht-h)*t;
        const u=(y-crease(z))/(top(z)-crease(z));
        return v(width(z)+(ridge(z)-width(z))*u+offset,y,z);
      };
      const sections=[left,-1.986,-1.179,apex,-.047,.047,.901,1.01,1.6,2.55,right];
      for(let i=1;i<sections.length;i++){
        const a=sections[i-1],b=sections[i];
        if(a>=-1.986&&b<=.901){
          face(steel,upper(a),upper(b),windowPoint(b,0,0),windowPoint(a,0,0));
          face(steel,peak(a),peak(b),windowPoint(b,1,0),windowPoint(a,1,0));
        }else face(steel,upper(a),upper(b),peak(b),peak(a));
        line(bright,peak(a),peak(b),.009);
        line(bright,upper(a),upper(b),.005);
      }
      for(const z of [-1.986,.901])line(coal,windowPoint(z,0),windowPoint(z,1),.035);
      const sides=[left,-AXLE-.619,-AXLE-.318,-AXLE+.318,-AXLE+.619,-1.139,-.014,.974,
        AXLE-.619,AXLE-.318,AXLE+.318,AXLE+.619,right];
      const sill=i=>[2,3,9,10].includes(i)?v(width(sides[i]),.986,sides[i]):foot(sides[i]);
      for(let i=0;i<sides.length-1;i++){
        const z=sides[i],b=sides[i+1];
        face(steel,upper(z),upper(b),sill(i+1),sill(i));
        if(i>=4&&i<8)face(fold,foot(z),foot(b),bottom(b),bottom(z));
      }
      for(const [a,b] of [[-1.139,-1.165],[-.014,-.043],[.974,.927]]){
        line(strip,upper(a),foot(b),.009);
        line(strip,foot(b),bottom(b-.015),.01);
      }
      box(strip,k*.91,.292,0,.19,.14,2.54);
      box(clad,k*1.006,.352,0,.021,.016,2.42);
      line(coal,v(1,.231,-1.197),v(1,.231,1.2),.018);
      // Tapered wheel arch molding with inner liners and trailing mud flaps.
      for(const z of [-AXLE,AXLE]){
        const coords=[[-.642,.235],[-.642,.553],[-.318,1.006],[.318,1.006],[.642,.553],[.642,.235]];
        const rim=(i,layer)=>{
          const [u,y]=coords[i];
          return v([width(z)-.006,1.073,1.089,.739][layer],y-(y>.8?[0,.049,.081,.081][layer]:0),z+u*[1,.91,.86,.86][layer]);
        };
        for(let j=0;j<5;j++){
          for(let h=0;h<3;h++)
            face([0x36383e,0x1d2127,liner][h],rim(j,h),rim(j+1,h),rim(j+1,h+1),rim(j,h+1));
          line(strip,rim(j,0),rim(j+1,0),.011);
          line(0x444950,rim(j,1),rim(j+1,1),.009);
        }
        box(liner,k*.738,.548,z,.057,.709,1.17);
        box(strip,k*.917,.301,z+.583,.331,.307,.029);
        const pivot=new T.Group(),rubber=wheel.clone();
        if(k<0)rubber.rotation.y=Math.PI;
        pivot.add(rubber);pivot.position.set(k*TRACK,.444,z);
        group.add(pivot);wheels.push({pivot,rubber,k,z});
        const patch=G.shadow(group,.61,1.19);patch.position.set(k*TRACK,.035,z);
      }

      // Inset side glass, pillar masks and flush door gaps.
      const panes=[-1.986,-1.179,apex,-.047,.047,.901];
      for(let i=0;i<panes.length-1;i++){
        const a=panes[i],b=panes[i+1];
        const wa=(t,o)=>windowPoint(a,t,o),wb=(t,o)=>windowPoint(b,t,o);
        face(i===3?coal:glass,wa(0),wb(0),wb(1),wa(1));
        line(strip,wa(1),wb(1),.027);line(coal,wa(0),wb(0),.017);
      }
      for(const z of [-1.179,-.047,.047,.902]){
        line(z===-.047||z===.047?strip:coal,windowPoint(z,0,.016),windowPoint(z,1,.016),z===-1.179?.018:.027);
      }
      line(strip,upper(.974),v(.907,top(.935),.935),.009);
      line(strip,upper(-1.139),windowPoint(-1.179,0),.009);
      // Triangular mirror housing, reflective back and lower edge.
      const low=v(1.222,1.201,-1.058),high=v(1.12,1.354,-1.055),inner=v(.997,1.197,-1.045);
      const tip=v(1.121,1.236,-1.243);
      face(0x3b3e45,high,low,tip);face(0x202631,high,tip,inner);
      face(coal,low,tip,inner);face(glass,inner,low,high);
      line(coal,inner,low,.035);line(strip,high,low,.016);line(strip,inner,high,.016);
      line(coal,upper(-1.148),inner,.046);
      // Steel bed rails, top seam and tailgate side reveal.
      line(fold,peak(.95),peak(2.92),.056,.024);
      line(strip,v(.938,1.263,right+.003),v(.927,.543,right+.003),.012);
      box(marker,k*.991,.563,-2.53,.016,.025,.091);
    }
    // Interior silhouettes behind the tinted glazing.
    box(0x101417,0,1.033,-1.319,1.84,.194,.82);
    box(0x1c242f,0,1.142,-1.403,1.696,.036,.655);
    box(liner,0,.985,.953,1.664,1.17,.14);
    for(const k of [-1,1]){
      box(0x1a1d23,k*.462,1.06,-.169,.498,.718,.185).rotation.x=.147;
      box(0x20242b,k*.462,1.481,-.116,.278,.243,.154).rotation.x=.138;
      box(0x17191c,k*.47,1.343,.753,.256,.226,.152);
      box(0x161820,k*.914,.86,0,.09,.61,2.27);
    }
    G.mesh(body,new T.TorusGeometry(.195,.024,8,20),coal,-.46,1.199,-.881).rotation.x=-.37;
    box(0x161a20,0,1.193,-1.055,.412,.245,.025).rotation.x=-.31;
    // Windshield and the panoramic glass roof.
    const cross=(z,k,y=.009)=>[k*(ridge(z)-.045),top(z)+y,z];
    const sheet=(m,a,b)=>face(m,cross(a,-1),cross(a,1),cross(b,1),cross(b,-1));
    sheet(steel,left,-1.874);sheet(coal,-1.874,-1.809);
    sheet(glass,-1.809,apex);sheet(roof,apex,.775);sheet(coal,.775,.947);
    for(const k of [-1,1]){
      for(const [a,b] of [[left,-1.874],[-1.874,apex],[apex,.95]]){
        face(steel,[k*ridge(a),top(a),a],cross(a,k),cross(b,k),[k*ridge(b),top(b),b]);
        if(a!==left)line(coal,cross(a,k),cross(b,k),.021);
      }
    }
    line(strip,cross(apex,-1),cross(apex,1),.022);
    line(coal,cross(-1.84,-.98,.031),cross(-.431,-.96,.031),.029,.036);
    line(0x393c41,cross(-1.788,-.98,.053),cross(-1.21,-.977,.053),.022,.016);
    // Close-spaced anodized slats on the sloped vault cover.
    sheet(strip,.942,right);
    for(let i=0;i<43;i++){
      const z=.96+i*.045;
      box(0x32363e,0,top(z)+.017,z,1.563,.009,.039).rotation.x=.16;
    }
    for(const k of [-1,1]){
      line(coal,[k*.809,top(.92)+.016,.92],[k*.809,top(right)+.016,right],.053,.032);
      face(fold,[k*.834,top(.937),.937],[k*ridge(.937),top(.937),.937],
        [k*ridge(right),top(right),right],[k*.834,top(right),right]);
    }
    // A shallow five-facet nose, full light bar and recessed lower optics.
    const nose=[[-.979,-2.56],[-.703,-2.651],[0,-2.679],[.703,-2.651],[.979,-2.56]];
    for(let i=0;i<4;i++){
      const f=(j,y,offset=0)=>[nose[j][0],y,nose[j][1]-offset];
      const panel=(m,y1,y2,z1,z2=z1)=>face(m,f(i,y1,z1),f(i+1,y1,z1),f(i+1,y2,z2),f(i,y2,z2));
      panel(steel,.584,.955,0);panel(strip,.951,1.002,.002);
      panel(pearl,.961,1.003,.013);panel(bright,1.002,1.015,.002);
      face(steel,f(i,1.015),f(i+1,1.015),[nose[i+1][0]*.96,1.021,-2.552],[nose[i][0]*.96,1.021,-2.552]);
      panel(liner,.516,.586,-.004);
      panel(clad,.47,.525,.016);panel(strip,.253,.47,-.019,.016);
      panel(coal,.211,.26,-.052,-.02);
      if(i===0||i===3)panel(pearl,.537,.556,.002);
    }
    box(liner,0,.338,FRONT+.018,1.266,.12,.035);
    for(let i=0;i<4;i++)box(clad,0,.295+.029*i,FRONT-.002,1.246,.007,.012);
    for(const k of [-1,1]){
      box(pearl,k*.636,.551,-2.666,.129,.036,.018);
      box(coal,k*.944,.368,-2.49,.16,.294,.209);
      box(strip,k*.889,.445,2.677,.171,.184,.586);
    }
    // Stepped rear bumper and the continuous smoked lamp housing.
    box(liner,0,.441,0,1.53,.376,5.232);
    box(strip,0,.511,2.698,1.903,.13,.439);
    face(steel,[-.946,.55,2.909],[.946,.55,2.909],[.976,1.153,2.938],[-.976,1.153,2.938]);
    box(liner,0,1.204,2.927,1.966,.133,.042);
    box(roof,0,1.212,2.951,1.934,.099,.014);
    box(red,0,1.237,2.961,1.911,.022,.006);
    box(coal,0,1.152,2.955,.112,.035,.018);
    box(0x4e637a,0,1.152,2.966,.017,.017,.008);
    box(coal,0,.32,2.828,1.896,.164,.305);
    box(strip,0,.241,2.701,1.613,.128,.281);
    for(const k of [-1,1]){
      box(lens,k*.889,1.211,2.969,.163,.084,.011);
      box(red,k*.89,1.217,2.977,.138,.044,.012);
      box(clad,k*.643,.408,2.862,.679,.16,.246);
      box(lens,k*.837,.526,2.937,.126,.033,.017);
      box(0x384049,k*.51,.367,2.988,.045,.022,.003);
      line(coal,[k*.978,1.168,2.943],[k*.951,.551,2.92],.019);
      line(bright,[k*.018,1.203,2.968],[0,1.223,2.968],.004);
    }
    const plate=G.texture((c,w,h)=>{
      c.fillStyle='#111b28';c.fillRect(0,0,w,h);
      c.strokeStyle='#8e9cac';c.lineWidth=5;c.strokeRect(6,6,w-12,h-12);
      c.fillStyle='#dce9fa';c.font='bold 68px Arial';c.textAlign='center';c.fillText('BEYOND',w/2,101,230);
    },256,128);
    G.bake(body);
    G.mesh(body,new T.PlaneGeometry(.334,.161),new T.MeshBasicMaterial({map:plate}),0,.457,2.948);
    const stop=G.box(body,red,0,1.207,2.972,.701,.035,.013);
    const tail=G.glow(body,0xff000c,0,1.243,3.04,3.22,.268,.48);
    // Flush daytime running lights. Each section follows the fold of the
    // nose, so the glow remains on the strip at oblique viewing angles.
    const spread=G.texture((c,w,h)=>{
      const gradient=c.createLinearGradient(0,0,0,h);
      for(const [pos,amount] of [[0,0],[.3,.06],[.46,.5],[.5,.9],[.54,.5],[.7,.06],[1,0]])
        gradient.addColorStop(pos,'rgba(255,255,255,'+amount+')');
      c.fillStyle=gradient;c.fillRect(0,0,w,h);
    },8,128);
    const diffuser=new T.MeshBasicMaterial({map:spread,color:0xa8e5ff,transparent:true,
      opacity:.74,depthWrite:false,blending:T.AdditiveBlending});
    for(let i=0;i<nose.length-1;i++){
      const [x,z]=nose[i],[xx,zz]=nose[i+1];
      const plane=new T.PlaneGeometry(Math.hypot(xx-x,zz-z),.21);
      const light=G.mesh(body,plane,diffuser,(x+xx)/2,.982,(z+zz)/2-.019);
      light.rotation.y=Math.PI-Math.atan2(zz-z,xx-x);
    }
    for(const k of [-1,1])G.glow(body,0xbbecff,k*.67,.55,-2.681,.33,.15,.56);
    const jets=[-1,1].map(k=>G.glow(body,0x079bff,k*.693,.269,3,1.81,1,.93));
    const under=G.box(body,ice,0,.212,2.926,1.512,.026,.026);
    G.shadow(group,3.05,6.89);
    group.add(body);
    const patches=group.children.filter(c=>c.isMesh);
    const wash=G.mesh(group,new T.PlaneGeometry(3.08,2.6),new T.MeshBasicMaterial({
      color:0xff2136,map:G.halo,transparent:true,opacity:.32,depthWrite:false,blending:T.AdditiveBlending
    }),0,.075,3.18);
    wash.rotation.x=-Math.PI/2;
    function pose(p){
      body.position.y=p.suspension;
      stop.visible=!!p.braking;tail.material.opacity=p.braking?.91:.33;
      under.visible=!!p.boosting;
      for(const jet of jets)jet.visible=!!p.boosting;
      for(const {pivot,rubber,k,z} of wheels){
        pivot.rotation.y=z<0?-p.steer*.32:0;
        rubber.rotation.x=-p.wheel;
        pivot.position.y=.444-k*p.roll*.6;
      }
      wash.visible=!!(p.braking||p.boosting)&&p.lift<.05;
      wash.material.color.set(p.boosting?0x008bff:0xe31b29);
      wash.material.opacity=p.boosting?.79:.34;
      for(const o of patches)o.visible=p.lift<.05;
    }
    return {group,pose};
  }
  return {build};
})();
