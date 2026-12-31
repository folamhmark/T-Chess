import { curve, time } from './motion.js';
import { Chess } from './vendor/chess.js';
import { Board, pieceNames, picture, animate, duration } from './board.js';
import { bots, lessons, dailySet, position, scenarios, prepareScenario } from './content.js';
import { dayId, completeTask, credit, save } from './progress.js';
import { recordTitles } from './titles.js';
import { $, modal, screen, display, bar, img, original, sheet, dismiss } from './ui.js';

const sideName = (c) => (c === 'w' ? 'белых' : 'чёрных');
const opposite = (c) => (c === 'w' ? 'b' : 'w');
const timeString = (ms) => {
  const sec = Math.max(0, Math.ceil(ms / 1000));
  return [Math.floor(sec / 60), sec % 60].map((n) => String(n).padStart(2, '0')).join(':');
};
const uci = (m) => m.from + m.to + (m.promotion || '');
const button = (id, label, style = 'yellow') => `<button data-go="${id}" class="${style}">${label}</button>`;
const blobs = `<div aria-hidden="true" class="blobs">
<div class="blob" data-layer="Blobs-Anim-2">${img('../blobs-animation/assets/blob-two.svg')}</div>
<div class="blob" data-layer="Blobs-Anim-1">${img('../blobs-animation/assets/blob-one.svg')}</div></div>`;

export class Play {
  constructor(options, app) {
    this.options = options;
    this.app = app;
    this.data = app.data;
    this.demo = options.demo;
    this.previewExercise = ['correct', 'wrong'].includes(this.demo);
    this.practice = 'lesson' in options || this.previewExercise;
    this.day = dayId();
    this.lesson = this.previewExercise ? 0 : options.lesson;
    this.daily = this.lesson === null;
    this.bot = this.practice || options.local ? null : bots[options.level];
    this.side = options.side || 'w';
    this.minutes = options.minutes ?? 15;
    this.past = [];
    this.future = [];
    this.pending = new Set();
    if (this.practice) {
      this.tasks = this.daily ? dailySet(this.day) : lessons[this.lesson].tasks;
      const progress = this.daily ? this.data.daily[this.day] : this.data.lessons[this.lesson];
      this.index = this.previewExercise ? 0 : (progress || 0) % 5;
      this.game = new Chess(position(this.tasks[this.index][0]));
    } else if (scenarios[this.demo]) {
      const prepared = prepareScenario(this.demo);
      this.game = prepared.chess;
      this.action = prepared.action;
    } else this.game = new Chess();
    this.show();
  }

  later(fn, ms) {
    const id = setTimeout(() => {
      this.pending.delete(id);
      if (!this.disposed) fn();
    }, ms);
    this.pending.add(id);
  }

  cleanup() {
    this.disposed = true;
    this.pending.forEach(clearTimeout);
    clearInterval(this.interval);
    this.worker?.terminate();
  }

  show() {
    const top = this.practice
      ? `<div class="progress" role="progressbar" aria-label="Прогресс" aria-valuemin="0" aria-valuemax="5"><span></span></div>`
      : `<button class="timer" data-go="menu" aria-label="Меню партии">${img('timer.svg')}<span>${timeString(this.minutes * 60000)}</span></button>`;
    const mascot = this.bot
      ? `<div class="mascot">${img(this.bot.id + '-face.png', this.bot.id)}${img('cap.png', 'cap')}</div>`
      : img(original + 'penguin.png', 'penguin');
    const card = this.practice && !this.daily ? `<p class="label">Новый урок</p>` : '';
    const action = this.practice
      ? this.daily
        ? ''
        : `<button class="hint" data-go="hint" aria-label="Подсказка">${img(original + 'hint.svg')}</button>`
      : `<button class="menu" data-go="menu" aria-label="Действия в партии"><i></i><i></i><i></i></button>`;
    const active =
      this.demo || (this.practice ? (this.daily ? 'daily' : 'lesson') : this.bot ? 'bot' : 'local');
    display(
      'game-screen' + (this.practice && !this.daily ? ' is-lesson' : ''),
      `
      ${bar(top)}${blobs}
      <div class="arena">
        <header class="lesson-card">${card}<h2></h2><p class="caption"></p></header>
        <div class="exercise">
          <div class="guide">${mascot}<button class="bubble" data-go="${this.practice ? 'hint' : 'menu'}" aria-live="polite"></button></div>
          <div class="board" role="group" aria-label="Шахматная доска"></div>
        </div>
        <div class="controls"><div>
          <button data-go="undo" aria-label="Предыдущий ход"></button><button data-go="redo" aria-label="Следующий ход"></button>
        </div>${action}</div>
      </div>`,
      {
        active,
        cleanup: () => this.cleanup(),
        repeat: () => this.replay(),
        handlers: {
          back: () => this.back(),
          menu: () => this.menu(),
          hint: () => this.hint(),
          undo: () => this.history(-1),
          redo: () => this.history(1),
        },
      },
    );
    this.board = new Board($('.board'), this.game, {
      side: this.side,
      canMove: () => this.ready(),
      onMove: (m, d) => this.request(m, d),
    });
    this.update();
    if (this.practice) {
      this.taskHeader();
      if (this.previewExercise) {
        this.busy = true;
        this.later(() => this.commit(this.demo === 'correct' ? 'a1a6' : 'a1a4'), duration(550) + 100);
      }
    } else {
      this.times = { w: this.minutes * 60000, b: this.minutes * 60000 };
      this.since = performance.now();
      this.interval = setInterval(() => this.tick(), 150);
      if (this.demo) this.scenario();
      else this.reply();
    }
  }

