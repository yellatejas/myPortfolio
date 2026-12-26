const byId = id => document.getElementById(id);
const root = document.documentElement;
const board = byId("board");
const stones = byId("stones");
const guides = byId("guides");
const motion = matchMedia("(prefers-reduced-motion: reduce)");
const saveKey = "summit2048-v3";
const directions = {
  arrowleft: "left", a: "left", arrowright: "right", d: "right",
  arrowup: "up", w: "up", arrowdown: "down", s: "down"
};
const scenes = { sunset: "sun", meadow: "tree", aurora: "moon" };

const rules = {
  menu: "Choose a mode to start or resume. Each one keeps a separate board and record.",
  classic: "A tile merges once per move. Each successful slide adds a 2 or 4. Keep an empty space so you can keep moving.",
  dragon: "Each merge deals its value in damage. Clear the marked edge before the dragon attacks or lose one heart. Fire strikes before the new 16 or 32 lands. At half health, the dragon attacks every two slides.",
  drop: "The left tile is your next drop. Tap Swap tiles or press X to switch pieces. Equal neighbors merge down or left. Gravity can trigger more matches. A full board ends the game.",
  bombs: "Merge the numbered tile carrying a fuse to defuse it. More bombs appear every four slides or when you clear the last one. Fuses get shorter as you go. One explosion ends the run."
};

function load() {
  // A damaged current file should not hide a compatible Classic backup.
  for (const key of [saveKey, "summit2048-v2"]) {
    try {
      const value = JSON.parse(localStorage.getItem(key));
      if (value && typeof value === "object" && !Array.isArray(value)) return value;
    } catch { /* Storage can be disabled or a saved value may be incomplete. */ }
  }
  return {};
}

const saved = load();
const runs = {};
for (const mode of Climb.MODES) {
  const run = saved.runs?.[mode];
  const current = Climb.restore(run?.state, mode);
  if (!current) continue;
  const past = mode !== "bombs" && Array.isArray(run.past) ?
    run.past.slice(-12).map(entry => Climb.restore(entry, mode)).filter(Boolean) : [];
  const best = Number.isSafeInteger(run.best) && run.best >= 0 ? run.best : 0;
  runs[mode] = {state: current, past, best};
}

let state = null, past = [], best = 0;
let column = 0, drag = null;
let slideTimer, toastTimer, pending = null;
let armed = false, clockAt = null, clockTimer, lastSaved = 0;

function save() {
  if (state) runs[state.mode] = {state, past, best};
  try {
    localStorage.setItem(saveKey, JSON.stringify({
      runs, scene: root.dataset.scene, type: root.dataset.type
    }));
  } catch { /* Private browsing can disable storage. This game still works. */ }
}

function remember(next) {
  if (state.mode !== "bombs") {
    past.push(state);
    if (past.length > 12) past.shift();
  }
  state = next;
  if (state.mode === "dragon") {
    if (state.reached && (!best || state.moves < best)) best = state.moves;
  } else best = Math.max(best, state.mode === "bombs" ? state.defused : state.score);
  save();
}

function setStyle(scene, type) {
  if (typeof scene !== "string" || !Object.hasOwn(scenes, scene)) scene = "sunset";
  if (!["pixel", "bold", "mono"].includes(type)) type = "pixel";
  root.dataset.scene = scene;
  root.dataset.type = type;
  byId("scene-name").textContent = scene[0].toUpperCase() + scene.slice(1);
  byId("scene-icon").setAttribute("href", "#" + scenes[scene]);
  for (const option of document.querySelectorAll("[data-theme], [data-font]")) {
    option.setAttribute("aria-pressed", String(option.dataset.theme === scene || option.dataset.font === type));
  }
  save();
}

function message(text, duration = 2100) {
  const box = byId("toast");
  clearTimeout(toastTimer);
  box.hidden = !text;
  box.textContent = text;
  if (text) toastTimer = setTimeout(() => { box.hidden = true; }, duration);
}

