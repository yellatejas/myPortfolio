// Run with "node tests/check.mjs" from the game folder. No packages are required.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

// Use a repeatable stream of random numbers for tests only.
let seed = 91;
const math = Object.create(Math);
math.random = () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

const scripts = ["questions.js", "simulation.js", "host.js"].map(file => readFileSync(new URL("../" + file, import.meta.url), "utf8"));
const api = runInNewContext(scripts.join("\n") +
  "\n({ stages, questionBank, thresholds, makeCast, botAnswer, judgeRound, resultFor, playerSeat, shuffled, questionScript, describeDiagram, chooseVoice })",
  { Math: math, window: {} });
const { stages, questionBank, thresholds, makeCast, botAnswer, judgeRound, resultFor, playerSeat, shuffled } = api;

const daniel = { name: "Daniel (English (United Kingdom))", lang: "en-GB", localService: true };
const usVoice = { name: "Alex", lang: "en-US", localService: true };
assert.equal(api.chooseVoice([usVoice, { name: "Martha", lang: "en-GB" }, daniel]), daniel);
assert.equal(api.chooseVoice([usVoice]), usVoice);
assert.equal(api.chooseVoice([]), undefined);
assert.equal(api.describeDiagram("● ▲ ?"), "circle, triangle, blank.");
assert.equal(api.describeDiagram("□▣/□□"), "A 2 by 2 grid. The marked cell is in row 1, column 2.");
assert.equal(api.describeDiagram("3 × ? = ? + 16"), "3 times blank equals blank plus 16.");
assert.equal(api.questionScript({ question: "Which shape comes next?", diagram: "◆ ★ ?" }, 2),
  "Round 2. Which shape comes next? diamond, star, blank.");

assert.equal(stages.join(), "90,80,70,60,50,45,40,35,30,25,20,15,10,5,1");
assert.equal(thresholds.length, stages.length);
assert.equal(questionBank.length, stages.length);
const prompts = new Set();
for (const [round, bank] of questionBank.entries()) {
  assert.equal(bank.length, 20);
  for (const item of bank) {
    assert.ok(item.question && item.answer && item.explanation);
    const spoken = api.questionScript(item, round + 1);
    assert.ok(spoken.startsWith("Round " + (round + 1) + ". "));
    assert.doesNotMatch(spoken, /[●◆▲■★↑↓←→↘↖□▣│×=_/]|undefined/);
    if (item.diagram) assert.ok(spoken.length > item.question.length + 10);
    assert.equal(item.options.length, 4);
    assert.ok(item.options.every(option => option.trim()));
    assert.equal(new Set(item.options).size, 4, item.question);
    assert.equal(shuffled(item.options).filter(a => a === item.answer).length, 1);
    assert.ok(!prompts.has(item.question), item.question);
    prompts.add(item.question);
  }
}

const totals = stages.map(() => 0);
const winners = new Set();
for (let game = 0; game < 1000; game++) {
  const cast = makeCast();
  assert.equal(cast.length, 100);
  assert.equal(new Set(cast.map(c => c.number)).size, 100);
  assert.equal(cast.filter(c => c.human).length, 1);
  assert.ok(cast[playerSeat].human);
  let previous = 100;
  stages.forEach((_, i) => {
    const question = questionBank[i][game % 20];
    const { remaining, eliminated } = judgeRound(cast, i, question, question.answer);
    assert.equal(previous - eliminated.length, remaining);
    assert.equal(remaining, cast.filter(c => c.active).length);
    assert.ok(cast[playerSeat].active);
    totals[i] += remaining;
    previous = remaining;
  });
  winners.add(previous);
  const result = resultFor(14, true, previous);
  assert.ok(result.won && result.rank === 1 && result.solved === 15);
  assert.ok(Math.abs(result.prize * previous - 1000000) < .01);
}
assert.ok(winners.has(1) && winners.size > 1);
assert.equal(resultFor(14, true, 4).prize, 250000);
assert.equal(resultFor(14, false, 0).prize, 0);
assert.equal(resultFor(13, true, 1).won, false);
assert.equal(resultFor(3, false, 49).rank, 50);
const sample = questionBank[8][0];
function accuracy(skill) {
  let correct = 0;
  for (let i = 0; i < 1000; i++) if (botAnswer({skill}, 8, sample) === sample.answer) correct++;
  return correct;
}
assert.ok(accuracy(.95) > accuracy(.1));
for (const guess of [null, sample.options[1]]) {
  const cast = makeCast();
  judgeRound(cast, 8, sample, guess);
  assert.equal(cast[playerSeat].active, false);
}
console.log(prompts.size, "distinct puzzles verified. Simulation checks passed.");
console.log("Average field after each round with a perfect player", totals.map(n => Math.round(n / 100) / 10));
