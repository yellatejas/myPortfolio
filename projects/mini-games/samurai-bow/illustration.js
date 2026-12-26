// The artwork stays on static layers. Only the actors, leaves and projectiles repaint.
const BowScene = (canvas, rock) => {
  'use strict';
  const ctx = canvas.getContext('2d');
  const {W, H, player, heightAt, enemySlope} = BowGame;
  const ink = '#111318', red = '#e52915', cream = '#fff0cf', gold = '#ffbf45';
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const terrain = [rock, rock.cloneNode()];
  terrain[1].removeAttribute('id');
  canvas.before(terrain[1]);
  for (const [i, ledge] of terrain.entries()) {
    ledge.hidden = false;
    ledge.className = i ? 'ledge right' : 'ledge';
  }
  let width, height, sx, sy, offsetY, tall, pixel, toolbarBottom, previous = '';
  let effects = [];
  const tau = Math.PI * 2;
  const leaf = new Path2D('M0 0 -9 0 -7 -2 -13 -6 -8 -6 -11 -13 -4 -9 -3 -13 0 -22 3 -13 3 -8 11 -14 9 -6 14 -6 7 -2 9 1 1 0 0 7 -1 7Z');
  const leaves = Array.from({length:17}, (_, i) => ({
    x: (i * .618) % 1, y: (i * .352) % 1, speed: 14 + i * 1.12,
    sway: i * .9, scale: .32 + (i % 5) * .112
  }));
  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    toolbarBottom = document.querySelector('.actions').getBoundingClientRect().bottom;
    pixel = Math.min(devicePixelRatio || 1, 2, Math.sqrt(3400000 / (width * height)));
    canvas.width = Math.round(width * pixel);
    canvas.height = Math.round(height * pixel);
    sx = width / W;
    sy = Math.min(height / H, width / 790);
    offsetY = (height - H * sy) / 2;
    tall = width / height <= .8;
    previous = '';
    ctx.setTransform(pixel, 0, 0, pixel, 0, 0);
    ctx.lineCap = ctx.lineJoin = 'round';
  }
  function point(x, y) {
    const frame = canvas.getBoundingClientRect();
    return [(x - frame.left) / sx, (y - frame.top - offsetY) / sy];
  }
  function ledges(g) {
    const left = g ? offsetY + sy * (player.y + 120) : height * (tall ? .816 : .765);
    const right = g ? offsetY + sy * g.ledge : height * (tall ? .798 : .711);
    const state = [left, right, g?.mode].join();
    if (previous !== state) {
      previous = state;
      terrain[1].hidden = g?.mode === 'rush';
      for (const [i, y] of [left, right].entries()) {
        const pic = (height - y + 3) / .76;
        const ledge = terrain[i];
        ledge.style.height = pic + 'px';
        ledge.style.top = y - .24 * pic + 'px';
        const span = tall ? (g ? 32 : 36) : (i ? 25.7 : 26.6);
        // Allow for the archer's stride at the inner edge of the cliff.
        const minWidth = g && i ? 276*sx + 76*sy : 0;
        ledge.style.width = Math.max(width*span/100, minWidth) + 'px';
      }
    }
    return [left, right];
  }
  function line(d, color, weight) {
    ctx.beginPath();
    for (let i = 0; i < d.length; i += 2) ctx.lineTo(d[i], d[i + 1]);
    ctx.strokeStyle = color;
    ctx.lineWidth = weight;
    ctx.stroke();
  }
  // Reuse the fixed outlines of the armor, weapons and other artwork.
  const outlines = new Map();
  function path(d, fill, stroke, border) {
    let p = d;
    if (typeof d === 'string') {
      if (!outlines.has(d)) outlines.set(d, new Path2D(d));
      p = outlines.get(d);
    }
    if (fill) {ctx.fillStyle = fill;ctx.fill(p);}
    if (stroke) {ctx.strokeStyle = stroke;ctx.lineWidth = border;ctx.stroke(p);}
  }
  function circle(x, y, r, color, stroke, weight) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, tau);
    if (color) {ctx.fillStyle = color;ctx.fill();}
    if (stroke) {ctx.strokeStyle = stroke;ctx.lineWidth = weight;ctx.stroke();}
  }
  function drawLeaves(t) {
    const scale = Math.min(1.5, Math.max(.7, width / 1270));
    for (const l of leaves) {
      const x = (l.x * width + 12 * t + Math.sin(t * .7 + l.sway) * 47 + width + 50) % (width + 100) - 50;
      const y = (l.y * height + l.speed * t) % (height + 90) - 50;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(l.sway + t * .83);
      ctx.scale(scale * l.scale * Math.cos(l.sway + t * 1.3), scale * l.scale);
      ctx.globalAlpha = .58 + .36 * l.scale;
      path(leaf, l.speed > 22 ? '#c53615' : '#e75b16');
      ctx.restore();
    }
  }
  function shaft(length, tint, tip = ink) {
    line([2,0,-length,0], ink, 2.3);
    path('M3 0 -12 -5 -9 0 -12 5Z', tip, ink, .8);
    ctx.translate(-length, 0);
    path('M0 0 -6 -5 8 -5 15 0 8 5 -6 5Z',tint,ink,.72);
    line([-5,0,14,0],ink,.9);
    line([17,-1,17,1],gold,1.8);
    ctx.translate(length, 0);
  }
  const archer = SamuraiArt(ctx, {path, line, circle, shaft, motion});

  function target(x,y,k) {
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(k,k);
    circle(0,5,50,'#563616',ink,3);
    for (const [r,fill] of [[49,cream],[40,red],[30,cream],[18,red],[7,gold]]) {
      circle(0,0,r,fill,ink,r===49?3:.7);
    }
    ctx.restore();
  }
  function apple(x,y,k) {
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(k,k);
    circle(0,0,34,'#fffae44a','#fff4c8',2);
    path('M0 -12C-20 -26 -33 -2 -16 18Q-10 26 0 22Q17 29 23 4C28 -15 11 -23 0 -12Z','#83bc31','#243924',3);
    path('M0 -9Q0 -20 -5 -25',null,ink,3);
    path('M0 -17Q17 -15 17 -29Q1 -30 0 -17Z','#427733',ink,1.6);
    path('M-14 1Q-13 -6 -8 -7',null,'#eaffab',4);
    ctx.restore();
  }
  function drawGuide(g, factor) {
    const end = Math.min(g.range, W - player.x - 24);
    for (let d = Math.max(100, 117*factor/sx); d < end - 15; d += 29) {
      const y = offsetY + heightAt(g.slope,d)*sy;
      const r = Math.max(1.8,3.3*factor);
      circle((player.x + d)*sx,y,r,cream,'#302725b5',Math.max(1,1.25*factor));
    }
    const x = (player.x + end)*sx, y = offsetY + heightAt(g.slope,end)*sy;
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(Math.max(.64, factor),Math.max(.64, factor));
    circle(0,0,15,null,cream,4.4);
    circle(0,0,15,null,'#b21e10',2.3);
    circle(0,0,3,red,cream,1);
    for (let i=0;i<4;i++) {
      line([0,-12,0,-20],cream,3);
      line([0,-12,0,-20],ink,1.4);
      ctx.rotate(Math.PI/2);
    }
    ctx.restore();
  }
  function projectile(a,k) {
    ctx.save();
    ctx.translate(a.x*sx,offsetY+a.y*sy);
    ctx.rotate(Math.atan2(a.vy*sy,a.vx*sx));
    ctx.scale(k,k);
    const color = a.friendly ? (a.special ? '#ffbf14' : cream) : '#f3421b';
    line([-125,0,-8,0],a.friendly?'#fff9dc90':'#e3352090',6);
    line([-95,0,-8,0],color,3.6);
    shaft(73,color,a.friendly ? ink : red);
    ctx.restore();
  }
  function bursts(t,k) {
    effects = effects.filter(e => t - e.start < .84);
    for (const e of effects) {
      const age = t - e.start;
      const xx = e.x*sx, yy = offsetY + e.y*sy;
      ctx.save();
      ctx.globalAlpha = Math.min(1,(.84-age)*3);
      if (!motion.matches && age < .39 && e.type !== 'boss') {
        for (let i=0;i<11;i++) {
          const a = i*2.4, d = (1+ i%4*.3) * (15+95*age) * k;
          const dx = Math.sin(a)*d, dy = Math.cos(a)*d;
          line([xx+dx,yy+dy,xx+dx*1.27,yy+dy*1.27], i%2 ? '#ffba29' : '#fff9d3',3*k);
        }
      }
      const size = Math.max(16,Math.min(35,27*k));
      ctx.font = size + 'px Anton, sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = size*.2;
      ctx.strokeStyle = ink;
      ctx.fillStyle = e.type === 'hurt' ? '#ff755c' : gold;
      const text = e.text.toUpperCase();
      const margin = ctx.measureText(text).width/2 + 6;
      const tx = Math.max(margin,Math.min(width-margin,xx));
      const ty = Math.max(88,yy - (65 + (motion.matches?0:age*71))*k);
      ctx.strokeText(text,tx,ty);
      ctx.fillText(text,tx,ty);
      ctx.restore();
    }
  }
  function render(g, clock) {
    ctx.clearRect(0,0,width,height);
    const [left,right] = ledges(g);
    const t = motion.matches ? 0 : clock;
    drawLeaves(t);
    if (!g) {
      const size = tall ? Math.min(width/655,height/790) : Math.min(width/875,height/511);
      const rival = size*(tall ? .94 : .84);
      archer(width*(tall ? .209 : .161),left-120*size,size,-.155 + Math.sin(t*1.14)*.017,false,t);
      archer(width*(tall ? .79 : .843),right-120*rival,rival,-.052+Math.cos(t)*.018,true,t);
      return;
    }
    const k = sy;
    const aim = Math.atan(g.slope*sy/sx);
    archer(player.x*sx,left-120*k,k,aim,false,t,g.cooldown,false,g.invulnerable>.57);
    const e = g.enemy;
    if (e) {
      const x = e.x*sx, y = right - 120*e.size*k;
      const tilt = Math.atan(enemySlope(g,e)*sy/sx);
      if (e.delay < .67) {
        const r = (33 + e.delay*14)*k*e.size;
        circle(x,y-29*k*e.size,r,null,'#76401d',5*k);
        circle(x,y-29*k*e.size,r,null,'#ffcc39',3*k);
      }
      archer(x,y,k*e.size,tilt,true,t,e.recoil,e.boss,e.hurt>0,Math.sin(t*7)*.52);
      if (e.boss) {
        const bar = Math.max(65,110*k);
        // Keep the health bar clear of the longbow, even in a short landscape window.
        const above = y - 187*k;
        const yy = above > toolbarBottom+8 ? above : right+10;
        for (let i=0;i<e.maxHp;i++) {
          const xx = x - bar/2 + i*bar/e.maxHp;
          ctx.fillStyle=ink;ctx.fillRect(xx,yy,bar/e.maxHp,11);
          ctx.fillStyle=i<e.hp?'#f7522a':'#816b57';
          ctx.fillRect(xx+2,yy+2,bar/e.maxHp-4,7);
        }
      }
    }
    if (g.apple) apple(g.apple.x*sx,offsetY+g.apple.y*sy,k);
    if (g.target) target(g.target.x*sx,offsetY+g.target.y*sy,k);
    if (g.cooldown < .27) drawGuide(g,k);
    for (const a of g.arrows) projectile(a,k);
    bursts(g.time,k);
  }
  resize();
  return {render, resize, point, motion,
    effect(e, start) {
      if (e.text) effects.push({...e,start});
      if (effects.length>12) effects.shift();
    },
    reset(){effects=[];}
  };
};
