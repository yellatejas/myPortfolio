// The expensive parts of the stadium are painted once on a second canvas.
// Every frame we only need to move the players, ball and match effects.
const VIEW = { width: 1144, height: 724, x: 72, y: 62 };
const TAU = Math.PI * 2;
const ink = "#102e28";
function circle(c, x, y, radius, fill, stroke, weight = 1) {
  c.beginPath();
  c.arc(x, y, radius, 0, TAU);
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = weight; c.stroke(); }
}
function oval(c, x, y, w, h, fill, angle = 0) {
  c.beginPath();
  c.ellipse(x, y, w, h, angle, 0, TAU);
  c.fillStyle = fill;
  c.fill();
}
function line(c, x, y, endX, endY, color, width = 1) {
  c.beginPath(); c.moveTo(x, y); c.lineTo(endX, endY);
  c.strokeStyle = color; c.lineWidth = width; c.stroke();
}
function box(c, x, y, w, h, r, fill, stroke, width = 1) {
  c.beginPath(); c.roundRect(x, y, w, h, r);
  c.fillStyle = fill; c.fill();
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke(); }
}
function label(c, text, x, y, color, size = 13) {
  c.fillStyle = color;
  c.font = "900 " + size + "px 'DM Sans',sans-serif";
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillText(text, x, y);
}

function paintStands(c, kits) {
  c.fillStyle = "#173633"; c.fillRect(-72, -62, 1144, 724);
  const colors = ["#e15734", "#bdd3c2", "#fbefd6", "#4389ad", "#213d4b", "#224b46"];
  // Rotating the coordinate system lets both long stands share the same drawing.
  for (let side = 0; side < 2; side++) {
    c.save();
    if (side) { c.translate(WIDTH, HEIGHT); c.rotate(Math.PI); }
    c.fillStyle = "#284e47";
    c.fillRect(-72, -62, 1144, 32);
    for (let row = 0; row < 5; row++) {
      for (let col = -10; col <= 145; col++) {
        const x = col * 7.5 + Math.random() * 3;
        if (Math.abs((x + 1000) % 200 - 100) < 9) continue;
        const y = -62 + row * 7.5 + Math.random() * 2;
        const shirt = Math.random() < .52 ? kits[side].shirt : colors[Math.floor(Math.random() * colors.length)];
        box(c, x, y, 6.4, 7, 1.8, shirt);
        circle(c, x + 3.2, y, 2.4, Math.random() > .6 ? "#c4936c" : "#232627");
      }
    }
    for (let x = -71; x < -43; x += 8) {
      for (let y = -24; y < 632; y += 8) {
        const shade = Math.random() < .48 ? kits[side].shirt : colors[Math.floor(Math.random() * colors.length)];
        const j = Math.random() * 3;
        circle(c, x + j, y, 4, shade);
        circle(c, x + j + 1, y - 2, 2.6, Math.random() > .52 ? "#a77149" : "#272228");
      }
    }
    c.fillStyle = "#0c272d67"; c.fillRect(-72, -62, 1144, 38);
    c.fillRect(-72, -24, 32, 653);
    c.fillStyle = "#e0eacc"; c.fillRect(-45, -33, 1090, 3);
    c.fillRect(-46, -33, 3, 666);
    for (let i = 0; i < 10; i++) {
      const x = -38 + i * 108;
      const bright = i % 3 === 1;
      box(c, x, -29, 105, 15, 1, bright ? "#cded59" : i % 3 === 2 ? "#f6ece0" : "#103d35");
      const print = i % 3 === 0 ? "#dbf36b" : "#174735";
      if (bright) {
        for (let j = 0; j < 8; j++) line(c, x + 18 + j * 10, -18, x + 24 + j * 10, -25, print, 3);
      } else {
        c.save();
        c.translate(x + 52, -21);
        if (side) c.rotate(Math.PI);
        label(c, i % 3 ? kits[side].code + "   ★   " + kits[side].code : "MINI-FOOTBALL", 0, 0, print, 10);
        c.restore();
      }
    }
    c.restore();
  }
}

