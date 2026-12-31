import { dayId, localDate, streak, daysLabel, read } from './progress.js';
import { lessons, bots, scenarios } from './content.js';
import { animate, duration } from './board.js';
import { screen, display, controls, sheet, dismiss, pressed, img, bar, tabs, status, $ } from './ui.js';
import { collection, special, monthly, monthName } from './titles.js';
import { medal } from './medals.js';
import { Play } from './play.js';

const data = read();
const total = () => streak(data.days);
const dayName = (day) => localDate(day).toLocaleDateString('ru', { day: 'numeric', month: 'long' });
const streakText = (n) => (n === 1 ? 'Первый день серии' : `Тренируетесь уже ${n} ${daysLabel(n)}`);
const progress = () => lessons.filter((_, i) => data.lessons[i] === 5).length;
const achieved = () => Object.values(data.daily).filter((v) => v === 5).length;
const nav = { home, profile, titles: () => titles() };
let level = 1,
  side = 0,
  minutes = 15;
const play = (options) => new Play(options, { home, result, map, dayName, data });
const lesson = (i = 0) => play({ lesson: i });
const daily = () => play({ lesson: null });
const local = () => play({ local: true, minutes });

function week(today) {
  return Array.from({ length: 5 }, (_, i) => {
    const day = today + i - 4,
      date = localDate(day),
      on = !!data.days[day];
    return `<button class="day ${i === 4 ? 'today' : ''}" data-day="${day}" aria-label="${dayName(day)}, ${on ? 'день засчитан' : 'нет активности'}">
      <span>${['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'][date.getDay()]}</span>
      <b>${date.getDate()}</b><i>${img(on ? 'check.svg' : 'miss.svg')}${on ? '<span class="tui-check"></span>' : ''}</i></button>`;
  }).join('');
}
function ring(count) {
  return `<span class="ring"><svg viewBox="0 0 68 68" aria-hidden="true">${[0, 1, 2, 3, 4].map((i) => `<circle cx="34" cy="34" r="29.5" pathLength="100" stroke="${i < count ? '#ffdd2d' : '#e3e7eb'}" transform="rotate(${i * 72 - 80} 34 34)" />`).join('')}</svg>
    <strong>${count}<span>/5</span></strong></span>`;
}
function aboutDay(day) {
  const active = data.days[day];
  sheet(
    `<h2>${dayName(day)} · ${active ? 'День засчитан' : 'Нет активности'}</h2>
    <p>${active ? active.join(' · ') : day === dayId() ? 'Завершите партию, пройдите урок или решите все пять задач дня, чтобы продлить серию.' : 'В этот день не было завершённых занятий.'}</p>
    <button class="yellow" data-go="ok">Понятно</button>`,
    { ok: dismiss },
    { cancel: dismiss },
  );
}
function showStreak() {
  sheet(
    `<h2>${img('fire.svg')} Серия — ${total()} ${daysLabel(total())}</h2>
    <p>Завершите партию, пройдите урок или решите пять задач дня. За день можно получить один плюс к серии. Пропуск дня сбрасывает серию.</p>
    <button class="yellow" data-go="ok">Понятно</button>`,
    { ok: dismiss },
    { cancel: dismiss },
  );
}
function header(title = '') {
  return `
    <div class="pattern">${'<i></i>'.repeat(55)}</div>
    <div class="homehead">
      <div class="topline">9:41${img('timebar.svg')}</div>
      <div class="row">${
        title
          ? `<button class="close" aria-label="Назад" data-go="back">${img('titles-back.svg')}</button><strong>${title}</strong>`
          : `<button class="close" aria-label="Закрыть" data-go="exit">${img('close.svg')}</button>`
      }
      <button class="streak" aria-label="Серия дней" data-go="streak">${img('fire.svg')}${total()}</button></div>
    </div>`;
}
// Staggered starts fill the scene immediately. CSS moves the flakes without a JS frame loop.
const snowfall = `<div class="snowfall" aria-hidden="true">${Array.from({ length: 48 }, (_, i) => {
  const size = 2 + ((i * 3) % 5);
  const seconds = 17 - size * 1.65 + (i % 3);
  const phase = ((i * 37) % 49) / 49;
  return `<i style="left:${(i * 17) % 101}%;width:${size}px;--drift:${(i % 2 ? -1 : 1) * (12 + (i % 11))}px;--fall:${seconds.toFixed(2)}s;--phase:${(-phase * seconds).toFixed(2)}s"></i>`;
}).join('')}</div>`;

