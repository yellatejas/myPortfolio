const byId = id => document.getElementById(id);
const menu = byId("menu");
const match = byId("match");
const serve = byId("serve");
const message = byId("message");
const views = [byId("first-view"), byId("second-view")];
const overlay = byId("overlay");
const help = document.querySelector("dialog");
const keys = new Set();
const keyboardSpeed = 1.8; // Meters per second for both A/D and the arrow keys.
let game;
let mouseTarget = null;
let soundEnabled = true;
let audio;

// Short synthesized taps keep the game playable offline without audio files.
function sound(kind) {
  if (!soundEnabled || !audio) return;
  const tone = audio.createOscillator();
  const gain = audio.createGain();
  const now = audio.currentTime;
  const frequency = { hit: 480, bounce: 760, net: 135, point: 960 }[kind];
  const length = kind === "point" ? 0.18 : 0.075;
  tone.frequency.setValueAtTime(frequency, now);
  tone.frequency.exponentialRampToValueAtTime(frequency * (kind === "point" ? 1.5 : 0.52), now + length);
  gain.gain.setValueAtTime(0.14, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + length);
  tone.connect(gain).connect(audio.destination);
  tone.start();
  tone.stop(now + length);
}

function localMode() {
  return document.querySelector('[name="mode"]:checked').value === "local";
}

function showOptions() {
  byId("difficulty").hidden = localMode();
  byId("local-controls").hidden = !localMode();
}

function resetControls() {
  keys.clear();
  mouseTarget = null;
}

function startGame() {
  if (window.AudioContext && soundEnabled) {
    audio ??= new AudioContext();
    audio.resume();
  }
  const level = document.querySelector('[name="level"]:checked').value;
  game = {
    cpu: localMode() ? null : opponents[level],
    names: localMode() ? ["Player 1", "Player 2"] : ["You", "CPU"],
    firstServer: Math.random() < 0.5 ? 0 : 1,
    scores: [0, 0],
    paddles: [makePaddle(), makePaddle()],
    paused: false
  };
  resetControls();
  menu.hidden = true;
  match.hidden = false;
  match.classList.toggle("split", !game.cpu);
  byId("second-view").hidden = Boolean(game.cpu);
  document.body.classList.add("playing");
  hideOverlay();
  byId("near-name").textContent = game.names[0];
  byId("far-name").textContent = game.cpu ? "CPU · " + level[0].toUpperCase() + level.slice(1) : "Player 2";
  byId("control-guide").textContent = game.cpu
    ? "Move with mouse, A / D or ← / →"
    : "Your paddle is at the bottom of your view.";
  updateScores();
  prepareServe();
  drawCourt(game);
}

function updateScores() {
  byId("near-score").textContent = game.scores[0];
  byId("far-score").textContent = game.scores[1];
}

function prepareServe() {
  game.phase = "ready";
  game.server = serverFor(game.scores, game.firstServer);
  const computerServe = game.cpu && game.server === 1;
  const name = game.names[game.server];
  game.ball = readyBall(game.server, game.paddles[game.server].x);
  game.wait = 1.6;
  // Put the controls on the server's table. Solo games only have one view.
  const servingView = views[game.cpu ? 0 : game.server];
  servingView.append(message, serve);
  serve.hidden = Boolean(computerServe);
  message.textContent = name === "You" ? "Your serve" : name + " to serve";
}

function startRally() {
  if (!game || game.phase !== "ready" || game.paused) return;
  game.phase = "rally";
  game.reaction = game.cpu?.reaction;
  game.prediction = null;
  serve.hidden = true;
  message.textContent = "";
  // Point announcements are shared by both players.
  overlay.before(message);
  serveBall(game.ball, game.paddles[game.server], game.server === 1 && game.cpu);
  sound("hit");
}

function handleEvent(event) {
  if (event.sound) {
    sound(event.sound);
    if (event.sound === "hit") {
      game.reaction = game.cpu?.reaction;
      game.prediction = null;
    }
    return;
  }

  game.phase = "point";
  game.wait = 1.4;
  if (event.let) {
    message.textContent = "Let · Serve again";
    return;
  }

  game.scores[event.point]++;
  updateScores();
  sound("point");
  const name = game.names[event.point];
  const winner = name === "You" ? "You win" : name + " wins";
  message.textContent = event.reason + " · " + winner + " the point";
  if (hasWon(game.scores)) {
    game.phase = "over";
    message.textContent = "";
    showOverlay(winner + "!");
  }
}

function showOverlay(title) {
  resetControls();
  overlay.hidden = false;
  byId("overlay-title").textContent = title;
  byId("result").textContent = game.scores.join("  –  ");
  byId("resume").hidden = game.phase === "over";
  byId("again").classList.toggle("primary", game.phase === "over");
  byId("again").textContent = game.phase === "over" ? "Play again" : "Restart game";
  byId("pause").disabled = true;
  byId("restart").disabled = true;
  serve.hidden = true;
  (game.phase === "over" ? byId("again") : byId("resume")).focus({ preventScroll: true });
}

