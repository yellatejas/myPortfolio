// A higher threshold makes a round harder, even for the strongest contestants.
// These are tuning values for the game, not measured population statistics.
const thresholds = [-.04, .11, .23, .34, .44, .5, .56, .62, .68, .74, .8, .87, .94, 1.04, 1.24];
const playerSeat = 44;
const jackpot = 1000000;

function shuffled(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function makeCast() {
  return Array.from({ length: 100 }, (_, i) => ({
    number: i + 1,
    human: i === playerSeat,
    skill: Math.random(),
    active: true
  }));
}

function botAnswer(bot, round, puzzle) {
  // If the contestant can't reason it out, they guess one of the four answers.
  const confidence = .985 / (1 + Math.exp(8 * (thresholds[round] - bot.skill)));
  if (Math.random() < confidence) return puzzle.answer;
  return puzzle.options[Math.floor(Math.random() * puzzle.options.length)];
}

function judgeRound(cast, round, puzzle, selection) {
  const eliminated = [];
  let remaining = 0;
  for (const contestant of cast) {
    if (!contestant.active) continue;
    const choice = contestant.human ? selection : botAnswer(contestant, round, puzzle);
    if (choice === puzzle.answer) {
      remaining++;
    } else {
      contestant.active = false;
      eliminated.push(contestant.number);
    }
  }
  return { eliminated, remaining };
}

function resultFor(round, correct, remaining) {
  const won = correct && round === thresholds.length - 1;
  return {
    won,
    rank: won ? 1 : remaining + 1,
    solved: round + Number(correct),
    prize: won ? jackpot / remaining : 0
  };
}
