const $ = id => document.getElementById(id);
const icon = id => '<svg aria-hidden="true"><use href="#' + id + '"/></svg>';
const stadium = new Stadium($("pitch"));
const modal = $("modal");
const touch = matchMedia("(pointer: coarse)").matches || navigator.maxTouchPoints > 0;
let screen = "menu", mode = "single", difficulty = 1, outfield = 4;
let choices = [0, 1], cup, game, paused = false, drill = -1;
let lastFrame = 0, accumulator = 0, lastPhase = "";
const pressed = new Set();
const inputs = [{ x: 0, y: 0, sprint: false }, { x: 0, y: 0, sprint: false }];
const stick = { x: 0, y: 0, sprint: false };
const stages = ["Quarterfinals", "Semifinals", "Final"];
const modeName = { single: "Single Player", versus: "Two Player", cup: "World Cup", tutorial: "Tutorial" };

function remember(key, value) {
  try { localStorage.setItem("football-" + key, value); } catch { /* Storage is optional. */ }
}
function recalled(key) {
  try { return localStorage.getItem("football-" + key); } catch { return null; }
}

let soundOn = recalled("audio") !== "off";
const sounds = {};
for (const name of ["stands", "whistle", "kick", "goal"]) {
  const clip = new Audio("audio/" + name + ".mp3");
  clip.loop = name === "stands";
  clip.volume = { stands: .61, goal: .72, whistle: .53, kick: .55 }[name];
  sounds[name] = clip;
}
function sound(name) {
  if (!soundOn || paused) return;
  const clip = sounds[name];
  clip.muted = false;
  if (!clip.loop) clip.currentTime = 0;
  clip.play().catch(() => { /* A browser can block sound until the next tap. */ });
}
function silence() {
  for (const clip of Object.values(sounds)) clip.pause();
}
// Safari can require a tap on each audio player before later game events
// may play it. Prepare effects silently on the first Start or unmute press.
let prepared = false;
function prepareAudio() {
  if (prepared || !soundOn) return;
  prepared = true;
  for (const clip of Object.values(sounds)) {
    if (clip.loop) continue;
    clip.muted = true;
    clip.play().then(() => {
      if (clip.muted) { clip.pause(); clip.currentTime = 0; clip.muted = false; }
    }).catch(() => { clip.muted = false; });
  }
}
function refreshAudio() {
  for (const id of ["audio", "match-audio", "sound-toggle"]) {
    if (!$(id)) continue;
    $(id).setAttribute("aria-pressed", String(soundOn));
    $(id).innerHTML = icon(soundOn ? "speaker" : "muted") + (id === "sound-toggle" ? (soundOn ? "Sound on" : "Sound off") : "");
    $(id).onclick = () => {
      soundOn = !soundOn;
      remember("audio", soundOn ? "on" : "off");
      refreshAudio();
      if (!soundOn) silence();
      else if (screen === "match") { prepareAudio(); sound("stands"); }
    };
  }
}

function show(next) {
  screen = next;
  if (modal.open) modal.close();
  paused = false;
  clearKeys();
  document.querySelectorAll(".screen").forEach(el => { el.hidden = el.id !== next; });
  document.body.classList.toggle("playing", next === "match");
  $("top").hidden = next === "match";
  if (next !== "match") silence();
  window.scrollTo(0, 0);
}
function menu() {
  show("menu");
  game = null;
  cup = null;
  drill = -1;
  $("new").hidden = recalled("played") === "yes";
}