// Respect reduced motion. The effects never hold up input.
function animate(element, frames, duration, remove = false) {
  if (motion.matches || !element.animate) {
    if (remove) element.remove();
    return;
  }
  const animation = element.animate(frames, { duration, easing: "ease-out" });
  if (remove) animation.onfinish = () => element.remove();
}

function sparks(index, count = 7) {
  if (motion.matches) return;
  const slot = byId("sockets").children[index].getBoundingClientRect();
  const rect = byId("effects").getBoundingClientRect();
  for (let i = 0; i < count; i++) {
    const bit = document.createElement("i");
    bit.style.left = slot.x - rect.x + slot.width / 2 + "px";
    bit.style.top = slot.y - rect.y + slot.height / 2 + "px";
    bit.style.background = ["var(--gold)", "var(--cream)", "var(--purple)"][i % 3];
    const a = 2 * Math.PI * i / count;
    const radius = slot.width * (.53 + Math.random() * .26);
    const x = Math.cos(a) * radius, y = Math.sin(a) * radius;
    byId("effects").append(bit);
    animate(bit, [
      { transform: "translate(" + x * .42 + "px," + y * .42 + "px) scale(.55)" },
      { transform: "translate(" + x + "px," + y + "px)", opacity: 1, offset: .65 },
      { transform: "translate(" + x + "px," + (y + 13) + "px)", opacity: 0 }
    ], 410, true);
  }
}

function icon(name) {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  const use = document.createElementNS(ns, "use");
  use.setAttribute("href", "#" + name);
  svg.setAttribute("aria-hidden", "true");
  svg.append(use);
  return svg;
}

function floatText(parent, text, className) {
  const label = document.createElement("b");
  label.className = className;
  label.textContent = text;
  parent.append(label);
  animate(label, [
    { transform: "translateY(0)" },
    { transform: "translateY(-24px)", opacity: 1, offset: .6 },
    { transform: "translateY(-38px)", opacity: 0 }
  ], 670, true);
}

function renderStats(turn) {
  const {mode, moves} = state;
  const survival = mode === "bombs";
  byId("undo").disabled = !past.length;
  byId("pause").disabled = !moves;
  const hint = byId("hint");
  if (mode === "dragon") {
    const hp = Math.max(Climb.GOAL - state.score, 0);
    byId("hp").textContent = hp + " HP";
    byId("hp-bar").style.width = 100 * hp / Climb.GOAL + "%";
    Array.from(byId("hearts").children).forEach((heart,i) => heart.classList.toggle("lost", i >= state.hearts));
    byId("hearts").setAttribute("aria-label", state.hearts + " hearts");
    byId("fire-in").textContent = state.countdown === 1 ? "Fire next!" : "Fire in " + state.countdown;
    byId("raid").classList.toggle("urgent", state.countdown === 1);
    hint.textContent = "Clear the " + Climb.EDGE_NAMES[state.edge];
    if (turn?.gain) {
      floatText(byId("raid"), "−" + turn.gain, "damage");
      animate(byId("dragon"), [{transform:"translateX(0)"},{transform:"translateX(-8px)",filter:"brightness(2)"},{transform:"translateX(0)"}], 270);
    }
    return;
  }

  const score = survival ? state.defused : state.score;
  for (const [id, n] of [["score",score],["best",best]]) {
    byId(id).textContent = n.toLocaleString("en-US");
    byId(id).classList.toggle("long", n >= 100000);
  }
  const gain = survival ? turn?.defused : turn?.gain;
  if (gain) floatText(byId("gains"), "+" + gain, "points");
  if (mode === "drop") {
    state.hand.forEach((value, i) => {
      const chip = byId(i ? "reserve" : "incoming");
      chip.textContent = value;
      chip.dataset.value = value;
    });
    byId("hand").setAttribute("aria-label", "Drop " + state.hand[0] + ". Swap with " + state.hand[1] + " (X)");
    hint.textContent = "Tile Drop · Tap a column or press 1–4";
  } else if (survival) {
    byId("detail").textContent = armed ? state.bombs.length + (state.bombs.length === 1 ? " live fuse" : " live fuses") : "Fuses paused";
    hint.textContent = armed ? "Merge to defuse!" : "Move to start fuses";
  } else {
    byId("detail").textContent = moves + (moves === 1 ? " move" : " moves");
    hint.textContent = "or swipe to move";
  }
}

