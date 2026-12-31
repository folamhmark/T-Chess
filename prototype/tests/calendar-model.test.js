import test from 'node:test';
import assert from 'node:assert/strict';
import { dayId, streak } from '../progress.js';
import { exampleCalendar, monthOf, monthStats, shiftMonth } from '../calendar-model.js';

const day = (year, month, date) => dayId(new Date(year, month - 1, date, 12));

test('Month navigation handles the 31st, year boundaries and leap day', () => {
  const jan31 = day(2024, 1, 31);
  assert.equal(shiftMonth(jan31, -1), day(2023, 12, 1));
  assert.equal(shiftMonth(jan31, 1), day(2024, 2, 1));
  assert.equal(shiftMonth(day(2024, 12, 31), 1), day(2025, 1, 1));
  assert.equal(monthOf(day(2024, 2, 29)), day(2024, 2, 1));
  assert.equal(monthStats({}, jan31).offset, 0);
  assert.equal(monthStats({}, day(2025, 2, 15)).length, 28);
  assert.equal(monthStats({}, day(2024, 3, 10)).length, 31);
});

test('Monthly counts include each activity once per date and stop runs at month boundaries', () => {
  const start = day(2024, 2, 1);
  const days = {
    [start - 1]: ['Партия'],
    [start]: ['Урок', 'Партия', 'Партия'],
    [start + 1]: ['Задачи дня'],
    [start + 2]: [],
    [start + 3]: ['Урок'],
    [start + 28]: ['Задачи дня', 'Партия'],
    [start + 29]: ['Урок'],
  };
  assert.deepEqual(monthStats(days, start + 28), {
    start,
    length: 29,
    offset: 3,
    active: 4,
    best: 2,
    games: 2,
    lessons: 2,
    puzzles: 2,
  });
});

test('Calendar demo creates a fresh history with a three-day run through yesterday', () => {
  const { today, days } = exampleCalendar();
  assert.equal(today, day(2026, 11, 17));
  assert.equal(days[today], undefined);
  assert.equal(streak(days, today), 3);
  assert.equal(monthStats(days, today).offset, 6);
  assert.equal(monthStats(days, today).active, 10);
  assert.equal(monthStats(days, shiftMonth(today, -1)).active, 6);
  days[today - 1].push('Урок');
  days[today] = ['Партия'];
  const other = exampleCalendar();
  assert.equal(other.days[today], undefined);
  assert.deepEqual(other.days[today - 1], ['Партия', 'Задачи дня']);
});
