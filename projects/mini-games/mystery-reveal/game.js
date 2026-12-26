const get = id => document.getElementById(id);
const roundLength = 120000;
const tileCount = 36;
const bestKey = "mystery-reveal-best-v1";
const levels = ["Easy", "Medium", "Hard"];
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
let best = 0;
try {
  const score = Number(localStorage.getItem(bestKey));
  const maximum = tileCount * 10 + 100 + 2 * roundLength / 1000;
  if (Number.isSafeInteger(score) && score >= 0 && score <= maximum) best = score;
} catch {
  // Private browsers can still keep a best score for this page session.
}
get("best").textContent = best;

let state = "menu";
let round;
let timer;
let lastPerson;
let remainingPeople = [];
let poolLevel;

function show(screen) {
  for (const name of ["menu", "game", "results"]) get(name).hidden = name !== screen;
  get("record").hidden = screen !== "menu";
  get("controls").hidden = screen !== "game";
  document.body.classList.toggle("playing", screen === "game");
  window.scrollTo(0, 0);
}

// Easier rounds favor familiar faces and illustrated stories. All 81 are available on Hard.
const familiar = [
  "Barack Obama", "Donald Trump", "Narendra Modi", "Abraham Lincoln", "Mahatma Gandhi",
  "Albert Einstein", "Lionel Messi", "Cristiano Ronaldo", "Serena Williams", "Michael Jordan",
  "Virat Kohli", "LeBron James", "Taylor Swift", "Beyoncé", "Ariana Grande", "Dwayne Johnson",
  "Ed Sheeran", "Mona Lisa", "Stephen Curry", "Elon Musk", "Shah Rukh Khan", "Queen Elizabeth II"
];

function pool(level) {
  if (level === 2) return people;
  return people.filter(person => familiar.includes(person.name) ||
    ["Storybook", "Fairy tale", "Folklore"].includes(person.topic) ||
    (level === 1 && !["Literature", "Computing", "Invention"].includes(person.topic)));
}

function drawPerson(level) {
  if (!remainingPeople.length || level !== poolLevel) {
    poolLevel = level;
    remainingPeople = shuffled(pool(level));
    if (remainingPeople.at(-1) === lastPerson) remainingPeople.unshift(remainingPeople.pop());
  }
  return remainingPeople.pop();
}

// Alternate inner and outer squares so the eyes and mouth are not all saved for last.
// Every position is randomly chosen without replacement within its group.
function revealOrder() {
  const center = [];
  const edge = [];
  for (let i = 0; i < tileCount; i++) {
    const x = i % 6;
    const y = Math.floor(i / 6);
    (x && x < 5 && y && y < 5 ? center : edge).push(i);
  }
  const inside = shuffled(center);
  const outside = shuffled(edge);
  const order = [];
  for (let i = 0; i < 5; i++) {
    order.push(...shuffled([inside.pop(), inside.pop(), outside.pop(), outside.pop()]));
  }
  return [...order, ...shuffled([...inside, ...outside])];
}

function makeBoard(person) {
  const photo = get("photo");
  photo.style.objectPosition = "50% " + person.y + "%";
  photo.style.transformOrigin = person.x + "% " + person.y + "%";
  photo.style.transform = "scale(" + person.zoom + ")";
  get("cover").replaceChildren();
  for (let index = 0; index < tileCount; index++) {
    const tile = document.createElement("div");
    tile.className = "tile";
    if ((index + Math.floor(index / 6)) % 2) tile.classList.add("alt");
    tile.textContent = "?";
    get("cover").append(tile);
  }
}

