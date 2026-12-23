const get = id => document.getElementById(id);
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const bestKey = "one-percent-challenge-best";
const questionTime = 30000;
const letters = "ABCD";
const decks = stages.map(() => []);
const recent = [];
const money = value => value.toLocaleString("en-US", {
  style: "currency", currency: "USD", minimumFractionDigits: Number.isInteger(value) ? 0 : 2
});
let cast;
let round;
let currentPuzzle;
let phase = "menu";
let deadline;
let timeLeft;
let clock;
let pausedPhase;
let readingTimer;
let resultTimer;
let result;
let best = 0;
let audio;
let soundOn = true;
const music = get("thinking-music");
music.volume = .42;
let musicReady = false;

try {
  best = Number(localStorage.getItem(bestKey)) || 0;
} catch { /* The session still works without browser storage. */ }

// Prepare this one player during a button press. Safari may otherwise block
// the music when the speech engine finishes several seconds later.
function enableAudio() {
  if (!soundOn) return;
  if (!musicReady && phase !== "question") {
    music.muted = true;
    music.play().then(() => {
      musicReady = true;
      if (music.muted) music.pause();
    }).catch(() => { /* Try again when the clock starts. */ });
  }
  if (!window.AudioContext) return;
  try {
    audio ??= new AudioContext();
    if (audio.state === "suspended") audio.resume().catch(() => {});
  } catch { audio = null; }
}

function playMusic() {
  if (!soundOn || phase !== "question") return;
  // Resume at the same point as the clock, including after a mid-round mute.
  music.currentTime = Math.max(0, (questionTime - (deadline - performance.now())) / 1000);
  music.muted = false;
  music.play().then(() => { musicReady = true; }).catch(error => {
    if (error.name === "NotAllowedError" && phase === "question" && soundOn) {
      musicReady = false;
      get("play-music").hidden = false;
    }
  });
}

get("play-music").onclick = () => {
  get("play-music").hidden = true;
  playMusic();
};

function notes(frequencies, length = .12) {
  if (!soundOn || !audio || audio.state !== "running") return;
  frequencies.forEach((frequency, i) => {
    const tone = audio.createOscillator();
    const envelope = audio.createGain();
    const start = audio.currentTime + i * length;
    tone.frequency.value = frequency;
    tone.type = "sine";
    envelope.gain.setValueAtTime(.001, start);
    envelope.gain.exponentialRampToValueAtTime(.09, start + .012);
    envelope.gain.exponentialRampToValueAtTime(.001, start + length * 1.5);
    tone.connect(envelope).connect(audio.destination);
    tone.start(start);
    tone.stop(start + length * 1.6);
  });
}

get("sound").onclick = () => {
  soundOn = !soundOn;
  get("sound").setAttribute("aria-pressed", String(soundOn));
  get("sound").querySelector("use").setAttribute("href", soundOn ? "#volume" : "#mute");
  if (!soundOn) {
    silenceHost();
    music.pause();
    get("play-music").hidden = true;
    audio?.suspend().catch(() => {});
  } else enableAudio();
  if (phase === "reading") readQuestion();
  else if (phase === "question") playMusic();
};

function showScreen(screen) {
  for (const id of ["intro", "round", "results"]) get(id).hidden = screen !== id;
  const playing = screen === "round";
  get("help-button").hidden = playing;
  get("restart").hidden = !playing;
  get("pause").hidden = !playing;
  get("record-label").textContent = playing ? "Virtual jackpot" : "Personal best";
  get("record-value").textContent = playing ? money(jackpot) : best + " / 15";
  window.scrollTo(0, 0);
}

function showCount(count) {
  get("remaining").textContent = count + " left";
  const description = cast[playerSeat].active ? "including you" : "you are out";
  get("grid").setAttribute("aria-label", count + " contestants left, " + description);
}