function place(element, index) {
  element.style.gridArea = (Math.floor(index / 4) + 1) + " / " + (index % 4 + 1);
}

function guide(index, name) {
  const mark = document.createElement("div");
  mark.className = name;
  place(mark, index);
  guides.append(mark);
  return mark;
}

function renderGuides() {
  guides.replaceChildren();
  if (state.mode === "dragon") {
    for (const i of Climb.EDGES[state.edge]) {
      guide(i, "target" + (state.countdown === 1 ? " urgent" : "")).append(icon("fire-icon"));
    }
  } else if (state.mode === "drop") {
    const index = Climb.landing(state.board, column);
    if (index < 0) return;
    const ghost = guide(index, "ghost");
    ghost.dataset.value = state.hand[0];
    ghost.textContent = state.hand[0];
    for (let i = index - 4; i >= 0; i -= 4) guide(i, "arrow").textContent = "↓";
    board.setAttribute("aria-label", "Tile Drop. Drop " + state.hand[0] + " in column " + (column + 1) + ". Use left or right to aim, down to drop.");
  }
}

function paintFuses() {
  if (pending) return;
  for (const bomb of state.bombs) {
    const tile = stones.querySelector('[data-index="' + bomb.index + '"]');
    let fuse = tile.querySelector(".fuse");
    if (!fuse) {
      fuse = document.createElement("span");
      fuse.className = "fuse";
      fuse.append(icon("bomb-icon"), document.createElement("b"));
      tile.append(fuse);
      tile.classList.add("live");
    }
    const seconds = Math.ceil(bomb.left / 1000);
    tile.classList.toggle("urgent", seconds <= 5);
    tile.style.setProperty("--time", 100 * bomb.left / bomb.total + "%");
    if (fuse.lastElementChild.textContent !== seconds + "s") {
      fuse.lastElementChild.textContent = seconds + "s";
      tile.setAttribute("aria-label", "Bomb on " + state.board[bomb.index] + ", " + seconds + " seconds");
    }
  }
}

function makeStone(value, index) {
  const tile = document.createElement("div");
  tile.className = "stone";
  tile.dataset.index = index;
  tile.dataset.value = value;
  tile.dataset.digits = Math.min(6, String(value).length);
  place(tile, index);
  tile.setAttribute("aria-label", value + ", row " + (Math.floor(index/4)+1) + ", column " + (index%4+1));
  tile.setAttribute("role", "img");
  tile.textContent = value;
  stones.append(tile);
  return tile;
}

function render(step, turn) {
  stones.replaceChildren();
  const values = step && !turn ? step.board : state.board;
  values.forEach((value, index) => {
    if (!value) return;
    const tile = makeStone(value,index);
    if (step?.merges.includes(index)) {
      animate(tile, [{ transform: "scale(.92)" }, { transform: "scale(1.1)" }, { transform: "scale(1)" }], 180);
      sparks(index);
      if (step.chain > 1) showCombo(index, step.chain);
    } else if (turn?.added === index) {
      animate(tile, [{ transform: "scale(.45)", opacity: .4 }, { transform: "scale(1)" }], 140);
    }
  });
  if (step && !turn) return;
  renderStats(turn);
  renderGuides();
  if (state.mode === "bombs") paintFuses();
  const extra = state.mode === "dragon" ? byId("hp").textContent + ", " + state.hearts + " hearts. " +
    byId("fire-in").textContent + ". " + byId("hint").textContent :
    state.mode === "bombs" ? state.defused + " defused" : "Score " + state.score;
  byId("readout").textContent = extra + ". Board by row, " + values.map(v => v || "empty").join(", ");
}

