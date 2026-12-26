// All times are in milliseconds. Answer feedback is part of the round.
const gameLength = 60000;
const exampleDelay = 5000;
const definitionDelay = 10000;
const correctAnswerDelay = 1000;
const wrongAnswerDelay = 2000;

const get = id => document.getElementById(id);
const setup = get("setup");
const game = get("game");
const results = get("results");
const pauseDialog = document.querySelector("dialog");
const switches = document.querySelectorAll("[data-mode]");
const sessionBests = {};
const waitMessage = get("wait");
const speaker = get("pronounce");
const speechStatus = get("speech-status");
let pronunciation;

let level;
let mode;
let deck;
let current;
let historyRows;
let correct;
let phase = "menu";
let deadline;
let questionStart;
let nextQuestionAt;
let pausedAt;
let timer;

function savedScore(key, maximum) {
  try {
    const score = Number(localStorage.getItem(key));
    return Number.isSafeInteger(score) && score >= 0 && score <= maximum ? score : 0;
  } catch {
    return 0;
  }
}

function bestScore() {
  const score = savedScore("word-rush-best-60s-" + level, Math.ceil(gameLength / correctAnswerDelay));
  return Math.max(sessionBests[level] || 0, score);
}

function saveBest() {
  sessionBests[level] = correct;
  try {
    localStorage.setItem("word-rush-best-60s-" + level, correct);
  } catch {
    // Private browsing may block storage. Retain the best for this page session.
  }
}

function updateSettings() {
  level = document.querySelector('[name="level"]:checked').value;
  mode = document.querySelector('[name="mode"]:checked').value;
  get("best-label").textContent = "1-minute best · " + level;
  get("best").textContent = bestScore();
  // Keep past records visible without asking players to beat a longer round.
  const previous = savedScore("word-rush-best-" + level, 180);
  get("previous-best").hidden = !previous;
  get("previous-best").textContent = "Previous 3-minute best · " + previous;
}

function showScreen(screen) {
  setup.hidden = screen !== setup;
  game.hidden = screen !== game;
  results.hidden = screen !== results;
  get("controls").hidden = screen !== game;
  document.body.classList.toggle("playing", screen === game);
  window.scrollTo(0, 0);
}

// Shuffle a copy so the original vocabulary and answer lists stay unchanged.
function shuffle(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function setMode(value) {
  mode = value;
  for (const button of switches) {
    button.setAttribute("aria-pressed", String(button.dataset.mode === mode));
  }
  document.querySelector('input[value="' + mode + '"]').checked = true;
  get("instruction").textContent = mode === "synonym" ? "Find a synonym for" : "Find an antonym for";
}

function updateStats() {
  get("score").textContent = correct;
  get("correct").textContent = correct;
  get("incorrect").textContent = historyRows.length - correct;
}

function startGame() {
  clearInterval(timer);
  pauseDialog.close();
  updateSettings();
  setMode(mode);
  deck = shuffle(vocabulary[level]);
  correct = 0;
  historyRows = [];
  pausedAt = null;
  showScreen(game);
  get("level-name").textContent = level[0].toUpperCase() + level.slice(1);
  updateStats();
  const now = performance.now();
  deadline = now + gameLength;
  askQuestion(now);
  tick();
  timer = setInterval(tick, 50);
}

function stopPronunciation() {
  if (pronunciation) {
    pronunciation = null;
    window.speechSynthesis.cancel();
  }
  speaker.classList.remove("speaking");
  speechStatus.textContent = "";
}

function pronounceWord() {
  if (game.hidden || pausedAt !== null) return;
  stopPronunciation();
  if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) {
    speechStatus.textContent = "This browser doesn’t support pronunciation.";
    return;
  }

  const speech = new SpeechSynthesisUtterance(current.word);
  const voices = window.speechSynthesis.getVoices?.() || [];
  const local = voices.find(v => v.localService && v.lang === "en-US") ||
    voices.find(v => v.localService && /^en([-_]|$)/i.test(v.lang));
  if (local) speech.voice = local;
  speech.lang = local?.lang || "en-US";
  speech.rate = 0.85;
  pronunciation = speech;
  speaker.classList.add("speaking");
  speech.onend = speech.onerror = event => {
    // A replay or a new question may have already replaced this utterance.
    if (pronunciation !== speech) return;
    pronunciation = null;
    speaker.classList.remove("speaking");
    if (event.type === "error") {
      speechStatus.textContent = "Couldn’t play this word. Check your device’s English voice settings.";
    }
  };
  window.speechSynthesis.speak(speech);
}