  ready() {
    return (
      !this.disposed &&
      !this.finished &&
      !this.busy &&
      !modal.firstChild &&
      !this.future.length &&
      (!this.bot || this.side === this.game.turn())
    );
  }

  speak(text, force = false) {
    const el = $('.bubble');
    if (!force && el.getAttribute('aria-label') === text) return;
    el.setAttribute('aria-label', text);
    // Keep per-letter motion for exercises. During a move, avoid animating
    // a separate blur filter for every glyph while the board is in motion.
    if (!this.practice) {
      el.textContent = text;
      animate(
        el,
        [
          { opacity: 0.6, transform: 'translateY(2px)' },
          { opacity: 1, transform: 'none' },
        ],
        220,
      );
      return;
    }
    el.replaceChildren();
    let i = 0;
    for (const word of text.split(' ')) {
      const part = document.createElement('span');
      for (const ch of word) {
        const letter = document.createElement('span');
        letter.textContent = ch;
        part.append(letter);
        animate(
          letter,
          [
            { opacity: 0, filter: 'blur(1.2px)' },
            { opacity: 1, filter: 'blur(0px)' },
          ],
          240,
          { fill: 'backwards', delay: duration(85 + i++ * (this.practice ? 18 : 8)) },
        );
      }
      el.append(part, ' ');
    }
    animate(
      el,
      [
        { opacity: 0.1, transform: 'translateY(5px) scale(.975)' },
        { opacity: 1, transform: 'translateY(-.8px) scale(1.009)', offset: 0.62 },
        { transform: 'none' },
      ],
      440,
    );
  }

  setProgress(n) {
    $('.progress').setAttribute('aria-valuenow', n);
    $('.progress span').style.width = n * 20 + '%';
  }

  taskHeader() {
    this.setProgress(this.index);
    $('.lesson-card h2').textContent = this.daily
      ? 'Задача дня · ' + this.app.dayName(this.day)
      : `Урок ${this.lesson + 1}. ${lessons[this.lesson].name}`;
    const caption = $('.caption');
    const old = caption.querySelector('b')?.textContent;
    caption.innerHTML = `${this.daily ? 'Задача' : 'Задание'} <i><b>${this.index + 1}</b></i> из 5`;
    if (old) {
      const b = caption.querySelector('b'),
        out = b.cloneNode();
      out.textContent = old;
      b.after(out);
      animate(out, [{ transform: 'translateY(0)' }, { opacity: 0, transform: 'translateY(-14px)' }], 200, {
        easing: curve.productiveExit,
        fill: 'forwards',
      })?.finished.then(() => out.remove());
      if (!duration(1)) out.remove();
      animate(b, [{ opacity: 0, transform: 'translateY(18px)' }, {}], time.moderate, {
        easing: curve.productiveEntrance,
        delay: duration(130),
        fill: 'backwards',
      });
    }
    this.speak(this.tasks[this.index][2], true);
  }