function modeName(mode) {
  return document.querySelector('[data-play="' + mode + '"] strong').textContent;
}

function openDialog(id) {
  drag = null;
  message("");
  stopClock();
  if (id === "instructions") {
    const mode = root.dataset.mode;
    byId("mode-help").textContent = rules[mode];
    byId("help-title").textContent = state ? modeName(mode) : "How to play";
    byId("objective").textContent = mode === "dragon" ? "Drain the dragon’s 2048 HP before you lose three hearts." :
      mode === "bombs" ? "Defuse as many bombs as you can and aim for 2048." : "Merge matching numbers to reach 2048.";
    byId("basics").textContent = mode === "drop" ?
      "Tap any column or press 1–4 to drop a tile. You can also aim with ← and → and drop with ↓." :
      "Use the arrow keys, WASD or a swipe to slide all the tiles. Equal numbers merge.";
    byId("shortcuts").textContent = (mode === "bombs" ? "Press P to pause. Your first move starts the clock." :
      "Press Z to undo.") + " Press M to change modes.";
  }
  byId(id).showModal();
}

function notice(title, text, yes, action, other, alternative) {
  delete byId("notice").dataset.paused;
  const art = byId("result-art");
  const status = Climb.status(state);
  art.classList.toggle("explosion", status === "exploded");
  art.replaceChildren(icon(status === "victory" ? "cup" : status === "exploded" ? "fire-icon" :
    document.querySelector('[data-play="' + state.mode + '"] use').getAttribute("href").slice(1)));
  byId("headline").textContent = title;
  byId("summary").textContent = text;
  function option(id, label, callback) {
    const button = byId(id);
    button.textContent = label;
    button.hidden = !label;
    button.onclick = () => {
      byId("notice").close();
      callback?.();
    };
  }
  option("confirm", yes, action);
  option("alternate", other, alternative);
  openDialog("notice");
}

function checkBoard(won = false) {
  const status = Climb.status(state);
  if (status === "victory") {
    notice("Dragon defeated!", "You dealt " + state.score + " damage in " + state.moves +
      " slides. Your fastest victory took " + best + " slides.", "Fight again", restart);
  } else if (won) {
    notice("Summit reached!", "You made 2048 in " + state.moves + " moves and scored " +
      state.score.toLocaleString("en-US") + " points.", "Keep climbing", () => checkBoard(), "New game", restart);
  } else if (status !== "playing") {
    armed = false;
    const title = status === "exploded" ? "Time’s up!" : status === "burned" ? "Out of hearts!" : "Board full!";
    const review = state.mode === "bombs" ? "You defused " + state.defused + (state.defused === 1 ? " bomb." : " bombs.") + " Your best is " + best + "." :
      state.mode === "dragon" ? "The dragon had " + (Climb.GOAL - state.score) + " HP left. Clear the marked edge before it breathes fire." :
      "You reached " + Math.max(...state.board) + " and scored " + state.score.toLocaleString("en-US") + " points.";
    notice(title, review, "Try again", restart, past.length ? "Undo last move" : "", undo);
  }
}

// Only time spent on an active, visible board counts. Use elapsed time so a
// slow frame cannot stretch a fuse. Save periodically and whenever play pauses.
function stopClock() {
  clearInterval(clockTimer);
  if (clockAt !== null) save();
  clockAt = null;
}

function startClock() {
  if (armed && !document.hidden && !document.querySelector("dialog[open]") && clockAt === null) {
    clockAt = performance.now();
    clockTimer = setInterval(tick, 80);
  }
}

function tick() {
  if (clockAt === null) return;
  const now = performance.now();
  state = Climb.elapse(state, now - clockAt);
  clockAt = now;
  if (state.bombs.some(b => b.left <= 0)) {
    armed = false;
    stopClock();
    if (pending) settle();
    else { paintFuses(); checkBoard(); }
    return;
  }
  paintFuses();
  if (now - lastSaved >= 1000) {
    save();
    lastSaved = now;
  }
}

