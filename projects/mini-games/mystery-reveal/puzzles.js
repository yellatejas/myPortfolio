// The three rows in each bank go from elementary to middle to high school.
// In a multiple-choice row the first answer is correct. We shuffle before display.
const vocabulary = [
  [
    ["happy", "glad", "sad", "loud", "sleepy"], ["fast", "quick", "slow", "tall", "funny"],
    ["tiny", "small", "huge", "warm", "shiny"], ["cold", "chilly", "hot", "quiet", "wet"],
    ["brave", "bold", "afraid", "kind", "busy"], ["easy", "simple", "hard", "long", "safe"],
    ["silent", "quiet", "noisy", "empty", "smooth"], ["begin", "start", "finish", "jump", "wait"]
  ], [
    ["ancient", "very old", "modern", "fragile", "mythical"], ["scarce", "rare", "plentiful", "valuable", "costly"],
    ["expand", "enlarge", "shrink", "measure", "rebuild"], ["frequent", "common", "rare", "lasting", "brief"],
    ["cautious", "careful", "reckless", "curious", "nervous"], ["reluctant", "unwilling", "eager", "lonely", "patient"],
    ["generous", "giving", "stingy", "gentle", "honest"], ["victory", "triumph", "defeat", "battle", "effort"]
  ], [
    ["ephemeral", "fleeting", "permanent", "subtle", "delicate"], ["alleviate", "ease", "worsen", "explain", "predict"],
    ["benevolent", "kind", "malicious", "wealthy", "clever"], ["lucid", "clear", "confusing", "brief", "formal"],
    ["meticulous", "thorough", "careless", "efficient", "modest"], ["frugal", "thrifty", "wasteful", "wealthy", "elegant"],
    ["obscure", "little-known", "famous", "ancient", "invented"], ["resolute", "determined", "wavering", "curious", "quiet"]
  ]
];

const blanks = [
  [
    ["A bird builds a ___ for its eggs.", "nest", "web", "pond", "den"],
    ["Yesterday, we ___ to the park.", "went", "go", "going", "goes"],
    ["Can you ___ the music?", "hear", "here", "hair", "hare"],
    ["Two ___ ran up the clock.", "mice", "mouse", "mouses", "mouse’s"],
    ["The sun rises in the ___.", "east", "west", "north", "south"],
    ["She ___ a red kite.", "has", "have", "having", "are"]
  ], [
    ["They left ___ shoes by the door.", "their", "there", "they’re", "theirs"],
    ["Neither answer ___ correct.", "is", "are", "were", "be"],
    ["The tree lost ___ leaves.", "its", "it’s", "its’", "it is"],
    ["We saw ___ birds today than yesterday.", "fewer", "less", "fewest", "little"],
    ["She has ___ the final chapter.", "written", "wrote", "write", "writing"],
    ["The storm did not ___ our plans.", "affect", "effected", "affects", "affected"]
  ], [
    ["Had I known, I ___ earlier.", "would have left", "will leave", "would leave", "am leaving"],
    ["The evidence ___ the witness’s claim by confirming it.", "corroborates", "refutes", "negates", "undermines"],
    ["Each of the reports ___ a chart.", "includes", "include", "including", "have included"],
    ["The council voted to ___ the outdated law.", "repeal", "repel", "appeal", "impel"],
    ["Her argument was ___, so no one could follow it.", "incoherent", "lucid", "succinct", "persuasive"],
    ["The new results cast ___ on the earlier theory.", "doubt", "faith", "trust", "certainty"]
  ]
];

const scrambles = [
  { tiger: "A striped cat", lemon: "A sour fruit", beach: "Sand and waves", horse: "A farm animal you can ride",
    spoon: "A soup utensil", clock: "It tells time", grape: "Fruit on a vine", cloud: "It can bring rain", sheep: "A source of wool", train: "It travels on rails" },
  { planet: "A world orbiting a star", magnet: "It can attract iron", island: "Land surrounded by water", forest: "A large area of trees",
    thunder: "Sound after lightning", compass: "It points north", crystal: "A solid with a repeating atomic pattern", habitat: "An animal’s natural home", gravity: "It pulls things toward Earth", fraction: "A numerator over a denominator" },
  { equation: "A statement of mathematical equality", catalyst: "It speeds up a chemical reaction", metaphor: "A comparison without like or as",
    symmetry: "Balance across a mirror line", velocity: "Speed with direction", molecule: "A group of bonded atoms", absolute: "The kind of value written |x|",
    isotope: "An atom with a different neutron count", rhetoric: "The art of persuasion", spectrum: "A range of colors or wavelengths" }
];