// Small vector flags look the same on computers without flag emoji.
function flag(team) {
  const block = (x, y, w, h, fill) => '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + fill + '"/>';
  const base = color => block(0, 0, 30, 20, color);
  let shapes;
  switch (team.code) {
    case "BRA": shapes = base("#008d46") + '<path fill="#ffe035" d="M2 10 15 2l13 8-13 8Z"/><circle cx="15" cy="10" r="5" fill="#173c94"/><path d="M10 9q5 0 9 4" stroke="white" fill="none"/>'; break;
    case "ARG": shapes = base("#72bde9") + block(0, 6.66, 30, 6.67, "#fff") + '<circle cx="15" cy="10" r="2.2" fill="#f6c343"/>'; break;
    case "POR": shapes = base("#d32236") + block(0, 0, 12, 20, "#04734d") + '<circle cx="12" cy="10" r="4.5" fill="#ffdb2a"/><path d="M9 7h6v5l-3 2-3-2Z" fill="white" stroke="#cb2438" stroke-width="1.3"/>'; break;
    case "FRA": shapes = base("#fff") + block(0, 0, 10, 20, "#173173") + block(20, 0, 10, 20, "#ed2845"); break;
    case "ENG": shapes = base("#fff") + block(0, 8, 30, 4, "#d2263c") + block(13, 0, 4, 20, "#d2263c"); break;
    case "GER": shapes = base("#e3282d") + block(0, 0, 30, 6.66, "#15191a") + block(0, 13.33, 30, 6.67, "#ffce29"); break;
    case "ESP": shapes = base("#cf1c32") + block(0, 5, 30, 10, "#ffcd18") + '<path d="M7 8h4v4l-2 1-2-1Z" fill="#bd2a37"/>'; break;
    case "USA":
      shapes = base("#fff");
      for (let i = 0; i < 7; i++) shapes += block(0, i * 40 / 13, 30, 20 / 13, "#c1243f");
      shapes += block(0, 0, 13, 10.8, "#233e7e");
      for (let i = 0; i < 20; i++) shapes += block(1 + i % 5 * 2.45, 1 + Math.floor(i / 5) * 2.5, 1, 1, "white");
  }
  return '<svg class="flag" aria-hidden="true" viewBox="0 0 30 20">' + shapes + '</svg>';
}

function shirt(kit) {
  const stripe = kit.code === "ARG" && !kit.alternate;
  const detail = stripe ? '<path d="M39 20v82m21-75v75m21-82v82" stroke="#72c8f3" stroke-width="10"/>' : "";
  return '<svg class="kit" viewBox="0 0 120 112" aria-hidden="true">' +
    '<path d="M42 8q18 10 36 0l18 7 21 24-18 16-10-9v57H31V46l-10 9L3 39l21-24Z" fill="' + kit.shirt + '" stroke="#173c32" stroke-width="2.8"/>' +
    detail + '<path d="M42 9q18 8 36 0-4 17-18 17T42 9Z" fill="#fbf8ee" stroke="' + kit.trim + '" stroke-width="5"/>' +
    '<path d="M9 34l17 15m67 0 17-15" stroke="' + kit.trim + '" stroke-width="6"/>' +
    '<path d="M32 48v53h55V48L72 88H41Z" fill="#0c342d12" stroke="none"/>' +
    '<path d="M68 35h12v8l-6 5-6-5Z" fill="' + kit.trim + '" stroke="none"/>' +
    '<text x="60" y="78" fill="' + (["BRA","ARG","GER","ENG"].includes(kit.code) !== !!kit.alternate ? ink : "#fff") +
    '" stroke="none" text-anchor="middle" style="font:29px Anton">10</text></svg>';
}

function selectMode(next) {
  mode = next;
  drill = -1;
  if (mode === "tutorial") return startLesson(0);
  if (mode === "cup") drawOpponent();
  $("format").textContent = modeName[mode];
  $("selection").textContent = mode === "cup" ? "Choose your country" : "Choose teams";
  $("levels").hidden = mode === "versus";
  $("sizes").hidden = mode === "cup";
  $("start").innerHTML = (mode === "cup" ? "See the draw" : "Start Match") + icon("arrow");
  $("setup-hint").textContent = {
    single: "Attack to the right at kickoff. Change ends after one minute.",
    versus: "Share a keyboard. Player 1 moves with WASD and Player 2 uses the arrow keys.",
    cup: `${CUP_SIZE}v${CUP_SIZE} plus one goalkeeper per team. Win three matches to lift the trophy. Ties go to golden goal.`
  }[mode];
  drawTeams();
  setSize(outfield);
  setDifficulty(difficulty);
  show("setup");
}