function askQuestion(now) {
  stopPronunciation();
  phase = "question";
  questionStart = now;
  get("confetti").replaceChildren();
  waitMessage.hidden = true;
  get("shortcuts").hidden = false;
  current = deck.pop();
  get("word").textContent = current.word;
  speaker.setAttribute("aria-label", "Pronounce " + current.word);
  get("feedback").textContent = "";
  get("example").textContent = "Need a hint? An example will appear after 5 seconds.";
  get("definition").textContent = "";
  for (const button of switches) button.disabled = false;

  const answers = get("answers");
  answers.replaceChildren();
  shuffle(current.choices).forEach((choice, index) => {
    const button = document.createElement("button");
    button.className = "answer";
    button.value = choice;
    const shortcut = document.createElement("span");
    shortcut.textContent = index + 1;
    button.append(shortcut, choice);
    button.onclick = () => answer(choice);
    answers.append(button);
  });
  get("question").classList.add("enter");
}

function showClue(id, label, text) {
  const title = document.createElement("b");
  title.textContent = label + " ";
  get(id).replaceChildren(title, text);
}

function celebrate() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const burst = get("confetti");
  const colors = ["#137e71", "#ffad29", "#fc618e", "#8265fa"];
  for (let i = 0; i < 26; i++) {
    const piece = document.createElement("i");
    piece.style.background = colors[i % colors.length];
    burst.append(piece);
    const x = (Math.random() - 0.5) * burst.clientWidth;
    const height = 35 + Math.random() * 55;
    const animation = piece.animate([
      { transform: "translate(0, 0)" },
      { transform: `translate(${x * 0.65}px, -${height}px) rotate(200deg)`, offset: 0.35 },
      { transform: `translate(${x}px, 82px) rotate(570deg)`, opacity: 0 }
    ], { duration: 650 + Math.random() * 300, easing: "ease-out" });
    animation.onfinish = () => piece.remove();
  }
}

function advanceQuestion(now) {
  if (now >= deadline) return finishGame();
  if (deck.length === 0) return finishGame(true);
  askQuestion(now);
}

function showWait(now) {
  const seconds = Math.ceil((Math.min(nextQuestionAt, deadline) - now) / 1000);
  const action = deck.length && nextQuestionAt < deadline ? "Next word" : "Results";
  const text = action + " in " + seconds + (seconds === 1 ? " second" : " seconds");
  if (waitMessage.textContent !== text) waitMessage.textContent = text;
}

function answer(choice) {
  if (phase !== "question" || pausedAt !== null) return;
  const now = performance.now();
  if (now >= deadline) return finishGame();
  const solution = current[mode];
  const right = solution === choice;
  phase = "feedback";
  nextQuestionAt = now + (right ? correctAnswerDelay : wrongAnswerDelay);
  if (right) correct++;
  historyRows.push({ entry: current, mode, choice });
  updateStats();

  for (const button of switches) button.disabled = true;
  for (const button of get("answers").children) {
    button.disabled = true;
    if (button.value === solution) {
      button.classList.add("right");
      button.firstChild.textContent = "✓";
    } else if (button.value === choice) {
      button.classList.add("wrong");
      button.firstChild.textContent = "✕";
    }
  }
  get("feedback").textContent = right ? "Correct! +1 point" : "The " + mode + " is “" + solution + "”.";
  get("feedback").className = right ? "right" : "wrong";
  showClue("example", "Example", current.sentence);
  showClue("definition", "Meaning", current.definition);
  get("shortcuts").hidden = true;
  if (right) {
    celebrate();
  } else {
    waitMessage.hidden = false;
    showWait(now);
  }
}

