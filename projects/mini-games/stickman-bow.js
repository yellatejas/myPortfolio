const arena = document.querySelector("#arena");
const context = arena.getContext("2d");
const start = document.querySelector("#start-game");
const stop = document.querySelector("#stop-game");
const status = document.querySelector("#game-status");
const scoreDisplay = document.querySelector("#game-score");
const gamePanel = document.querySelector(".archery-game");
const fullscreenButton = document.querySelector("#fullscreen-game");
const controls = document.querySelectorAll("[data-key]");
const keyboard = new Set();
const pointers = new Map();
const player = { x: 50, y: 300 };
const bowX = 100;
const enemyFadeSeconds = 0.35;
const windupSeconds = 0.45;
const random = (min, max) => min + Math.random() * (max - min);
let artwork;
let game;

async function loadImage(name) {
  const image = new Image();
  image.src = "assets/" + name + ".png";
  await image.decode();
  return image;
}

function makeEnemy(boss = false, round = 1, otherSlots = []) {
  let centerX = random(425, 625);
  let centerY = random(310, 365);
  let bestClearance = 0;
  // Try several positions so reinforcements do not spawn on top of each other.
  for (let attempt = 0; otherSlots.length && attempt < 8; attempt++) {
    const x = random(385, 680);
    const y = random(265, 410);
    const clearance = Math.min(...otherSlots.map((slot) => {
      const other = slot.transition?.replacement ?? slot.enemy;
      return Math.hypot(x - other.x, y - other.y);
    }));
    if (clearance > bestClearance) {
      centerX = x;
      centerY = y;
      bestClearance = clearance;
    }
  }
  return {
    x: centerX, y: centerY, centerX, targetY: nextPatrolHeight(centerY, boss), phase: 0,
    patrolSpeed: Math.min(2.4, 0.9 + round * 0.2),
    verticalSpeed: Math.min(120, 76 + round * 6),
    radius: boss ? 40 : 25, health: boss ? 3 : 1, boss,
    shotDelay: random(0.95, 1.55),
  };
}

function nextPatrolHeight(currentY, boss) {
  if (currentY >= 300) return random(135, 175);
  // The taller boss needs room for its legs at the bottom of the arena.
  return boss ? random(410, 440) : random(435, 470);
}

function makeApple() {
  return { x: random(400, 700), y: random(80, 550), radius: 15 };
}

function showScore() {
  scoreDisplay.textContent = `Round: ${game.round} · Score: ${game.score} · Health: ${game.health}`;
  if (!game.running) {
    status.textContent = `Game over. Final score: ${game.score}.`;
    stop.disabled = true;
  }
}

function fire() {
  if (!game?.running || game.paused || game.arrow) return;
  game.shots++;
  const direction = aimDirection();
  game.arrow = {
    x: bowX, y: game.bowY,
    vx: Math.cos(direction) * game.playerArrowSpeed,
    vy: Math.sin(direction) * game.playerArrowSpeed,
  };
}

function aimDirection() {
  return Math.atan2(game.angle, 50);
}

function startGame() {
  game = {
    running: true, paused: false, round: 1, score: 0, health: 5, shots: 0, aimNoise: 120,
    nextBossShot: 10, playerArrowSpeed: 600, enemyArrowSpeed: 180,
    bowY: 300, angle: 0, enemies: [{ enemy: makeEnemy(), transition: null }], apple: makeApple(),
    arrow: null, enemyArrows: [],
  };
  keyboard.clear();
  pointers.clear();
  start.textContent = "Restart game";
  stop.textContent = "Stop game";
  stop.disabled = false;
  status.textContent = "Game in progress.";
  arena.focus({ preventScroll: true });
  showScore();
}

function toggleStop() {
  if (!game?.running) return;
  game.paused = !game.paused;
  keyboard.clear();
  pointers.clear();
  stop.textContent = game.paused ? "Resume game" : "Stop game";
  status.textContent = game.paused ? "Game stopped." : "Game in progress.";
  if (!game.paused) arena.focus({ preventScroll: true });
}

function syncFullscreen() {
  const expanded = document.fullscreenElement === gamePanel || gamePanel.classList.contains("is-expanded");
  fullscreenButton.textContent = expanded ? "Exit full screen" : "Full screen";
  arena.focus({ preventScroll: true });
}

async function toggleFullscreen() {
  if (gamePanel.classList.contains("is-expanded")) {
    gamePanel.classList.remove("is-expanded");
    syncFullscreen();
    return;
  }
  if (document.fullscreenElement === gamePanel) {
    await document.exitFullscreen();
    return;
  }
  if (document.fullscreenEnabled && gamePanel.requestFullscreen) {
    try {
      await gamePanel.requestFullscreen();
      return;
    } catch {
      // Use the viewport when the browser blocks native full screen.
    }
  }
  gamePanel.classList.add("is-expanded");
  syncFullscreen();
}