function resetStage() {
  silenceHost();
  music.pause();
  get("play-music").hidden = true;
  clearTimeout(readingTimer);
  clearInterval(clock);
  clearTimeout(resultTimer);
  get("break").close();
  get("confetti").replaceChildren();
  cast = makeCast();
  round = 0;
  result = null;
  get("grid").replaceChildren();
  for (const player of cast) {
    const seat = document.createElement("div");
    seat.className = player.human ? "seat you" : "seat";
    seat.title = player.human ? "You · Seat " + player.number : "Contestant " + player.number;
    seat.innerHTML = '<svg aria-hidden="true"><use href="#person"/></svg>';
    get("grid").append(seat);
  }
  showCount(cast.length);
  get("path").replaceChildren();
  for (const stage of stages) {
    const step = document.createElement("li");
    step.textContent = stage + "%";
    get("path").append(step);
  }
  get("path").firstElementChild.className = "current";
}

function menu() {
  resetStage();
  phase = "menu";
  showScreen("intro");
}

function startGame() {
  resetStage();
  enableAudio();
  showScreen("round");
  askQuestion();
}

// Every level has its own shuffled deck. Replays use new questions until it runs out.
function drawQuestion(index) {
  if (!decks[index].length) {
    decks[index] = shuffled(questionBank[index]);
    if (decks[index].at(-1) === recent[index]) decks[index].unshift(decks[index].pop());
  }
  recent[index] = decks[index].pop();
  return recent[index];
}

function drawSymbols(target, text) {
  for (const character of text) {
    if (symbols[character]) {
      const icon = document.createElement("span");
      icon.className = "symbol";
      icon.dataset.glyph = character;
      icon.setAttribute("role", "img");
      icon.setAttribute("aria-label", symbols[character]);
      icon.textContent = character;
      target.append(icon);
    } else target.append(character);
  }
}

function renderDiagram() {
  const diagram = get("diagram");
  diagram.replaceChildren();
  diagram.className = "";
  if (/^[□▣/]+$/.test(currentPuzzle.diagram)) {
    diagram.className = "squares";
    for (const row of currentPuzzle.diagram.split("/")) {
      const strip = document.createElement("div");
      for (const square of row) {
        const cell = document.createElement("i");
        if (square === "▣") cell.className = "marked";
        strip.append(cell);
      }
      diagram.append(strip);
    }
    diagram.setAttribute("aria-label", describeDiagram(currentPuzzle.diagram));
    return;
  }
  diagram.removeAttribute("aria-label");
  if (currentPuzzle.diagram === "B L U E") diagram.className = "ink";
  if (!currentPuzzle.diagram) return;
  const lines = currentPuzzle.diagram.split("/");
  diagram.classList.toggle("compact", lines.some(line => line.length > 14));
  for (const text of lines) {
    const line = document.createElement("div");
    drawSymbols(line, text);
    diagram.append(line);
  }
}

function announce(title, message) {
  get("host-label").textContent = title;
  get("message").textContent = message;
}

function askQuestion() {
  phase = "reading";
  currentPuzzle = drawQuestion(round);
  const step = get("path").children[round];
  step.className = "current";
  step.setAttribute("aria-current", "step");
  get("difficulty").textContent = stages[round] + "%";
  get("number").textContent = "Round " + (round + 1) + " of 15";
  get("question").textContent = currentPuzzle.question;
  get("question").classList.toggle("long", currentPuzzle.question.length > 90);
  get("pause").disabled = false;
  get("next").hidden = true;
  renderDiagram();
  get("choices").replaceChildren();
  shuffled(currentPuzzle.options).forEach((answer, i) => {
    const button = document.createElement("button");
    const letter = document.createElement("b");
    letter.textContent = letters[i];
    const label = document.createElement("span");
    if (symbols[answer]) drawSymbols(label, answer);
    else label.textContent = answer;
    button.append(letter, label);
    button.value = answer;
    button.disabled = true;
    button.onclick = () => resolve(answer);
    get("choices").append(button);
  });

  get("question").focus({ preventScroll: true });
  window.scrollTo(0, 0);
  if (!reducedMotion.matches) {
    get("task").animate([{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }], { duration: 180 });
  }
  readQuestion();
}

