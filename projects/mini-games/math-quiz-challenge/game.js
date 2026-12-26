const difficulty = document.querySelector("fieldset");
const equation = document.querySelector("#equation");
const spokenEquation = document.querySelector("#spoken-equation");
const hintButton = document.querySelector("#hint-button");
const hint = document.querySelector("#hint");
const form = document.querySelector("form");
const guess = document.querySelector("#guess");
const checkButton = document.querySelector("#check");
const feedback = document.querySelector("#feedback");
const attemptsDisplay = document.querySelector("#attempts");
const solvedDisplay = document.querySelector("#solved");
const newQuestionButton = document.querySelector("#new-question");
const countdown = document.querySelector(".countdown");
const timeLeft = document.querySelector("#time-left");
const timeBar = document.querySelector("#time-bar");
const confetti = document.querySelector("#confetti");

const roundSeconds = 60;
const duration = roundSeconds * 1000;
const nextQuestionDelay = 1000;
let timerId;
let deadline;
let nextQuestionAt;

let question;
let attempts = 0;
let solved = 0;

function randomIndex(length) {
  return Math.floor(Math.random() * length);
}

function makeQuestion(level) {
  if (level === "insane") return makeSystem();

  if (level === "easy") {
    const a = 10 + randomIndex(11);
    const b = 2 + randomIndex(8);
    const half = Math.floor(b / 2);
    if (randomIndex(2) === 0) {
      return {
        expression: [a, "+", b],
        answer: a + b,
        hint: `Add ${half} to ${a}, then add ${b - half} more.`
      };
    }
    return {
      expression: [a, "−", b],
      answer: a - b,
      hint: `Take ${half} away from ${a}, then take away ${b - half} more.`
    };
  }

  // Start with two factors so every division problem has a whole-number answer.
  const a = 2 + randomIndex(11);
  const b = 2 + randomIndex(11);
  if (randomIndex(2) === 0) {
    return {
      expression: [a, "×", b],
      answer: a * b,
      hint: `Work out ${a} × ${b - 1}, then add one more group of ${a}.`
    };
  }
  return {
    expression: [a * b, "÷", b],
    answer: a,
    hint: `What number times ${b} gives you ${a * b}?`
  };
}

// Build both equations from the same solution. The extra coefficient
// leaves a nonzero multiple of one variable after elimination.
function makeSystem() {
  const first = 2 + randomIndex(7);
  const target = 2 + randomIndex(8);
  const a = 1 + randomIndex(3);
  const scale = 2 + randomIndex(2);
  const extra = 2 + randomIndex(3);
  const c = a * scale + extra;
  const top = a * first + target;
  const bottom = c * first + scale * target;
  const [u, v] = randomIndex(2) ? ["x", "y"] : ["y", "x"];

  // Keep x on the left even when the player is solving for x.
  function row(left, right, total) {
    const x = u === "x" ? left : right;
    const y = u === "y" ? left : right;
    return [x === 1 ? "x" : x + "x", "+", y === 1 ? "y" : y + "y", "=", total];
  }

  const rows = [row(a, 1, top), row(c, scale, bottom)];
  return {
    expression: rows,
    variable: v,
    answer: target,
    hint: `Multiply the first equation by ${scale}. Subtract it from the second to eliminate ${v}, then solve for ${u}.`,
    steps: [
      `Multiply the first equation by ${scale} to get ${row(a * scale, scale, top * scale).join(" ")}.`,
      `Subtract that from the second equation to get ${extra}${u} = ${bottom - top * scale}.`,
      `Divide by ${extra} to get ${u} = ${first}.`,
      `Use the first equation to find ${v} = ${top} − ${a} × ${first} = ${target}.`
    ]
  };
}

function displayEquation(result = "?") {
  const isSystem = Boolean(question.variable);
  const rows = isSystem ? question.expression : [[...question.expression, "=", result]];
  const prompt = document.querySelector("#prompt");
  prompt.textContent = isSystem ? "Find the value of " : "Solve the equation";
  if (isSystem) {
    const variable = document.createElement("span");
    variable.textContent = question.variable;
    prompt.append(variable);
  }
  equation.classList.toggle("system", isSystem);
  equation.replaceChildren();

  for (const row of rows) {
    const line = document.createElement("div");
    row.forEach((part, index) => {
      if (index > 0) line.append(" ");
      if (index % 2 === 1 || (!isSystem && index === 4)) {
        const symbol = document.createElement(index === 4 ? "b" : "span");
        symbol.textContent = part;
        line.append(symbol);
      } else {
        line.append(String(part));
      }
    });
    equation.append(line);
  }

  const names = { "+": "plus", "−": "minus", "×": "times", "÷": "divided by", "=": "equals" };
  const spoken = rows.map(row => row.map(part => names[part] || part).join(" "));
  spokenEquation.textContent = [prompt.textContent, ...spoken].join(". ");
}