  update() {
    const turn = this.game.turn();
    const arrows = $('.controls div').children;
    for (const [i, name] of ['undo', 'redo'].entries()) {
      const b = arrows[i];
      b.disabled = !!(this.busy || this.finished || !(i ? this.future : this.past).length);
      const src = (b.disabled ? original : '') + name + '.svg';
      if (b.dataset.icon !== src) {
        b.innerHTML = img(src);
        b.dataset.icon = src;
      }
    }
    if (this.practice) return;
    $('.lesson-card h2').textContent = this.bot ? 'Игра против бота' : 'Игра вдвоём';
    const last = this.past.at(-1);
    const viewing = !!this.future.length;
    const caption = viewing
      ? 'История · ход ' + this.past.length + ' из ' + (this.past.length + this.future.length)
      : [this.bot?.name, 'Ход ' + sideName(turn), last?.san].filter(Boolean).join(' · ');
    $('.caption').textContent = caption;
    const line = viewing
      ? 'Нажми стрелку вправо, чтобы вернуться к партии.'
      : this.game.inCheck()
        ? this.game.isCheckmate()
          ? 'Мат!'
          : 'Шах! Защити короля.'
        : this.game.isStalemate()
          ? 'Пат! Нет доступных ходов.'
          : this.bot
            ? turn !== this.side
              ? 'Обдумываю свой ход…'
              : last
                ? 'Твой ход!'
                : 'Первый ход за тобой.'
            : 'Сейчас ход ' + sideName(turn) + '.';
    this.speak(line);
  }

  scenario() {
    if (this.action) {
      this.busy = true;
      this.later(
        () => {
          if (this.demo === 'promotion') {
            this.busy = false;
            this.request({ from: 'g7', to: 'g8', promotion: 'q' });
          } else this.commit(this.action);
        },
        duration(460) + 80,
      );
    }
    if (this.demo === 'timeout') {
      this.times.w = 1100;
      this.tick();
    }
    if (this.demo === 'give') this.surrender();
    if (this.demo === 'offer') this.offer();
  }

  replay() {
    if (this.demo) return new Play(this.options, this.app);
    if (this.finished) return this.showEnd();
    if (this.busy || modal.firstChild) return;
    const last = this.past.at(-1);
    if (last) {
      const before = new Chess(last.before);
      const old = this.board.game;
      this.board.game = before;
      this.board.render();
      this.board.game = old;
      this.busy = true;
      this.later(() => {
        if (this.finished) return;
        this.board.animateMove(last);
        this.busy = false;
      }, duration(340));
    } else if (this.practice) this.taskHeader();
    else {
      [...screen.querySelectorAll('.piece')].forEach((el, i) =>
        animate(el, [{ opacity: 0, transform: 'translateY(10%) scale(.75)' }, {}], 300, {
          delay: duration((i % 8) * 32),
          fill: 'backwards',
        }),
      );
    }
  }

  request(move, release = null) {
    if (!this.ready()) return;
    if (this.daily && this.day !== dayId()) {
      new Play(this.options, this.app);
      sheet(
        '<h2>Появились новые задачи</h2><p>Наступил новый день. Сегодня вас ждут пять задач.</p>' +
          button('go', 'Начать'),
        { go: dismiss },
        { cancel: dismiss },
      );
      return;
    }
    if (!move.promotion) return this.commit(move, release);
    const choices = ['q', 'r', 'b', 'n'];
    const actions = Object.fromEntries(
      choices.map((type) => [
        type,
        () => {
          dismiss();
          this.commit({ from: move.from, to: move.to, promotion: type });
        },
      ]),
    );
    sheet(
      `<h2>Выбери фигуру для превращения</h2>` +
        choices
          .map(
            (type) =>
              `<button class="promote" data-go="${type}"><i>${picture(this.game.turn(), type)}</i>${pieceNames[type]}</button>`,
          )
          .join(''),
      actions,
      { cancel: dismiss },
    );
  }

  commit(input, release = null) {
    if (this.disposed || this.finished) return;
    if (!this.practice) this.tick();
    if (this.finished) return;
    const m = this.game.move(input);
    this.past.push(m);
    this.board.animateMove(m, release);
    this.busy = false;
    if (this.practice) return this.grade(m);
    this.update();
    this.tick();
    const reason = this.game.isCheckmate()
      ? 'Мат'
      : this.game.isStalemate()
        ? 'Пат'
        : this.game.isInsufficientMaterial()
          ? 'Недостаточно фигур для мата'
          : this.game.isThreefoldRepetition()
            ? 'Троекратное повторение'
            : this.game.isDrawByFiftyMoves()
              ? 'Правило 50 ходов'
              : '';
    if (reason) this.end(reason, this.game.isCheckmate() ? m.color : null);
    else this.reply();
  }

