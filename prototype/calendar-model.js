import { dayId, localDate } from './progress.js';

export function shiftMonth(day, delta) {
  const date = localDate(day);
  // Set the day in the same operation so the 31st cannot overflow a shorter month.
  date.setMonth(date.getMonth() + delta, 1);
  return dayId(date);
}

export function monthOf(day) {
  return shiftMonth(day, 0);
}

export function monthStats(days, day) {
  const start = monthOf(day);
  const length = shiftMonth(start, 1) - start;
  const offset = (localDate(start).getDay() + 6) % 7;
  const stats = { start, length, offset, active: 0, best: 0, games: 0, lessons: 0, puzzles: 0 };
  let run = 0;
  for (let id = start; id < start + length; id++) {
    const activities = days[id];
    if (!activities?.length) {
      run = 0;
      continue;
    }
    stats.active++;
    stats.best = Math.max(stats.best, ++run);
    if (activities.includes('Партия')) stats.games++;
    if (activities.includes('Урок')) stats.lessons++;
    if (activities.includes('Задачи дня')) stats.puzzles++;
  }
  return stats;
}

export function exampleCalendar() {
  const today = dayId(new Date(2026, 10, 17, 12));
  const days = {};
  const add = (start, activity, dates) => {
    for (const date of dates) (days[start + date - 1] ??= []).push(activity);
  };
  const october = shiftMonth(today, -1);
  const november = monthOf(today);
  add(october, 'Партия', [4, 12, 25, 28]);
  add(october, 'Урок', [12, 26]);
  add(october, 'Задачи дня', [4, 31]);
  add(november, 'Партия', [3, 5, 6, 9, 14, 16]);
  add(november, 'Урок', [4, 8, 12, 15]);
  add(november, 'Задачи дня', [3, 9, 15, 16]);
  return { today, days };
}