// Keep both keyboard and button input locked for the whole reading.
function readQuestion() {
  phase = "reading";
  clearTimeout(readingTimer);
  get("round").classList.add("reading");
  get("round").classList.remove("urgent");
  get("seconds").textContent = "30s";
  get("bar").style.transform = "scaleX(1)";
  if (document.hidden) return pause();
  const script = questionScript(currentPuzzle, round + 1);
  announce("Nova is reading…", "Answers unlock when I finish. Then you have 30 seconds.");
  get("round").classList.add("speaking");
  speak(script, beginAnswering, () => {
    // Give players a short reading window with the sound off or no voice.
    get("round").classList.remove("speaking");
    announce("Read the question", "Answers unlock in a moment. Then you have 30 seconds.");
    const readingTime = Math.min(6000, Math.max(1800, script.split(/\s+/).length * 240));
    readingTimer = setTimeout(beginAnswering, readingTime);
  });
}

function beginAnswering() {
  if (phase !== "reading") return;
  if (document.hidden) return pause();
  get("round").classList.remove("reading", "speaking");
  for (const button of get("choices").children) button.disabled = false;
  const encouragement = [
    "Look closely. You’ve got this!", "Trust your reasoning.", "Take a breath and find the pattern.",
    "Keep that streak going!", "Read every word carefully.", "Stay sharp. You’re still in!"
  ];
  let line = encouragement[Math.floor(Math.random() * encouragement.length)];
  if (round === 0) line = "Your 30 seconds start now. Pick one answer!";
  else if (round === stages.length - 1) line = "This is it! Solve the 1% puzzle to win your share.";
  else if (!cast.some(p => p.active && !p.human)) line = "You’re the last one standing! Keep going to the 1% question.";
  announce("Nova · " + stages[round] + "% round", line);
  startClock(questionTime);
}

function startClock(duration) {
  phase = "question";
  deadline = performance.now() + duration;
  get("play-music").hidden = true;
  playMusic();
  clock = setInterval(tick, 60);
  tick();
}

function tick() {
  if (phase !== "question") return;
  const ms = Math.max(0, deadline - performance.now());
  const seconds = Math.ceil(ms / 1000);
  if (seconds <= 5 && seconds > 0 && get("seconds").textContent !== seconds + "s") {
    notes([seconds === 1 ? 880 : 620], .09);
  }
  get("seconds").textContent = seconds + "s";
  get("bar").style.transform = "scaleX(" + ms / questionTime + ")";
  get("round").classList.toggle("urgent", seconds <= 5);
  if (!ms) resolve(null);
}

function pause() {
  if (phase !== "reading" && phase !== "question") return;
  pausedPhase = phase;
  timeLeft = phase === "reading" ? questionTime : deadline - performance.now();
  if (timeLeft <= 0) return resolve(null);
  phase = "paused";
  silenceHost();
  music.pause();
  clearTimeout(readingTimer);
  clearInterval(clock);
  get("pause-note").textContent = pausedPhase === "reading"
    ? "The question will start over. You still have all 30 seconds."
    : "Round " + (round + 1) + " · " + Math.ceil(timeLeft / 1000) + " seconds left";
  get("break").showModal();
}

function resume() {
  if (phase !== "paused") return;
  get("break").close();
  if (pausedPhase === "reading") readQuestion();
  else startClock(timeLeft);
}

function resolve(choice) {
  if (phase !== "question") return;
  phase = "feedback";
  music.pause();
  get("play-music").hidden = true;
  clearInterval(clock);
  // A late click is a timeout even if the interval hasn't refreshed the display yet.
  if (performance.now() >= deadline) choice = null;
  if (choice === null) {
    get("seconds").textContent = "0s";
    get("bar").style.transform = "scaleX(0)";
  }
  get("round").classList.remove("urgent");
  get("pause").disabled = true;
  const correct = choice === currentPuzzle.answer;
  for (const button of get("choices").children) {
    button.disabled = true;
    if (button.value === currentPuzzle.answer) {
      button.className = "correct";
      button.firstChild.textContent = "✓";
    } else if (button.value === choice) {
      button.className = "wrong";
      button.firstChild.textContent = "✕";
    }
  }

  const { eliminated, remaining } = judgeRound(cast, round, currentPuzzle, choice);
  for (const number of eliminated) {
    const seat = get("grid").children[number - 1];
    seat.style.setProperty("--delay", Math.random() * 350 + "ms");
    seat.classList.add("out", "eliminated");
    seat.title += " · Out in round " + (round + 1);
  }
  showCount(remaining);
  const step = get("path").children[round];
  step.removeAttribute("aria-current");
  step.className = correct ? "passed" : "failed";
  const response = correct ? "Correct!" : choice === null ? "Time’s up!" : "Not quite!";
  announce("Nova · " + response + " " + eliminated.length + " out this round", currentPuzzle.explanation);
  speak(response + " " + (eliminated.length === 0 ? "Everyone stays in." : eliminated.length + " out this round."));
  notes(correct ? [523, 659, 784] : [349, 262, 196], .15);
  if (correct && round + 1 > best) {
    best = round + 1;
    try { localStorage.setItem(bestKey, String(best)); } catch { /* Keep the session best. */ }
  }
  const finished = !correct || round === stages.length - 1;
  get("next").hidden = false;
  get("next").firstChild.textContent = finished ? "See results" : "Next round";
  if (finished) {
    result = { ...resultFor(round, correct, remaining), remaining, response, tied: correct ? remaining > 1 : eliminated.length > 1 };
    resultTimer = setTimeout(showResults, 3200);
  }
}