const knowledge = [
  [
    ["Which planet is called the Red Planet?", "Mars", "Saturn", "Venus", "Earth"],
    ["Which animal is a mammal?", "Dolphin", "Shark", "Trout", "Penguin"],
    ["Which is the largest ocean?", "Pacific", "Indian", "Atlantic", "Arctic"],
    ["What does a thermometer measure?", "Temperature", "Time", "Distance", "Weight"],
    ["Which country has the Great Wall?", "China", "India", "Japan", "Italy"],
    ["Which part of a plant takes in water from the soil?", "Roots", "Flowers", "Fruit", "Petals"],
    ["Where did ancient pharaohs build the pyramids of Giza?", "Egypt", "Greece", "Peru", "Spain"],
    ["Which device can move the pointer on a computer?", "Mouse", "Printer", "Speaker", "Monitor"]
  ], [
    ["What is the capital of Australia?", "Canberra", "Sydney", "Melbourne", "Perth"],
    ["Which gas do plants take in for photosynthesis?", "Carbon dioxide", "Hydrogen", "Oxygen", "Helium"],
    ["Which civilization built Machu Picchu?", "Inca", "Roman", "Aztec", "Maya"],
    ["What is the smallest unit of digital information?", "Bit", "Byte", "Pixel", "Kilobyte"],
    ["Which organ filters waste from blood to make urine?", "Kidney", "Heart", "Stomach", "Lung"],
    ["Which river runs through Paris?", "Seine", "Nile", "Thames", "Amazon"],
    ["Which layer lies just below Earth’s crust?", "Mantle", "Inner core", "Outer core", "Atmosphere"],
    ["Which tool measures air pressure?", "Barometer", "Compass", "Thermometer", "Anemometer"]
  ], [
    ["Which element has the symbol Fe?", "Iron", "Fluorine", "Francium", "Lead"],
    ["Which strait separates Asia from North America?", "Bering", "Gibraltar", "Malacca", "Hormuz"],
    ["Which treaty formally ended World War I between Germany and the Allies?", "Versailles", "Paris, 1783", "Tordesillas", "Vienna, 1815"],
    ["Which protocol encrypts ordinary web browsing?", "HTTPS", "HTTP", "FTP", "SMTP"],
    ["Which organelle makes most ATP in a human muscle cell?", "Mitochondrion", "Nucleus", "Ribosome", "Lysosome"],
    ["Who wrote Pride and Prejudice?", "Jane Austen", "Mary Shelley", "George Eliot", "Emily Brontë"],
    ["What is binary 1101 in decimal?", "13", "11", "14", "15"],
    ["What is the SI unit of electric resistance?", "Ohm", "Ampere", "Volt", "Watt"]
  ]
];

const riddles = [
  [
    ["I have hands but cannot clap. What am I?", "Clock", "Shoe", "Drum", "Book"],
    ["I get wetter as I dry you. What am I?", "Towel", "Comb", "Soap", "Fan"],
    ["I have keys but open no locks. I play music.", "Piano", "Trumpet", "Drum", "Violin"],
    ["I have teeth but never bite. I untangle hair.", "Comb", "Pencil", "Fork", "Ribbon"],
    ["I follow you in sunlight but vanish in the dark.", "Shadow", "Cloud", "Footprint", "Echo"],
    ["You crack me before you fry me. What am I?", "Egg", "Potato", "Carrot", "Bread"]
  ], [
    ["I have cities but no houses and rivers but no water.", "Map", "Island", "Snow globe", "Bridge"],
    ["The more you take, the more you leave behind.", "Footsteps", "Coins", "Books", "Photographs"],
    ["I travel around the world in the corner of an envelope.", "Stamp", "Ticket", "Postcard", "Paper clip"],
    ["I repeat your voice but have no mouth.", "Echo", "Shadow", "Wind", "Bell"],
    ["I grow larger as you take dirt away from me.", "Hole", "Hill", "Garden", "Rock"],
    ["Say my name and you break me.", "Silence", "Glass", "Promise", "Secret"]
  ], [
    ["I occur once in a minute, twice in a moment and never in a year.", "M", "E", "T", "N"],
    ["Which word becomes shorter when you add two letters?", "Short", "Small", "Long", "Tiny"],
    ["I am always ahead of you but can never be seen directly.", "The future", "A mirror", "Yesterday", "A footprint"],
    ["I can fill a room without taking up floor space. I banish darkness.", "Light", "Water", "Furniture", "Smoke"],
    ["Remove my first letter and this odd number becomes even.", "Seven", "Three", "Eleven", "Nine"],
    ["I have a head and a tail but no body. You might flip me.", "Coin", "Snake", "Kite", "Comet"]
  ]
];