function moveArrow(arrow, seconds) {
  arrow.previousX = arrow.x;
  arrow.previousY = arrow.y;
  arrow.x += arrow.vx * seconds;
  arrow.y += arrow.vy * seconds;
}

function isOnScreen(arrow) {
  return arrow.x >= 0 && arrow.x <= arena.width && arrow.y >= 0 && arrow.y <= arena.height;
}

// Sweep the arrow tips through the frame so fast arrows cannot pass through each other.
function contactTime(arrow, target, radius) {
  const startX = arrow.previousX - (target.previousX ?? target.x);
  const startY = arrow.previousY - (target.previousY ?? target.y);
  const dx = arrow.x - target.x - startX;
  const dy = arrow.y - target.y - startY;
  const offset = startX * startX + startY * startY - radius * radius;
  if (offset <= 0) return 0;

  const speedSquared = dx * dx + dy * dy;
  const approach = startX * dx + startY * dy;
  const discriminant = approach * approach - speedSquared * offset;
  if (approach >= 0 || discriminant < 0) return Infinity;

  const time = (-approach - Math.sqrt(discriminant)) / speedSquared;
  return time <= 1 ? time : Infinity;
}

function updatePlayerArrow() {
  const arrow = game.arrow;
  if (!arrow) return;

  let enemyTime = Infinity;
  let hitSlot;
  for (const slot of game.enemies) {
    if (slot.transition) continue;
    const time = contactTime(arrow, slot.enemy, slot.enemy.radius + 8);
    if (time < enemyTime) {
      enemyTime = time;
      hitSlot = slot;
    }
  }
  const appleTime = contactTime(arrow, game.apple, 25);
  let firstContact = Math.min(enemyTime, appleTime);
  let interceptedArrow;
  for (const incoming of game.enemyArrows) {
    const interception = contactTime(arrow, incoming, 13);
    if (interception < firstContact && interception <= contactTime(incoming, player, 30)) {
      firstContact = interception;
      interceptedArrow = incoming;
    }
  }

  if (interceptedArrow) {
    game.enemyArrows = game.enemyArrows.filter((incoming) => incoming !== interceptedArrow);
    game.score++;
    showScore();
  } else if (hitSlot && enemyTime <= appleTime) {
    hitEnemy(hitSlot);
  } else if (appleTime < Infinity) {
    game.health++;
    game.apple = makeApple();
    showScore();
  }
  if (firstContact < Infinity || !isOnScreen(arrow)) game.arrow = null;
}

function hitEnemy(slot) {
  const enemy = slot.enemy;
  enemy.health--;
  if (enemy.health > 0) return;

  game.score += enemy.boss ? 5 : 1;
  if (enemy.boss) {
    game.round++;
    if (game.enemyArrowSpeed === game.playerArrowSpeed) {
      game.playerArrowSpeed *= 1.1;
      game.enemyArrowSpeed = game.playerArrowSpeed;
    } else {
      game.enemyArrowSpeed = Math.min(game.enemyArrowSpeed * 1.1, game.playerArrowSpeed);
    }
    game.nextBossShot = game.shots + 10;
  }
  const otherSlots = game.enemies.filter((other) => other !== slot);
  const hasBoss = otherSlots.some((other) => (other.transition?.replacement ?? other.enemy).boss);
  const nextIsBoss = !enemy.boss && !hasBoss && game.shots >= game.nextBossShot;
  slot.transition = { elapsed: 0, replacement: makeEnemy(nextIsBoss, game.round, otherSlots) };
  const enemyCount = 1 + Math.floor((game.round - 1) / 2);
  if (game.enemies.length < enemyCount) {
    const reinforcement = makeEnemy(false, game.round, game.enemies);
    game.enemies.push({ enemy: reinforcement, transition: { elapsed: enemyFadeSeconds, replacement: reinforcement } });
  }
  showScore();
}

function fireEnemyVolley({ x, y, radius, boss, health }) {
  const originY = y + radius;
  const dx = player.x + random(-game.aimNoise, game.aimNoise) - x;
  const dy = player.y + random(-game.aimNoise, game.aimNoise) - originY;
  const direction = Math.atan2(dy, dx);
  const speed = boss ? Math.min(game.enemyArrowSpeed * 1.5, game.playerArrowSpeed) : game.enemyArrowSpeed;
  const spreadWidth = health === 1 ? 0.23 : 0.15;
  const spread = boss ? [-spreadWidth, 0, spreadWidth] : [0];
  game.enemyArrows.push(...spread.map((offset) => ({
    x, y: originY,
    vx: Math.cos(direction + offset) * speed,
    vy: Math.sin(direction + offset) * speed,
  })));
}

