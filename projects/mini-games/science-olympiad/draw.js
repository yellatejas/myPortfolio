// Shared drawing primitives. Every figure uses the same 400 by 250 coordinate space.
const Draw=(()=>{
  const cyan='#62f6ed',blue='#55abff',gold='#ffd465',pink='#ff82c5',green='#70e7a4',white='#eef4ff',gray='#8799ca',navy='#111c42',purple='#aa90ff',red='#ff715f';
  const n=(count,fn)=>Array.from({length:count},(_,i)=>fn(i)).join('');
  const style=(fill,stroke,w,cls)=>`fill="${fill}" stroke="${stroke}" stroke-width="${w}" class="${cls||''}"`;
  const c=(x,y,r,f=cyan,s='none',w=2,cl)=>`<circle cx="${x}" cy="${y}" r="${r}" ${style(f,s,w,cl)}/>`;
  const e=(x,y,rx,ry,f,s='none',w=2,cl)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" ${style(f,s,w,cl)}/>`;
  const b=(x,y,width,height,f=blue,r=6,s='none',w=2,cl)=>`<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="${r}" ${style(f,s,w,cl)}/>`;
  const p=(d,s=cyan,w=3,f='none',cl='')=>`<path d="${d}" ${style(f,s,w,cl)}/>`;
  const t=(x,y,str,size=15,f=white,anchor='middle')=>`<text x="${x}" y="${y}" fill="${f}" text-anchor="${anchor}" font-size="${size}">${View.escape(str)}</text>`;
  const l=(x1,y1,x2,y2,s=gray,w=2,cl)=>p(`M${x1} ${y1}L${x2} ${y2}`,s,w,'none',cl);
  const a=(x,y,u,v,s=gold,w=3,cl='')=>l(x,y,u,v,s,w,cl)+`<g transform="translate(${u} ${v}) rotate(${Math.atan2(v-y,u-x)*180/Math.PI})">${p('M-9 -5L0 0-9 5',s,w)}</g>`;
  const g=(x,y,body,cls='',extra='')=>`<g transform="translate(${x} ${y}) ${extra}"><g class="${cls}">${body}</g></g>`;
  const ball=(x,y,r,color)=>c(x,y,r,color)+e(x-r*.28,y-r*.34,r*.42,r*.25,'#ffffff7a');
  const sun=(x,y,r)=>g(x,y,n(12,i=>g(0,0,l(0,-r*1.2,0,-r*1.47,gold,3),'','rotate('+30*i+')'))+ball(0,0,r,'url(#sun)'),'slow-spin');
  const leaf=(x,y,scale=1,angle=0)=>g(x,y,p('M0 0Q4 -43 62 -26Q52 14 0 0Z','#54edb1',2,'url(#leaf)')+p('M0 0L49 -21M26 -11l1 -10m6 8 8 2',green,2),'',`rotate(${angle}) scale(${scale})`);
  const coil=(x,y,n1,s=gold)=>n(n1,i=>e(x+7*i,y,5,16,'none',s,3));
  const cloud=(x,y,k=1)=>g(x,y,b(-36,-6,72,22,'#bddcff',11)+c(-12,-5,18,'#d6e8ff')+c(10,-9,22,'#d6e8ff')+c(28,0,13,'#d6e8ff'),'breathe','scale('+k+')');
  const rotor=(x,y,r,period=4)=>g(x,y,`<g class="spin" style="--period:${period}s">${n(3,i=>g(0,0,p(`M-5 0Q-11 -${r*.5} 0 -${r}Q9 -${r*.6} 5 0Z`,cyan,1,white),'','rotate('+120*i+')'))}${ball(0,0,7,gold)}</g>`);
  const lamp=(x,y,on=true)=>g(x,y,(on?c(0,-5,36,'#ffd95a1f','none',0,'pulse'):'')+c(0,-6,21,on?gold:navy,on?'#fff0b6':gray,3)+p('M-6 12L-9 -10 0 -4 9 -10 6 12',on?'#c67814':gray,2)+b(-10,11,20,13,gray,4)+l(-8,17,8,17,navy,2));
  const svg=(name,body)=>`<svg class="figure" viewBox="0 0 400 250" role="img" aria-label="${View.escape(name)}" stroke-linecap="round" stroke-linejoin="round">
    <defs>${[['sun','#fff397','#ff782d'],['leaf','#70f08b','#078e70'],['ocean','#40d0f9','#224996'],['rock','#965a5a','#482f61'],['glass','#95ecff99','#4589f829'],['hot','#ffe284','#fa5343'],['core','#c497ff','#7756d1'],['skin','#f7ad99','#ca6983']].map(([id,u,v])=>`<linearGradient id="${id}" x2=".25" y2="1"><stop stop-color="${u}"/><stop offset="1" stop-color="${v}"/></linearGradient>`).join('')}</defs>
    ${body}</svg>`;
  const guides=points=>points.map(([x,y,u,v])=>l(x,y,u,v,'#f6f7ffbb',1.6)+c(u,v,3,white)).join('');
  const drop=(x,y)=>g(x,y,p('M0 -12Q-15 7 0 9Q15 7 0 -12Z',cyan,1,blue),'falling');
  return {cyan,blue,gold,pink,green,white,gray,navy,purple,red,n,c,e,b,p,t,l,a,g,ball,sun,leaf,coil,cloud,rotor,lamp,svg,guides,drop};
})();
