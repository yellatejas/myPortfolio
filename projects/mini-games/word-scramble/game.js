// words.js loads first and provides the puzzles for both levels.
const difficulty = document.querySelector("fieldset");
const letters = document.querySelector("#letters");
const spokenLetters = document.querySelector("#spoken-letters");
const shuffleButton = document.querySelector("#shuffle");
const hintButton = document.querySelector("#hint-button");
const hint = document.querySelector("#hint");
const form = document.querySelector("form");
const guess = document.querySelector("#guess");
const checkButton = document.querySelector("#check");
const feedback = document.querySelector("#feedback");
const attemptsDisplay = document.querySelector("#attempts");
const solvedDisplay = document.querySelector("#solved");
const newWordButton = document.querySelector("#new-word");
const countdown = document.querySelector(".countdown");
const timeLeft = document.querySelector("#time-left");
const timeBar = document.querySelector("#time-bar");
const confetti = document.querySelector("#confetti");

const roundSeconds = { easy: 15, hard: 25 };
const nextRoundDelay = 2500;
let timerId;
let nextRoundId;
let deadline;
let duration;

let currentWord;
let scramble = "";
let attempts = 0;
let solved = 0;

function randomIndex(length) {
  return Math.floor(Math.random() * length);
}

function shuffleLetters() {
  const answer = currentWord.answer;
  let next;

  // Fisher-Yates shuffle: swap each letter with a random one at or before it.
  for (let attempt = 0; attempt < 24; attempt++) {
    const characters = answer.split("");
    for (let i = characters.length - 1; i > 0; i--) {
      const j = randomIndex(i + 1);
      [characters[i], characters[j]] = [characters[j], characters[i]];
    }
    next = characters.join("");
    if (next !== answer && next !== scramble) break;
  }
  // A repeated shuffle or a future word with identical letters must never stall the page.
  for (let i = 1; i < answer.length && (next === answer || next === scramble); i++) {
    next = answer.slice(i) + answer.slice(0, i);
  }

  scramble = next;
  displayLetters(scramble);
  spokenLetters.textContent = "Scrambled letters: " + scramble.split("").join(", ");
}

function displayLetters(word) {
  letters.replaceChildren();
  for (const character of word) {
    const tile = document.createElement("span");
    tile.className = "tile";
    tile.textContent = character;
    letters.append(tile);
  }
}

function showHint(visible) {
  hint.hidden = !visible;
  hintButton.setAttribute("aria-expanded", String(visible));
  hintButton.querySelector("span").textContent = visible ? "Hide hint" : "Show hint";
}

function startRound() {
  // A manual skip or difficulty change cancels the previous round's callbacks.
  clearInterval(timerId);
  clearTimeout(nextRoundId);
  confetti.replaceChildren();
  letters.classList.remove("solved");
  const level = difficulty.querySelector("input:checked").value;
  const choices = words[level].filter(word => word !== currentWord);
  currentWord = choices[randomIndex(choices.length)];

  attempts = 0;
  attemptsDisplay.textContent = attempts;
  feedback.textContent = "";
  feedback.classList.remove("success");
  guess.value = "";
  guess.disabled = false;
  checkButton.disabled = false;
  shuffleButton.disabled = false;
  hint.textContent = currentWord.hint;
  showHint(false);
  shuffleLetters();

  duration = roundSeconds[level] * 1000;
  deadline = performance.now() + duration;
  updateTimer();
  timerId = setInterval(updateTimer, 100);
}

function lockRound() {
  clearInterval(timerId);
  guess.disabled = true;
  checkButton.disabled = true;
  shuffleButton.disabled = true;
}

function updateTimer() {
  // Measure from a fixed deadline so a delayed browser update doesn't add time.
  const remaining = Math.max(0, deadline - performance.now());
  timeLeft.textContent = Math.ceil(remaining / 1000) + "s";
  timeBar.style.transform = `scaleX(${remaining / duration})`;
  countdown.classList.toggle("urgent", remaining <= 5000);

  if (remaining === 0) {
    lockRound();
    feedback.textContent = `Time’s up! The word was ${currentWord.answer.toUpperCase()}.`;
    newWordButton.focus({ preventScroll: true });
  }
}

function celebrate() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const colors = ["#6941d9", "#ffbf30", "#28bc86", "#ff748f"];
  for (let i = 0; i < 32; i++) {
    const piece = document.createElement("span");
    piece.style.background = colors[i % colors.length];
    confetti.append(piece);

    const x = (Math.random() - 0.5) * confetti.clientWidth;
    const height = 35 + randomIndex(65);
    piece.animate([
      { transform: "translate(0, 0) rotate(0deg)" },
      { transform: `translate(${x * 0.7}px, -${height}px) rotate(200deg)`, offset: 0.35 },
      { transform: `translate(${x}px, 95px) rotate(540deg)`, opacity: 0 }
    ], { duration: 1000 + randomIndex(650), easing: "ease-out", fill: "forwards" });
  }
}

function checkGuess(event) {
  // Keep the form from reloading the page and losing our counters.
  event.preventDefault();
  if (guess.disabled) return;
  // Check the deadline even if the next timer tick hasn't run yet.
  if (performance.now() >= deadline) {
    updateTimer();
    return;
  }
  const entry = guess.value.trim().toLowerCase();

  if (!entry || entry.length > 32) {
    feedback.textContent = "Type a guess first.";
    guess.focus();
    return;
  }

  attempts++;
  attemptsDisplay.textContent = attempts;

  if (entry !== currentWord.answer) {
    feedback.textContent = "Try again! Use all the letters.";
    guess.select();
    return;
  }

  solved++;
  solvedDisplay.textContent = solved;
  const unit = attempts === 1 ? "attempt" : "attempts";
  feedback.textContent = `Correct! You solved it in ${attempts} ${unit}.`;
  feedback.classList.add("success");

  lockRound();
  displayLetters(currentWord.answer);
  spokenLetters.textContent = currentWord.answer;
  letters.classList.add("solved");
  celebrate();
  nextRoundId = setTimeout(playNextWord, nextRoundDelay);
}

function playNextWord() {
  startRound();
  guess.focus();
}

difficulty.addEventListener("change", startRound);
shuffleButton.addEventListener("click", shuffleLetters);
hintButton.addEventListener("click", () => showHint(hint.hidden));
form.addEventListener("submit", checkGuess);
newWordButton.addEventListener("click", playNextWord);

startRound();