function hideOverlay() {
  overlay.hidden = true;
  byId("pause").disabled = false;
  byId("restart").disabled = false;
}

function togglePause() {
  if (!game || game.phase === "over") return;
  game.paused = !game.paused;
  if (game.paused) {
    showOverlay("Paused");
  } else {
    hideOverlay();
    serve.hidden = game.phase !== "ready" || Boolean(game.cpu && game.server === 1);
  }
}

function direction(left, right) {
  return Number(keys.has(right)) - Number(keys.has(left));
}

function step(dt) {
  const [near, far] = game.paddles;
  const arrows = direction("ArrowLeft", "ArrowRight");
  const movement = direction("KeyA", "KeyD") || (game.cpu ? arrows : 0);
  movePaddle(near, mouseTarget ?? near.x + movement * keyboardSpeed * dt, 3.7, dt);

  if (game.cpu) {
    movePaddle(far, computerTarget(game, dt), game.cpu.speed, dt);
  } else {
    // Player 2 faces the opposite way, so their right is left on the shared table.
    movePaddle(far, far.x - arrows * keyboardSpeed * dt, 3.7, dt);
  }

  if (game.phase === "ready") {
    // Keep serves inside the table even when a player waits near a corner.
    game.ball.x = limit(game.paddles[game.server].x, -0.73, 0.73);
    game.wait -= dt;
    if (game.cpu && game.server === 1 && game.wait <= 0) startRally();
  } else if (game.phase === "point") {
    game.wait -= dt;
    if (game.wait <= 0) prepareServe();
  } else if (game.phase === "rally") {
    const event = stepBall(game.ball, game.paddles, game.cpu, dt);
    if (event) handleEvent(event);
  }
}

// Fixed physics steps keep collisions consistent on fast and slow displays.
const tick = 1 / 240;
let previousTime = performance.now();
let pending = 0;
function animate(now) {
  const elapsed = Math.min((now - previousTime) / 1000, 0.06);
  previousTime = now;
  if (game && !game.paused && game.phase !== "over") {
    pending += elapsed;
    while (pending >= tick) {
      step(tick);
      pending -= tick;
    }
    drawCourt(game);
  }
  requestAnimationFrame(animate);
}

function movePointer(event) {
  if (!game?.cpu || game.paused || game.phase === "over") return;
  const bounds = canvas.getBoundingClientRect();
  const x = (event.clientX - bounds.left) * width / bounds.width;
  mouseTarget = (x - width / 2) / (480 * project(0, end[0]).scale);
}

canvas.addEventListener("pointermove", movePointer);
canvas.addEventListener("pointerdown", event => {
  canvas.setPointerCapture(event.pointerId);
  movePointer(event);
});

window.addEventListener("keydown", event => {
  if (!game || help.open || event.altKey || event.ctrlKey || event.metaKey) return;
  const key = event.code;
  if (key === "KeyP" || key === "Escape") {
    if (!event.repeat) togglePause();
    return;
  }
  if (game.paused || game.phase === "over") return;
  if (key === "Space") {
    event.preventDefault();
    if (!event.repeat && !serve.hidden) startRally();
  }
  if (["KeyA", "KeyD", "ArrowLeft", "ArrowRight"].includes(key)) {
    event.preventDefault();
    mouseTarget = null;
    keys.add(key);
  }
});

window.addEventListener("keyup", event => keys.delete(event.code));
window.addEventListener("blur", () => {
  resetControls();
  if (game && !game.paused) togglePause();
});
window.addEventListener("resize", () => {
  resizeCourt();
  if (game) drawCourt(game);
});

byId("mode").addEventListener("change", showOptions);
byId("start").onclick = startGame;
byId("restart").onclick = startGame;
byId("again").onclick = startGame;
serve.onclick = startRally;
byId("pause").onclick = togglePause;
byId("resume").onclick = togglePause;
byId("home").onclick = () => {
  game = null;
  hideOverlay();
  match.hidden = true;
  menu.hidden = false;
  document.body.classList.remove("playing");
  byId("start").focus({ preventScroll: true });
};

byId("help").onclick = () => {
  if (game && !game.paused) togglePause();
  help.showModal();
};
byId("close").onclick = () => help.close();
byId("sound").onclick = () => {
  soundEnabled = !soundEnabled;
  byId("sound").setAttribute("aria-pressed", soundEnabled);
  if (soundEnabled && window.AudioContext) {
    audio ??= new AudioContext();
    audio.resume();
    sound("bounce");
  }
};
showOptions();
requestAnimationFrame(animate);