  reply() {
    if (!this.bot || this.game.turn() === this.side || this.finished) return;
    this.busy = true;
    this.update();
    const fen = this.game.fen(),
      start = performance.now();
    let scheduled = false;
    const respond = (action) => {
      if (scheduled || this.disposed || this.finished) return;
      scheduled = true;
      this.later(
        () => {
          if (this.game.fen() === fen) this.commit(action);
        },
        Math.max(0, 500 + duration(200) - performance.now() + start),
      );
    };
    const fallback = () => respond(this.game.moves()[0]);
    try {
      this.worker ??= new Worker(new URL('./engine.js', import.meta.url), { type: 'module' });
      this.worker.onmessage = ({ data }) => respond(data);
      this.worker.onerror = fallback;
      this.worker.postMessage({ fen, level: this.options.level });
    } catch {
      fallback();
    }
  }

  tick() {
    if (this.disposed || this.practice || this.finished) return;
    const now = performance.now();
    const turn = this.future.length ? opposite(this.future[0].color) : this.game.turn();
    this.times[turn] -= now - this.since;
    this.since = now;
    const t = $('.timer');
    const clock = t.querySelector('span');
    const time = timeString(this.times[turn]);
    if (clock.textContent !== time) clock.textContent = time;
    t.classList.toggle('low', this.times[turn] < 30000);
    const label = 'Белые ' + timeString(this.times.w) + ' · Чёрные ' + timeString(this.times.b);
    if (t.title !== label) t.title = label;
    if (this.times[turn] <= 0) {
      while (this.future.length) this.past.push(this.game.move(this.future.pop()));
      this.board.render(this.past.at(-1));
      const canWin = this.game
        .board()
        .flat()
        .some((p) => p && p.color !== turn && p.type !== 'k');
      this.end('Время вышло', canWin ? opposite(turn) : null);
    }
  }

  history(direction) {
    if (this.busy || this.finished) return;
    this.tick();
    if (this.finished) return;
    if (direction < 0 && this.past.length) {
      const m = this.game.undo();
      this.past.pop();
      this.future.push(m);
      this.board.animateMove(m, null, true, this.past.at(-1) || null);
    } else if (direction > 0 && this.future.length) {
      const m = this.game.move(this.future.pop());
      this.past.push(m);
      this.board.animateMove(m);
    }
    this.update();
  }

  hint() {
    if (!this.ready()) return;
    const [, answer, prompt] = this.tasks[this.index];
    this.board.hint(answer);
    this.speak(prompt, true);
  }

  grade(move) {
    this.busy = true;
    this.update();
    const [, answer, prompt] = this.tasks[this.index];
    const correct = uci(move) === answer || (prompt.includes('мат') && this.game.isCheckmate());
    const close = !!move.captured && !correct;
    if (correct) {
      this.setProgress(this.index + 1);
      if (!this.demo) {
        const today = dayId();
        completeTask(this.data, this.lesson, this.day, this.index + 1, today);
        if (this.index === 4 && (!this.daily || this.day === today))
          recordTitles(this.data, { lesson: this.lesson }, today);
        save(this.data);
      }
    }
    this.later(() => {
      if (!correct) this.board.reject(move.to);
      const label = correct ? 'Верный ход' : close ? 'Неплохо, но можно лучше' : 'Неверный ход';
      const go = correct ? (this.index === 4 ? 'ОК' : 'Ого, погнали дальше') : 'Попробовать ещё раз';
      const proceed = () => {
        if (this.closing) return;
        this.closing = true;
        animate($('.sheet'), [{}, { transform: 'translateY(110%)' }], time.moderate, {
          fill: 'forwards',
          easing: curve.expressiveExit,
        });
        this.later(() => {
          this.closing = false;
          dismiss();
          this.busy = false;
          this.past = [];
          if (!correct) {
            this.game.undo();
            this.board.animateMove(move, null, true, null);
            this.update();
            return;
          }
          if (this.index === 4) return this.app.result(this.daily ? 'daily' : 'lesson', !!this.demo);
          if (this.daily && this.day !== dayId()) return new Play(this.options, this.app);
          this.game.load(position(this.tasks[++this.index][0]));
          this.board.render();
          this.taskHeader();
          this.update();
        }, duration(time.moderate));
      };
      sheet(
        `<h2>${img((correct ? 'correct' : close ? 'better' : 'wrong') + '.svg')}${label}</h2>${button('next', go)}`,
        { next: proceed },
        { plain: true, cancel: proceed },
      );
    }, duration(340));
  }