async function startGame() {
  if (state === "loading") return;
  clearInterval(timer);
  get("break").close();
  get("confetti").replaceChildren();
  const level = Number(document.querySelector('[name="level"]:checked').value);
  state = "loading";
  get("error").textContent = "";
  get("start").disabled = true;
  get("photo").hidden = true;
  const available = pool(level).length;

  // Decode the local picture before starting the clock. Skip a missing file gracefully.
  let person;
  for (let tries = 0; tries < available; tries++) {
    const next = drawPerson(level);
    get("photo").src = next.image;
    try {
      await get("photo").decode();
      person = next;
      break;
    } catch {
      // A missing portrait must never leave a player guessing at a blank square.
    }
  }
  get("start").disabled = false;
  if (!person) {
    show("menu");
    state = "menu";
    get("error").textContent = "Pictures couldn’t load. Check the portraits folder and try again.";
    return;
  }

  lastPerson = person;
  round = {
    level, person, order: revealOrder(), deck: makeDeck(level),
    solved: 0, attempts: 0, penalties: 0, nextAt: 0, deadline: 0, messageUntil: 0
  };
  makeBoard(person);
  get("photo").hidden = false;
  get("level").textContent = levels[level];
  get("guess").value = "";
  guessNotice();
  updateStats();
  show("game");
  state = "playing";
  nextPuzzle();
  round.deadline = performance.now() + roundLength;
  tick();
  timer = setInterval(tick, 60);
  if (document.hidden) pause();
}

function updateStats() {
  const count = round.solved;
  get("score").textContent = count * 10;
  get("solved").textContent = count;
  get("revealed").textContent = count + "/" + tileCount;
  const person = round.person;
  let clue = "Solve puzzles to reveal the picture.";
  if (count >= 6) clue = "Category · " + person.topic;
  if (count >= 12) clue = person.clue;
  if (count >= 20) clue += "  Starts with " + person.name[0] + ".";
  get("clue").textContent = clue;
}

function shapeIcon(name) {
  const drawings = {
    circle: '<circle fill="#57e4ba" cx="12" cy="12" r="9"/>',
    square: '<rect fill="#a68aff" x="3" y="3" width="18" height="18" rx="2"/>',
    triangle: '<path fill="#ffd35b" d="M12 2 23 21H1Z"/>',
    diamond: '<path fill="#ff84a4" d="M12 1 22 12 12 23 2 12Z"/>'
  };
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("class", "shape");
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", name);
  svg.innerHTML = drawings[name];
  return svg;
}

function nextPuzzle() {
  round.nextAt = 0;
  const choices = get("choices");
  const visual = get("visual");
  choices.replaceChildren();
  visual.replaceChildren();
  visual.className = "";
  get("feedback").textContent = "";
  get("feedback").className = "";
  get("answer-form").hidden = true;
  get("skip").disabled = false;
  get("skip").hidden = round.solved === tileCount;

  if (round.solved === tileCount) {
    round.puzzle = null;
    get("question").textContent = "All tiles open! Who is it?";
    get("category").textContent = "Final guess";
    get("feedback").textContent = "Type the name under the picture.";
    return;
  }

  if (!round.deck.length) round.deck = makeDeck(round.level);
  const puzzle = round.deck.pop();
  round.puzzle = puzzle;
  get("category").textContent = puzzle.category;
  get("question").textContent = puzzle.question;
  if (puzzle.sequence) {
    visual.className = puzzle.sequence.length > 8 ? "double" : "shapes";
    for (const symbol of puzzle.sequence) {
      if (symbol === "?") {
        const gap = document.createElement("b");
        gap.textContent = "?";
        visual.append(gap);
      } else visual.append(shapeIcon(symbol));
    }
  } else if (puzzle.letters) {
    visual.textContent = puzzle.letters.toUpperCase();
    if (puzzle.hint) {
      visual.className = "anagram";
      const hint = document.createElement("small");
      hint.textContent = puzzle.hint;
      visual.append(hint);
    }
  }

  if (puzzle.choices) {
    for (const answer of puzzle.choices) {
      const button = document.createElement("button");
      button.value = answer;
      if (puzzle.sequence) button.append(shapeIcon(answer));
      else button.textContent = answer;
      button.onclick = () => submitPuzzle(answer);
      choices.append(button);
    }
  } else {
    get("answer-form").hidden = false;
    const input = get("answer");
    input.className = "";
    input.value = "";
    input.disabled = false;
    input.inputMode = puzzle.numeric ? "numeric" : "text";
    get("answer-form").querySelector("button").disabled = false;
    if (matchMedia("(pointer: fine)").matches && document.activeElement !== get("guess")) {
      input.focus({ preventScroll: true });
    }
  }
  if (!reduceMotion.matches) {
    get("task").animate([{ opacity: .25, transform: "translateY(5px)" }, { opacity: 1, transform: "none" }], { duration: 175 });
  }
}

