const words = [
  { word: "blackboard", clue: "A classroom surface traditionally written on with chalk." },
  { word: "basketball", clue: "A team sport played by shooting a ball through a hoop." },
  { word: "watermelon", clue: "A large green fruit with a juicy red center." },
  { word: "earthquake", clue: "A sudden shaking of the ground." },
  { word: "friendship", clue: "The caring relationship between good friends." },
  { word: "strawberry", clue: "A red fruit with tiny seeds on the outside." },
  { word: "helicopter", clue: "An aircraft lifted by spinning blades above it." },
  { word: "calculator", clue: "A device used to work out math problems." },
  { word: "toothbrush", clue: "A tool used with toothpaste to clean your teeth." },
  { word: "playground", clue: "An outdoor place with equipment for children to play." },
  { word: "lighthouse", clue: "A tower that guides ships with a bright beam." },
  { word: "butterflies", clue: "Insects with colorful wings; the plural of butterfly." },
  { word: "microscope", clue: "A tool that makes tiny things look much larger." },
  { word: "skateboard", clue: "A board with wheels that you ride standing up." },
  { word: "rainforest", clue: "A warm, wet forest with many kinds of plants and animals." },
  { word: "hummingbird", clue: "A tiny bird that can hover while drinking flower nectar." },
  { word: "electricity", clue: "Energy that powers lights and many machines." },
  { word: "underwater", clue: "Located or happening below the surface of water." },
  { word: "firefighter", clue: "A person trained to put out fires and help in emergencies." },
  { word: "snowboarding", clue: "A winter sport where you ride down a slope on one board." },
  { word: "caterpillar", clue: "A crawling insect that can grow into a butterfly or moth." },
  { word: "campground", clue: "A place where people set up tents and spend the night outdoors." },
  { word: "headphones", clue: "A pair of speakers worn over or in your ears." },
  { word: "flashlight", clue: "A portable light you can carry in your hand." },
  { word: "schoolhouse", clue: "A building where students go to learn." },
  { word: "workstation", clue: "A desk or area set up for someone to do their work." },
  { word: "photograph", clue: "An image captured with a camera." },
  { word: "tournament", clue: "A series of games or matches to find a champion." },
  { word: "background", clue: "The part of a picture or scene that appears behind the main subject." },
  { word: "temperature", clue: "A measurement of how hot or cold something is." },
  { word: "imagination", clue: "The ability to form new ideas or pictures in your mind." },
  { word: "discoveries", clue: "Things found or learned for the first time." },
  { word: "vocabulary", clue: "The words a person knows or uses." },
  { word: "dishwasher", clue: "A machine that washes plates, cups, and silverware." },
  { word: "celebration", clue: "A happy event held for a special occasion." },
  { word: "directions", clue: "Instructions that explain how to get somewhere or do something." },
  { word: "waterproof", clue: "Made so that water cannot pass through or cause damage." },
  { word: "chessboard", clue: "The checkered surface used to play a classic strategy game." },
  { word: "encyclopedia", clue: "A reference book or collection of articles about many topics." },
  { word: "subtraction", clue: "The math operation used to find how much remains after taking away." },
];

const scrambledWord = document.querySelector("#scrambled-word");
const clue = document.querySelector("#word-clue");
const revealedWord = document.querySelector("#revealed-word");
const guessForm = document.querySelector("#guess-form");
const guessInput = document.querySelector("#guess-input");
const botMessage = document.querySelector("#bot-message");
const nextButton = document.querySelector("#next-button");
const guessHistory = document.querySelector("#guess-history");
const attemptCount = document.querySelector("#attempt-count");
const totalCount = document.querySelector("#total-count");
const solvedCount = document.querySelector("#solved-count");
const roundCount = document.querySelector("#round-count");

let deck = [];
let currentWord;
let revealedLetters = new Set();
let previousGuesses = new Set();
let attempts = 0;
let totalAttempts = 0;
let solved = 0;
let round = 0;
let complete = false;

