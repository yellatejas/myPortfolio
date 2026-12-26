// Local space is centered on the nock of the drawn arrow. Both feet meet the ledge at y = 120.
function SamuraiArt(ctx, helpers) {
  'use strict';
  const {path, line, circle, shaft, motion} = helpers;
  const black = '#15151b', shadow = '#26212a', cloth = '#34303b', rim = '#55525a';
  const red = '#d72516', gold = '#edaf42', light = '#ffe49a', ivory = '#fff0ce';
  const scarlet = {
    main:'#cb3020', high:'#ff6033', dark:'#801821', trim:gold, gleam:light,
    silk:'#f4361d', fold:'#9e1820', cord:'#ffbe57'
  };
  const indigo = {
    main:'#284972', high:'#5a87aa', dark:'#182740', trim:'#ccd5da', gleam:'#fffaeb',
    silk:'#eee5cb', fold:'#9fa6a4', cord:'#a8d8ef'
  };
  const master = {
    main:'#b36115', high:'#ffc046', dark:'#6b301b', trim:'#ffcd56', gleam:'#fff6a9',
    silk:'#ff8b18', fold:'#ac3a12', cord:'#ffe683'
  };
  const shape = (d, fill, weight=1.8) => path(d,fill,black,weight);
  const dot = (x,y,r,fill) => circle(x,y,r,fill);
  const pin = (x,y,c) => circle(x,y,1.3,c.trim,black,.57);

  // Wind ripples the two tails behind the helmet independently.
  function scarf(c,t) {
    ctx.save();
    ctx.translate(-17,-8);
    for (const low of [1,0]) {
      const v = Math.sin(t*3.6 + low*1.1)*4;
      const w = Math.sin(t*3.6 - 1.8 + low)*6;
      ctx.save();
      if (low) {ctx.translate(-2,5);ctx.rotate(-.16);ctx.scale(.88,.77);}
      ctx.beginPath();
      ctx.moveTo(6,-3);
      ctx.bezierCurveTo(-24,-3,-38,-28+v,-65,-16+v);
      ctx.quadraticCurveTo(-86,-7+w,-100,-21+w);
      ctx.quadraticCurveTo(-97,-12+w,-92,-9+w);
      ctx.lineTo(-100,-10+w);
      ctx.bezierCurveTo(-72,11+w,-65,-15+v,-43,-6+v);
      ctx.quadraticCurveTo(-10,9,6,5);
      ctx.fillStyle=low ? c.fold : c.silk;
      ctx.fill();
      ctx.lineWidth=.86;
      ctx.strokeStyle=low ? black : c.fold;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-72,-9+v);
      ctx.quadraticCurveTo(-43,-25+v,-19,-3);
      ctx.quadraticCurveTo(-44,-21+v,-72,-9+v);
      ctx.fillStyle = low ? c.silk : c.gleam;
      ctx.globalAlpha=.57;
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  function quiver(c) {
    ctx.save();
    ctx.translate(-25,26);
    ctx.rotate(-.72);
    for (let i=-2;i<=2;i++) {
      ctx.save();
      ctx.translate(i*3.7,-54+(i%2)*3);
      ctx.rotate(i*.076);
      line([0,-6,0,41],black,1.65);
      shape('M0 11 -2.6 7 -2 -6 0 -4 2 -6 2.5 7Z', i%2 ? ivory : c.main,1);
      line([0,-4,0,9],black,.85);
      ctx.restore();
    }
    shape('M-12 -24H12L8 23H-8Z','#532f26');
    path('M-9 -16H0L4 21H-7Z',black);
    for(const y of [-22,-18,15])line([-11,y,11,y],c.trim,2);
    ctx.restore();
  }

  function legs(c,walk) {
    // The front knee bends over the toes. The trailing leg braces against recoil.
    ctx.save();
    ctx.translate(-walk*12,0);
    shape('M-3 49 14 50 38 71 46 78 43 89 25 95 17 81 -5 75Z',cloth,2.4);
    path('M4 61 33 73 23 72 39 80 27 79 43 85 25 95 18 82 -6 73Z',black);
    shape('M27 83 44 79 44 91 51 111 38 115Z',black);
    shape('M29 84 42 82 43 95 48 107 37 110Z',c.dark,1.2);
    path('M37 84 41 83 43 96 47 106 43 107Z',c.main);
    line([30,87,43,84],c.trim,1.6);
    line([36,106,47,103],c.trim,1.5);
    line([32,92,43,90],black,2);
    shape('M36 112 49 108 54 112 63 115 64 119 34 119Z',black);
    line([37,117,61,117],c.trim,1.5);
    path('M43 112 48 110 56 115 51 115Z',rim);
    ctx.restore();
    ctx.save();
    ctx.translate(walk*12,0);
    shape('M-21 52 12 65 -13 84 -20 94 -40 84 -35 76Z',cloth,2.8);
    path('M-15 62 -1 70 -23 85 -15 85 -19 93 -36 87 -27 85 -30 81Z',black);
    path('M-34 76 -31 69 -22 59 -24 72 -28 79Z',rim);
    shape('M-39 79 -23 88 -34 101 -43 116 -56 112 -48 98Z',black,2.3);
    shape('M-38 83 -26 89 -38 104 -44 110 -53 106Z',c.dark,1.3);
    path('M-36 85 -32 87 -47 107 -51 105Z',c.main);
    line([-39,85,-28,91],c.trim,1.8);
    line([-51,104,-42,109],c.trim,1.5);
    line([-44,92,-34,97],black,2);
    shape('M-55 107 -43 111 -39 114 -31 115 -30 119 -60 119 -60 115Z',black,1.8);
    path('M-51 110 -46 111 -40 116 -46 116Z',rim);
    line([-59,117,-33,117],c.trim,1.4);
    ctx.restore();
  }

  // A laced set of overlapping lacquered plates, used for both shoulder and skirt guards.
  function guard(c,x,y,angle,w,rows) {
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(angle);
    ctx.scale(w/24,1);
    for(let i=rows-1;i>=0;i--){
      ctx.save();
      ctx.translate(0,i*5.6);
      ctx.scale(1+i*.053,1);
      shape('M-11 -1H11L12 6Q0 9 -12 6Z',i===rows-1?c.dark:c.main,1.5);
      path('M-11 1H10L6 3H-10Z',c.high);
      path('M-11 0 -5 0 -8 6 -11 5Z',c.dark);
      for (const dx of [-7,-3,4,8]) line([dx,1.2,dx+.4,3.7],c.cord,1.02);
      if (i===rows-1) path('M-11 5Q0 7.8 11 5',null,c.trim,1.25);
      ctx.restore();
    }
    shape('M-13 1 -10 -5Q0 -8 10 -5L13 1Z',black,1);
    line([-10,-3,0,-4,9,-3],c.trim,1.4);
    pin(0,-2,c);
    ctx.restore();
  }

  function sword(c) {
    ctx.save();
    ctx.translate(12,46);
    ctx.rotate(-.34);
    shape('M-97 -1Q-63 2 0 -4V3Q-65 7 -99 3Z',black,1);
    path('M-93 -.3Q-62 2 -6 -2',null,c.main,1.3);
    line([-96,0,-96,3],c.trim,2.8);
    shape('M1 -3 35 -4 36 3 1 3Z',black,1.3);
    for(let j=5;j<35;j+=5) path('M'+j+' -2l2 1.8-2 2-2-2Z',c.trim);
    shape('M-2 -8Q1 -10 3 -7L3 7Q0 10 -2 7Z',gold,1.5);
    line([34,-3,34,2],gold,2.7);
    ctx.restore();
  }

  function body(c,walk) {
    shape('M-21 4 -8 -9 11 -7 21 7 19 24 13 44 -17 49 -24 24Z',shadow,2.6);
    shape('M-14 10Q-1 14 20 9L19 23 14 42 -15 43 -19 17Z',c.dark,1.6);
    path('M-3 10 19 10 16 36 -11 39Z',c.main);
    for (const y of [20,26,32,38]) {
      const half=19-(y-18)*.18;
      line([-half,y,3,y+1,half,y-1],black,2.25);
      line([-2,y-1,half-1,y-3],c.high,1.1);
      for(const x of [2,7,12]) dot(x,y+2,1,c.cord);
    }
    shape('M-19 5 11 40 7 43 -24 10Z',black,1);
    line([-16,8,8,39],c.trim,1.15);
    circle(2,28,4.1,black,c.trim,1);
    dot(2,28,1.6,c.trim);
    guard(c,-19,51,.49+walk*.07,22,4);
    guard(c,9,51,-.54-walk*.08,22,4);
    guard(c,-6,51,.09+walk*.06,21,5);
    sword(c);
    shape('M-22 41Q-2 45 15 38L16 47Q-3 53 -22 49Z',c.silk);
    path('M-19 45 16 41 15 45 -12 49Z',c.fold);
    shape('M-16 45Q-31 46 -49 38L-45 44 -51 45 -28 51Z',c.silk,1);
    circle(-10,46,5,black,c.trim,1.7);
    dot(-10,46,2.1,c.trim);
  }

  function helmet(c, boss, rival) {
    // A profile face under the brow, with a separate mask and flared neck guard.
    shape('M-16 -11Q2 -21 17 -11L20 -5 20 1 24 5 20 7 17 16 8 18 -13 12Z',black,2);
    path('M1 -5 20 -7 18 2 13 2 4 0Z','#c37d49');
    path('M6 -3 20 -4 17 1 10 0Z',ivory);
    path('M3 -6 21 -8 19 -5 16 -3 11 -3Z',black);
    dot(15,-2,1.65,boss?red:black);
    shape('M0 0 12 3 19 1 24 6 20 9 19 16 11 19 2 15 -2 9Z',c.dark,1.7);
    path('M3 3 13 5 19 3 22 6 16 7 13 11 8 12Z',c.main);
    path('M11 10 20 8 18 12 12 14Z',black);
    path('M13 10 19 9 16 11 15 10 14 12Z',ivory);
    line([11,16,17,14],c.trim,1);
    for (let i=2;i>=0;i--) {
      ctx.save();
      ctx.translate(-3*i,i*6);
      shape('M-20 -10Q-12 -6 -1 -7L4 1Q-10 4 -27 0Z',c.dark,1.7);
      path('M-19 -5Q-10 -2 1 -5L2 -1 -23 -2Z',c.main);
      for(const v of [-17,-11,-5]) dot(v,-2,1,c.cord);
      ctx.restore();
    }
    shape('M-24 -10Q-21 -29 -1 -27Q17 -27 21 -12L29 -9 25 -6 3 -7 -10 -3 -27 -6Z',black,2);
    path('M-21 -12Q-17 -26 -3 -25 -13 -18 -11 -10Z',c.main);
    path('M-9 -11Q-9 -21 -2 -25 7 -20 6 -12Z',c.dark);
    path('M-6 -12 -4 -22 -1 -25 -1 -12Z',c.high);
    path('M2 -25Q15 -22 18 -13L10 -12Z',c.main);
    path('M-23 -9Q-4 -14 25 -9',null,c.trim,1.9);
    path('M-26 -5 -16 -9 -8 -6 -5 5 -14 7 -18 -1Z',c.main,black,1.7);
    circle(-13,0,3.1,black,c.trim,1);
    dot(-13,0,1.3,c.trim);
    if (boss) {
      shape('M7 -15Q-22 -24 -38 -55L-36 -34 -26 -35 -25 -24 -16 -24 -11 -14 10 -9 28 -18 29 -26 39 -30 42 -47Q28 -22 14 -17L12 -43 5 -29Z',gold,2.1);
      path('M-32 -44Q-25 -30 4 -16L-19 -25Z',light);
      path('M10 -30 15 -15 9 -8 4 -14Z',red,black,1);
    } else if (rival) {
      shape('M6 -12 -10 -35 5 -26 12 -39 17 -25 30 -32 18 -13Z',c.trim,1.65);
      path('M8 -24 12 -33 12 -15Z',c.main);
    } else {
      shape('M10 -12Q-12 -14 -21 -42 -7 -28 9 -23 23 -25 35 -40 31 -17 14 -13Z',gold,1.8);
      path('M-17 -36Q2 -16 22 -27Q5 -16 -8 -25Z',light);
      path('M9 -18 31 -34Q28 -23 16 -16Z','#c8721c');
    }
    circle(10,-15,5,black,c.trim,1.5);
    dot(10,-15,2.6,boss?'#ff4326':c.high);
    path('M-4 -27 -3 -30 2 -30 3 -27Z',gold,black,1);
  }

  // The bracer follows the grip. The other arm folds back as tension returns to the string.
  function bow(c, angle, pull, powered) {
    ctx.save();
    ctx.rotate(angle);
    const grip=63 + pull*5, nock=36 - 38*pull;
    ctx.save();
    ctx.translate(grip,0);
    ctx.rotate(-angle*.57);
    const flex = .52 + pull*.48;
    const ax=(nock-grip)*Math.cos(angle*.57), ay=(nock-grip)*Math.sin(angle*.57);
    line([-24*flex,-88,ax,ay,-31*flex,69],black,1.38);
    ctx.save();
    ctx.scale(flex,1);
    const wood='M-25 -94Q-21 -79 -14 -70Q3 -47 0 -10V9Q-1 32 -18 50Q-32 62 -32 74';
    path(wood,null,black,5.4);
    path(wood,null,powered?gold:'#a85224',2.7);
    path('M-21 -79Q-8 -57 -5 -48M-4 26Q-9 39 -19 49',null,light,1.15);
    for (const [x,y] of [[-24,-89],[-19,-78],[-2,-31],[0,-19],[0,-15],[-1,15],[-2,19],[-25,57],[-31,68]]) {
      line([x-2,y,x+2,y],c.trim,1.9);
    }
    ctx.restore();
    line([0,-9,0,11],black,6.5);
    ctx.restore();
    shape('M2 -2 32 -1 57 0 62 8 34 12 16 14 4 18Z',cloth,2);
    shape('M30 0 58 -1 61 9 31 13Z',c.dark,1.8);
    path('M33 2 57 1 57 4 34 6Z',c.main);
    for (const x of [34,39,54])line([x,1,x+1,10],c.trim,1.6);
    shape('M56 1 62 -5 70 -5 74 -1 73 7 63 10 57 8Z',black,1.4);
    for(const y of [0,3,6]) line([grip+1,y,grip+5,y-1],rim,1.35);
    if (pull > .41) {
      ctx.save();
      ctx.translate(nock+99,-3);
      shaft(99,c.silk,powered?gold:black);
      ctx.restore();
    }
    ctx.restore();
  }

  function drawArm(c,angle,pull) {
    const reach=36-38*pull;
    const hx = Math.cos(angle)*reach, hy = Math.sin(angle)*reach;
    const elbowX = -30*pull - 9, elbowY = 4 + (1-pull)*21 + .26*hy;
    line([-8,12,elbowX,elbowY],black,15);
    ctx.save();
    ctx.translate(elbowX,elbowY);
    ctx.rotate(Math.atan2(hy-elbowY,hx-elbowX));
    ctx.scale(Math.hypot(hy-elbowY,hx-elbowX)/36,1);
    shape('M-4 -5 22 -6 30 -4 31 5 0 8 -5 4Z',c.dark,2);
    path('M-4 -4 23 -4 26 -1 -2 2Z',c.main);
    line([-1,-2,19,-3],c.high,1.7);
    for (const x of [2,7,21,25])line([x,-4,x+1,5],c.trim,1.4);
    shape('M29 -5 35 -7 41 -3 41 3 34 7 29 5Z',black,1.5);
    line([34,-4,39,-2],rim,1.6);
    ctx.restore();
  }

  return function samurai(x,y,k,angle,flip,time,recoil=0,boss=false,hurt=false,walk=0) {
    const c = boss ? master : flip ? indigo : scarlet;
    const pull = Math.max(0,1-recoil/.4);
    const t = motion.matches ? 0 : time;
    const breath = Math.sin(2.6*t)*.8;
    const kick = (1-pull) + (hurt ? 1 : 0);
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(flip?-k:k,k);
    if (hurt) ctx.globalAlpha = .72;
    legs(c,walk);
    ctx.translate(-kick*2,breath-Math.abs(walk)*2);
    quiver(c);
    scarf(c,t);
    body(c,walk);
    bow(c,angle,pull,boss);
    shape('M-22 -10 -6 -13 12 -10 16 -5 11 1 -8 0 -25 -7Z',c.silk,1.5);
    path('M-22 -8 -10 -4 13 -6 8 0 -11 -1Z',c.fold);
    ctx.save();
    ctx.translate(1-2*kick,-27);
    ctx.rotate(angle*.28+.04);
    helmet(c,boss,flip);
    ctx.restore();
    drawArm(c,angle,pull);
    guard(c,-18,9,.21+kick*.08,27,4);
    line([-27,12,-18,15,-10,15],black,2);
    circle(-19,15,4.1,black,c.trim,1.25);
    dot(-19,15,1.6,c.trim);
    ctx.restore();
  };
}