function drawOpponent() {
  choices[1] = (choices[0] + 1 + Math.floor(Math.random() * 7)) % nations.length;
}
function selectCountry(side, index) {
  if (index === choices[1 - side]) choices[1 - side] = choices[side];
  choices[side] = index;
  drawTeams();
}
function drawTeams() {
  const kits = kitsFor(nations[choices[0]], nations[choices[1]]);
  const names = mode === "versus" ? ["Player 1", "Player 2"] : ["Your team", mode === "cup" ? "Quarterfinal rival" : "Computer"];
  $("team-cards").innerHTML = kits.map((kit, side) => {
    const locked = side === 1 && mode === "cup";
    const options = nations.map((n, i) => '<option value="' + i + '"' + (i === choices[side] ? " selected" : "") + '>' + n.name + '</option>').join("");
    const stats = ["Speed", "Shooting", "Passing", "Defense"].map((label, i) =>
      '<div class="rating">' + label + '<b>' + kit.ratings[i] + '</b><span class="track"><i style="width:' + kit.ratings[i] + '%"></i></span></div>').join("");
    const picker = locked ? kit.name : '<select id="country-' + side + '" aria-label="' + names[side] + '">' + options + '</select>';
    const arrow = delta => '<button class="round" data-side="' + side + '" data-delta="' + delta + '" aria-label="' +
      (delta < 0 ? "Previous" : "Next") + " country for " + names[side] + '">' + icon("chevron") + '</button>';
    return '<article class="team-card"><h3>' + names[side] + '</h3><div class="kit-picker">' +
      (locked ? '<span></span>' + shirt(kit) + '<span></span>' : arrow(-1) + shirt(kit) + arrow(1)) +
      '</div><div class="country">' + flag(kit) + picker + '</div><div class="ratings">' + stats + '</div></article>';
  }).join('<strong class="versus">VS</strong>');
  for (const side of [0, 1]) {
    const select = $("country-" + side);
    if (select) select.onchange = () => { selectCountry(side, Number(select.value)); $("country-" + side).focus(); };
  }
  document.querySelectorAll("[data-delta]").forEach(button => {
    const side = Number(button.dataset.side), delta = Number(button.dataset.delta);
    button.onclick = () => {
      selectCountry(side, (choices[side] + delta + nations.length) % nations.length);
      document.querySelector('[data-side="' + side + '"][data-delta="' + delta + '"]').focus({ preventScroll: true });
    };
  });
}
function setDifficulty(level) {
  difficulty = level;
  document.querySelectorAll("[data-level]").forEach((b, i) => b.setAttribute("aria-pressed", String(i === level)));
}
function setSize(size) {
  outfield = size;
  document.querySelectorAll("[data-size]").forEach(b => {
    b.setAttribute("aria-pressed", String(Number(b.dataset.size) === size));
  });
}

// The user's fixture stays at the top of each column. The other games get
// simulated once per round so that every winner feeds the next column.
function createCup() {
  const rest = nations.map((_, i) => i).filter(i => !choices.includes(i));
  for (let i = rest.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [rest[i], rest[j]] = [rest[j], rest[i]];
  }
  cup = { stage: 0, rounds: [[...choices, ...rest]], results: [] };
  drawCup();
}
function advanceCup() {
  const teams = cup.rounds[cup.stage], scores = [], winners = [];
  for (let i = 0; i < teams.length; i += 2) {
    const score = i === 0 ? game.score.slice() : [Math.floor(Math.random() * 5), Math.floor(Math.random() * 5)];
    if (score[0] === score[1]) score[Math.random() < .5 ? 0 : 1]++;
    scores.push(...score);
    winners.push(teams[i + (score[0] > score[1] ? 0 : 1)]);
  }
  cup.results.push(scores);
  cup.rounds.push(winners);
  cup.stage++;
  drawCup();
}
function drawCup() {
  const round = cup.stage;
  choices = cup.rounds[round].slice(0, 2);
  $("cup-stage").textContent = stages[round];
  $("tree").innerHTML = stages.map((title, i) => {
    let html = '<section class="round-list' + (i === round ? " current" : "") + '"><h3>' + title + '</h3>';
    for (let j = 0; j < 8 / (2 ** i); j += 2) {
      const teams = cup.rounds[i], scores = cup.results[i];
      html += '<div class="pair' + (i === round && !j ? " live" : "") + '">';
      for (const pos of [j, j + 1]) {
        if (!teams) { html += '<span class="empty">' + (i === 2 ? "Semifinal " : "Quarterfinal ") + (pos + 1) + ' winner</span>'; continue; }
        const team = nations[teams[pos]];
        const result = scores ? (scores[pos] > scores[pos ^ 1] ? "winner" : "lost") : "";
        html += '<span class="' + result + (!pos ? " selected" : "") + '">' + flag(team) + team.name +
          (scores ? '<b>' + scores[pos] + '</b>' : !pos ? "<b>You</b>" : "") + '</span>';
      }
      html += "</div>";
    }
    return html + "</section>";
  }).join("");
  $("pairing").textContent = nations[choices[0]].name + " vs " + nations[choices[1]].name +
    ` · ${CUP_SIZE}v${CUP_SIZE} + keepers · ${levels[difficulty].name} AI`;
  show("bracket");
}