function inTime() {
  if (state !== "playing") return false;
  if (performance.now() < round.deadline) return true;
  finish(false);
  return false;
}

function submitPuzzle(value) {
  if (!inTime() || round.nextAt || !round.puzzle) return;
  const solution = round.puzzle.answer;
  const correct = value !== null && value.trim().toLowerCase() === solution.toLowerCase();
  round.attempts++;
  get("skip").disabled = true;
  for (const button of get("choices").children) {
    button.disabled = true;
    if (button.value === solution) button.classList.add("right");
    else if (button.value === value) button.classList.add("wrong");
  }
  get("answer").disabled = true;
  get("answer").className = correct ? "right" : "wrong";
  get("answer-form").querySelector("button").disabled = true;
  if (correct) {
    const index = round.order[round.solved];
    get("cover").children[index].classList.add("open");
    round.solved++;
    updateStats();
  }
  get("feedback").classList.toggle("wrong", !correct);
  get("feedback").textContent = correct ? "Correct! +10 points" :
    (value === null ? "Skipped" : "Not quite") + " · " + solution;
  round.nextAt = performance.now() + (correct ? 600 : 1450);
}

// Ignore accents, punctuation, spacing and capitalization when comparing names.
function normalizeName(value) {
  return value.normalize("NFD").toLowerCase().replace(/[^a-z0-9]/g, "");
}

function matchesName(person, guess) {
  if (person.aliases.some(alias => normalizeName(alias) === guess)) return true;

  // Accept whole parts of the displayed name, including pairs like "Martin Luther".
  // A title, suffix, or a few letters from the middle of a word aren't enough.
  const parts = person.name.split(/\s+/).map(normalizeName);
  const notNames = ["queen", "ii", "jr", "van"];
  for (let start = 0; start < parts.length; start++) {
    let candidate = "";
    let hasName = false;
    for (const part of parts.slice(start)) {
      candidate += part;
      if (part.length > 1 && !notNames.includes(part)) hasName = true;
      if (hasName && candidate === guess) return true;
    }
  }
  return false;
}

function guessNotice(message = "Wrong guesses cost 5 seconds.") {
  get("guess-message").textContent = message;
  get("guess-message").classList.toggle("wrong", !!round.messageUntil);
}

function tryName(event) {
  event.preventDefault();
  if (!inTime()) return;
  const guess = normalizeName(get("guess").value);
  if (!guess) {
    get("guess").value = "";
    return;
  }
  const person = round.person;
  if (matchesName(person, guess)) {
    finish(true);
    return;
  }
  // A final penalty can only consume time the player actually has left.
  const penalty = Math.min(5000, Math.max(0, round.deadline - performance.now()));
  round.deadline -= penalty;
  round.penalties += penalty;
  round.messageUntil = performance.now() + 2300;
  guessNotice("Not this time! −5 seconds");
  get("guess").value = "";
  tick();
}

function formatTime(seconds) {
  return Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
}

function tick() {
  if (state !== "playing") return;
  const now = performance.now();
  const remaining = Math.max(0, round.deadline - now);
  get("clock").textContent = formatTime(Math.ceil(remaining / 1000));
  get("bar").style.transform = "scaleX(" + remaining / roundLength + ")";
  get("game").classList.toggle("urgent", remaining <= 15000);
  if (!remaining) return finish(false);
  if (round.messageUntil && now >= round.messageUntil) {
    round.messageUntil = 0;
    guessNotice();
  }
  if (round.nextAt && now >= round.nextAt) nextPuzzle();
}

function pause() {
  if (!inTime()) return;
  state = "paused";
  round.pausedAt = performance.now();
  get("break").showModal();
}

