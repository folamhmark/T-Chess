import { dayId, localDate, streak, daysLabel } from './progress.js';
import { monthName } from './titles.js';
import { exampleCalendar, monthOf, monthStats, shiftMonth } from './calendar-model.js';
import { $, img, screen, display, sheet, dismiss, tabs, status } from './ui.js';
import { animate, duration } from './board.js';
import { curve, time } from './motion.js';

const dayName = (day) => localDate(day).toLocaleDateString('ru', { day: 'numeric', month: 'long' });
const weekday = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];
const has = (days, day) => !!days[day]?.length;
const detail = (activities) =>
  activities
    .map(
      (a) =>
        ({
          Партия: 'Завершена партия',
          Урок: 'Пройден урок',
          'Задачи дня': 'Решены все пять задач дня',
        })[a],
    )
    .filter(Boolean)
    .join(' · ');
const check = '<span class="tui-check"></span>';
const crown = '<span aria-hidden="true" class="chess-crown"></span>';

export function dayDetails({ days, today }, day, openCalendar) {
  const active = has(days, day);
  const title =
    dayName(day) +
    (localDate(day).getFullYear() !== localDate(today).getFullYear()
      ? ' ' + localDate(day).getFullYear()
      : '');
  const message = active
    ? detail(days[day])
    : day === today
      ? 'Завершите партию, пройдите урок или решите все пять задач дня, чтобы продлить серию.'
      : 'В этот день не было завершённых занятий.';
  sheet(
    `<h2>${title}</h2><p>${message}</p>
    ${active ? `<p>Серия на эту дату — ${streak(days, day)} ${daysLabel(streak(days, day))}</p>` : ''}
    <button class="yellow" data-go="ok">${openCalendar ? 'Открыть календарь' : 'Понятно'}</button>
    ${openCalendar ? '<button class="link" data-go="cancel">Закрыть</button>' : ''}`,
    { ok: openCalendar ? () => openCalendar(day) : dismiss, cancel: dismiss },
    { cancel: dismiss },
  );
}

function dayCard({ today, days }, day) {
  const date = localDate(day),
    active = has(days, day);
  return `<button class="day${day === today ? ' today' : ''}" data-day="${day}" ${day === today ? 'aria-current="date"' : ''}
    aria-label="${dayName(day)}, ${active ? 'день засчитан' : 'нет активности'}">
    <span>${weekday[date.getDay()]}</span><b>${date.getDate()}</b>
    <i>${img(active ? 'check.svg' : 'miss.svg')}${active ? check : ''}</i></button>`;
}

export function paintWeek(view, previous, openCalendar) {
  const root = $('.week');
  const { today, days } = view;
  const count = streak(days, today);
  const fire = $('.streak');
  const delta = previous ? today - previous.today : 0;
  const moved = delta > 0 && delta <= 5 && duration(1);
  const complete = has(days, today);
  const achieved = previous && delta === 0 && complete && !previous.complete;
  const first = today - 4;
  screen.dataset.day = today;
  fire.innerHTML = img('fire.svg') + count;
  fire.setAttribute('aria-label', `Серия — ${count} ${daysLabel(count)}`);
  root.innerHTML = Array.from({ length: 5 }, (_, i) => dayCard(view, first + i)).join('');
  root.onclick = (e) => {
    const button = e.target.closest('button[data-day]');
    if (button) dayDetails(view, +button.dataset.day, openCalendar);
  };
  if (moved) {
    // Each button is 16% wide, its neighbour starts 21% further along.
    // Carry the outgoing days across the clipping edge with the incoming row.
    const extra = document.createElement('div');
    extra.inert = true;
    extra.className = 'leaving-days';
    extra.innerHTML = Array.from({ length: delta }, (_, i) => dayCard(view, first - delta + i)).join('');
    root.append(extra);
    const step = root.children[1].offsetLeft - root.children[0].offsetLeft;
    for (const [i, el] of [...extra.children].entries()) el.style.left = (i - delta) * step + 'px';
    const frames = [{ transform: `translateX(${step * delta}px)` }, { transform: 'translateX(0)' }];
    let last;
    for (const el of root.querySelectorAll('.day'))
      last = animate(el, frames, time.slow, { easing: curve.expressiveStandard });
    last?.finished.then(
      () => extra.remove(),
      () => extra.remove(),
    );
    animate(
      root.querySelector('.today'),
      [{ backgroundColor: 'white', boxShadow: 'inset 0 0 0 0px #ffdd2d' }, {}],
      time.moderate,
      { easing: curve.productiveStandard, delay: duration(time.fast), fill: 'backwards' },
    );
  }
  if (achieved) {
    animate(
      root.querySelector('.today i'),
      [
        { opacity: 0, transform: 'scale(.9)' },
        { opacity: 1, transform: 'scale(1)' },
      ],
      time.fast,
      { easing: curve.productiveEntrance, delay: duration(time.fast), fill: 'backwards' },
    );
  }
  if (achieved || (previous && count !== previous.count)) {
    animate(
      fire,
      [{ transform: 'scale(1)' }, { transform: 'scale(1.09)', offset: 0.55 }, { transform: 'scale(1)' }],
      time.moderate,
      { easing: curve.productiveStandard, delay: duration(time.moderate) },
    );
  }
  return { today, complete, count };
}

