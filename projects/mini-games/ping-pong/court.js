// Project the table onto a 960 × 660 drawing surface. The far end looks narrower.
const canvas = document.querySelector("#red-view");
const secondCanvas = document.querySelector("#black-view");
const width = 960;
const height = 660;

function project(x, y, z = 0) {
  const depth = y / table.length;
  const scale = 1 / (1 + 0.42 * depth);
  return {
    x: width / 2 + x * 480 * scale,
    y: 538 - 533 * depth * scale - z * 295 * scale,
    scale
  };
}

function path(ctx, points, fill, stroke, weight = 1) {
  ctx.beginPath();
  for (const point of points) ctx.lineTo(point.x, point.y);
  if (fill) {
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = weight;
    ctx.stroke();
  }
}

function oval(ctx, x, y, rx, ry, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function gradient(ctx, y1, y2, top, bottom) {
  const color = ctx.createLinearGradient(0, y1, 0, y2);
  color.addColorStop(0, top);
  color.addColorStop(1, bottom);
  return color;
}

function paintCourt(ctx) {
  ctx.fillStyle = gradient(ctx, 0, height, "#103b35", "#285e50");
  ctx.fillRect(0, 0, width, height);
  const w = table.halfWidth;
  const l = table.length;

  // Court markings, legs, and the shadow beneath the table.
  for (const sign of [-1, 1]) {
    path(ctx, [project(sign * 1.13, 3.8), project(sign * 1.13, -0.6)], null, "#ffffff20", 4);
    const foot = project(sign * 0.64, 0.16);
    ctx.fillStyle = "#092d2b";
    ctx.fillRect(foot.x - 9, foot.y, 18, 118);
    ctx.fillStyle = "#385750";
    ctx.fillRect(foot.x - 7, foot.y, 4, 113);
  }
  oval(ctx, 480, 586, 389, 46, "#071e2155");

  function corners(inset, z = 0) {
    const side = w - inset;
    return [project(-side, inset, z), project(side, inset, z),
      project(side, l - inset, z), project(-side, l - inset, z)];
  }

  const edge = corners(0);
  path(ctx, [edge[0], edge[1], project(w, 0, -0.1), project(-w, 0, -0.1)], "#062532");
  path(ctx, [project(-w, 0, -0.075), project(w, 0, -0.075)], null, "#2c5460", 2);
  path(ctx, edge, gradient(ctx, 160, 540, "#086d7a", "#068f94"), "#092a35", 5);
  path(ctx, corners(0.009), "#e7f3df");
  path(ctx, corners(0.026), gradient(ctx, 160, 540, "#076b77", "#058d90"));
  path(ctx, [project(0, 0), project(0, l)], null, "#e2f6f0aa", 2);
  ctx.save();
  ctx.textAlign = "center";
  ctx.fillStyle = "#efffefc0";
  ctx.font = "italic 800 13px sans-serif";
  ctx.fillText("SPIN  CLUB", 480, 556);
  ctx.restore();
}

function paintNet(ctx) {
  const y = table.length / 2;
  const left = project(-0.82, y, table.net);
  const right = project(0.82, y, table.net);
  const bottom = project(0, y).y;
  const length = right.x - left.x;
  ctx.fillStyle = "#00232c44";
  ctx.fillRect(left.x, bottom, length, 10);
  ctx.fillStyle = "#09253299";
  ctx.fillRect(left.x, left.y, length, bottom - left.y);
  ctx.fillStyle = "#001b25bd";
  for (let x = left.x; x < right.x; x += 5) ctx.fillRect(x, left.y, 1.2, bottom - left.y);
  for (let h = left.y; h < bottom; h += 5) ctx.fillRect(left.x, h, length, 1.1);
  path(ctx, [left, right], null, "#fbf8ee", 4.5);
  for (const post of [left, right]) {
    ctx.fillStyle = "#08212b";
    ctx.fillRect(post.x - 6, post.y - 5, 12, bottom - post.y + 20);
    ctx.fillStyle = "#789d95";
    ctx.fillRect(post.x - 4, post.y - 3, 3, bottom - post.y + 11);
    ctx.fillStyle = "#cce958";
    ctx.fillRect(post.x - 6, post.y + 2, 12, 4);
  }
}

// Cache static artwork so each frame only redraws moving objects and the net.
const background = document.createElement("canvas");
function resizeCourt() {
  const pixels = Math.min(2, window.devicePixelRatio || 1);
  for (const surface of [canvas, secondCanvas, background]) {
    surface.width = Math.round(width * pixels);
    surface.height = Math.round(height * pixels);
    surface.getContext("2d").setTransform(pixels, 0, 0, pixels, 0, 0);
  }
  paintCourt(background.getContext("2d"));
}

function paintPaddle(ctx, paddle, player, viewer) {
  const near = player === viewer;
  const facing = viewer === 0 ? 1 : -1;
  const side = near ? 1 : -1;
  const point = project(facing * paddle.x, end[near ? 0 : 1] + side * paddle.swing * 0.09, 0.15);
  ctx.save();
  ctx.translate(point.x, point.y);
  ctx.scale(point.scale, point.scale * side);
  ctx.rotate(-0.28 - facing * paddle.speed * 0.07 + paddle.swing * 0.36);
  ctx.shadowColor = "#021a2477";
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 7;
  ctx.fillStyle = gradient(ctx, 38, 135, "#ffe1a7", "#d79350");
  ctx.beginPath();
  ctx.roundRect(-15, 36, 30, 98, 6);
  ctx.fill();
  ctx.shadowColor = "transparent";
  ctx.fillStyle = "#183531";
  ctx.fillRect(-6, 45, 12, 87);
  ctx.fillStyle = "#d19b52";
  ctx.fillRect(-2, 48, 4, 84);
  oval(ctx, 0, 4, 55, 53, "#192823");
  oval(ctx, 0, 1, 54, 53, "#fed398");
  const rubber = player === 0 ? gradient(ctx, -50, 50, "#ff744c", "#e02919") : gradient(ctx, -50, 50, "#354b50", "#0b1920");
  oval(ctx, 0, -2, 53, 52, rubber);
  ctx.strokeStyle = "#ffffff44";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, -2, 48, 3.4, 4.9);
  ctx.stroke();
  ctx.restore();
}