// Each exercise sets up a real Match. Success is detected by the engine.
const lessons = [
  ["Movement", "Use [WASD] or [↑ ← ↓ →] to run into both numbered circles.", "Drag the stick to run into both numbered circles."],
  ["Dribbling", "Use [WASD] or the arrows to weave through the three circles with the ball.", "Use the stick to weave through the three circles with the ball."],
  ["Passing", "Press [E] to pass to the highlighted teammate. You’ll take control of the receiver.", "Tap [Pass] to send the ball to the highlighted teammate."],
  ["Shooting", "Hold [Space] until the power bar turns green, then release to score on the right.", "Hold [Shoot] until the bar turns green, then release to score on the right."],
  ["Sprinting", "Hold [Shift] while moving right to sprint into the circle. Watch your stamina.", "Hold [Sprint] and drag the stick right to reach the circle. Watch your stamina."],
  ["Tackling", "Run close to the ball carrier with [D] or [→]. Press [F] to win the ball.", "Move close to the ball carrier, then tap [Tackle] to win the ball."],
  ["Switching", "Press [Q] to switch to the highlighted teammate. Follow the lime triangle.", "Tap [Switch] to take control of the highlighted teammate."],
  ["Practice match", "Play 30 seconds against Easy AI. [E] Pass · [Space] Shoot · [F] Tackle · [Q] Switch · [Shift] Sprint", "Play 30 seconds against Easy AI. Use the stick and action buttons."]
];
function keycaps(text) { return text.replace(/\[([^\]]+)\]/g, "<kbd>$1</kbd>"); }
function startLesson(index) {
  if (index >= lessons.length) return menu();
  drill = index;
  $("lesson-title").textContent = "Tutorial " + (index + 1) + " / 8 · " + lessons[index][0];
  $("assignment").innerHTML = keycaps(lessons[index][touch ? 2 : 1]);
  $("skip").innerHTML = (index === 7 ? "Finish" : "Skip") + icon("chevron");
  startMatch();
}
function startMatch() {
  show("match");
  remember("played", "yes");
  $("lesson").hidden = drill < 0;
  $("match").classList.toggle("training", drill >= 0);
  $("touch").hidden = !touch || mode === "versus";
  game = new Match({ mode, outfield, teams: drill >= 0 ? [0, 1] : choices,
    difficulty: mode === "versus" ? 1 : difficulty, drill, emit: onEvent });
  document.querySelector('[data-action="switch"]').hidden = game.outfield === 1;
  for (const [side, id] of ["home-team", "away-team"].entries()) {
    const t = game.teams[side];
    $(id).innerHTML = '<span>' + t.code + '</span>' + flag(t);
    $(id).title = t.name;
    const bar = $("status-" + side);
    bar.innerHTML = '<b></b><div><small></small><span class="track"><i></i></span></div>';
    bar.hidden = side === 1 && game.training;
  }
  $("banner").hidden = true;
  lastPhase = "";
  lastFrame = 0;
  accumulator = 0;
  prepareAudio();
  sound("stands");
  render(performance.now() / 1000);
}
function restart() {
  if (drill >= 0) startLesson(drill);
  else startMatch();
}
function onEvent(type, value) {
  switch (type) {
    case "whistle": case "goal": sound(type); break;
    case "kick": case "save": case "tackle": case "mark": sound("kick"); break;
    case "correct": sound("whistle"); break;
    case "rest": $("assignment").innerHTML = "Release " + keycaps(touch ? "[Sprint]" : "[Shift]") + " and stop for a moment to regain stamina."; break;
    case "lesson": startLesson(drill + 1); break;
    case "full": results(); break;
  }
}
function results() {
  show("results");
  const [a, b] = game.score, won = a > b;
  const final = mode === "cup" && cup.stage === 2;
  $("final-label").textContent = drill === 7 ? "Practice match · Full time" : mode === "cup" ?
    "World Cup · " + stages[cup.stage] + (game.half === 3 ? " · Golden goal" : "") : "Full time";
  $("cup-icon").toggleAttribute("hidden", !(final && won));
  let title = a === b ? "It’s a draw" : game.teams[won ? 0 : 1].name + " wins!";
  if (mode === "cup") title = won ? (final ? "World champions!" : "You’re through!") : "Knocked out";
  if (mode === "tutorial") title = "Training complete!";
  $("result-title").textContent = title;
  const total = game.possession[0] + game.possession[1];
  const share = total ? Math.round(100 * game.possession[0] / total) : 50;
  const nation = team => '<div class="country">' + flag(team) + team.name + '</div>';
  const row = (text, values) => '<div class="summary-row"><b>' + values[0] + '</b><span>' + text + '</span><b>' + values[1] + '</b></div>';
  $("report").innerHTML = '<div class="result-score">' + nation(game.teams[0]) + a + " – " + b + nation(game.teams[1]) + '</div>' +
    row("Shots", game.shots) + row("Completed passes", game.passes) + row("Possession", [share + "%", (100 - share) + "%"]);
  let next = startMatch, text = "Play Again";
  if (mode === "cup") {
    if (won && !final) { next = advanceCup; text = "Continue to " + stages[cup.stage + 1]; }
    else { next = () => selectMode("cup"); text = "New World Cup"; }
  } else if (mode === "tutorial") {
    text = "Play Single Player"; next = () => selectMode("single");
  }
  $("again").innerHTML = text + icon("arrow");
  $("again").onclick = next;
  if (final && won) sound("goal");
}
function banner() {
  const g = game, team = g.teams[g.restartSide], left = g.dir(0) === 1;
  const attack = mode === "versus" ? (left ? "P1 → · ← P2" : "← P1 · P2 →") :
    (left ? "Attack right →" : "← Attack left");
  const states = {
    kickoff: ["Kickoff", team.name + " starts · " + attack],
    goal: ["Goal!", g.teams[g.scorer]?.name + " · " + g.score.join(" – ")],
    half: ["Halftime", mode === "versus" ? "Change ends · ← P1 · P2 →" : "Change ends · Attack left next half"],
    golden: ["Golden goal", "Next goal wins the match"],
    restart: [g.reason, team.name + " to restart"],
    success: ["Nice work!", "Next up · " + lessons[drill + 1]?.[0]],
    retry: ["Try again", g.reason]
  };
  const state = states[g.phase];
  $("banner").hidden = !state;
  if (state) {
    $("call").textContent = state[0];
    $("subcall").textContent = state[1];
    $("banner").className = g.phase;
    $("banner").getAnimations().forEach(a => { a.currentTime = 0; });
  }
  const label = g.training ? "Training" : g.half === 3 ? "Golden goal" : g.drill === 7 ? "Practice" : g.half === 1 ? "1st half" : "2nd half";
  $("period").textContent = label;
  $("score-left").textContent = g.score[0];
  $("score-right").textContent = g.score[1];
  $("hint").textContent = g.training ? "Follow the lime triangle" :
    attack + (touch || mode === "versus" ? "" : "   ·   P Pause   ·   C Controls");
}