function pause() {
  if (state?.mode !== "bombs" || !state.moves || document.querySelector("dialog[open]")) return;
  tick();
  settle();
  if (byId("notice").open) return;
  notice("Fuses paused", "Your bombs are frozen. Resume when you’re ready.", "Resume", () => { armed = true; renderStats(); startClock(); });
  byId("notice").dataset.paused = "true";
}

document.addEventListener("visibilitychange", () => {
  if (document.hidden && armed) pause();
});
window.addEventListener("blur", () => { if (armed) pause(); });
window.addEventListener("pagehide", stopClock);
document.querySelectorAll("dialog").forEach(dialog => dialog.addEventListener("close", () => {
  if (document.hidden) armed = false;
  startClock();
}));

function showCombo(index, multiplier) {
  const badge = document.createElement("b");
  badge.className = "combo";
  badge.textContent = "×" + multiplier;
  const slot = byId("sockets").children[index];
  badge.style.left = slot.offsetLeft + slot.offsetWidth * .82 + "px";
  badge.style.top = slot.offsetTop + "px";
  byId("effects").append(badge);
  if (motion.matches) setTimeout(() => badge.remove(), 650);
  else animate(badge, [
    {transform: "scale(.6)"},
    {transform: "scale(1.12)", offset: .2},
    {transform: "translateY(-10px)", opacity: 1, offset: .75},
    {transform: "translateY(-18px)", opacity: 0}
  ], 610, true);
}

function dragonFire({cells, hit}) {
  if (motion.matches) return message(hit ? "Lost a heart!" : "Dodged!", 800);
  for (const index of cells) {
    const flame = guide(index, "blast");
    flame.append(icon("fire-icon"));
    animate(flame, [{transform:"translateY(25%) scale(.3)"}, {transform:"scale(1)", offset:.3},
      {transform:"translateY(-25%) scale(.8)", opacity:0}], 470, true);
  }
  if (hit) animate(board, [0,-6,6,-4,4,0].map(x => ({transform:"translateX(" + x + "px)"})), 260);
  floatText(byId("raid"), hit ? "−1 ♥" : "Dodged!", "reaction");
}

function settle() {
  if (!pending) return;
  clearTimeout(slideTimer);
  const turn = pending;
  pending = null;
  render(turn.steps.at(-1), turn);
  if (turn.attack) dragonFire(turn.attack);
  if (turn.defused) floatText(byId("effects"), "Defused!", "defused");
  checkBoard(turn.won);
}

function playStep(index) {
  const step = pending.steps[index];
  const duration = step.fall !== undefined ? 175 : 110;
  const slots = byId("sockets").children;
  if (step.fall !== undefined) {
    guides.replaceChildren();
    const tile = makeStone(step.board[step.fall], step.fall);
    const y = slots[step.fall].offsetTop + slots[step.fall].offsetHeight * .4;
    animate(tile, [{transform:"translateY(-" + y + "px)",opacity:.5},{transform:"translateY(0)"}], duration);
  }
  for (const {from,to} of step.slides) {
    const tile = stones.querySelector('[data-index="' + from + '"]');
    const x = slots[to].offsetLeft - slots[from].offsetLeft;
    const y = slots[to].offsetTop - slots[from].offsetTop;
    tile.style.transform = "translate(" + x + "px," + y + "px)";
    animate(tile, [{transform:"none"}, {transform:tile.style.transform}], duration);
  }
  slideTimer = setTimeout(() => {
    if (index === pending.steps.length - 1) return settle();
    render(step);
    slideTimer = setTimeout(() => playStep(index + 1), step.merges.length ? 85 : 30);
  }, duration);
}