function shuffled(word) {
  const letters = [...word];
  for (let index = letters.length - 1; index > 0; index--) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [letters[index], letters[swapIndex]] = [letters[swapIndex], letters[index]];
  }
  if (letters.join("") === word) {
    const differentIndex = letters.findIndex((letter, index) => letter !== letters[(index + 1) % letters.length]);
    [letters[differentIndex], letters[(differentIndex + 1) % letters.length]] = [letters[(differentIndex + 1) % letters.length], letters[differentIndex]];
  }
  return letters;
}

function renderRevealedWord() {
  revealedWord.replaceChildren(...[...currentWord.word].map((letter, index) => {
    const slot = document.createElement("span");
    slot.textContent = revealedLetters.has(index) || complete ? letter : "";
    slot.setAttribute("aria-hidden", "true");
    return slot;
  }));
  revealedWord.setAttribute("aria-label", complete ? `Answer: ${currentWord.word}` : `${revealedLetters.size} of ${currentWord.word.length} letters revealed`);
}

function drawRound(focusInput = false) {
  currentWord = deck.pop();
  revealedLetters = new Set();
  previousGuesses = new Set();
  attempts = 0;
  complete = false;
  round++;

  scrambledWord.replaceChildren(...shuffled(currentWord.word).map((letter) => {
    const tile = document.createElement("span");
    tile.textContent = letter;
    tile.setAttribute("aria-hidden", "true");
    return tile;
  }));
  scrambledWord.setAttribute("aria-label", `Scrambled word with ${currentWord.word.length} letters`);
  clue.textContent = currentWord.clue;
  botMessage.textContent = "Take a guess. Each wrong guess reveals a letter.";
  guessHistory.replaceChildren();
  attemptCount.value = "0";
  roundCount.value = String(round);
  guessInput.value = "";
  guessInput.disabled = false;
  if (focusInput) guessInput.focus();
  nextButton.textContent = "New word ↗";
  renderRevealedWord();
}

function drawNewWord(focusInput = false) {
  if (deck.length === 0) {
    deck = [...words].sort(() => Math.random() - 0.5);
  }
  drawRound(focusInput);
}

function addGuessToHistory(guess, correct) {
  const item = document.createElement("span");
  item.className = correct ? "guess-chip is-correct" : "guess-chip";
  item.textContent = guess;
  guessHistory.prepend(item);
}

guessForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (complete) return;

  const guess = guessInput.value.trim().toLowerCase();
  if (!guess) return;
  if (previousGuesses.has(guess)) {
    botMessage.textContent = "You already tried that one. Try a different guess.";
    guessInput.select();
    return;
  }

  previousGuesses.add(guess);
  attempts++;
  totalAttempts++;
  attemptCount.value = String(attempts);
  totalCount.value = String(totalAttempts);
  const correct = guess === currentWord.word;
  addGuessToHistory(guess, correct);

  if (correct) {
    complete = true;
    solved++;
    solvedCount.value = String(solved);
    botMessage.textContent = `That's it! You solved it in ${attempts} ${attempts === 1 ? "guess" : "guesses"}.`;
    guessInput.disabled = true;
    nextButton.textContent = "Next word ↗";
    renderRevealedWord();
  } else {
    const hiddenIndex = [...currentWord.word].findIndex((_, index) => !revealedLetters.has(index));
    if (hiddenIndex !== -1) revealedLetters.add(hiddenIndex);
    renderRevealedWord();
    const remaining = currentWord.word.length - revealedLetters.size;
    botMessage.textContent = hiddenIndex === -1
      ? "Not quite. All the letters are revealed. Try a different arrangement!"
      : remaining === 0
        ? "Not quite. That was the last hidden letter. Try rearranging them!"
        : `Not quite. One letter is revealed; ${remaining} remain hidden.`;
    guessInput.value = "";
    guessInput.focus();
  }
});

nextButton.addEventListener("click", () => drawNewWord(true));

drawNewWord();