const pairs = [
  [["Bee","Hive"],["Bird","Nest"],["Spider","Web"],["Rabbit","Burrow"],["Horse","Stable"],["Lion","Den"],["Dog","Kennel"],["Ant","Anthill"]],
  [["Japan","Tokyo"],["Canada","Ottawa"],["Kenya","Nairobi"],["France","Paris"],["Brazil","Brasília"],["India","New Delhi"],["Egypt","Cairo"],["Italy","Rome"]],
  [["Force","Newton"],["Power","Watt"],["Energy","Joule"],["Frequency","Hertz"],["Pressure","Pascal"],["Electric charge","Coulomb"],["Electric current","Ampere"],["Temperature","Kelvin"]]
];

const logic = [
  [
    ["Mia is taller than Kai. Kai is taller than Ana. Who is shortest?", "Ana", "Kai", "Mia", "All equal"],
    ["Today is Monday. What day is the day after tomorrow?", "Wednesday", "Sunday", "Tuesday", "Thursday"],
    ["Which one is not a fruit?", "Carrot", "Pear", "Apple", "Peach"],
    ["You face north and turn right. Which way are you facing?", "East", "West", "North", "South"],
    ["Ava stands between Max and Jay. Who is in the middle?", "Ava", "Jay", "Max", "Nobody"],
    ["Which object has no corners?", "Ball", "Cube", "Pyramid", "Book"]
  ], [
    ["In a race, you pass the runner in second place. What place are you in?", "2nd", "1st", "3rd", "4th"],
    ["A drawer holds red and blue socks. How many guarantee a matching pair?", "3", "2", "4", "1"],
    ["If A = 1, B = 2 and so on, what is the sum of C + A + T?", "24", "23", "26", "21"],
    ["Five friends each shake everyone else’s hand once. How many handshakes?", "10", "5", "15", "20"],
    ["A cube has 6 faces. How many edges does it have?", "12", "6", "8", "24"],
    ["A train leaves at 9:45 and travels for 95 minutes. When does it arrive?", "11:20", "11:10", "10:40", "11:30"]
  ], [
    ["All zips are zaps. No zaps are zops. Which statement must be true?", "No zip is a zop", "All zops are zips", "All zaps are zips", "Some zips are zops"],
    ["How many ways can four different books be placed in a row?", "24", "4", "16", "12"],
    ["Two fair coins are tossed. What is the chance of exactly one head?", "1/2", "1/4", "3/4", "1/3"],
    ["A cube painted on all sides is cut into 27 equal cubes. How many have exactly two painted faces?", "12", "6", "8", "18"],
    ["If a lamp is on, the switch is up. The switch is down. What follows?", "Lamp is off", "Lamp is on", "Bulb is broken", "Power is out"],
    ["Two numbers sum to 30 and differ by 8. What is the larger?", "19", "11", "22", "18"]
  ]
];