function showHint(visible) {
  hint.hidden = !visible;
  hintButton.setAttribute("aria-expanded", String(visible));
  const label = guess.disabled && question.steps ? "steps" : "hint";
  hintButton.querySelector("span").textContent = (visible ? "Hide " : "Show ") + label;
}

function startRound() {
  clearInterval(timerId);
  solved = 0;
  solvedDisplay.textContent = solved;
  newQuestionButton.querySelector("span").textContent = "New question";
  newQuestionButton.classList.remove("replay");
  deadline = performance.now() + duration;
  showQuestion();
  timerId = setInterval(updateTimer, 100);
  updateTimer();
}

function showQuestion() {
  nextQuestionAt = null;
  confetti.replaceChildren();
  equation.classList.remove("solved");
  const level = difficulty.querySelector("input:checked").value;
  const previous = question?.expression.join(" ");
  for (let attempt = 0; attempt < 16; attempt++) {
    question = makeQuestion(level);
    if (question.expression.join(" ") !== previous) break;
  }

  attempts = 0;
  attemptsDisplay.textContent = attempts;
  feedback.textContent = "";
  feedback.classList.remove("success");
  guess.value = "";
  guess.disabled = false;
  checkButton.disabled = false;
  hint.textContent = question.hint;
  showHint(false);
  displayEquation();
}

function lockQuestion() {
  guess.disabled = true;
  checkButton.disabled = true;
  if (question.steps) {
    const list = document.createElement("ol");
    for (const step of question.steps) {
      const item = document.createElement("li");
      item.textContent = step;
      list.append(item);
    }
    hint.replaceChildren(list);
    showHint(false);
  }
}

function updateTimer() {
  if (timerId === null) return;
  const now = performance.now();
  const remaining = Math.max(0, deadline - now);
  const seconds = Math.ceil(remaining / 1000);
  timeLeft.textContent = Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
  timeBar.style.transform = `scaleX(${remaining / duration})`;
  countdown.classList.toggle("urgent", remaining <= 5000);

  // Check the round deadline before advancing, even after a delayed timer tick.
  if (remaining === 0) {
    clearInterval(timerId);
    timerId = null;
    if (!guess.disabled) lockQuestion();
    const answer = question.variable
      ? `${question.variable} = ${question.answer}. Select Show steps to see why.`
      : `The answer was ${question.answer}.`;
    feedback.classList.remove("success");
    feedback.textContent = `Time’s up! You solved ${solved} ${solved === 1 ? "problem" : "problems"}. ${answer}`;
    newQuestionButton.querySelector("span").textContent = "Play again";
    newQuestionButton.classList.add("replay");
    newQuestionButton.focus({ preventScroll: true });
  } else if (nextQuestionAt !== null && now >= nextQuestionAt) {
    showQuestion();
    guess.focus();
  }
}

function celebrate() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const colors = ["#a493ff", "#ffda56", "#4af2df", "#ff759c"];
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
  const entry = guess.value.trim();

  if (entry.length > 16 || !/^\d+$/.test(entry)) {
    feedback.textContent = "Enter a whole number.";
    guess.focus();
    return;
  }

  attempts++;
  attemptsDisplay.textContent = attempts;

  if (Number(entry) !== question.answer) {
    feedback.textContent = "Try again! Check the operation or use a hint.";
    guess.select();
    return;
  }

  solved++;
  solvedDisplay.textContent = solved;
  const unit = attempts === 1 ? "attempt" : "attempts";
  feedback.textContent = question.variable
    ? `Correct! ${question.variable} = ${question.answer}. Solved in ${attempts} ${unit}.`
    : `Correct! You solved it in ${attempts} ${unit}.`;
  feedback.classList.add("success");

  lockQuestion();
  displayEquation(question.answer);
  equation.classList.add("solved");
  celebrate();
  nextQuestionAt = performance.now() + nextQuestionDelay;
}

difficulty.addEventListener("change", startRound);
hintButton.addEventListener("click", () => {
  // Leave the worked solution open without stopping the round clock.
  if (guess.disabled && question.steps) nextQuestionAt = null;
  showHint(hint.hidden);
});
form.addEventListener("submit", checkGuess);
newQuestionButton.addEventListener("click", () => {
  if (timerId === null) {
    startRound();
    guess.focus();
  } else {
    nextQuestionAt = performance.now();
    updateTimer();
  }
});

startRound();
