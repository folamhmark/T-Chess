import { SQUARES } from './vendor/chess.js';

export const pieceNames = { k: 'Король', q: 'Ферзь', r: 'Ладья', b: 'Слон', n: 'Конь', p: 'Пешка' };
export const picture = (color, type) => `<img draggable="false" alt="" src="assets/${color}${type}.svg">`;
const cols = 'abcdefgh';
const rank = (s) => Number(s[1]);
const file = (s) => cols.indexOf(s[0]);
const away = (a, b, side) => (a - b) * 100 * side + '%';
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
export const duration = (n) => (reduced.matches ? 0 : n / Number(document.body.dataset.rate || 1));
export function animate(el, frames, ms, options = {}) {
  if (!el || !duration(ms)) return;
  return el.animate(frames, { duration: duration(ms), easing: 'cubic-bezier(.22,.85,.3,1)', ...options });
}

export class Board {
  constructor(el, game, { onMove, canMove, side }) {
    this.el = el;
    this.game = game;
    this.onMove = onMove;
    this.canMove = canMove;
    this.cells = {};
    this.reverse = side === 'b';
    this.moves = [];
    for (const s of this.reverse ? [...SQUARES].reverse() : SQUARES) {
      const cell = document.createElement('button');
      cell.type = 'button';
      cell.className = 'cell ' + ((file(s) + rank(s)) % 2 ? 'dark' : 'light');
      cell.dataset.square = s;
      el.append(cell);
      this.cells[s] = cell;
      cell.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
          e.stopPropagation();
          this.clear();
        }
        const delta = { ArrowDown: 8, ArrowUp: -8, ArrowLeft: -1, ArrowRight: 1 }[e.key];
        if (delta) {
          e.preventDefault();
          el.children[(Array.prototype.indexOf.call(el.children, cell) + delta + 64) % 64].focus();
        }
      });
      cell.addEventListener('click', (e) => {
        if (!e.detail && canMove()) this.choose(s);
      });
    }
    el.addEventListener('pointerdown', (e) => this.down(e));
    el.addEventListener('pointermove', (e) => this.move(e));
    el.addEventListener('pointerup', (e) => this.up(e));
    el.addEventListener('pointercancel', () => this.clear());
    this.render();
  }

  render(last) {
    this.clear();
    const check = this.game.inCheck();
    for (const [s, c] of Object.entries(this.cells)) {
      const p = this.game.get(s);
      const danger = check && p?.type === 'k' && this.game.turn() === p.color;
      c.classList.toggle('danger', danger);
      c.classList.toggle('recent', last?.to === s || last?.from === s);
      c.classList.toggle('occupied', !!p);
      c.setAttribute(
        'aria-label',
        s + (p ? ', ' + pieceNames[p.type] + (p.color === 'b' ? ', чёрные' : ', белые') : ''),
      );
      const id = p ? p.color + p.type : '';
      if (c.dataset.piece !== id) {
        c.innerHTML = p ? `<span class="piece">${picture(p.color, p.type)}</span>` : '';
        c.dataset.piece = id;
      }
    }
  }

  clear() {
    this.selected = null;
    this.moves = [];
    if (this.drag) {
      this.drag.piece.style.transform = '';
      this.drag = null;
    }
    for (const c of Object.values(this.cells)) {
      c.classList.remove('chosen', 'target', 'take', 'forbidden', 'dragging', 'over', 'hinted', 'goal');
      c.setAttribute('aria-pressed', 'false');
    }
  }

  select(s) {
    this.clear();
    const piece = this.game.get(s);
    if (piece?.color !== this.game.turn()) return;
    this.moves = this.game.moves({ square: s, verbose: true });
    this.selected = s;
    const c = this.cells[s];
    c.classList.add('chosen');
    c.setAttribute('aria-pressed', 'true');
    animate(
      c.firstElementChild,
      [
        { transform: 'scale(1)' },
        { transform: 'translateY(-7%) scale(1.13)' },
        { transform: 'translateY(-4%) scale(1.06)' },
      ],
      180,
    );
    if (piece.type === 'k') {
      for (const dst of SQUARES) {
        if (
          Math.max(Math.abs(file(s) - file(dst)), Math.abs(rank(s) - rank(dst))) === 1 &&
          !this.game.get(dst) &&
          !this.moves.some((m) => m.to === dst)
        )
          this.cells[dst].classList.add('forbidden');
      }
    }
    for (const m of this.moves) this.cells[m.to].classList.add(m.captured ? 'take' : 'target');
  }

  hint(uci) {
    const from = uci.slice(0, 2),
      to = uci.slice(2, 4);
    this.select(from);
    this.cells[from].classList.add('hinted');
    this.cells[to].classList.add('goal');
  }

  choose(s, dragged = false) {
    const move = this.moves.find((m) => m.to === s);
    if (move) {
      this.clear();
      this.onMove(move, dragged);
    } else if (this.selected === s) this.clear();
    else if (this.game.get(s)?.color === this.game.turn()) this.select(s);
    else {
      if (this.selected) this.reject(s);
      this.clear();
    }
  }

  down(e) {
    if (!this.canMove() || !e.isPrimary || e.button !== 0) return;
    const c = e.target.closest('.cell');
    if (!c) return;
    e.preventDefault();
    const s = c.dataset.square;
    if (this.game.get(s)?.color !== this.game.turn()) {
      this.choose(s);
      return;
    }
    const selected = this.selected === s && !c.classList.contains('hinted');
    this.select(s);
    this.el.setPointerCapture(e.pointerId);
    this.drag = { piece: c.firstElementChild, c, x: e.clientX, y: e.clientY, id: e.pointerId, selected };
  }

  move(e) {
    const d = this.drag;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x,
      dy = e.clientY - d.y;
    if (!d.active && Math.hypot(dx, dy) < 5) return;
    if (!d.active) {
      d.active = true;
      d.piece.getAnimations().forEach((a) => a.cancel());
      d.c.classList.add('dragging');
    }
    const width = d.c.getBoundingClientRect().width;
    d.piece.style.transform = `translate(${(dx * 100) / width}%,${(dy * 100) / width}%) scale(1.19)`;
    d.hover?.classList.remove('over');
    d.hover = document.elementFromPoint(e.clientX, e.clientY)?.closest('.cell');
    if (d.hover !== d.c) d.hover?.classList.add('over');
  }

  up(e) {
    const d = this.drag;
    if (!d || d.id !== e.pointerId) return;
    this.drag = null;
    d.piece.style.transform = '';
    d.c.classList.remove('dragging');
    d.hover?.classList.remove('over');
    if (!this.canMove()) return this.clear();
    if (!d.active) {
      if (d.selected) this.clear();
      return;
    }
    const s = document.elementFromPoint(e.clientX, e.clientY)?.closest('.cell')?.dataset.square;
    if (s && s !== this.selected) this.choose(s, true);
    else this.clear();
  }

  reject(s) {
    const c = this.cells[s];
    animate(c, [{ backgroundColor: '#ffb2b2' }, {}], 440);
    animate(
      c.firstElementChild || c,
      { transform: ['none', 'translateX(-8%)', 'translateX(7%)', 'translateX(-4%)', 'none'] },
      285,
      { easing: 'ease-in-out' },
    );
  }

  animateMove(move, dragged = false, backwards = false, last = move) {
    const { from, to, promotion, flags } = move;
    const leap = !dragged && move.piece === 'n';
    const ms = dragged ? 105 : leap ? 285 : 230;
    const taken = flags.includes('e') ? to[0] + from[1] : to;
    const ghost = !backwards && move.captured ? this.cells[taken].firstElementChild?.cloneNode(true) : null;
    this.render(last);
    const glide = (a, b, king = false) => {
      if (backwards) [a, b] = [b, a];
      const piece = this.cells[b].firstElementChild;
      if (!piece) return;
      const side = this.reverse ? -1 : 1;
      const x = away(file(a), file(b), side),
        y = away(rank(b), rank(a), side);
      const start = dragged ? 'scale(1.15)' : `translate(${x},${y}) scale(1)`;
      piece.getAnimations().forEach((a) => a.cancel());
      // The knight clears the middle of its path. Other pieces glide on a
      // straight line, with the rook just behind the king during castling.
      const rise = leap
        ? [
            {
              transform: `translate(${parseFloat(x) * 0.48}%, ${parseFloat(y) * 0.48 - 28}%) scale(1.16)`,
              zIndex: 6,
              offset: 0.39,
              easing: 'cubic-bezier(.28,.2,.3,1)',
            },
          ]
        : [];
      const animation = animate(
        piece,
        [
          {
            transform: start,
            zIndex: king ? 6 : 5,
            easing: leap ? 'ease-out' : 'cubic-bezier(.22,.65,.25,1)',
          },
          ...rise,
          { transform: 'scale(1.055,.95)', zIndex: 5, offset: 0.78 },
          { transform: 'scale(1)', zIndex: 4 },
        ],
        ms,
        { easing: 'linear', delay: king ? 0 : duration(45), fill: 'backwards' },
      );
      if (promotion && !backwards) {
        const promoted = piece.firstElementChild;
        const pawn = new Image();
        pawn.src = 'assets/' + move.color + 'p.svg';
        pawn.alt = '';
        if (animation) {
          promoted.style.opacity = '0';
          piece.append(pawn);
          animation.finished
            .catch(() => {})
            .then(() => {
              pawn.remove();
              promoted.style.opacity = '';
              animate(promoted, { transform: ['scale(.25)', 'scale(1.3)', 'scale(1)'] }, 300);
            });
        }
      }
    };
    glide(from, to, true);
    if (flags.includes('k')) glide('h' + from[1], 'f' + from[1]);
    if (flags.includes('q')) glide('a' + from[1], 'd' + from[1]);
    if (ghost) {
      ghost.classList.add('ghost');
      this.cells[taken].append(ghost);
      const vanish = animate(
        ghost,
        [
          { transform: 'scale(1)' },
          { transform: 'scale(1.12)', offset: 0.28 },
          { transform: 'scale(.16) rotate(13deg)', opacity: 0 },
        ],
        205,
        { delay: duration(ms * 0.42), fill: 'forwards' },
      );
      if (vanish) vanish.finished.catch(() => {}).then(() => ghost.remove());
      else ghost.remove();
    }
    if (!backwards && (move.captured || promotion)) this.burst(this.cells[to], ms * 0.72);
    if (!backwards && move.san.endsWith('#')) {
      this.burst(this.cells[to], ms + 160);
      animate(
        this.el,
        [{ transform: 'scale(1)' }, { transform: 'scale(1.014)' }, { transform: 'scale(1)' }],
        360,
        { delay: duration(ms) },
      );
    }
    if (this.game.inCheck()) {
      animate(
        this.el.querySelector('.danger .piece'),
        { transform: ['none', 'rotate(-10deg)', 'rotate(9deg)', 'rotate(-5deg)', 'none'] },
        360,
        { delay: duration(ms), easing: 'ease-in-out' },
      );
    }
  }

  burst(cell, wait) {
    if (!duration(1)) return;
    for (let i = 0; i < 9; i++) {
      const dot = document.createElement('i');
      const a = (i / 9) * 2 * Math.PI;
      cell.append(dot);
      const end = `translate(${Math.cos(a) * 680}%,${Math.sin(a) * 680}%) scale(.3)`;
      animate(
        dot,
        [
          { opacity: 0, transform: 'scale(.3)' },
          { opacity: 1, offset: 0.2 },
          { opacity: 0, transform: end },
        ],
        425,
        { delay: duration(wait) },
      )
        .finished.catch(() => {})
        .then(() => dot.remove());
    }
  }
}