function paintPitch(c, kits) {
  paintStands(c, kits);
  c.fillStyle = "#237c4d"; c.fillRect(-42, -12, WIDTH + 84, HEIGHT + 24);
  for (let i = 0; i < 14; i++) {
    c.fillStyle = i % 2 ? "#339957" : "#399f5e";
    c.fillRect(i * WIDTH / 14, -11, WIDTH / 14 + .5, 622);
  }
  const glow = c.createRadialGradient(486, 278, 47, 510, MID, 610);
  glow.addColorStop(0, "#b2ec6633"); glow.addColorStop(.6, "#2879450a"); glow.addColorStop(1, "#002e2466");
  c.fillStyle = glow; c.fillRect(-42, -12, WIDTH + 84, HEIGHT + 24);
  for (let i = 0; i < 43000; i++) {
    c.fillStyle = i % 2 ? "#092d1514" : "#dbf38a14";
    c.fillRect(Math.random() * 1030 - 15, Math.random() * 620 - 10, Math.random() * 3 + .4, 1.5);
  }
  const white = "#f3ffebea";
  c.lineWidth = 2.5;
  c.strokeStyle = white;
  c.strokeRect(0, 0, WIDTH, HEIGHT);
  line(c, 500, 0, 500, 600, white, 2.5);
  circle(c, 500, MID, 81, null, white, 2.5);
  circle(c, 500, MID, 4.2, white);
  for (let side = 0; side < 2; side++) {
    c.save();
    if (side) { c.translate(WIDTH, 0); c.scale(-1, 1); }
    c.lineWidth = 2.5; c.strokeStyle = white;
    c.strokeRect(0, MID - 177, 159, 354);
    c.strokeRect(0, MID - 103, 62, 206);
    c.beginPath(); c.arc(110, MID, 81, -.92, .92); c.stroke();
    circle(c, 110, MID, 3.6, white);
    for (const y of [0, HEIGHT]) {
      c.beginPath(); c.arc(0, y, 17, y ? -Math.PI / 2 : 0, y ? 0 : Math.PI / 2); c.stroke();
      line(c, 0, y, -7, y - 10, "#ffe9bf", 2);
      c.fillStyle = "#ff5b33"; c.beginPath();
      c.moveTo(-7, y - 10); c.lineTo(-18, y - 10); c.lineTo(-6, y - 3); c.fill();
    }
    // Goal recessed behind the end line. Netting stays visible under the ball.
    const top = MID - GOAL;
    box(c, -39, top + 4, 43, GOAL * 2, 3, "#082d2980");
    box(c, -36, top, 36, GOAL * 2, 2, "#d0e8eb42", "#deeadc", 2);
    for (let i = 1; i < 6; i++) line(c, -6 * i, top, -6 * i, MID + GOAL, "#f5ffff9c");
    for (let y = top; y <= MID + GOAL; y += 6) line(c, -36, y, 0, y, "#f6ffffa8");
    for (const y of [top, MID + GOAL]) {
      line(c, -37, y, 0, y, "#fcfff6", 4.5);
      circle(c, 0, y, 4.4, "#fff", "#8ca69c");
    }
    c.restore();
  }
}