function updateEnemy(slot, seconds) {
  if (slot.transition) {
    slot.transition.elapsed += seconds;
    if (slot.transition.elapsed >= 2 * enemyFadeSeconds) {
      slot.enemy = slot.transition.replacement;
      slot.transition = null;
    }
    return;
  }
  const enemy = slot.enemy;
  enemy.previousX = enemy.x;
  enemy.previousY = enemy.y;

  enemy.shotDelay -= seconds;
  if (enemy.shotDelay <= 0) {
    fireEnemyVolley(enemy);
    const recover = enemy.boss && enemy.health === 1 ? 0.64 : 1.08;
    enemy.shotDelay = Math.max(0.52, recover - (game.round - 1) * 0.12) + random(0.1, 0.28);
  }
  const pace = enemy.boss && enemy.health === 1 ? 1.4 : 1;
  const range = enemy.boss ? 80 : 60;
  enemy.phase += enemy.patrolSpeed * pace * seconds;
  enemy.x = enemy.centerX + Math.sin(enemy.phase) * range;
  const distance = enemy.targetY - enemy.y;
  const step = enemy.verticalSpeed * pace * seconds;
  if (Math.abs(distance) <= step) {
    enemy.y = enemy.targetY;
    enemy.targetY = nextPatrolHeight(enemy.y, enemy.boss);
  } else {
    enemy.y += Math.sign(distance) * step;
  }
}

function update(seconds) {
  const pressed = (key) => keyboard.has(key) || Array.from(pointers.values()).includes(key);
  const aim = Number(pressed("KeyS")) - Number(pressed("KeyW"));
  game.bowY = Math.max(200, Math.min(400, game.bowY + aim * 180 * seconds));
  game.angle = aim
    ? Math.max(-35, Math.min(35, game.angle + aim * 60 * seconds))
    : Math.sign(game.angle) * Math.max(0, Math.abs(game.angle) - 30 * seconds);
  if (pressed("Space")) fire();

  for (const slot of game.enemies) updateEnemy(slot, seconds);

  if (game.arrow) moveArrow(game.arrow, seconds);
  for (const incoming of game.enemyArrows) moveArrow(incoming, seconds);
  updatePlayerArrow();

  game.enemyArrows = game.enemyArrows.filter((arrow) => {
    if (!game.running || contactTime(arrow, player, 30) === Infinity) return isOnScreen(arrow);
    game.health--;
    game.aimNoise = Math.max(10, game.aimNoise - 15);
    game.running = game.health > 0;
    showScore();
    return false;
  });
}

function drawStickman(x, y, radius, color, bodyHeight) {
  context.fillStyle = color;
  context.beginPath();
  context.arc(x, y, radius, 0, Math.PI * 2);
  context.fill();
  const shoulder = y + radius;
  const hip = shoulder + bodyHeight;
  context.strokeStyle = color;
  context.lineWidth = radius >= 40 ? 6 : 4;
  context.beginPath();
  context.moveTo(x, shoulder);
  context.lineTo(x, hip);
  context.lineTo(x - 20, hip + 34);
  context.moveTo(x, hip);
  context.lineTo(x + 20, hip + 34);
  context.stroke();
}

function drawArrow(arrow) {
  context.save();
  context.translate(arrow.x, arrow.y);
  context.rotate(Math.atan2(arrow.vy, arrow.vx));
  context.drawImage(artwork.arrow, -68, -9, 70, 18);
  context.restore();
}

function drawApple({ x, y, radius }) {
  context.save();
  context.translate(x, y);
  context.scale(radius / 15, radius / 15);

  context.fillStyle = "#65a30d";
  context.strokeStyle = "#365314";
  context.lineWidth = 1.5;
  context.beginPath();
  context.moveTo(0, -8);
  context.bezierCurveTo(-10, -15, -18, -7, -13, 5);
  context.bezierCurveTo(-10, 13, -5, 17, 0, 13);
  context.bezierCurveTo(5, 17, 10, 13, 13, 5);
  context.bezierCurveTo(18, -7, 10, -15, 0, -8);
  context.closePath();
  context.fill();
  context.stroke();

  context.strokeStyle = "#713f12";
  context.lineWidth = 2.5;
  context.beginPath();
  context.moveTo(0, -8);
  context.quadraticCurveTo(-1, -13, 1, -17);
  context.stroke();

  context.fillStyle = "#166534";
  context.beginPath();
  context.moveTo(1, -12);
  context.quadraticCurveTo(3, -18, 12, -17);
  context.quadraticCurveTo(8, -10, 1, -12);
  context.fill();
  context.restore();
}

