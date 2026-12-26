const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const {runInNewContext} = require("node:vm");
const Summit = require("../engine.js");
const Climb = runInNewContext(fs.readFileSync(path.join(__dirname, "../puzzle.js"), "utf8") + "\nClimb", {Summit});
const directions = ["up", "down", "left", "right"];
const sum = board => board.reduce((a,b) => a+b, 0);
const start = mode => Climb.start(103,mode);
const row = values => values.concat(Array(16 - values.length).fill(0));
const blocked = [2,4,2,4, 4,2,4,2, 2,4,2,4, 4,2,4,2];

test("Saved modes and fuses round-trip without retaining unrelated data", () => {
  for (const mode of Climb.MODES) {
    const original = start(mode);
    const copy = JSON.parse(JSON.stringify(original));
    copy.extra = {old: true};
    if (mode === "bombs") copy.bombs[0].extra = "unused";
    assert.deepEqual(JSON.parse(JSON.stringify(Climb.restore(copy, mode))), JSON.parse(JSON.stringify(original)));
    assert.equal(Climb.restore({...copy, board: null}, mode), null);
  }
  assert.equal(Climb.restore(start("dragon"), "classic"), null);
});

test("Classic starts with two tiles, adds one on a valid slide, and remembers 2048", () => {
  const game = start("classic");
  assert.equal(game.board.filter(Boolean).length, 2);
  assert.ok(game.board.every(n => [0,2,4].includes(n)));
  game.board = row([1024,1024]);
  const {next,added} = Climb.slide(game,"left");
  assert.equal(next.reached,true);
  assert.equal(next.score,2048);
  assert.equal(next.board[0],2048);
  assert.ok([2,4].includes(next.board[added]));
  assert.equal(Climb.slide(next,"right").next.reached,true);
});

test("blocked swipes never advance a fire attack, bomb spawn or random seed", () => {
  for (const mode of ["classic","dragon","bombs"]) {
    const game = {...start(mode),board:blocked};
    const before = JSON.stringify(game);
    assert.equal(Climb.status(game),"blocked");
    assert.equal(Climb.slide(game,"left"),null);
    assert.equal(JSON.stringify(game),before);
  }
});

test("dragon damage is the sum of merges, with a warning before the attack", () => {
  const first = Climb.slide(start("dragon"),"left");
  assert.equal(first.next.score,224);
  assert.equal(first.next.countdown,2);
  assert.equal(first.attack,null);
  assert.ok([16,32].includes(first.next.board[first.added]));
});

test("fire checks the old edge before spawning and costs at most one heart", () => {
  const game = {...start("dragon"),countdown:1};
  const dodge = Climb.slide(game,"left");
  assert.equal(dodge.attack.hit,false);
  assert.equal(dodge.next.hearts,3);
  assert.notEqual(dodge.next.edge,game.edge);
  const hit = Climb.slide(game,"right");
  assert.equal(hit.attack.hit,true);
  assert.equal(hit.next.hearts,2);
  assert.equal(hit.next.countdown,3);
  const lethal = Climb.slide({...game,hearts:1,score:900},"right");
  assert.equal(lethal.next.countdown,2);
  assert.equal(Climb.status(lethal.next),"burned");
});

test("defeating the dragon wins before it can take the final heart", () => {
  const game = {...start("dragon"),score:2000,hearts:1,countdown:1};
  const win = Climb.slide(game,"right");
  assert.equal(Climb.status(win.next),"victory");
  assert.equal(win.attack,null);
  assert.equal(win.added,null);
  assert.equal(win.next.hearts,1);
});

test("a drop chains through three levels with no random board spawns", () => {
  const game = start("drop");
  assert.equal(Climb.slide(game,"left"),null);
  const {next,steps} = Climb.drop(game,0);
  assert.equal(steps.length,4);
  assert.equal(next.board[12],32);
  assert.equal(next.score,8+16+32);
  assert.equal(next.moves,1);
  assert.equal(sum(next.board),sum(game.board)+4);
  assert.equal(next.hand[1],8);
  assert.notEqual(next.hand[0],next.hand[1]);
});

