import test from 'node:test';
import assert from 'node:assert/strict';
import { dayId, credit, read, streak } from '../progress.js';
import { special, monthly, collection, recordTitles, monthName } from '../titles.js';
import { prepareScenario } from '../content.js';
import { Chess } from '../vendor/chess.js';

const last = dayId(new Date(2026, 11, 31));
const first = last + 1;
function play(data, day, overrides = {}) {
  credit(data, 'Партия', day);
  recordTitles(data, { minutes: 15, outcome: 'draw', moves: [], side: 'w', ...overrides }, day);
}
function get(data, id, day = last) {
  return collection(data, day).find((t) => t.id === id);
}

test('Unique goals and calendar months. Finishing the same lesson or stack twice has no extra effect', () => {
  const data = read();
  assert.equal(monthly.length, 10);
  assert.equal(special.length, 3);
  assert.equal(new Set(collection(data).map((t) => t.id)).size, 13);
  for (const day of [last - 2, last - 2, last - 1]) recordTitles(data, { lesson: null }, day);
  assert.equal(get(data, 'stacks').value, 2);
  assert.equal(get(data, 'stacks').earned, undefined);
  for (const lesson of [0, 0]) recordTitles(data, { lesson }, last);
  assert.equal(get(data, 'lessons').value, 1);
  recordTitles(data, { lesson: 1 }, last);
  recordTitles(data, { lesson: null }, last);
  assert.equal(get(data, 'lessons', first).earned, last);
  assert.equal(monthName(get(data, 'stacks', first).earned), 'Декабрь 2026');
  assert.equal(monthName(first), 'Январь 2027');
  play(data, first);
  assert.equal(get(data, 'games', first).earned, first);
  assert.equal(get(data, 'stacks', first).earned, last);
});

test('Local games count both colours. In a bot game only the player’s moves count', () => {
  const d = read();
  const game = new Chess();
  const moves = [
    'e4',
    'e5',
    'Nf3',
    'Nc6',
    'Bb5',
    'a6',
    'Bxc6',
    'dxc6',
    'Nxe5',
    'Nf6',
    'O-O',
    'Be7',
    'Re1',
    'O-O',
  ].map((m) => game.move(m));
  play(d, last - 1, { bot: 'duck', side: 'b', moves });
  assert.equal(get(d, 'knight').value, 0);
  assert.equal(get(d, 'bishop').value, 0);
  assert.equal(get(d, 'castles').value, 1);
  play(d, last, { moves });
  assert.equal(get(d, 'castles').earned, last);
  assert.equal(get(d, 'bishop').value, 1);
  assert.equal(get(d, 'knight').value, 1);
  assert.equal(get(d, 'knight', first).value, 0);
  for (let i = 0; i < 5; i++) play(d, first, { moves });
  for (const id of ['bishop', 'knight']) assert.equal(get(d, id, first).earned, first);
  assert.equal(get(d, 'castles', first).earned, last);
});

test('Promotion, check and mate count in a completed game', () => {
  const d = read();
  for (const key of ['check', 'mate', 'promotion']) {
    const { chess, action } = prepareScenario(key);
    play(d, last, { moves: [chess.move(action)] });
  }
  assert.equal(get(d, 'queens').earned, last);
  assert.ok(get(d, 'checks').value >= 2);
  const { chess, action } = prepareScenario('mate');
  const move = chess.move(action);
  for (let i = 0; i < 10; i++) play(d, last, { moves: [move] });
  assert.equal(get(d, 'checks').earned, last);
});

test('Three distinct bots, blitz, and an unbroken win run across a month boundary', () => {
  const d = read();
  const win = (bot, day = last) => play(d, day, { bot, outcome: 'win', minutes: 5 });
  for (const bot of ['duck', 'snake', 'duck']) win(bot);
  assert.equal(get(d, 'bots').value, 2);
  assert.equal(get(d, 'fast').earned, last);
  win('robot');
  assert.equal(get(d, 'bots').earned, last);
  play(d, last, { bot: 'robot', outcome: 'loss' });
  assert.equal(get(d, 'run').value, 0);
  win('duck');
  play(d, last, { bot: 'robot' });
  assert.equal(get(d, 'run').value, 0);
  for (let i = 0; i < 9; i++) win('duck');
  play(d, last);
  assert.equal(get(d, 'run').value, 9);
  win('snake', first);
  play(d, first, { bot: 'robot', outcome: 'loss' });
  assert.equal(get(d, 'run', first).earned, first);
  assert.equal(get(d, 'blitz', first).value, 15);
  assert.equal(streak(d.days, first), 2);
});

test('Blitz games are counted per game, marathon per distinct game day', () => {
  const d = read();
  credit(d, 'Урок', last - 2);
  for (let i = 0; i < 49; i++) play(d, last, { minutes: 5 });
  assert.equal(get(d, 'gameDays').value, 1);
  assert.equal(get(d, 'blitz').earned, undefined);
  play(d, first, { minutes: 5 });
  assert.equal(get(d, 'blitz', first).earned, first);
  for (let day = first + 4; day <= first + 21; day++) play(d, day);
  assert.equal(get(d, 'gameDays', first + 21).earned, first + 21);
});
