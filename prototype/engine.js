import { Chess, SQUARES } from './vendor/chess.js';

// The search runs in a worker. Only this module relies on the 0x88 internal
// board of the pinned chess.js 1.4.0 to avoid SAN generation on every branch.
const score = { p: 100, n: 315, b: 330, r: 500, q: 910, k: 20000 };
const name = (i) => SQUARES[(i >> 4) * 8 + (i & 7)];
const order = (m) =>
  (m.captured ? 10 * score[m.captured] - score[m.piece] / 10 : 0) +
  (m.promotion ? score[m.promotion] : 0) +
  (m.flags & 96 ? 40 : 0);
const sorted = (moves) => moves.sort((a, b) => order(b) - order(a));

function evaluate(game) {
  let value = 0;
  const board = game._board;
  for (let i = 0; i < 120; i++) {
    if (i & 8) {
      i += 7;
      continue;
    }
    const p = board[i];
    if (!p) continue;
    const x = i & 7,
      y = i >> 4;
    const center = 7 - Math.abs(3.5 - x) - Math.abs(3.5 - y);
    const advance = p.color === 'w' ? 7 - y : y;
    let bonus = center * 2;
    if (p.type === 'p') bonus = 3 * center + advance ** 2 * 1.3;
    if (p.type === 'n' || p.type === 'b') bonus = 6 * center + (advance ? 8 : -8);
    if (p.type === 'k') bonus = advance ? -9 * center : x === 6 || x === 2 ? 40 : 0;
    value += (p.color === game.turn() ? 1 : -1) * (score[p.type] + bonus);
  }
  return value;
}

export function choose(fen, level, budget = [90, 350, 850][level]) {
  const game = new Chess(fen);
  const end = performance.now() + budget;
  const timeout = Symbol();
  let nodes = 0;
  function search(depth, alpha, beta, ply) {
    if ((++nodes & 63) === 0 && performance.now() > end) throw timeout;
    const check = game.inCheck();
    let moves = game._moves();
    if (!moves.length) return check ? -100000 + ply : 0;
    if (game._halfMoves >= 100 || game.isInsufficientMaterial()) return 0;
    if (depth <= 0) {
      const quiet = evaluate(game);
      if (level === 0 || depth <= -level) return quiet;
      if (!check) {
        if (quiet >= beta) return quiet;
        alpha = Math.max(alpha, quiet);
        moves = moves.filter((m) => m.captured || m.promotion);
      }
    }
    for (const move of sorted(moves)) {
      game._makeMove(move);
      const n = -search(depth - 1, -beta, -alpha, ply + 1);
      game._undoMove();
      if (n >= beta) return n;
      alpha = Math.max(alpha, n);
    }
    return alpha;
  }
  let best = sorted(game._moves());
  if (!best.length) return null;
  for (let d = 1; d <= [1, 3, 6][level]; d++) {
    const round = [];
    let alpha = -Infinity;
    try {
      for (const m of best) {
        game._makeMove(m);
        const n = -search(d - 1, -Infinity, -alpha, 1);
        game._undoMove();
        const value = n + Math.random() * [85, 10, 2][level];
        if (level === 2) alpha = Math.max(alpha, n - 3);
        round.push({ m, value });
      }
    } catch (e) {
      if (e !== timeout) throw e;
      break;
    }
    round.sort((a, b) => b.value - a.value);
    best = round.map((x) => x.m);
    if (round[0].value > 90000) break;
  }
  const m = best[0];
  return { from: name(m.from), to: name(m.to), promotion: m.promotion };
}
if (typeof self !== 'undefined' && typeof document === 'undefined') {
  self.onmessage = ({ data }) => self.postMessage(choose(data.fen, data.level));
}