test("a sideways match lets the stack above it fall and merge again", () => {
  const game = {...start("drop"),board:[...Array(9).fill(0),4,0,0, 0,2,0,0],hand:[2,8]};
  const {next,steps} = Climb.drop(game,0);
  assert.equal(next.board[12],8);
  assert.equal(next.board.filter(Boolean).length,1);
  assert.equal(steps[2].slides[0].from,9);
  assert.equal(steps[2].slides[0].to,13);
  assert.equal(next.score,12);
});

test("full and out-of-range columns reject drops, and a full grid ends the game", () => {
  const game = {...start("drop"),board:blocked};
  for (const c of [-1,4,1.5,2]) assert.equal(Climb.drop(game,c),null);
  assert.equal(Climb.status(game),"blocked");
  const almost = {...game,board:blocked.slice(),hand:[2,4]};
  almost.board[0] = 0;
  assert.equal(Climb.status(Climb.drop(almost,0).next),"blocked");
});

test("a bomb follows its tile and only starts counting after play begins", () => {
  const game = start("bombs");
  assert.equal(Climb.elapse(game,90000),game);
  const {next} = Climb.slide(game,"up");
  assert.equal(next.bombs[0].index,0);
  const live = Climb.elapse(next,14999);
  assert.equal(live.bombs[0].left,1);
  assert.equal(next.bombs[0].left,15000);
  const expired = Climb.elapse(live,2);
  assert.equal(expired.bombs[0].left,0);
  assert.equal(Climb.status(expired),"exploded");
  assert.equal(Climb.slide(expired,"right"),null);
});

test("two bombs can defuse each other, spawning one new fuse at a faster difficulty", () => {
  const game = start("bombs");
  game.bombs.push({...game.bombs[0],index:6});
  const {next,added} = Climb.slide(game,"left");
  assert.equal(next.defused,2);
  assert.equal(next.bombs.length,1);
  assert.equal(next.bombs[0].index,added);
  assert.equal(next.bombs[0].left,14000);
});

test("every fourth valid slide adds a bomb up to a cap of three", () => {
  const game = {...start("bombs"),moves:3,defused:40};
  const {next} = Climb.slide(game,"up");
  assert.equal(next.bombs.length,2);
  assert.equal(next.bombs[1].left,7000);
  game.bombs.push({...game.bombs[0],index:3},{...game.bombs[0],index:6});
  assert.equal(Climb.slide(game,"up").next.bombs.length,3);
});

test("saved positions reject invalid timers, holes, missing hearts and invalid numbers", () => {
  const badBomb = start("bombs");
  badBomb.bombs[0].index = 0;
  const gap = start("drop");
  gap.board[12] = 0;
  for (const game of [null,{},badBomb,gap,{...start("dragon"),hearts:4},
    {...start("classic"),board:row([3])},{...start("drop"),hand:[4,0]}]) assert.equal(Climb.valid(game),false);
});

test("replays are deterministic, saveable, and conserve tile values in all four modes", () => {
  for (const mode of Climb.MODES) {
    for (let i=1; i<=24; i++) {
      let game = Climb.start(i*68001,mode);
      for (let j=0; j<300; j++) {
        assert.ok(Climb.valid(game));
        if (Climb.status(game) !== "playing") break;
        const before = JSON.stringify(game);
        const play = s => mode === "drop" ? Climb.drop(s,s.board.indexOf(0)%4) :
          Climb.slide(s,directions[s.seed >>> 30]) || directions.map(d=>Climb.slide(s,d)).find(Boolean);
        const turn = play(game);
        assert.equal(JSON.stringify(game),before);
        assert.ok(turn);
        if (j%13===0) assert.equal(JSON.stringify(play(JSON.parse(before))),JSON.stringify(turn));
        const {next,added,steps} = turn;
        assert.equal(next.moves,game.moves+1);
        const extra = mode==="drop" ? game.hand[0] : added===null ? 0 : next.board[added];
        assert.equal(sum(next.board),sum(game.board)+extra);
        const gain = sum(steps.map(step=>sum(step.merges.map(k=>step.board[k]))));
        assert.equal(next.score,game.score+gain);
        game = next;
      }
    }
  }
});
