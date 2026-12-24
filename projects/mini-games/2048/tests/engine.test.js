const test = require("node:test");
const assert = require("node:assert/strict");
const {spawn, slide, stuck} = require("../engine");
const row = values => ({score: 0, board: values.concat(Array(12).fill(0))});

test("a blocked move leaves the board alone", () => {
  const state = row([2,4,0,0]);
  assert.equal(slide(state, "left"), null);
  assert.deepEqual(state, row([2,4,0,0]));
});

test("merge each tile once and score both pairs", () => {
  const {state, paths} = slide(row([2,2,2,2]), "right");
  assert.deepEqual(state.board.slice(0,4), [0,0,4,4]);
  assert.equal(state.score, 8);
  assert.equal(paths.length, 4);
  assert.deepEqual(slide(row([2,0,2,4]), "left").state.board.slice(0,4), [4,4,0,0]);
});

test("vertical movement works in both directions", () => {
  const state = slide(row([2,4,0,0]), "down").state;
  assert.deepEqual(state.board.slice(12), [2,4,0,0]);
  assert.deepEqual(slide(state, "up").state.board, row([2,4,0,0]).board);
});

test("only an identical horizontal or vertical neighbor can unblock a full board", () => {
  const board = [2,4,2,4, 4,2,4,2, 2,4,2,4, 4,2,4,2];
  assert.ok(stuck(board));
  assert.equal(spawn(board), null);
  board[0] = 4;
  assert.ok(!stuck(board));
});