  back() {
    if (this.practice) {
      if (this.daily || this.demo) this.app.home();
      else this.app.map();
    } else if (this.finished || this.demo) this.app.home();
    else this.surrender();
  }

  menu() {
    if (this.finished) return this.showEnd();
    const history = [...this.past, ...this.future.slice().reverse()];
    const list = history.map((m, i) => (i % 2 ? '' : i / 2 + 1 + '. ') + m.san).join('  ');
    sheet(
      `<h2>${this.minutes === 5 ? 'Блиц' : 'Рапид'} · ${this.minutes} мин</h2><div class="clocks"><span>Белые · ${timeString(this.times.w)}</span><span>Чёрные · ${timeString(this.times.b)}</span></div>
      ${list ? `<p class="notation">${list}</p>` : ''}
      ${button('resume', 'Продолжить игру')}${button('draw', 'Предложить ничью', 'link')}${button('give', 'Сдаться', 'link')}`,
      { resume: dismiss, draw: () => this.offer(), give: () => this.surrender() },
      { cancel: dismiss },
    );
  }

  offer() {
    const decide = () => {
      if (this.bot && this.past.length + this.future.length < 12) {
        sheet(
          `<h2>Соперник отклонил ничью</h2>${button('resume', 'Продолжить игру')}`,
          { resume: dismiss },
          { cancel: dismiss },
        );
      } else {
        while (this.future.length) this.past.push(this.game.move(this.future.pop()));
        this.board.render(this.past.at(-1));
        this.end('Ничья по соглашению', null);
      }
    };
    sheet(
      `<h2>${this.bot ? 'Предложить ничью?' : 'Соперник предлагает ничью'}</h2>
      ${button('yes', this.bot ? 'Предложить' : 'Принять')}${button('no', this.bot ? 'Отмена' : 'Отклонить', 'link')}`,
      { yes: decide, no: dismiss },
      { cancel: dismiss },
    );
  }

  surrender() {
    const started = this.demo || this.past.length + this.future.length > 0;
    sheet(
      `<h2>${started ? 'Сдаётесь?' : 'Закончить партию?'}</h2>
      <p>${started ? 'Сопернику будет засчитана победа.' : 'Вы ещё не сделали ход.'}</p>
      ${button('resume', 'Продолжить игру')}${button('give', started ? 'Сдаться' : 'Выйти на главную', 'link')}`,
      {
        resume: dismiss,
        give: () => {
          if (!started) return this.app.home();
          while (this.future.length) this.past.push(this.game.move(this.future.pop()));
          this.board.render(this.past.at(-1));
          this.end('Сдача', opposite(this.bot ? this.side : this.game.turn()));
        },
      },
      { cancel: dismiss },
    );
  }

  end(reason, winner) {
    if (this.finished) return;
    this.finished = true;
    this.worker?.terminate();
    clearInterval(this.interval);
    dismiss();
    this.update();
    const outcome = !winner ? 'draw' : this.bot ? (winner === this.side ? 'win' : 'loss') : winner;
    this.outcome = outcome;
    this.reason = reason;
    this.summary = winner ? (winner === 'w' ? 'Белые победили' : 'Чёрные победили') : 'Ничья';
    $('.lesson-card h2').textContent = reason;
    $('.caption').textContent = this.summary;
    this.speak(this.summary + '!');
    if (!this.demo) {
      this.data.games++;
      if (!winner) this.data.draws++;
      if (outcome === 'win') this.data.wins++;
      const today = dayId();
      credit(this.data, 'Партия', today);
      recordTitles(
        this.data,
        { outcome, bot: this.bot?.id, side: this.side, minutes: this.minutes, moves: this.past },
        today,
      );
      save(this.data);
    }
    this.later(() => this.showEnd(), duration(720) + 130);
  }
  showEnd() {
    const more = () => this.app.result(this.outcome, !!this.demo);
    sheet(
      `<h2>${this.reason} · ${this.summary.toLowerCase()}</h2>
      ${button('next', 'К результату')}<div class="row">${button('board', 'К доске', 'link')}${button('again', 'Реванш', 'link')}</div>`,
      { next: more, board: dismiss, again: () => new Play({ ...this.options, demo: undefined }, this.app) },
      { cancel: dismiss, plain: true },
    );
  }
}
