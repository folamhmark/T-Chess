// Local civil days, independent of DST and UTC offsets.
const key = 't-chess.prototype.v2';
export function dayId(date = new Date()) {
  return Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000);
}
export function localDate(id) {
  const utc = new Date(id * 86400000);
  return new Date(utc.getUTCFullYear(), utc.getUTCMonth(), utc.getUTCDate(), 12);
}
export function daysLabel(n) {
  return n % 100 >= 11 && n % 100 <= 14
    ? 'дней'
    : n % 10 === 1
      ? 'день'
      : [2, 3, 4].includes(n % 10)
        ? 'дня'
        : 'дней';
}
export function streak(days, today = dayId()) {
  let end = days[today] ? today : today - 1;
  let length = 0;
  while (days[end--]) length++;
  return length;
}
export function read() {
  let stored = {};
  try {
    stored = JSON.parse(localStorage.getItem(key)) || {};
  } catch {}
  return { days: {}, lessons: {}, daily: {}, games: 0, wins: 0, draws: 0, best: 0, ...stored };
}
export function save(data) {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch {}
}
export function credit(data, activity, today = dayId()) {
  data.days[today] ??= [];
  if (!data.days[today].includes(activity)) data.days[today].push(activity);
  data.best = Math.max(data.best, streak(data.days, today));
}
export function completeTask(data, lesson, day, count, today = dayId()) {
  const isDaily = lesson === null;
  const collection = isDaily ? data.daily : data.lessons;
  const id = isDaily ? day : lesson;
  collection[id] = Math.max(collection[id] || 0, count);
  if (count === 5 && (!isDaily || day === today)) credit(data, isDaily ? 'Задачи дня' : 'Урок', today);
}