function shuffled(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function pick(items) {
  return items[Math.floor(Math.random() * items.length)];
}

function choice(category, [question, answer, ...others]) {
  return { category, question, answer, choices: shuffled([answer, ...others]) };
}

function wordPuzzle([word, similar, opposite, other, extra]) {
  const same = Math.random() < .5;
  return choice(same ? "Synonyms" : "Antonyms", [
    same ? "Which word means the same as “" + word + "”?" : "What’s the opposite of “" + word + "”?",
    same ? similar : opposite, same ? opposite : similar, other, extra
  ]);
}

function scramblePuzzle([answer, hint]) {
  let letters;
  for (let attempt = 0; attempt < 16; attempt++) {
    letters = shuffled(answer).join("");
    if (letters !== answer) break;
  }
  if (letters === answer) letters = answer.slice(1) + answer[0];
  return { category: "Word scramble", question: "Unscramble the letters", letters, hint, answer };
}

function matchPuzzle(level, [item, match]) {
  const wrong = pairs[level].filter(pair => pair[0] !== item).map(pair => pair[1]);
  const prompts = ["Which home matches this animal?", "Match the country to its capital.", "Match the quantity to its SI unit."];
  return choice("Mix & match", [prompts[level] + " " + item + " → ?", match, ...shuffled(wrong).slice(0, 3)]);
}

// Build each problem from its answer so even generated equations have exact solutions.
function maths(level, i) {
  const x = pick([2,3,4,5,6,7,8,9,10,11,12]);
  const a = pick([2,3,4,5,6]);
  const b = pick([2,3,4,5,6,7]);
  const types = [
    [
      [x + " + " + a + " = ?", x + a],
      [(x + b) + " − " + b + " = ?", x],
      ["How many legs do " + a + " cats have altogether?", a * 4],
      ["What is half of " + (x * 2) + "?", x]
    ], [
      ["What is ¾ of " + (4 * x) + "?", 3 * x],
      ["What is 25% of " + (x * 8) + "?", x * 2],
      ["(" + (x + b) + " − " + b + ") × " + a + " = ?", x * a],
      ["A rectangle is " + a + " by " + x + ". What is its perimeter?", 2 * (a + x)]
    ], [
      ["Solve for x.  " + a + "(x + " + b + ") = " + (a * (x + b)), x],
      ["If f(x) = " + a + "x² − " + b + ", find f(" + a + ").", a ** 3 - b],
      ["Solve for x.  " + (a + 2) + "x − " + b + " = 2x + " + (a * x - b), x],
      ["Find the positive root of x² + " + a + "x = " + (x * (x + a)) + ".", x]
    ]
  ];
  const [question, answer] = types[level][i % 4];
  return { category: "Math puzzle", question: question.replace("+ -", "− "), answer: String(answer), numeric: true };
}

function sequence(level, i) {
  const start = pick([1,2,3,4,5]);
  const step = pick([2,3,4,5]);
  const rules = [
    [n => start + n * step, n => 30 + start - n * step, n => (n + start) * 2],
    [n => start * 2 ** n, n => (start + n) ** 2, n => start + n * (n + 1) / 2],
    [n => (start + 1) * 2 ** n - 1, n => (start + n) ** 2 + 1, n => start + n * (n + 1)]
  ];
  const term = rules[level][i % 3];
  const terms = [0,1,2,3,4].map(term);
  return { category: "Number sequence", question: "What comes next?", letters: terms.join(",  ") + ",  ?", answer: String(term(5)), numeric: true };
}

const shapeNames = ["circle", "square", "triangle", "diamond"];
function visualPuzzle(level, i) {
  const shapes = shuffled(shapeNames);
  const patterns = [
    ["01010", "001001", "012012", "011011", "00110011", "010101"],
    ["01201201", "00110011", "01210121", "01120112", "01230123", "00120012"]
  ];
  // High school players infer a transformation from two rows of six shapes.
  let question = "Which shape is missing?";
  let sequence;
  let missing;
  if (level === 2) {
    const row = [..."012301"].map(n => shapes[Number(n)]);
    const first = shuffled(row);
    const reverse = i % 2 === 0;
    const second = reverse ? [...first].reverse() : [...first.slice(2), ...first.slice(0, 2)];
    question = reverse ? "The bottom row mirrors the top. What’s missing?" :
      "Shift the top row two places left, wrapping around. What’s missing?";
    sequence = [...first, ...second];
    missing = pick([6,7,8,9,10,11]);
  } else {
    sequence = [...patterns[level][i]].map(n => shapes[Number(n)]);
    missing = sequence.length - (level === 0 ? 1 : 2);
  }
  const answer = sequence[missing];
  sequence[missing] = "?";
  return { category: "Visual puzzle", question, sequence, answer, choices: shuffled(shapes) };
}

// Draw once from each of the ten categories per set. Refill only when a bank runs out.
function makeDeck(level) {
  const banks = [vocabulary[level], blanks[level], Object.entries(scrambles[level]), logic[level],
    pairs[level], knowledge[level], riddles[level]].map(shuffled);
  const deck = [];
  for (let i = 0; i < 6; i++) {
    const [word, blank, scrambled, reasoning, pair, fact, riddle] = banks.map(bank => bank[i]);
    const set = [
      wordPuzzle(word), choice("Fill in the blank", blank), scramblePuzzle(scrambled),
      maths(level, i), choice("Logical reasoning", reasoning), visualPuzzle(level, i),
      matchPuzzle(level, pair), choice("General knowledge", fact), sequence(level, i), choice("Riddle", riddle)
    ];
    deck.push(...shuffled(set));
  }
  return deck;
}
