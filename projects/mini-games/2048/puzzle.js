// One turn produces a saved position and a list of animation steps.
const Climb = (() => {
  const SIZE = 4;
  const GOAL = 2048;
  const MODES = ["classic", "dragon", "drop", "bombs"];
  const EDGES = [[0,1,2,3], [3,7,11,15], [12,13,14,15], [0,4,8,12]];
  const EDGE_NAMES = ["top row", "right column", "bottom row", "left column"];

  // Saving the seed makes replaying an undone move give the same tile.
  function random(state) {
    state.seed = (Math.imul(state.seed, 1664525) + 1013904223) >>> 0;
    return state.seed / 4294967296;
  }

  function start(seed = Math.floor(Math.random() * 4294967296), mode = "classic") {
    const state = {mode, board: Array(16).fill(0), seed, score: 0, moves: 0, reached: false};
    if (mode === "dragon") {
      state.board = [64,0,64,0, 32,32,0,16, 16,0,16,0, 128,0,0,0];
      state.hearts = 3;
      state.edge = 1;
      state.countdown = 3;
    } else if (mode === "drop") {
      state.board = [0,0,0,0, 4,0,0,0, 8,0,4,0, 16,2,8,16];
      state.hand = [4,8];
    } else if (mode === "bombs") {
      state.board = [0,0,0,4, 2,0,2,0, 0,8,0,0, 4,0,0,2];
      state.defused = 0;
      state.bombs = [bomb(4, 0)];
    } else {
      Summit.spawn(state.board, () => random(state));
      Summit.spawn(state.board, () => random(state));
    }
    return state;
  }

  function dragonTurn(next) {
    next.reached = next.score >= GOAL;
    // A final hit wins before retaliation. Newly spawned tiles cannot cost a heart.
    if (next.reached || --next.countdown > 0) return null;
    const cells = EDGES[next.edge];
    const hit = cells.some(i => next.board[i]);
    if (hit) next.hearts--;
    next.edge = (next.edge + 1 + Math.floor(random(next) * 3)) % 4;
    next.countdown = next.score >= GOAL / 2 ? 2 : 3;
    return {cells, hit};
  }

  function bomb(index, defused) {
    const total = Math.max(7, 15 - Math.floor(defused / 2)) * 1000;
    return {index, total, left: total};
  }

  function elapse(state, ms) {
    if (state.mode !== "bombs" || !state.moves || ms <= 0 || !state.bombs.length) return state;
    return {...state, bombs: state.bombs.map(b => ({...b, left: Math.max(0, b.left - ms)}))};
  }

  function moveBombs(next, paths, merges) {
    // Track the stone, not the square. A pair of bombs defuses both.
    next.bombs = next.bombs.flatMap(b => {
      const {to} = paths.find(p => p.from === b.index);
      if (merges.includes(to)) {
        next.defused++;
        return [];
      }
      return [{...b, index: to}];
    });
  }

  function slide(state, direction) {
    if (state.mode === "drop" || status(state) !== "playing") return null;
    const result = Summit.slide(state, direction);
    if (!result) return null;
    const {state: next, paths, merges} = result;
    next.moves++;
    if (merges.some(i => next.board[i] >= GOAL)) next.reached = true;
    const attack = state.mode === "dragon" ? dragonTurn(next) : null;
    if (state.mode === "bombs") moveBombs(next, paths, merges);

    const slides = paths.filter(path => path.from !== path.to);
    const steps = [{board: next.board.slice(), slides, merges}];
    let added = null;
    if (state.mode !== "dragon" || (!next.reached && next.hearts)) {
      added = Summit.spawn(next.board, () => random(next));
      if (state.mode === "dragon") {
        // Larger stones keep the boss fight short.
        next.board[added] = random(next) < .55 ? 16 : 32;
      }
      if (state.mode === "bombs" && (!next.bombs.length || next.moves % 4 === 0) && next.bombs.length < 3) {
        // Prefer a value that already has a partner on the board.
        const others = next.board.filter((_, i) => i !== added);
        if (!others.includes(next.board[added]) && others.includes(2)) next.board[added] = 2;
        else if (!others.includes(next.board[added]) && others.includes(4)) next.board[added] = 4;
        next.bombs.push(bomb(added, next.defused));
      }
    }
    return {next, steps, added, attack};
  }

  function landing(board, col) {
    if (!Number.isInteger(col) || col < 0 || col >= SIZE) return -1;
    for (let i = col + 12; i >= 0; i -= SIZE) if (!board[i]) return i;
    return -1;
  }

  // Find one pair at a time, giving lower matches and vertical stacks priority.
  function match(board) {
    for (let row = 12; row >= 0; row -= SIZE) {
      for (let i = row; i < row + SIZE; i++) {
        if (board[i] && board[i] === board[i - SIZE]) return [i - SIZE, i];
      }
      for (let i = row; i < row + SIZE - 1; i++) {
        if (board[i] && board[i] === board[i + 1]) return [i + 1, i];
      }
    }
    return null;
  }

  function drop(state, col) {
    if (state.mode !== "drop") return null;
    const target = landing(state.board, col);
    if (target < 0) return null;
    const next = {...state, board: state.board.slice(), moves: state.moves + 1};
    const board = next.board;
    board[target] = state.hand[0];
    const steps = [{board: board.slice(), slides: [], merges: [], fall: target}];
    let pair;
    while ((pair = match(board))) {
      const [from, to] = pair;
      board[to] *= 2;
      next.score += board[to];
      if (board[to] >= GOAL) next.reached = true;
      board[from] = 0;
      steps.push({board: board.slice(), slides: [{from, to}], merges: [to]});
      // Only the column that lost a tile can have a gap.
      const slides = [];
      for (let i = from - SIZE; i >= 0 && board[i]; i -= SIZE) {
        board[i + SIZE] = board[i];
        board[i] = 0;
        slides.push({from: i, to: i + SIZE});
      }
      if (slides.length) steps.push({board: board.slice(), slides, merges: []});
    }
    // As the stack grows, introduce bigger pieces so a game stays short.
    const level = Math.min(7, Math.max(3, Math.log2(Math.max(...board)) - 3));
    const pool = [2 ** level, 2 ** (level - 1), 2 ** (level - 2)].filter(n => n !== state.hand[1]);
    next.hand = [pool[Math.floor(random(next) * pool.length)], state.hand[1]];
    return {next, steps};
  }

  function status(state) {
    if (state.mode === "dragon") {
      if (state.reached) return "victory";
      if (!state.hearts) return "burned";
    }
    if (state.mode === "bombs" && state.bombs.some(b => b.left <= 0)) return "exploded";
    if (state.mode === "drop") return state.board.includes(0) ? "playing" : "blocked";
    return Summit.stuck(state.board) ? "blocked" : "playing";
  }

  const count = n => Number.isSafeInteger(n) && n >= 0;
  const tile = n => count(n) && n >= 2 && Number.isInteger(Math.log2(n));
  function valid(state) {
    if (!MODES.includes(state?.mode) || !Array.isArray(state.board) || state.board.length !== 16 ||
        !state.board.some(Boolean) || !state.board.every(n => n === 0 || tile(n)) ||
        ![state.seed, state.moves, state.score].every(count) || state.seed >= 4294967296 ||
        typeof state.reached !== "boolean") return false;
    if (state.mode === "dragon") return count(state.hearts) && state.hearts <= 3 &&
      count(state.edge) && state.edge < 4 && [1,2,3].includes(state.countdown);
    if (state.mode === "drop") return Array.isArray(state.hand) && state.hand.length === 2 &&
      state.hand.every(tile) && state.board.every((n,i) => !n || i >= 12 || state.board[i+4]) && !match(state.board);
    if (state.mode === "bombs") return count(state.defused) && Array.isArray(state.bombs) &&
      state.bombs.length <= 3 && state.bombs.every(b => count(b?.index) && !!state.board[b.index] &&
        Number.isFinite(b.left) && b.left >= 0 && b.left <= b.total && count(b.total) && b.total > 0) &&
      new Set(state.bombs.map(b => b.index)).size === state.bombs.length;
    return true;
  }

  // Only carry fields used by the current mode into later saves and undo states.
  function restore(entry, mode) {
    if (entry?.mode !== mode || !valid(entry)) return null;
    const {board, seed, score, moves, reached} = entry;
    const state = {mode, board, seed, score, moves, reached};
    if (mode === "dragon") {
      const {hearts, edge, countdown} = entry;
      return {...state, hearts, edge, countdown};
    }
    if (mode === "drop") return {...state, hand: entry.hand};
    if (mode === "bombs") {
      const bombs = entry.bombs.map(({index, total, left}) => ({index, total, left}));
      return {...state, bombs, defused: entry.defused};
    }
    return state;
  }

  return { SIZE, GOAL, MODES, EDGES, EDGE_NAMES, start, slide, landing, drop, elapse, status, valid, restore };
})();