function resume() {
  if (state !== "paused") return;
  const elapsed = performance.now() - round.pausedAt;
  round.deadline += elapsed;
  if (round.nextAt) round.nextAt += elapsed;
  if (round.messageUntil) round.messageUntil += elapsed;
  get("break").close();
  state = "playing";
  tick();
}

function celebrate() {
  if (reduceMotion.matches) return;
  for (let i = 0; i < 80; i++) {
    const bit = document.createElement("i");
    bit.style.background = pick(["#ffe266", "#fa81ae", "#77f6d6", "#9c7aff", "#59c4ff"]);
    bit.style.left = Math.random() * 100 + "%";
    get("confetti").append(bit);
    const drift = Math.random() * 260 - 130;
    const animation = bit.animate([
      { transform: "rotate(0)" },
      { transform: "translate(" + drift + "px, 110vh) rotate(700deg)" }
    ], { duration: 1350 + Math.random() * 1250, delay: Math.random() * 550 });
    animation.onfinish = () => bit.remove();
  }
}

function finish(won) {
  if (state !== "playing") return;
  state = "results";
  clearInterval(timer);
  const { person, solved, attempts, deadline, penalties } = round;
  const left = Math.max(0, deadline - performance.now());
  const timeSpent = Math.max(0, roundLength - penalties - left);
  const seconds = Math.ceil(left / 1000);
  const bonus = won ? 100 + 2 * seconds + 5 * (tileCount - solved) : 0;
  const score = solved * 10 + bonus;
  if (score > best) {
    best = score;
    get("best").textContent = best;
    try { localStorage.setItem(bestKey, String(best)); } catch { /* Keep the session best. */ }
  }

  get("full").src = person.image;
  get("full").alt = person.name;
  get("name").textContent = person.name;
  get("bio").textContent = person.bio;
  get("fact").textContent = "Did you know? " + person.fact;
  get("outcome").textContent = won ? "Mystery solved!" : "Time’s up!";
  get("total").textContent = score;
  get("bonus").textContent = won ? solved * 10 + " from puzzles + " + bonus + " bonus" : "10 points per solved puzzle";
  const stats = [
    ["Puzzles solved", solved + " of " + attempts],
    ["Tiles revealed", solved + " of 36"],
    ["Accuracy", (attempts ? Math.round(100 * solved / attempts) : 0) + "%"],
    ["Time played", formatTime(Math.round(timeSpent / 1000))],
    ["Personal best", best]
  ];
  get("breakdown").replaceChildren();
  for (const [label, value] of stats) {
    const row = document.createElement("div");
    const title = document.createElement("dt");
    const number = document.createElement("dd");
    title.textContent = label;
    number.textContent = value;
    row.append(title, number);
    get("breakdown").append(row);
  }
  show("results");
  get("outcome").focus({ preventScroll: true });
  if (won) celebrate();
}

function home() {
  clearInterval(timer);
  state = "menu";
  get("break").close();
  get("confetti").replaceChildren();
  show("menu");
  get("start").focus({ preventScroll: true });
}

for (const id of ["start", "restart", "again", "reset"]) get(id).onclick = startGame;
get("how").onclick = () => get("rules").showModal();
get("got-it").onclick = () => get("rules").close();
get("pause").onclick = pause;
get("resume").onclick = resume;
get("break").oncancel = event => {
  event.preventDefault();
  resume();
};
get("home").onclick = get("levels").onclick = home;
get("skip").onclick = () => submitPuzzle(null);
get("guess-form").onsubmit = tryName;
get("answer-form").onsubmit = event => {
  event.preventDefault();
  const value = get("answer").value.trim();
  if (value) submitPuzzle(value);
};
document.addEventListener("visibilitychange", () => {
  if (document.hidden) pause();
});
document.addEventListener("keydown", event => {
  if (event.repeat || event.metaKey || event.ctrlKey || event.altKey || event.target.matches("input")) return;
  if (event.code === "KeyP") {
    if (state === "paused") resume();
    else pause();
  }
  if (state === "playing" && /^[1-4]$/.test(event.key)) {
    get("choices").children[Number(event.key) - 1]?.click();
  }
});
