import { dayId, localDate } from './progress.js';

export const special = [
  {
    id: 'gameDays',
    name: 'Марафонец',
    goal: 20,
    label: '20 дней игры',
    rule: 'Завершите хотя бы одну партию в каждый из 20 разных дней. Играть подряд необязательно.',
    metal: '#e58536',
  },
  {
    id: 'run',
    name: 'Без поражений',
    goal: 10,
    label: '10 побед подряд',
    rule: 'Выиграйте 10 партий подряд против ботов. Ничья или поражение прерывают серию. Игры вдвоём на неё не влияют.',
    metal: '#6aaada',
  },
  {
    id: 'blitz',
    name: 'Блицмастер',
    goal: 50,
    label: '50 блиц-партий',
    rule: 'Завершите 50 партий с контролем «Блиц · 5 мин». Подходят партии с ботом и вдвоём.',
    metal: '#ffac08',
  },
];

export const monthly = [
  {
    id: 'games',
    name: 'Дебютант',
    goal: 1,
    label: '1 партия',
    rule: 'Завершите партию с ботом или вдвоём. Подойдёт любой результат.',
    glyph: 'pawn',
    metal: '#ff9249',
  },
  {
    id: 'stacks',
    name: 'Тактик',
    goal: 3,
    label: '3 дня с задачами',
    rule: 'Решите все пять задач дня в три разных дня.',
    glyph: 'target',
    metal: '#33d998',
    activity: 'daily',
  },
  {
    id: 'lessons',
    name: 'Стратег',
    goal: 2,
    label: '2 разных урока',
    rule: 'Пройдите два разных урока до конца. Можно повторить пройденные.',
    glyph: 'book',
    metal: '#4db9ff',
    activity: 'map',
  },
  {
    id: 'knight',
    name: 'Комбинатор',
    goal: 5,
    label: '5 взятий конём',
    rule: 'Возьмите конём пять фигур или пешек за одну или несколько партий.',
    glyph: 'knight',
    metal: '#ad80ff',
  },
  {
    id: 'castles',
    name: 'Защитник',
    goal: 3,
    label: '3 рокировки',
    rule: 'Сделайте три рокировки. Засчитываются и короткие, и длинные.',
    glyph: 'rook',
    metal: '#30d2e7',
  },
  {
    id: 'checks',
    name: 'Атакующий',
    goal: 10,
    label: '10 шахов',
    rule: 'Объявите сопернику шах 10 раз. Мат тоже считается.',
    glyph: 'swords',
    metal: '#ff6a67',
  },
  {
    id: 'queens',
    name: 'Виртуоз',
    goal: 1,
    label: 'Новый ферзь',
    rule: 'Доведите пешку до последней горизонтали и превратите её в ферзя.',
    glyph: 'queen',
    metal: '#f674d6',
  },
  {
    id: 'bots',
    name: 'Чемпион',
    goal: 3,
    label: '3 разных бота',
    rule: 'Обыграйте каждого из трёх ботов хотя бы один раз.',
    glyph: 'cup',
    metal: '#ffbc12',
  },
  {
    id: 'bishop',
    name: 'Снайпер',
    goal: 5,
    label: '5 взятий слоном',
    rule: 'Возьмите слоном пять фигур или пешек за одну или несколько партий.',
    glyph: 'bishop',
    metal: '#5e97fc',
  },
  {
    id: 'fast',
    name: 'Спринтер',
    goal: 1,
    label: 'Победа в блице',
    rule: 'Выиграйте у любого бота в режиме «Блиц · 5 мин».',
    glyph: 'bolt',
    metal: '#ff8559',
  },
];

function month(day) {
  const d = localDate(day);
  return d.getFullYear() * 12 + d.getMonth();
}

export function monthName(day) {
  const date = localDate(day);
  const name = date.toLocaleString('ru', { month: 'long' });
  return name[0].toUpperCase() + name.slice(1) + ' ' + date.getFullYear();
}

// Keep the first award date permanently. Only unfinished goals reset on the 1st.
export function collection(data, today = dayId()) {
  const current = data.month?.id === month(today) ? data.month : {};
  const scores = {
    ...current,
    lessons: current.lessons?.length,
    stacks: current.stacks?.length,
    bots: current.bots?.length,
    gameDays: Object.values(data.days).filter((list) => list.includes('Партия')).length,
    run: data.run,
    blitz: data.blitz,
  };
  return [...special, ...monthly].map((t) => {
    const earned = data.titles?.[t.id];
    const value = earned != null ? t.goal : Math.min(t.goal, scores[t.id] || 0);
    return { ...t, value, earned, monthly: !!t.glyph };
  });
}

// Called only at the end of a game, lesson or whole daily stack.
export function recordTitles(data, activity, today = dayId()) {
  const id = month(today);
  if (data.month?.id !== id) data.month = { id, lessons: [], stacks: [], bots: [] };
  const stats = data.month;
  const add = (key) => (stats[key] = (stats[key] || 0) + 1);
  const unique = (key, value) => {
    if (!stats[key].includes(value)) stats[key].push(value);
  };
  if ('lesson' in activity) {
    if (activity.lesson === null) unique('stacks', today);
    else unique('lessons', activity.lesson);
  } else {
    const { moves, bot, side, outcome, minutes } = activity;
    add('games');
    if (minutes === 5) data.blitz = (data.blitz || 0) + 1;
    if (bot != null) {
      data.run = outcome === 'win' ? (data.run || 0) + 1 : 0;
      if (outcome === 'win') {
        unique('bots', bot);
        if (minutes === 5) add('fast');
      }
    }
    for (const m of moves) {
      if (bot != null && m.color !== side) continue;
      if (m.captured && m.piece === 'n') add('knight');
      if (m.captured && m.piece === 'b') add('bishop');
      if (m.isKingsideCastle() || m.isQueensideCastle()) add('castles');
      if (/[+#]$/.test(m.san)) add('checks');
      if (m.promotion === 'q') add('queens');
    }
  }
  data.titles ??= {};
  for (const t of collection(data, today)) {
    if (t.value === t.goal) data.titles[t.id] ??= today;
  }
}