function drawEnemy(slot) {
  const transition = slot.transition;
  const phase = transition ? transition.elapsed / enemyFadeSeconds : 0;
  const enemy = phase >= 1 ? transition.replacement : slot.enemy;
  context.save();
  context.globalAlpha = 1 - Math.sin(phase * Math.PI / 2) ** 2;
  if (!transition && enemy.shotDelay <= windupSeconds) {
    const charge = 1 - Math.max(0, enemy.shotDelay) / windupSeconds;
    context.beginPath();
    context.arc(enemy.x, enemy.y, enemy.radius + 6 + charge * 8, 0, 2 * Math.PI);
    context.strokeStyle = "#fff3a3";
    context.lineWidth = 3 + charge * 3;
    context.stroke();
  }
  drawStickman(enemy.x, enemy.y, enemy.radius, enemy.boss ? "#d94b00" : "#b91c1c", enemy.boss ? 80 : 60);
  if (enemy.boss) {
    context.font = "bold 26px Arial, sans-serif";
    context.textAlign = "center";
    context.strokeStyle = "#fff";
    context.fillStyle = "#a21537";
    context.lineWidth = 3;
    for (let heart = 0; heart < enemy.health; heart++) {
      const x = enemy.x + (heart - 1) * 25;
      const y = enemy.y - enemy.radius - 12;
      context.strokeText("♥", x, y);
      context.fillText("♥", x, y);
    }
  }
  context.restore();
}

function draw() {
  context.drawImage(artwork.background, 0, 0, arena.width, arena.height);
  if (!game) return;

  drawStickman(player.x, player.y, 30, "#191919", 70);
  context.strokeStyle = "#191919";
  context.beginPath();
  context.moveTo(player.x, 342);
  context.lineTo(bowX, game.bowY);
  context.stroke();
  context.save();
  context.translate(bowX, game.bowY);
  context.rotate(Math.PI / 2 + aimDirection());
  context.drawImage(artwork.bow, -48, -9, 96, 19);
  context.restore();

  game.enemies.forEach(drawEnemy);
  drawApple(game.apple);

  if (game.arrow) drawArrow(game.arrow);
  game.enemyArrows.forEach(drawArrow);
}

let lastFrame;
function frame(now) {
  const seconds = Math.min((now - (lastFrame ?? now)) / 1000, 1 / 30);
  lastFrame = now;
  if (game?.running && !game.paused) update(seconds);
  draw();
  requestAnimationFrame(frame);
}

const gameKeys = new Set(["KeyW", "KeyS", "Space"]);
arena.addEventListener("keydown", (event) => {
  if (!game?.running || game.paused || !gameKeys.has(event.code)) return;
  event.preventDefault();
  keyboard.add(event.code);
  if (event.code === "Space") fire();
});
arena.addEventListener("keyup", (event) => keyboard.delete(event.code));
arena.addEventListener("blur", () => keyboard.clear());
window.addEventListener("blur", () => pointers.clear());
start.addEventListener("click", startGame);
stop.addEventListener("click", toggleStop);
fullscreenButton.addEventListener("click", toggleFullscreen);
document.addEventListener("fullscreenchange", syncFullscreen);
document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape" || !gamePanel.classList.contains("is-expanded")) return;
  event.preventDefault();
  toggleFullscreen();
});

for (const button of controls) {
  button.disabled = true;
  const key = button.dataset.key;
  button.addEventListener("pointerdown", (event) => {
    if (!game?.running || game.paused) return;
    button.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId, key);
  });
  button.addEventListener("lostpointercapture", (event) => pointers.delete(event.pointerId));
  button.addEventListener("click", () => {
    if (!game?.running || game.paused) return;
    if (key === "Space") fire();
    else game.bowY = Math.max(200, Math.min(400, game.bowY + (key === "KeyW" ? -12 : 12)));
  });
}

Promise.all([loadImage("arena"), loadImage("arrow"), loadImage("bow")])
  .then(([background, arrow, bow]) => {
    artwork = { background, arrow, bow };
    start.disabled = false;
    for (const button of controls) button.disabled = false;
    status.textContent = "Ready to play.";
    requestAnimationFrame(frame);
  })
  .catch(() => {
    status.textContent = "The arena artwork could not load. Refresh the page to try again.";
  });
