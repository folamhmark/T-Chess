import test from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from '../vendor/chess.js';
import { lessons, position, dailySet, scenarios, prepareScenario } from '../content.js';
import { choose } from '../engine.js';
import { dayId, localDate, streak, credit, completeTask, daysLabel } from '../progress.js';

test('Each of the 20 lesson exercises and 20 daily positions has a legal solution', () => {
  const pool = new Set();
  for (let id = 0; id < 20; id++) {
    const tasks = dailySet(id);
    assert.equal(new Set(tasks).size, 5);
    assert.notDeepEqual(tasks, dailySet(id + 1));
    tasks.forEach((t) => pool.add(t));
  }
  assert.equal(pool.size, 20);
  for (const l of lessons) assert.equal(l.tasks.length, 5);
  for (const [pieces, answer, prompt] of [...pool, ...lessons.flatMap((l) => l.tasks)]) {
    const fen = position(pieces);
    const game = new Chess(fen);
    assert.equal(new Chess(fen.replace(' w ', ' b ')).inCheck(), false, pieces);
    assert(!game.isGameOver());
    const m = game.move(answer);
    assert.equal(m.lan, answer);
    if (prompt.includes('мат')) assert(game.isCheckmate(), pieces);
    if (prompt.includes('забери') || prompt.includes('Забери')) assert(m.captured);
  }
});

test('Board demos are legal moves leading to the announced state', () => {
  const states = {
    move: (m, g) => g.get('e4').type === 'p',
    capture: (m) => m.isCapture(),
    castle: (m) => m.isKingsideCastle(),
    passant: (m) => m.isEnPassant(),
    promotion: (m) => m.isPromotion(),
    check: (m, g) => g.inCheck() && !g.isCheckmate(),
    mate: (m, g) => g.isCheckmate(),
    stalemate: (m, g) => g.isStalemate(),
  };
  for (const id of Object.keys(scenarios)) {
    const { chess, action } = prepareScenario(id);
    const fen = chess.fen();
    const m = chess.move(action);
    assert(states[id](m, chess), id);
    chess.undo();
    assert.equal(chess.fen(), fen);
  }
});

test('Each computer level can play both colours, and finds mate in one', () => {
  for (let level = 0; level < 3; level++) {
    const game = new Chess();
    for (let i = 0; i < 4; i++) assert(game.move(choose(game.fen(), level, 55)));
    const { chess } = prepareScenario('mate');
    chess.move(choose(chess.fen(), level, 200));
    assert(chess.isCheckmate());
  }
});

test('The streak counts civil days, not activities, across year and DST boundaries', () => {
  const d = dayId(new Date(2026, 11, 31, 23, 59));
  assert.equal(dayId(new Date(2027, 0, 1)), d + 1);
  assert.equal(localDate(d).getDate(), 31);
  assert.equal(dayId(new Date(2027, 2, 15)) - dayId(new Date(2027, 2, 14)), 1);
  const data = { days: {}, best: 0, lessons: {}, daily: {} };
  for (let count = 1; count < 5; count++) {
    completeTask(data, null, d, count, d);
    completeTask(data, 0, d, count, d);
    assert.equal(streak(data.days, d), 0);
  }
  completeTask(data, null, d, 5, d);
  completeTask(data, 0, d, 5, d);
  credit(data, 'Партия', d);
  credit(data, 'Партия', d);
  assert.equal(data.days[d].length, 3);
  assert.equal(streak(data.days, d), 1);
  assert.equal(streak(data.days, d + 1), 1);
  credit(data, 'Партия', d + 1);
  assert.equal(streak(data.days, d + 1), 2);
  assert.equal(streak(data.days, d + 3), 0);
  credit(data, 'Партия', d + 3);
  assert.equal(streak(data.days, d + 3), 1);
  assert.equal(data.best, 2);
  assert.deepEqual([1, 2, 5, 11, 14, 21, 24].map(daysLabel), [
    'день',
    'дня',
    'дней',
    'дней',
    'дней',
    'день',
    'дня',
  ]);
});