function render(now) {
  if (lastPhase !== game.phase) {
    banner();
    lastPhase = game.phase;
  }
  const seconds = game.half === 3 ? Math.floor(game.extra) : Math.ceil(game.remaining);
  const timer = game.training ? (drill + 1) + " / 8" :
    (game.half === 3 ? "+" : "") + Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
  if ($("timer").textContent !== timer) $("timer").textContent = timer;
  for (const side of [0, 1]) {
    const p = game.control[side], bar = $("status-" + side);
    const name = (game.human[side] ? "P" + (side + 1) : "CPU") + " · #" + p.number;
    if (bar.firstChild.textContent !== name) bar.firstChild.textContent = name;
    const title = p.charging ? "Shot power" : "Stamina";
    const text = bar.querySelector("small");
    if (text.textContent !== title) text.textContent = title;
    const fill = bar.querySelector("i");
    fill.style.width = Math.round(100 * (p.charging ? p.power : p.stamina)) + "%";
    fill.className = !p.charging ? "" : p.power >= .42 ? "ready" : "power";
  }
  stadium.draw(game, inputs, now);
}

// A fixed simulation step prevents fast shots from tunnelling through players.
function frame(now) {
  if (screen === "match" && !paused) {
    accumulator += lastFrame ? Math.min(.25, (now - lastFrame) / 1000) : 0;
    lastFrame = now;
    readDirections();
    while (accumulator >= STEP && screen === "match" && !paused) {
      accumulator -= STEP;
      game.tick(STEP, inputs);
    }
    if (screen === "match") render(now / 1000);
  }
  requestAnimationFrame(frame);
}