function tick() {
  if (game.hidden || pausedAt !== null) return;
  const now = performance.now();
  const remaining = Math.max(0, deadline - now);
  const seconds = Math.ceil(remaining / 1000);
  get("game-time").textContent = Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
  get("progress").style.transform = "scaleX(" + remaining / gameLength + ")";
  game.classList.toggle("urgent", seconds <= 15);
  if (remaining === 0) return finishGame();

  if (phase === "feedback") {
    if (now >= nextQuestionAt) advanceQuestion(now);
    else if (!waitMessage.hidden) showWait(now);
    return;
  }
  // Hints appear automatically. They never expire or advance the question.
  const elapsed = now - questionStart;
  if (elapsed >= exampleDelay && !get("example").firstElementChild) {
    showClue("example", "Example", current.sentence);
  }
  if (elapsed >= definitionDelay && !get("definition").firstElementChild) {
    showClue("definition", "Meaning", current.definition);
  }
}

function pauseGame() {
  if (game.hidden || pausedAt !== null) return;
  stopPronunciation();
  pausedAt = performance.now();
  if (pausedAt >= deadline) return finishGame();
  pauseDialog.showModal();
}

function resumeGame() {
  if (pausedAt === null) return;
  const breakLength = performance.now() - pausedAt;
  deadline += breakLength;
  questionStart += breakLength;
  if (phase === "feedback") nextQuestionAt += breakLength;
  pausedAt = null;
  pauseDialog.close();
  tick();
}

function renderReview() {
  const list = get("review");
  list.replaceChildren();
  for (const { entry, mode, choice } of historyRows) {
    const solution = entry[mode];
    const item = document.createElement("li");
    const title = document.createElement("strong");
    const meaning = document.createElement("p");
    const sentence = document.createElement("p");
    title.textContent = entry.word + " · " + mode + " → " + solution;
    title.className = choice === solution ? "right" : "wrong";
    meaning.textContent = entry.definition;
    sentence.textContent = entry.sentence;
    item.append(title, choice === solution ? " ✓" : " (you chose " + choice + ")", meaning, sentence);
    list.append(item);
  }
  document.querySelector("details").open = false;
  document.querySelector("details").hidden = historyRows.length === 0;
}

function finishGame(completedDeck = false) {
  clearInterval(timer);
  pausedAt = null;
  stopPronunciation();
  get("result-title").textContent = completedDeck ? "Every word answered!" : "Time’s up!";
  phase = "results";
  const total = historyRows.length;
  const accuracy = total ? Math.round(correct / total * 100) : 0;
  const record = correct > bestScore();
  if (record) saveBest();
  get("final-score").textContent = correct + (correct === 1 ? " point" : " points");
  get("record").textContent = (record ? "New personal best" : "Personal best") + " · " + level + " · " + bestScore();
  get("summary").replaceChildren();
  for (const [label, value] of [
    ["Answered", total], ["Accuracy", accuracy + "%"],
    ["Correct", correct], ["Incorrect", total - correct]
  ]) {
    const row = document.createElement("div");
    const name = document.createElement("dt");
    const number = document.createElement("dd");
    name.textContent = label;
    number.textContent = value;
    row.append(name, number);
    get("summary").append(row);
  }
  renderReview();
  showScreen(results);
  get("result-title").focus();
}

function showMenu() {
  clearInterval(timer);
  phase = "menu";
  pauseDialog.close();
  updateSettings();
  showScreen(setup);
}

setup.addEventListener("change", updateSettings);
for (const button of switches) {
  button.onclick = () => setMode(button.dataset.mode);
}
for (const id of ["start", "restart", "reset", "again"]) get(id).onclick = startGame;
speaker.onclick = pronounceWord;
get("pause").onclick = pauseGame;
get("resume").onclick = resumeGame;
get("menu").onclick = showMenu;
get("change").onclick = showMenu;
get("question").onanimationend = () => get("question").classList.remove("enter");
pauseDialog.oncancel = event => {
  event.preventDefault();
  resumeGame();
};
document.addEventListener("visibilitychange", () => {
  if (document.hidden) pauseGame();
});
document.addEventListener("keydown", event => {
  if (game.hidden || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
  if (event.code === "KeyP") {
    if (pausedAt === null) pauseGame();
    else resumeGame();
  } else if (pausedAt === null && phase === "question" && /^[1-4]$/.test(event.key)) {
    get("answers").children[Number(event.key) - 1].click();
  }
});
updateSettings();