// Demo steps use a private dictionary and never call credit(), recordTitles() or save().
export function exampleStep(action, current) {
  if (action === 'timeline') return { today: exampleCalendar().today - 4, days: {} };
  if (action === 'turnMonth') {
    const today = shiftMonth(exampleCalendar().today, 1) - 1;
    return { today, days: { [today - 2]: ['Урок'], [today - 1]: ['Задачи дня'], [today]: ['Партия'] } };
  }
  const sample = current || exampleCalendar();
  if (!current && action === 'tomorrow') sample.days[sample.today] = ['Партия'];
  return sample;
}

export function advance(view, action, activity = 'Партия') {
  const { days, today } = view;
  if (action === 'completeDay') {
    return { today, days: { ...days, [today]: days[today] || [activity] } };
  }
  return { days, today: today + (action === 'skipDay' && has(days, today) ? 2 : 1) };
}

const chevron = '<i class="chevron" aria-hidden="true"></i>';
function calendarGrid(view, stats) {
  const { days, today } = view;
  return Array.from({ length: stats.length }, (_, i) => {
    const day = stats.start + i;
    const active = has(days, day),
      stack = days[day]?.includes('Задачи дня');
    const label = day > today ? 'будущий день' : active ? detail(days[day]) : 'нет активности';
    return `<button data-date="${day}" ${i === 0 ? `style="grid-column:${stats.offset + 1}"` : ''}
      class="date-cell${active ? ' active' : ''}" ${day === today ? 'aria-current="date"' : ''} ${day > today ? 'disabled' : ''}
      aria-label="${dayName(day)}, ${label}">${i + 1}${stack ? crown : ''}</button>`;
  }).join('');
}
function monthSummary(stats) {
  const { active, length, games, lessons, puzzles, best } = stats;
  return `<div class="summary-title"><h2>Активность за месяц</h2>
      <button aria-label="Как считается активность" class="help">?</button></div>
    <div class="activity-meter"><b style="width:${(100 * active) / length}%"></b></div>
    <div class="day-stats">${[
      ['С игрой', games],
      ['С уроком', lessons],
      ['С задачами', puzzles],
    ]
      .map(([label, n]) => `<div><b>${n} ${daysLabel(n)}</b><span>${label}</span></div>`)
      .join('')}</div>
    <div class="month-best">Лучшая серия месяца <b>${best} ${daysLabel(best)}</b></div>`;
}