function paintBall(ctx, ball) {
  const point = project(ball.x, ball.y, ball.z);
  const size = 12.5 * point.scale;
  const color = ctx.createRadialGradient(point.x - size / 3, point.y - size / 3, 1, point.x, point.y, size);
  color.addColorStop(0, "#fff");
  color.addColorStop(0.6, "#fffce9");
  color.addColorStop(1, "#d8ceb7");
  oval(ctx, point.x, point.y, size + 1.3, size + 1.3, "#29302899");
  oval(ctx, point.x, point.y, size, size, color);
}

// Both views read the same rally. Turn the table 180 degrees for Player 2
// before projecting it, keeping the height and gravity the same in both views.
function drawView(ctx, game, viewer) {
  const ball = viewer === 0 ? game.ball : {
    x: -game.ball.x,
    y: table.length - game.ball.y,
    z: game.ball.z
  };
  const opponent = 1 - viewer;
  ctx.drawImage(background, 0, 0, width, height);
  const shadow = project(ball.x, ball.y);
  oval(ctx, shadow.x, shadow.y, 15 * shadow.scale, 6 * shadow.scale, "#012c33aa");
  paintPaddle(ctx, game.paddles[opponent], opponent, viewer);
  if (ball.y > table.length / 2) paintBall(ctx, ball);
  paintNet(ctx);
  paintPaddle(ctx, game.paddles[viewer], viewer, viewer);
  if (ball.y <= table.length / 2) paintBall(ctx, ball);
}

function drawCourt(game) {
  drawView(canvas.getContext("2d"), game, 0);
  if (!game.cpu) drawView(secondCanvas.getContext("2d"), game, 1);
}

resizeCourt();