const skin = ["#ac6540", "#ecaf75", "#703c29", "#e9a467", "#b46b46", "#874125", "#ffce93", "#a96644", "#6c3a27", "#db905b"];
function paintPlayer(c, p, game, now) {
  const controlled = game.controlled(p), kit = game.kits[p.side];
  const cpuKeeper = p.role === 0;
  const shirt = cpuKeeper ? (p.side ? "#ff7537" : "#f982bc") : kit.shirt;
  const trim = cpuKeeper ? "#242447" : kit.trim;
  const face = skin[p.side * 5 + p.role];
  const accent = p.side === 0 ? "#deff4d" : "#60edff";
  const speed = Math.min(Math.hypot(p.vx, p.vy) / 112, 1);
  const stride = Math.sin(p.run) * speed;
  const isWinner = game.phase === "goal" && p.side === game.scorer;
  const bounce = isWinner ? -Math.abs(Math.sin(now * 8 + p.role)) * 12 : -Math.abs(stride) * 2;
  c.save();
  c.translate(p.x, p.y);
  oval(c, 3, 6, 17, 11, "#09271e56");
  if (controlled) {
    circle(c, 0, 0, 23, "#0f2d233f", "#183b31", 5);
    circle(c, 0, 0, 23, null, accent, 3);
    c.beginPath(); c.moveTo(-9, -42); c.lineTo(9, -42); c.lineTo(0, -31); c.closePath();
    c.lineWidth = 2; c.strokeStyle = ink; c.stroke(); c.fillStyle = accent; c.fill();
    if (game.mode === "versus") label(c, "P" + (p.side + 1), 0, -51, "#fff", 12);
  }
  if (p.sprint && speed) {
    for (const offset of [-7, 7]) {
      line(c, -p.fx * 22 + p.fy * offset, -p.fy * 22 - p.fx * offset,
        -p.fx * (31 + stride * offset) + p.fy * offset, -p.fy * (31 + stride * offset) - p.fx * offset, "#eafaafbf", 2);
    }
  }
  c.save();
  c.translate(0, bounce);
  c.rotate(p.dive > 0 ? Math.sign(p.vy) * 1.2 : p.fx * .14);
  c.lineCap = "round";
  const shoes = p.role % 2 ? "#ff7336" : "#101e26";
  for (const side of [-1, 1]) {
    const step = side === 1 && p.flash > 0 ? 12 : p.lunge > 0 ? 8 : side * stride * 8;
    const x = side * 6 + p.fx * step, y = 12 + p.fy * step;
    line(c, side * 6, 6, x, y, "#f5f3df", 6);
    line(c, x, y, x + p.fx * 4, y + p.fy * 4, ink, 7);
    line(c, x, y, x + p.fx * 4, y + p.fy * 4, shoes, 5);
    const handX = side * 15 - p.fx * stride * 5 * side;
    const handY = isWinner ? -17 : cpuKeeper && p.dive ? -7 : 2 - side * stride * 7;
    line(c, side * 9, -6, handX, handY, ink, 7.5);
    line(c, side * 9, -6, handX, handY, face, 5.5);
    if (cpuKeeper) circle(c, handX, handY, 4.2, "#fff8dd", ink);
    line(c, side * 7, -7, side * 12, isWinner ? -11 : -4 - stride * side * 3, shirt, 8);
  }
  box(c, -10, 1, 20, 9, 3, cpuKeeper ? "#202333" : kit.shorts, ink);
  box(c, -10, -12, 20, 17, 5, shirt, "#0e2933", 1.3);
  if (!cpuKeeper && kit.code === "ARG" && !kit.alternate) {
    for (const x of [-6, 2]) { c.fillStyle = trim; c.fillRect(x, -10, 4, 14); }
  } else {
    line(c, -8, -9, -8, 1, trim, 2); line(c, 8, -9, 8, 1, trim, 2);
  }
  const light = !cpuKeeper && ["#ffffff", "#fffdf7", "#fafafa", "#ffdf26", "#fffafa", "#fffaf3", "#ffe581", "#d2fff0"].includes(shirt);
  label(c, p.number, 0, 0, light ? "#142638" : "#fff", 9);
  const headX = p.fx * 3, headY = -15 + p.fy * 2;
  circle(c, headX, headY, 9.5, face, "#1f2e26", 1.2);
  const hair = ["#3e251e", "#332220", "#171b1c", "#673d21", "#211f20"][p.role];
  oval(c, headX - 2 * p.fx, headY - 3 - p.fy * 2, 9.1, 7.7, hair, p.fx * .3);
  if (p.role === 4 || p.role === 2) {
    for (let i = -1; i < 2; i++) circle(c, headX + i * 5 - 2 * p.fx, headY - 8 - p.fy * 3, 4.2, hair);
  }
  oval(c, headX - 3, headY - 7, 4, 1.4, "#ffffff26", -.28);
  c.restore();
  if (controlled && (p.stamina < .99 || p.charging)) {
    const amount = p.charging ? p.power : p.stamina;
    const color = p.charging ? (amount >= .42 ? "#8dff6a" : "#ffae38") : accent;
    box(c, -21, 28, 42, 7, 3, "#113227");
    box(c, -19, 30, 38 * amount, 3, 1, color);
  }
  c.restore();
}


function paintBall(c, b) {
  c.save();
  c.translate(b.x, b.y);
  oval(c, 2, 4, 9.5, 7.5, "#05282180");
  c.rotate(b.spin);
  circle(c, 0, 0, 8.2, "#fffdfa", "#132d33", 1.25);
  circle(c, 0, 0, 3, "#142431");
  for (let i = 0; i < 5; i++) {
    c.rotate(TAU / 5);
    line(c, 0, 2.5, 0, 6, "#526064", .85);
    oval(c, 0, 6.7, 2.2, 1.4, "#142431");
  }
  c.restore();
}

