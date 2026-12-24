// Offline helper. Run after three.min.js, vehicles.js and truck.js in a blank
// browser document, with WebGL available. The game only loads the WebP files.
function bakeVehicles(){
  const T=THREE,renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
  const scene=new T.Scene(),sun=new T.DirectionalLight(0xfff5ea,2.3);
  sun.position.set(-35,57,29);
  scene.add(new T.HemisphereLight(0xe5f5ff,0xb0b9c9,1.86),sun);
  const car=Truck.build(); scene.add(car.group);
  const body=car.group;
  // Additive light glows are drawn against the live road, never a transparent tile.
  body.traverse(o=>{if(o.isSprite||o.material?.blending===T.AdditiveBlending)o.visible=false});
  const atlas=document.createElement('canvas'),ctx=atlas.getContext('2d');
  function sheet(cols,rows,w,h,span,elevation,distance,center,pose){
    atlas.width=cols*w;atlas.height=rows*h;
    renderer.setSize(w,h,false);
    const fov=2*Math.atan(span*h/w/(2*distance))*180/Math.PI;
    const camera=new T.PerspectiveCamera(fov,w/h,.25,125);
    camera.position.set(0,center+Math.sin(elevation)*distance,Math.cos(elevation)*distance);
    camera.lookAt(0,center,0);
    for(let i=0;i<cols*rows;i++){
      pose(i);
      renderer.render(scene,camera);
      ctx.drawImage(renderer.domElement,i%cols*w,Math.floor(i/cols)*h);
    }
    return atlas.toDataURL('image/webp',.94);
  }
  function truck(angle){
    body.rotation.y=-angle;
    car.pose({suspension:0,steer:0,wheel:angle*2,roll:0,lift:1,braking:false,boosting:false});
  }
  const small=[2,4,6,11.25,-2,-4,-6,-11.25];
  const player=sheet(8,7,256,192,7.24,.34,10.8,.76,i=>
    truck(i<48?i*Math.PI/24:small[i-48]*Math.PI/180));
  const garage=sheet(6,4,432,204,7.35,.19,11.6,.84,i=>truck(.845+Math.PI+i*Math.PI/12));
  scene.remove(body);
  let other;
  const traffic=sheet(7,3,144,144,5.55,.14,25,1.4,i=>{
    if(other)scene.remove(other);
    other=Garage.traffic(['car','truck','bus'][Math.floor(i/7)],i%7);
    for(const mesh of other.children)if(mesh.material?.transparent)mesh.visible=false;
    scene.add(other);
  });
  renderer.dispose();
  return {player,garage,traffic};
}
