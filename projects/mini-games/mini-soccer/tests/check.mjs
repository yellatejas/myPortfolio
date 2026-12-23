// Run with node tests/check.mjs. There are no npm dependencies.
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import assert from "node:assert/strict";

// Give the tests repeatable shots and AI decisions without changing the game.
let seed = 9367;
const math = Object.create(Math);
math.random = () => ((seed = seed * 16807 % 2147483647) / 2147483647);
const script = readFileSync(new URL("../football.js", import.meta.url), "utf8");
const { Match, nations, kitsFor, STEP, unit, GOAL } = runInNewContext(
  script + "\n({ Match, nations, kitsFor, STEP, unit, GOAL })", { Math: math }
);
const still = { x: 0, y: 0 };
function play(game, seconds, p1 = still, p2 = still) {
  for (let i = 0; i < Math.round(seconds / STEP); i++) game.tick(STEP, [p1, p2]);
}
function atKickoff(options) {
  const game = new Match(options);
  assert.equal(game.phase, "kickoff");
  game.advanceBreak();
  return game;
}

assert.equal(new Set(nations.map(n => n.code)).size, 8);
for (const a of nations) {
  assert.equal(a.ratings.length, 4);
  for (const b of nations) {
    if (a === b) continue;
    assert.notEqual(kitsFor(a, b)[0].shirt, kitsFor(a, b)[1].shirt);
  }
}
const match = atKickoff({ mode: "versus" });
assert.equal(match.players.length, 10);
assert.equal(match.players.filter(p => !p.role).length, 2);
assert.equal(match.remaining, 120);
play(match, .04, {x: 1, y: 0}, {x: 0, y: -1, sprint: true});
assert(match.control[0].vx > 0 && match.control[0].vx < 100);
assert(match.control[1].vy < 0 && match.control[1].stamina < 1);
assert.equal(match.control[0].stamina, 1);
const first = match.control[1];
match.action(1, "switch");
assert.notEqual(match.control[1], first);
assert.equal(match.ball.owner, match.control[0]);

// A size counts outfield players only. Each side also has an automatic keeper.
for (const mode of ["single", "versus"]) {
  for (const outfield of [1, 2, 3, 4]) {
    const g = atKickoff({ mode, outfield });
    for (const side of [0, 1]) {
      const squad = g.squads[side];
      assert.equal(squad.filter(p => p.role).length, outfield);
      assert.equal(squad.filter(p => !p.role).length, 1);
      assert.equal(g.controlled(squad[0]), false);
      assert.equal(g.control[side].role, 4);
      const start = g.control[side];
      g.action(side, "switch");
      assert.equal(start !== g.control[side], outfield > 1 && g.human[side]);
    }
    assert.equal(g.remaining, 120);
    g.remaining = 60 + STEP;
    g.tick(STEP);
    assert.equal(g.phase, "half");
    assert.equal(g.remaining, 60);
    g.advanceBreak();
    assert.equal(g.ball.owner, g.control[1]);
    assert.equal(g.control[1].role, 4);
    assert.equal(g.dir(1), 1);
  }
}
for (const side of [0, 1]) {
  const duel = atKickoff({ mode: "versus", outfield: 1 });
  duel.kickoff(side);
  duel.advanceBreak();
  const striker = duel.control[side];
  duel.action(side, "pass");
  assert.equal(duel.ball.receiver, duel.squads[side][0]);
  assert.equal(duel.control[side], striker);
  play(duel, 4);
  assert.equal(duel.passes[side], 2);
  assert.equal(duel.ball.owner, striker);
}

// Check reception even when a player is still holding the original pass direction.
for (const direction of [-1, 1]) {
  const game = atKickoff({ difficulty: 2 });
  const aim = {x: 0, y: direction};
  game.action(0, "pass", aim);
  const target = game.control[0];
  assert.equal(target.role, direction < 0 ? 2 : 3);
  assert.equal(game.ball.owner, null);
  const startSpeed = Math.hypot(game.ball.vx, game.ball.vy);
  play(game, .09, aim);
  assert(Math.hypot(game.ball.vx, game.ball.vy) < startSpeed);
  play(game, .52, aim);
  assert.equal(game.ball.owner, target);
  assert.equal(game.passes[0], 1);
}