function paintTraining(c, game, now) {
  for (const cone of game.cones) {
    const { x, y } = cone;
    box(c, x - 14, y - 4, 28, 15, 4, "#92351a");
    box(c, x - 13, y - 7, 26, 15, 3, "#ff712e");
    c.fillStyle = "#ff5512"; c.beginPath(); c.moveTo(x - 10, y + 2);
    c.lineTo(x, y - 20); c.lineTo(x + 10, y + 2); c.fill();
    line(c, x - 4, y - 7, x + 4, y - 7, "#fff", 4);
  }
  game.targets.forEach((t, i) => {
    if (i < game.targetIndex) return;
    const active = game.targetIndex === i;
    c.save();
    if (!active) c.globalAlpha = .35;
    circle(c, t.x, t.y, 41, "#e8fb5b30");
    c.setLineDash([11, 6]);
    c.lineDashOffset = -now * 14;
    circle(c, t.x, t.y, 41, null, "#f7ff98", 4);
    label(c, game.resting ? "REST" : String(i + 1), t.x, t.y, "#fff", 21);
    c.restore();
  });
  if (game.drill === 2 || game.drill === 6 || game.drill === 5) {
    const t = game.drill === 5 ? game.squads[1][4] : game.squads[0][2];
    circle(c, t.x, t.y, 33 + 3 * Math.sin(now * 6), null, "#eeff7d", 3);
  }
  if (game.drill === 3) {
    c.fillStyle = "#d6ff5370"; c.fillRect(WIDTH, MID - GOAL + 4, 32, GOAL * 2 - 8);
  }
}

class Stadium {
  constructor(canvas) {
    this.canvas = canvas;
    this.c = canvas.getContext("2d");
    this.back = document.createElement("canvas");
    this.scale = 0;
    this.reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    this.confetti = Array.from({length: 120}, () => ({
      x: Math.random() * 1120, y: Math.random() * 590, speed: 1 + Math.random(), turn: Math.random() * TAU
    }));
  }

  prepare(game) {
    const scale = Math.min(2.2, Math.max(1, this.canvas.clientWidth * devicePixelRatio / VIEW.width));
    if (this.scale === scale && this.kits === game.kits) return;
    this.kits = game.kits;
    this.scale = scale;
    this.back.width = this.canvas.width = Math.round(VIEW.width * scale);
    this.back.height = this.canvas.height = Math.round(VIEW.height * scale);
    const base = this.back.getContext("2d");
    base.scale(scale, scale); base.translate(VIEW.x, VIEW.y);
    paintPitch(base, game.kits);
  }

  draw(game, inputs, now) {
    this.prepare(game);
    const c = this.c;
    c.drawImage(this.back, 0, 0);
    c.save();
    c.scale(this.scale, this.scale);
    c.translate(VIEW.x, VIEW.y);
    if (game.training) paintTraining(c, game, now);
    if (!this.reduce) {
      for (let i = 0; i < 3; i++) {
        const t = now + 2.546 * i;
        const x = (Math.floor(t) * 313 + i * 459) % 1020;
        if (t % 1 < .09) circle(c, x, i % 2 ? 643 : -44, 4, "#fff");
      }
    }
    const p = game.ball.owner;
    if (p && p.charging && game.controlled(p)) {
      const aim = unit(game.goalX(p.side) - p.x, game.shotY(p, inputs[p.side].y, p.power) - p.y);
      const length = 49 + 95 * p.power;
      c.save();
      c.setLineDash([7, 6]);
      line(c, p.x, p.y, p.x + aim.x * length, p.y + aim.y * length, "#ffffde", 3);
      c.restore();
    }
    const order = game.players.filter(p => !p.hidden).sort((a, b) => a.y - b.y);
    for (const player of order) paintPlayer(c, player, game, now);
    if (!game.noBall) paintBall(c, game.ball);
    if (game.phase === "goal" && !this.reduce) {
      const elapsed = 2.55 - game.wait;
      this.confetti.forEach((f, i) => {
        c.save();
        c.translate(f.x + Math.sin(now * 4 + f.turn) * 33 - 60, elapsed * f.speed * 275 - f.y);
        c.rotate(elapsed * 10 + f.turn);
        c.fillStyle = ["#ff7632", "#f3ff74", "#fff", "#48eec3", game.kits[game.scorer].shirt][i % 5];
        c.fillRect(-4, -7, 7, 13);
        c.restore();
      });
    }
    c.restore();
  }
}