// Player one may use the arrows too, unless player two is using them.
const bindings = [
  { Space: "shoot", KeyE: "pass", KeyF: "tackle", KeyQ: "switch" },
  { Enter: "shoot", KeyL: "pass", KeyK: "tackle", KeyO: "switch" }
];
const moveCodes = ["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "ShiftLeft", "ShiftRight"];
function readDirections() {
  const held = code => Number(pressed.has(code));
  const arrows = { x: held("ArrowRight") - held("ArrowLeft"), y: held("ArrowDown") - held("ArrowUp") };
  const versus = mode === "versus";
  const x = held("KeyD") - held("KeyA") + (versus ? 0 : arrows.x) + stick.x;
  const y = held("KeyS") - held("KeyW") + (versus ? 0 : arrows.y) + stick.y;
  inputs[0] = { ...unit(x, y), sprint: !!(stick.sprint || held("ShiftLeft") || (!versus && held("ShiftRight"))) };
  inputs[1] = { ...unit(arrows.x, arrows.y), sprint: !!held("ShiftRight") };
}
function clearKeys() {
  pressed.clear();
  stick.x = stick.y = 0; stick.sprint = false;
  $("stick").firstElementChild.style.transform = "";
  if (game) for (const p of game.players) { p.charging = false; p.power = 0; }
  readDirections();
}
document.addEventListener("keydown", e => {
  if (screen !== "match" || e.metaKey || e.altKey || e.ctrlKey) return;
  if (modal.open) {
    if (!e.repeat && (e.code === "KeyP" || e.code === "KeyC")) closeDialog();
    return;
  }
  if (e.code === "Escape" || e.code === "KeyP" || e.code === "KeyC") {
    e.preventDefault();
    if (!e.repeat) e.code === "KeyC" ? controls() : pause();
    return;
  }
  const side = mode === "versus" && bindings[1][e.code] ? 1 : 0;
  const action = bindings[side][e.code];
  if (!action && !moveCodes.includes(e.code)) return;
  e.preventDefault();
  if (e.repeat || pressed.has(e.code)) return;
  pressed.add(e.code);
  readDirections();
  if (action) game.action(side, action, inputs[side]);
});
document.addEventListener("keyup", e => {
  if (!pressed.delete(e.code) || paused || screen !== "match") return;
  const side = e.code === "Enter" ? 1 : 0;
  readDirections();
  if (bindings[side][e.code] === "shoot") game.action(side, "release", inputs[side]);
});

function moveStick(event) {
  const el = $("stick"), bounds = el.getBoundingClientRect();
  const x = event.clientX - bounds.left - bounds.width / 2;
  const y = event.clientY - bounds.top - bounds.height / 2;
  const scale = Math.min(1, 32 / (Math.hypot(x, y) || 1));
  el.firstElementChild.style.transform = "translate(" + x * scale + "px," + y * scale + "px)";
  Object.assign(stick, Math.hypot(x, y) < 8 ? { x: 0, y: 0 } : unit(x, y));
}
$("stick").onpointerdown = e => { e.currentTarget.setPointerCapture(e.pointerId); moveStick(e); };
$("stick").onpointermove = e => { if (e.currentTarget.hasPointerCapture(e.pointerId)) moveStick(e); };
$("stick").onlostpointercapture = () => {
  stick.x = stick.y = 0;
  $("stick").firstElementChild.style.transform = "";
};
document.querySelectorAll("[data-action]").forEach(button => {
  const action = button.dataset.action;
  button.onpointerdown = e => {
    if (paused || screen !== "match") return;
    button.setPointerCapture(e.pointerId);
    readDirections();
    if (action === "sprint") stick.sprint = true;
    else game.action(0, action, inputs[0]);
  };
  button.onlostpointercapture = () => {
    if (action === "sprint") stick.sprint = false;
    if (action === "shoot" && !paused && screen === "match") game.action(0, "release", inputs[0]);
  };
});

function openDialog(title, content) {
  if (screen === "match") { paused = true; clearKeys(); silence(); }
  $("modal-title").textContent = title;
  $("modal-content").innerHTML = content;
  if (!modal.open) modal.showModal();
}
function closeDialog() {
  modal.close();
  if (screen !== "match") return;
  lastFrame = 0;
  paused = false;
  sound("stands");
}
function pause() {
  if (screen !== "match" || modal.open) return;
  openDialog("Game paused", '<div class="actions">' +
    '<button class="primary large" id="resume">Resume ' + icon("arrow") + '</button>' +
    '<button class="secondary" id="retry">' + icon("restart") + (drill >= 0 ? "Replay exercise" : "Restart match") + '</button>' +
    '<button class="secondary" id="guide">' + icon("keyboard") + 'Controls</button>' +
    '<button class="secondary" id="sound-toggle"></button>' +
    '<button class="secondary" id="leave">' + icon("home") + 'Main Menu</button></div>');
  $("resume").onclick = closeDialog;
  $("retry").onclick = restart;
  $("guide").onclick = controls;
  $("leave").onclick = menu;
  refreshAudio();
}
function controls() {
  const inMatch = screen === "match";
  const solo = inMatch && mode !== "versus";
  const rows = [
    ["Move", "[WASD]", "[↑ ← ↓ →]"], ["Shoot", "[Space]", "[Enter]"],
    ["Pass", "[E]", "[L]"], ["Switch player", "[Q]", "[O]"],
    ["Sprint", "[Left Shift]", "[Right Shift]"], ["Tackle", "[F]", "[K]"]
  ];
  if (solo) { rows[0][1] += " or [↑ ← ↓ →]"; rows[4][1] = "[Shift]"; }
  const oneOnOne = inMatch && game.outfield === 1;
  if (oneOnOne) {
    rows[2][0] = "Pass to keeper";
    rows.splice(3, 1);
  }
  const passTip = oneOnOne ? "Pass back to your keeper for a return pass." : "Aim toward a teammate as you pass.";
  const table = '<table><thead><tr><th>Action</th><th>Player 1</th>' + (solo ? "" : "<th>Player 2</th>") +
    '</tr></thead><tbody>' + rows.map(r => '<tr><td>' + r[0] + '</td><td>' + keycaps(r[1]) + '</td>' +
      (solo ? "" : '<td>' + keycaps(r[2]) + '</td>') + '</tr>').join("") + "</tbody></table>";
  openDialog("Controls", table + '<div class="guide">' +
    (inMatch ? "" : "<p>Playing solo? Move with WASD or the arrow keys and sprint with either Shift key.</p>") +
    '<p>Move into a loose ball to dribble. ' + passTip + ' Hold Shoot to charge and release to fire. Steer up or down to pick a corner.</p>' +
    '<p>Tackle from close range. Ease off Sprint to recover stamina. Goalkeepers play automatically.</p>' +
    keycaps('<p>[P] Pause or resume · [C] Controls</p>') +
    '</div><div class="actions"><button id="done" class="primary large">' + (inMatch ? "Resume" : "Got it") + '</button></div>');
  $("done").onclick = closeDialog;
}
function askRestart() {
  openDialog("Restart match?", '<p>Reset the score and clock for this match?' + (mode === "cup" ? " You’ll keep your current tournament round." : "") +
    '</p><div class="actions"><button class="primary large" id="confirm">Restart</button><button class="secondary" id="cancel">Resume</button></div>');
  $("confirm").onclick = restart;
  $("cancel").onclick = closeDialog;
}

document.querySelectorAll("[data-mode]").forEach(b => { b.onclick = () => selectMode(b.dataset.mode); });
document.querySelectorAll("[data-level]").forEach(b => { b.onclick = () => setDifficulty(Number(b.dataset.level)); });
document.querySelectorAll("[data-size]").forEach(b => { b.onclick = () => setSize(Number(b.dataset.size)); });
document.querySelectorAll("[data-home]").forEach(b => { b.onclick = menu; });
$("start").onclick = () => mode === "cup" ? createCup() : startMatch();
$("cup-start").onclick = startMatch;
$("controls").onclick = $("match-controls").onclick = controls;
$("brand").onclick = $("exit").onclick = menu;
$("pause-btn").onclick = pause;
$("restart-btn").onclick = () => drill >= 0 ? restart() : askRestart();
$("close-btn").onclick = closeDialog;
$("skip").onclick = () => startLesson(drill + 1);
$("replay").onclick = restart;
modal.oncancel = event => { event.preventDefault(); closeDialog(); };
window.addEventListener("blur", pause);
document.addEventListener("visibilitychange", () => { if (document.hidden) pause(); });
refreshAudio();
menu();
requestAnimationFrame(frame);