export function openProfile({ view, nav, lifetime, from, cta, action, replay, exit, explain }) {
  const { today, days } = view;
  const limit = monthOf(today);
  let month = monthOf(from ?? today);
  const count = streak(days, today);
  display(
    'account',
    `${status}
    <div class="profile-bar">
      <button class="profile-back" data-go="back" aria-label="Назад">${chevron}</button>
      ${exit ? '<button class="demo-label" data-go="exit">Демо ×</button>' : '<b>Профиль</b>'}
      <button class="streak" aria-label="Серия — ${count} ${daysLabel(count)}" data-go="streak">${img('fire.svg')}${count}</button>
    </div>
    <article class="profile-scroll">
      <div class="month-nav"><div aria-live="polite"><h1></h1><p></p></div>
        <button aria-label="Предыдущий месяц" class="month-prev">${chevron}</button>
        <button aria-label="Следующий месяц" class="month-next">${chevron}</button>
      </div>
      <div class="month-calendar">
        <div class="weekdays">${['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'].map((d) => `<span>${d}</span>`).join('')}</div>
        <div class="date-area"></div>
      </div>
      <div class="month-key"><span>${crown} Все задачи дня</span><button class="to-today">Сегодня</button></div>
      <button class="yellow profile-cta" data-go="action">${cta}</button>
      <section class="summary"></section>
      ${lifetime ? `<section class="lifetime"><h2>За всё время</h2>${lifetime.map(([n, v]) => `<div class="row"><span>${n}</span><b>${v}</b></div>`).join('')}</section>` : ''}
    </article>${tabs('profile')}`,
    {
      handlers: { ...nav, back: nav.home, streak: explain, action, exit },
      active: exit ? 'demoProfile' : 'profile',
      repeat: replay,
    },
  );
  screen.dataset.day = today;
  if (exit) screen.dataset.demo = 'true';
  const area = $('.date-area'),
    cal = $('.month-calendar');
  function render(next) {
    const direction = Math.sign(next - month);
    month = next;
    const stats = monthStats(days, month);
    cal.classList.toggle('six-weeks', stats.offset + stats.length > 35);
    $('.month-nav h1').textContent = monthName(month);
    $('.month-nav p').textContent = `Активных дней · ${stats.active} из ${stats.length}`;
    $('.month-next').disabled = month >= limit;
    $('.to-today').hidden = month === limit;
    const old = area.querySelector('.dates:not(.leaving)');
    const grid = document.createElement('div');
    grid.className = 'dates';
    grid.innerHTML = calendarGrid(view, stats);
    const summary = $('.summary');
    summary.innerHTML = monthSummary(stats);
    if (old && direction && duration(1)) {
      const before = old.offsetHeight;
      old.classList.add('leaving');
      old.inert = true;
      area.append(grid);
      const after = grid.offsetHeight;
      const slide = (el, x, y) =>
        animate(el, [{ transform: `translateX(${x}%)` }, { transform: `translateX(${y}%)` }], time.moderate, {
          easing: curve.productiveStandard,
        });
      slide(old, 0, -direction * 103).finished.then(
        () => old.remove(),
        () => old.remove(),
      );
      slide(grid, direction * 103, 0);
      if (before !== after)
        animate(area, [{ height: before + 'px' }, { height: after + 'px' }], time.moderate, {
          easing: curve.productiveStandard,
        });
      animate(summary, [{ opacity: 0.55 }, { opacity: 1 }], time.moderate);
    } else area.replaceChildren(grid);
    $('.help').onclick = () =>
      sheet(
        `<h2>Активность за месяц</h2><p>Партия, пройденный урок или все пять задач дня дают один активный день. За одну дату можно выполнить несколько видов заданий.</p><p>Лучшая серия месяца учитывает только дни выбранного месяца. Общая серия продолжается и при смене месяца.</p><button class="yellow" data-go="ok">Понятно</button>`,
        { ok: dismiss },
        { cancel: dismiss },
      );
  }
  const change = (step) => {
    const next = shiftMonth(month, step);
    if (next <= limit) render(next);
  };
  $('.month-prev').onclick = () => change(-1);
  $('.month-next').onclick = () => change(1);
  $('.to-today').onclick = () => render(limit);
  area.onclick = (e) => {
    const cell = e.target.closest('[data-date]');
    if ((!swiped || !e.detail) && cell && !cell.disabled) dayDetails(view, +cell.dataset.date);
  };
  let touch,
    swiped = false;
  cal.onpointerdown = (e) => {
    swiped = false;
    if (e.isPrimary && e.button === 0) touch = { x: e.clientX, y: e.clientY };
  };
  cal.onpointercancel = () => (touch = null);
  cal.onpointerup = (e) => {
    if (!touch) return;
    const dx = e.clientX - touch.x,
      dy = e.clientY - touch.y;
    touch = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      swiped = true;
      change(dx < 0 ? 1 : -1);
    }
  };
  cal.onkeydown = (e) => {
    if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    e.preventDefault();
    const day = Number(e.target.dataset.date) - month;
    change(e.key === 'ArrowLeft' ? -1 : 1);
    const dates = area.querySelectorAll('.dates:not(.leaving) button:enabled');
    dates[Math.min(day, dates.length - 1)]?.focus({ preventScroll: true });
  };
  render(month);
}