function move(input) {
  tick();
  settle();
  if (!state || document.querySelector("dialog[open]")) return;
  const dropping = state.mode === "drop";
  const turn = dropping ? Climb.drop(state,input) : Climb.slide(state,input);
  if (!turn) {
    if (dropping && Climb.status(state) === "playing") message("Column full. Try another.", 1000);
    else checkBoard();
    return;
  }
  message("");
  turn.gain = turn.next.score - state.score;
  turn.won = !state.reached && turn.next.reached;
  if (dropping) {
    column = input;
    let chain = 0;
    for (const step of turn.steps) if (step.merges.length) step.chain = ++chain;
    if (turn.next.board[column] && turn.next.board.includes(0)) column = turn.next.board.indexOf(0) % 4;
  }
  if (state.mode === "bombs") {
    turn.defused = turn.next.defused - state.defused;
    armed = true;
    startClock();
  }
  remember(turn.next);
  pending = turn;
  if (motion.matches) settle();
  else playStep(0);
}

function showModes() {
  settle();
  stopClock();
  armed = false;
  if (byId("notice").open) byId("notice").close();
  const lastMode = state?.mode;
  message("");
  drag = state = null;
  root.dataset.mode = "menu";
  byId("play").hidden = true;
  byId("menu").hidden = false;
  byId("effects").replaceChildren();
  byId("gains").replaceChildren();
  for (const button of document.querySelectorAll("[data-play]")) {
    const mode = button.dataset.play;
    const run = runs[mode];
    const label = button.querySelector(".play-label");
    label.textContent = "Play";
    if (run?.state.moves) {
      const score = document.createElement("span");
      score.className = "saved-score";
      const game = run.state;
      const caption = mode === "dragon" ? Math.max(Climb.GOAL - game.score,0) + " HP" :
        mode === "bombs" ? game.defused + " defused" : game.score.toLocaleString("en-US");
      score.textContent = "· " + caption;
      label.textContent = Climb.status(game) === "playing" ? "Resume" : "Replay";
      label.append(score);
    }
    if (mode === lastMode) button.focus({preventScroll: true});
  }
}

function playMode(mode) {
  const run = runs[mode];
  const resume = run && Climb.status(run.state) === "playing";
  state = resume ? run.state : Climb.start(undefined, mode);
  past = resume ? run.past : [];
  best = run?.best || 0;
  column = state.board.findIndex(n => !n) % 4;
  root.dataset.mode = mode;
  byId("menu").hidden = true;
  byId("play").hidden = false;
  byId("raid").hidden = mode !== "dragon";
  byId("stats").hidden = mode === "dragon";
  byId("mode-info").hidden = mode === "drop";
  byId("mode-info").title = "How to play " + modeName(mode);
  byId("mode-name").textContent = modeName(mode);
  const artwork = document.querySelector('[data-play="' + mode + '"] use');
  byId("mode-icon").setAttribute("href", artwork.getAttribute("href"));
  byId("hand").hidden = mode !== "drop";
  byId("score-label").textContent = mode === "bombs" ? "Defused" : "Score";
  byId("undo").hidden = mode === "bombs";
  byId("pause").hidden = mode !== "bombs";
  document.querySelector(".keys").hidden = mode === "drop";
  board.setAttribute("aria-label", "Sliding puzzle. Use arrow keys or swipe.");
  render();
  save();
  board.focus({preventScroll:true});
}

function undo() {
  settle();
  if (!past.length || document.querySelector("dialog[open]")) return;
  state = past.pop();
  if (state.mode === "drop" && (column < 0 || state.board[column])) column = state.board.indexOf(0);
  message("");
  render();
  save();
}

function restart() {
  armed = false;
  stopClock();
  past = [];
  column = 0;
  state = Climb.start(undefined, state.mode);
  message("");
  render();
  save();
}

function swapHand() {
  settle();
  if (state.mode !== "drop" || document.querySelector("dialog[open]")) return;
  state = {...state, hand: [state.hand[1],state.hand[0]]};
  renderStats();
  renderGuides();
  save();
  animate(byId("incoming"), [{transform:"scale(.75)"},{transform:"scale(1)"}], 170);
}

function showOptions(id) {
  tick();
  settle();
  if (!document.querySelector("dialog[open]")) openDialog(id);
}