function home() {
  const today = dayId();
  display(
    'home',
    `${header()}
    ${snowfall}
    <div class="hero" role="img" aria-label="Шахматы">${img('hero.png', 'bird')}${img('logo.png', 'logo')}</div>
    <div class="homecards">
      <div class="week">${week(today)}</div>
      <button class="daily-card" data-go="daily"><b>Задачи дня</b><span>Каждый день новые</span>${ring(data.daily[today] || 0)}</button>
      <div class="pair">
        <button data-go="map">${img('book.svg', 'book')}<b>Обучение</b><span>Карта уроков</span></button>
        <button data-go="pick">${img('bot.png', 'homebot')}<b>Игра с ботом</b></button>
      </div>
    </div>${tabs('home')}`,
    { handlers: { ...nav, exit: closed, streak: showStreak, daily, map, pick }, repeat: home },
  );
  screen.dataset.day = today;
  screen.querySelectorAll('[data-day]').forEach((b) => (b.onclick = () => aboutDay(+b.dataset.day)));
  animate(
    $('.bird'),
    [
      { transform: 'translateY(24%)', opacity: 0 },
      { transform: 'translateY(-2%)', opacity: 1, offset: 0.7 },
      {},
    ],
    520,
  );
  animate(
    $('.logo'),
    [{ transform: 'scale(.84)', opacity: 0 }, { transform: 'scale(1.035)', opacity: 1, offset: 0.7 }, {}],
    430,
    { delay: duration(100), fill: 'backwards' },
  );
}
function closed() {
  display(
    'closed',
    `${status}${img('logo.png')}<button class="yellow" data-go="home">Вернуться в шахматы</button>`,
    { handlers: nav },
  );
}
function titles(preview = false) {
  const today = dayId();
  const all = collection(data, today);
  if (preview)
    all.forEach((t, i) => {
      t.earned = dayId(new Date(2025, Math.max(0, i - special.length), 1));
      t.value = t.goal;
    });
  const group = (name, list) => `<section>
    <div class="row"><h2>${name}</h2><b>${list.length}</b></div>
    <div class="badges">${list
      .map((t) => {
        const completed = t.earned != null;
        const label = completed && t.monthly ? monthName(t.earned) : t.label;
        return `<button data-go="${t.id}" aria-label="${t.name}, ${completed ? 'получен' : t.value + ' из ' + t.goal}, ${label}">
        ${medal(t)}<b>${t.name}</b><span>${label}</span>
        ${!completed && t.value ? meter(t) : ''}
      </button>`;
      })
      .join('')}</div>
  </section>`;
  display(
    'titles',
    header('Титулы') +
      `<article class="collection">${group('Особые титулы', all.slice(0, special.length))}${group('Титулы месяца', all.slice(special.length))}</article>${tabs('titles')}`,
    {
      active: preview ? 'showcase' : 'titles',
      handlers: {
        ...nav,
        back: home,
        streak: showStreak,
        ...Object.fromEntries(all.map((t) => [t.id, () => detail(t)])),
      },
      repeat: () => titles(preview),
    },
  );
  screen.dataset.day = today;
  for (const [i, el] of [...screen.querySelectorAll('.medal')].entries()) {
    animate(
      el,
      [
        { opacity: 0, transform: 'translateY(7px) scale(.93)' },
        { opacity: 1, transform: 'none' },
      ],
      310,
      { delay: duration(i * 22), fill: 'backwards' },
    );
  }
  function meter(t) {
    return `<span class="meter"><i style="width:${(100 * t.value) / t.goal}%"></i></span>`;
  }
  function detail(t) {
    const done = t.earned != null;
    const date = done ? monthName(t.earned) : monthName(today);
    const sub = done ? 'Титул получен · ' + date : t.monthly ? 'Титул месяца · ' + date : 'Особый титул';
    const action = t.activity === 'daily' ? 'Решать задачи' : t.activity === 'map' ? 'К урокам' : 'Играть';
    const moves = ['knight', 'bishop', 'castles', 'checks', 'queens'].includes(t.id);
    sheet(
      `<div class="medal-detail">${medal(t, true)}
      <span>${sub}</span><h2>${t.name}</h2><p>${t.rule}</p>
      ${moves ? '<p>Засчитываются ваши ходы против бота и ходы обеих сторон в завершённых партиях вдвоём.</p>' : ''}
      ${
        done
          ? ''
          : `<div class="row">${meter(t)}<b>${t.value} из ${t.goal}</b></div>
      ${t.monthly ? '<small>Счётчик обновится 1-го числа. Полученный титул останется у вас.</small>' : ''}`
      }
      <button class="yellow" data-go="ok">${done ? 'Понятно' : action}</button>
      ${done ? '' : '<button class="link" data-go="cancel">Закрыть</button>'}
      </div>`,
      {
        ok: () => {
          if (done) return dismiss();
          if (t.activity === 'daily') return daily();
          if (t.activity === 'map') return map();
          if (t.id === 'fast' || t.id === 'blitz') minutes = 5;
          pick();
        },
        cancel: dismiss,
      },
      { cancel: dismiss },
    );
  }
}
function profile() {
  const stats = [
    ['Лучшая серия', data.best + ' ' + daysLabel(data.best)],
    ['Партий', data.games],
    ['Побед над ботами', data.wins],
    ['Ничьих', data.draws],
    ['Уроков пройдено', progress() + ' из ' + lessons.length],
    ['Стопок решено', achieved()],
    ['Получено титулов', Object.keys(data.titles || {}).length + ' из ' + (special.length + monthly.length)],
  ];
  display(
    'account',
    `${bar('Профиль')}<article>
    <button class="profile-top" data-go="streak">${img('hero.png')}<b>Серия — ${total()} ${daysLabel(total())}</b></button>
    <section>${stats.map(([n, v]) => `<div class="row"><span>${n}</span><b>${v}</b></div>`).join('')}</section>
    </article>${tabs('profile')}`,
    { active: 'profile', handlers: { ...nav, back: home, streak: showStreak } },
  );
}
function map() {
  const next = lessons.findIndex((_, i) => data.lessons[i] !== 5);
  const n = next === -1 ? 0 : next;
  const count = progress();
  const openLessons = Object.fromEntries(lessons.map((_, i) => ['l' + i, () => openTile(i)]));
  const tiles = lessons
    .map((l, i) => {
      const done = data.lessons[i] === 5;
      const icon = done ? 'done' : i === n ? 'next' : 'locked';
      const state = done ? 'Пройден' : i === n ? (data.lessons[i] ? 'Продолжить' : 'Начать') : 'Заблокирован';
      return `<button aria-label="Урок ${i + 1}. ${l.name}. ${state}" data-go="${i === n ? 'start' : 'l' + i}" data-lesson="${i}" class="tile t${i}">${img(icon + '.png')}</button>`;
    })
    .join('');
  display(
    'map',
    `${snowfall}${status}<div class="bar">
      <button class="link" data-go="home">Закрыть</button>
      <button class="lesson-count" data-go="list" aria-label="Пройдено уроков ${count} из ${lessons.length}. Открыть список">
        ${img('tui-check-circle.svg')}Пройдено ${count} из ${lessons.length}
      </button>
    </div>
    <div class="map-content">
      <div class="trail">${tiles}${img('map-bird.png', 'cook')}</div>
      <button class="topic" data-go="list"><span>Тема 1</span> Первые шаги в шахматах</button>
    </div>${tabs('home')}`,
    {
      handlers: {
        ...nav,
        ...openLessons,
        start: () => lesson(n),
        list: showLessons,
      },
      repeat: map,
    },
  );
  function showLessons() {
    sheet(
      `<h2>Карта уроков</h2>` +
        lessons
          .map(
            (l, i) =>
              `<button class="choice" data-go="l${i}">${i + 1}. ${l.name}<span>${data.lessons[i] || 0} / 5</span></button>`,
          )
          .join(''),
      openLessons,
      { cancel: dismiss },
    );
  }
  function openTile(i) {
    if (i === n || data.lessons[i] === 5) lesson(i);
    else
      sheet(
        `<h2>${i + 1}. ${lessons[i].name}</h2><p>Сначала пройдите урок «${lessons[n].name}».</p><button class="yellow" data-go="go">К уроку</button>`,
        { go: () => lesson(n) },
        { cancel: dismiss },
      );
  }
}
const timeLabel = (n) => (n === 5 ? 'Блиц · 5 мин' : 'Рапид · 15 мин');
function selectTime() {
  const choose = (n) => {
    minutes = n;
    dismiss();
    $('.time-choice').textContent = timeLabel(n) + ' ⌄';
  };
  sheet(
    `<h2>Время на партию</h2><p>У каждого игрока одинаковый запас времени. Без добавления за ход.</p>` +
      [15, 5]
        .map(
          (n) =>
            `<button data-go="t${n}" class="choice" aria-pressed="${minutes === n}">${timeLabel(n)}${minutes === n ? img('tui-check.svg', 'time-check') : ''}</button>`,
        )
        .join(''),
    { t15: () => choose(15), t5: () => choose(5) },
    { cancel: dismiss },
  );
}
function pick() {
  display(
    'pick',
    `${bar('Игра с ботом')}
    <div class="pick-content">
    <div class="intro"><h2>Выбери соперника</h2><button class="time-choice" data-go="clock">${timeLabel(minutes)} ⌄</button></div>
    <div class="segments" aria-label="Цвет фигур"><button>Белые</button><button>Случайно</button><button>Чёрные</button></div>
    <div class="deck">${bots
      .map(
        (
          b,
          i,
        ) => `<button class="ticket" aria-label="Играть · ${b.name}" data-idx="${i}"><strong>${b.name}</strong><span>${b.description}</span>
      ${img(b.id + '.png', b.id)}<b>Играть</b></button>`,
      )
      .join('')}</div>
    <div class="dots">${bots.map((b) => `<button aria-label="${b.name}"></button>`).join('')}</div>
    <button class="link local" data-go="local">Сыграть вдвоём</button>
    </div>${tabs('home')}`,
    { handlers: { ...nav, back: home, local, clock: selectTime }, repeat: pick },
  );
  const sides = $('.pick .segments'),
    dots = $('.dots'),
    deck = $('.deck');
  pressed(sides, side);
  [...sides.children].forEach((b, i) => (b.onclick = () => pressed(sides, (side = i))));
  function focus(index) {
    level = (index + 3) % 3;
    pressed(dots, level);
    for (const card of deck.children) {
      const offset = ((+card.dataset.idx - level + 4) % 3) - 1;
      card.style.setProperty('--offset', offset);
      card.classList.toggle('center', offset === 0);
    }
  }
  focus(level);
  [...dots.children].forEach((b, i) => (b.onclick = () => focus(i)));
  let origin,
    swiped = false;
  deck.onpointerdown = (e) => {
    origin = e.clientX;
    swiped = false;
  };
  deck.onpointerup = (e) => {
    if (Math.abs(e.clientX - origin) > 32) {
      focus(level + (e.clientX < origin ? 1 : -1));
      swiped = true;
    }
  };
  for (const card of deck.children)
    card.onclick = (e) => {
      if (swiped && e.detail) return;
      if (+card.dataset.idx !== level) return focus(+card.dataset.idx);
      play({ level, minutes, side: side === 1 ? (Math.random() < 0.5 ? 'w' : 'b') : side === 0 ? 'w' : 'b' });
    };
}
const results = {
  lesson: 'Урок пройден — выигрываете',
  daily: 'Все задачи решены',
  win: 'Отличная игра',
  loss: 'Вы проиграли',
  draw: 'Ничья',
  w: 'Белые победили',
  b: 'Чёрные победили',
};
function result(type, preview = false) {
  const loss = type === 'loss';
  const subtitle = preview ? streakText(9) : streakText(total());
  let reveal;
  const repeat = () => result(type, preview);
  const next = () => {
    if (reveal?.timeline && !reveal.timeline.completed) {
      reveal.finish();
      return;
    }
    home();
  };
  display(
    'result',
    `${img('../gift-appearance/assets/snow.png', 'snow')}${img('../gift-appearance/assets/snow-motion-blur.png', 'blur')}
    ${status}<div class="stage">${img('../daily-tasks-animation/assets/success-glow.svg', 'glow')}
    ${img(loss ? 'loss.png' : '../daily-tasks-animation/assets/success-penguin.png', 'art')}</div>
    <div class="congrats"><h2 aria-label="${results[type]}">${type === 'lesson' ? img('passed.svg') : results[type]}</h2><p>${subtitle}</p></div>
    <button class="continue" data-go="next"><span>Коснитесь, чтобы продолжить</span></button>
    <i class="indicator"></i><canvas></canvas>`,
    {
      handlers: { next },
      active: type === 'daily' ? 'stack' : type === 'lesson' ? 'passed' : type,
      cleanup: () => reveal?.stop(),
      repeat,
    },
  );
  reveal = window.successReveal.create({
    artwork: $('.art'),
    glow: $('.glow'),
    title: $('.congrats h2'),
    subtitle: $('.congrats p'),
    primary: $('.continue span'),
    canvas: $('canvas'),
  });
  if (duration(1)) reveal.prepare({ factor: duration(1) }).play();
  else reveal.finish();
}
const actions = {
  home,
  titles: nav.titles,
  showcase: () => titles(true),
  map,
  lesson: () => lesson(),
  daily,
  pick,
  local,
  bot: () => play({ level, minutes, side: 'w' }),
  ...Object.fromEntries(
    [...Object.keys(scenarios), 'timeout', 'give', 'offer', 'wrong', 'correct'].map((key) => [
      key,
      () => play({ demo: key, local: true }),
    ]),
  ),
  win: () => result('win', true),
  loss: () => result('loss', true),
  draw: () => result('draw', true),
  passed: () => result('lesson', true),
  stack: () => result('daily', true),
};
controls(
  [
    [
      'Экраны',
      {
        home: 'Главная',
        map: 'Карта уроков',
        lesson: 'Урок',
        daily: 'Задачи дня',
        pick: 'Выбор бота',
        bot: 'Партия с ботом',
        local: 'Игра вдвоём',
        titles: 'Титулы',
        showcase: 'Все титулы открыты',
      },
    ],
    [
      'Доска',
      {
        move: 'Ход',
        capture: 'Взятие',
        castle: 'Рокировка',
        passant: 'На проходе',
        promotion: 'Превращение',
        check: 'Шах',
        mate: 'Мат',
        stalemate: 'Пат',
      },
    ],
    [
      'Состояния',
      {
        correct: 'Верный ход',
        wrong: 'Ошибка',
        give: 'Сдача',
        offer: 'Предложить ничью',
        timeout: 'Время вышло',
      },
    ],
    [
      'Результат',
      { passed: 'Урок пройден', stack: 'Стопка решена', win: 'Победа', loss: 'Поражение', draw: 'Ничья' },
    ],
  ],
  actions,
);
home();
setInterval(() => {
  if (+screen.dataset.day === dayId()) return;
  if (screen.className === 'home') home();
  if (screen.className === 'titles')
    titles($('#switcher [data-go="showcase"]').getAttribute('aria-pressed') === 'true');
}, 10000);