function advance() {
  if (phase !== "feedback") return;
  if (result) return showResults();
  round++;
  askQuestion();
}

function showResults() {
  if (phase !== "feedback" || !result) return;
  clearTimeout(resultTimer);
  phase = "results";
  const { won, remaining, rank, solved, prize, response } = result;
  const tied = result.tied;
  get("outcome").textContent = won ? "You beat the 1%!" : response;
  get("recap").textContent = won
    ? (remaining === 1 ? "Sole winner! The entire virtual jackpot is yours." : remaining + " winners split the virtual jackpot equally.")
    : "You’re out this round. " + (solved ? "Try to beat your run!" : "A fresh puzzle awaits!");
  get("last-answer").textContent = "Answer · " + currentPuzzle.answer;
  get("last-why").textContent = currentPuzzle.explanation;
  get("reached").textContent = stages[round] + "% · Round " + (round + 1);
  get("correct").textContent = solved + " / 15";
  get("rank").textContent = (tied ? "Tied " : "") + "#" + rank + " of 100";
  get("survivors").textContent = remaining;
  get("personal").textContent = best + " / 15";
  get("prize").textContent = money(prize);
  get("results").classList.toggle("won", won);
  showScreen("results");
  get("outcome").focus({ preventScroll: true });
  if (won) {
    speak("You beat the one percent! Congratulations!");
    celebrate();
  }
}

function celebrate() {
  notes([392, 523, 659, 784, 659, 784, 1047], .17);
  if (reducedMotion.matches) return;
  for (let i = 0; i < 110; i++) {
    const bit = document.createElement("i");
    bit.style.left = Math.random() * 100 + "%";
    bit.style.background = ["#ffd854", "#8c6dff", "#f74b95", "#8bfdd2", "#57cdff"][i % 5];
    get("confetti").append(bit);
    const drift = Math.random() * 300 - 150;
    const fall = bit.animate([
      { transform: "rotate(0)" },
      { transform: "translate(" + drift + "px, 110vh) rotate(850deg)" }
    ], { delay: Math.random() * 900, duration: 1500 + Math.random() * 1700 });
    fall.onfinish = () => bit.remove();
  }
}

for (const id of ["start", "restart", "again", "reset"]) get(id).onclick = startGame;
get("pause").onclick = pause;
get("resume").onclick = resume;
get("next").onclick = advance;
get("menu").onclick = get("quit").onclick = menu;
get("help-button").onclick = () => get("instructions").showModal();
get("close").onclick = () => get("instructions").close();
get("break").oncancel = event => { event.preventDefault(); resume(); };
document.addEventListener("visibilitychange", () => { if (document.hidden) pause(); });
document.addEventListener("keydown", event => {
  if (event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;
  if (event.code === "KeyP") {
    if (phase === "paused") resume();
    else pause();
  } else if (phase === "question") {
    const index = "1234".includes(event.key) ? Number(event.key) - 1 : letters.indexOf(event.key.toUpperCase());
    get("choices").children[index]?.click();
  } else if (phase === "feedback" && event.key === "Enter" && document.activeElement === document.body) {
    advance();
  }
});

menu();