// A straight, low shot is caught. A drive aimed into an empty goal scores.
const keeper = atKickoff();
for (const p of keeper.players) if (p.role && p !== keeper.control[0]) p.hidden = true;
keeper.kick(keeper.control[0], 1000, 300, 430, "shot");
play(keeper, 1.48);
assert.equal(keeper.ball.owner, keeper.squads[1][0]);
for (const p of keeper.players) p.hidden = false;
play(keeper, 1);
assert.equal(keeper.passes[1], 1);
const posts = atKickoff();
Object.assign(posts.ball, { owner: null, x: 985, y: 300 + GOAL, vx: 565, vy: 0 });
play(posts, .03);
assert(posts.ball.vx < 0);
assert.equal(posts.score[0], 0);
const goal = atKickoff();
Object.assign(goal.ball, { owner: null, x: 991, y: 300, vx: 700, vy: 0 });
play(goal, .05);
assert.equal(goal.phase, "goal");
assert.equal(goal.score[0], 1);
const frozen = goal.remaining;
play(goal, 2.6);
assert.equal(goal.phase, "kickoff");
assert.equal(goal.ball.owner.side, 1);
assert.equal(goal.remaining, frozen);
goal.advanceBreak();
Object.assign(goal.ball, { owner: null, x: 205, y: -7, vx: 0, vy: -210 });
goal.tick(STEP);
assert.equal(goal.reason, "Kick-in");
assert.equal(goal.restartSide, 0);

// Play each exercise using the same movement and button events as a human.
function lesson(index) { return new Match({mode:"tutorial",drill:index,outfield:1}); }
function clear(game) {
  assert.equal(game.phase, "success", "Exercise " + game.drill);
  play(game, 1.15);
  assert.equal(game.phase, "done");
}
for (const i of [0, 1]) {
  const training = lesson(i);
  for (let count = 0; count < 1200 && training.phase === "play"; count++) {
    const p = training.control[0], t = training.targets[training.targetIndex];
    training.tick(STEP, [unit(t.x - p.x, t.y - p.y)]);
    if (i) assert.equal(training.ball.owner, p);
  }
  clear(training);
}
const passing = lesson(2);
passing.action(0, "pass");
play(passing, 1);
clear(passing);
const shooting = lesson(3);
shooting.action(0, "shoot");
play(shooting, .15);
shooting.action(0, "release");
play(shooting, .86);
assert.equal(shooting.phase, "retry");
play(shooting, 1.5);
shooting.action(0, "shoot");
play(shooting, .6);
assert(shooting.control[0].power > .6);
shooting.action(0, "release");
play(shooting, .5);
clear(shooting);
const sprint = lesson(4);
play(sprint, 2.34, { x: 1, y: 0, sprint: true });
assert(sprint.resting && sprint.control[0].stamina < .55);
play(sprint, 1);
clear(sprint);
const tackle = lesson(5);
play(tackle, .86, { x: 1, y: 0 });
tackle.action(0, "tackle");
play(tackle, .2);
assert.equal(tackle.ball.owner.side, 0);
clear(tackle);
const change = lesson(6);
change.action(0, "switch");
clear(change);
const practice = lesson(7);
assert.equal(practice.remaining, 30);
assert.equal(practice.ai[1].name, "Easy");
play(practice, 65);
assert.equal(practice.phase, "full");
assert(Math.abs(practice.time - 30) < .0001);

// Force a tied Cup match, then score a real goal across the correct line.
const cup = atKickoff({ mode:"cup", outfield: 1 });
assert.equal(cup.outfield, 3);
assert.equal(cup.players.length, 8);
assert.equal(cup.remaining, 120);
cup.half = 2;
cup.remaining = STEP;
cup.tick(STEP);
assert.equal(cup.phase, "golden");
play(cup, 4);
assert.equal(cup.half, 3);
Object.assign(cup.ball, { owner: null, x: 994, y: 300, vx: 500, vy: 0 });
play(cup, 3);
assert.equal(cup.phase, "full");
assert.equal(cup.score[0], 1);

// Full matches use the actual clock, collisions, AI and halftime logic.
for (let i = 0; i < 12; i++) {
  const g = new Match({difficulty: i % 3, outfield: 1 + i % 4, teams: [i % 8, (i + 1) % 8]});
  g.human[0] = false;
  const phases = new Set();
  for (let j = 0; j < 360 / STEP && g.phase !== "full"; j++) {
    g.tick(STEP);
    phases.add(g.phase);
    if (j % 50 === 0) {
      assert(Number.isFinite(g.ball.x + g.ball.y));
      assert(g.players.every(p => p.x >= 16 && p.x <= 984 && p.y >= 16 && p.y <= 584));
      assert(g.players.every(p => p.stamina >= 0 && p.stamina <= 1));
    }
  }
  assert(phases.has("half") && phases.has("full"));
  assert.equal(g.dir(0), -1);
  assert.equal(g.remaining, 0);
  assert(Math.abs(g.time - 120) < .0001);
  if (g.outfield > 1) assert(g.passes[0] + g.passes[1] > 0);
  assert(g.shots[0] + g.shots[1] > 0);
}
console.log("Passed all 8 lessons, all team sizes, ball and goalkeeper checks, golden goal and 12 full matches.");
