const Summit = (() => {
  function spawn(board, random = Math.random) {
    const free = board.flatMap((v, i) => v ? [] : [i]);
    if (!free.length) return null;
    const index = free[Math.floor(random() * free.length)];
    board[index] = random() < .9 ? 2 : 4;
    return index;
  }

  // Read from the moving edge. Consuming a matching pair together stops
  // a newly merged tile from joining a second time in the same slide.
  function slide(state, direction) {
    const board = Array(16).fill(0);
    const paths = [], merges = [];
    let score = state.score;
    for (let line = 0; line < 4; line++) {
      const indices = [0, 1, 2, 3].map(j =>
        direction === 'left' || direction === 'right' ? line * 4 + j : j * 4 + line);
      if (direction === 'right' || direction === 'down') indices.reverse();
      const occupied = indices.filter(i => state.board[i]);
      let next = 0;
      for (let k = 0; k < occupied.length; k++) {
        const from = occupied[k], to = indices[next++];
        board[to] = state.board[from];
        paths.push({from, to});
        if (board[to] === state.board[occupied[k + 1]]) {
          paths.push({from: occupied[++k], to});
          board[to] *= 2;
          score += board[to];
          merges.push(to);
        }
      }
    }
    if (paths.every(p => p.from === p.to)) return null;
    return {state: {...state, board, score}, paths, merges};
  }

  function stuck(board) {
    return board.every((v, i) => v && v !== board[i + 4] &&
      (i % 4 === 3 || v !== board[i + 1]));
  }
  return {spawn, slide, stuck};
})();
if (typeof module !== 'undefined') module.exports = Summit;