byId("reset").onclick = () => {
  tick();
  settle();
  if (byId("notice").open) return;
  if (!state.moves) return restart();
  notice("New game?", "Restart " + modeName(state.mode) + "? Your record will stay.", "New game", restart, "Cancel");
};
byId("undo").onclick = undo;
byId("pause").onclick = pause;
byId("hand").onclick = swapHand;
byId("raid").onclick = byId("mode-info").onclick = byId("help").onclick = () => showOptions("instructions");
byId("modes").onclick = showModes;
byId("other-modes").onclick = showModes;
document.querySelectorAll("[data-play]").forEach(button => {
  button.onclick = () => playMode(button.dataset.play);
});
byId("styles").onclick = () => showOptions("appearance");
document.querySelectorAll("[data-close]").forEach(b => {
  b.onclick = () => b.closest("dialog").close();
});
document.querySelectorAll("[data-theme]").forEach(b => {
  b.onclick = () => setStyle(b.dataset.theme, root.dataset.type);
});
document.querySelectorAll("[data-font]").forEach(b => {
  b.onclick = () => setStyle(root.dataset.scene, b.dataset.font);
});
document.querySelectorAll("[data-move]").forEach(b => {
  b.onclick = () => move(b.dataset.move);
});

function aim(col) {
  if (column === col) return;
  column = col;
  if (!pending) renderGuides();
}

document.addEventListener("keydown", event => {
  if (event.metaKey || event.ctrlKey || event.altKey || event.repeat) return;
  const key = event.key.toLowerCase();
  if (document.querySelector("dialog[open]")) {
    if (key === "p" && byId("notice").open && byId("notice").dataset.paused) byId("confirm").click();
    return;
  }
  if (key === "?") return showOptions("instructions");
  if (!state) return;
  if (key === "m") return showModes();
  if (key === "p") return pause();
  if (key === "z") return undo();
  const direction = directions[key];
  if (state.mode === "drop") {
    if (key === "x") return swapHand();
    if (/^[1-4]$/.test(key)) return move(Number(key) - 1);
    if ((key === " " || key === "enter") && event.target.tagName !== "BUTTON") {
      event.preventDefault();
      return move(column);
    }
    if (!direction) return;
    event.preventDefault();
    if (direction === "down") move(column);
    else if (direction === "up") swapHand();
    else aim((column + (direction === "right" ? 1 : 3)) % 4);
  } else if (direction) {
    event.preventDefault();
    const keycap = document.querySelector('[data-move="' + direction + '"]');
    keycap.classList.add("down");
    setTimeout(() => keycap.classList.remove("down"), 140);
    move(direction);
  }
});

function pointedColumn(event) {
  const rect = byId("field").getBoundingClientRect();
  return Math.max(0, Math.min(3, Math.floor(4 * (event.clientX - rect.left) / rect.width)));
}

board.onpointermove = event => {
  if (state?.mode === "drop" && event.isPrimary) aim(pointedColumn(event));
};
board.onpointerdown = event => {
  if (!event.isPrimary || event.button !== 0) return;
  board.setPointerCapture(event.pointerId);
  drag = { x:event.clientX, y:event.clientY, id:event.pointerId };
};
board.onpointerup = event => {
  if (!drag || drag.id !== event.pointerId) return;
  const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
  drag = null;
  if (state.mode === "drop") return move(pointedColumn(event));
  if (Math.max(Math.abs(dx), Math.abs(dy)) < board.clientWidth * .055) return;
  if (Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? "right" : "left");
  else move(dy > 0 ? "down" : "up");
};
board.onlostpointercapture = () => { drag = null; };

for (let i = 0; i < Climb.SIZE ** 2; i++) byId("sockets").append(document.createElement("i"));
for (let i = 0; i < 18; i++) {
  const star = document.createElement("i");
  star.style.left = Math.random() * 100 + "%";
  star.style.top = Math.random() * 27 + "%";
  star.style.animationDelay = -Math.random() * 5 + "s";
  byId("sky").append(star);
}
setStyle(saved.scene, saved.type);
showModes();
