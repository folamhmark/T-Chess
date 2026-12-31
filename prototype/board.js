import { curve } from './motion.js';
import { SQUARES } from './vendor/chess.js';

export const pieceNames = { k: 'Король', q: 'Ферзь', r: 'Ладья', b: 'Слон', n: 'Конь', p: 'Пешка' };
export const picture = (color, type) => `<img draggable="false" alt="" src="assets/${color}${type}.svg">`;
const cols = 'abcdefgh';
const rank = (s) => Number(s[1]);
const file = (s) => cols.indexOf(s[0]);
const livePiece = (cell) => cell.querySelector('.piece:not(.ghost)');
const pose = (x, y, scale = 1) => `translate(${x}%,${y}%) scale(${scale})`;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
export const duration = (n) => (reduced.matches ? 0 : n / Number(document.body.dataset.rate || 1));
export function animate(el, frames, ms, options = {}) {
  if (!el || !duration(ms)) return;
  return el.animate(frames, { duration: duration(ms), easing: curve.productiveStandard, ...options });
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
    this.checkShake?.cancel();
    this.clear();
    const check = this.game.inCheck();
    for (const [s, c] of Object.entries(this.cells)) {
      const p = this.game.get(s);
      const danger = check && p?.type === 'k' && this.game.turn() === p.color;
      c.classList.toggle('danger', danger);
      c.classList.toggle('recent', last?.to === s || last?.from === s);
      c.classList.toggle('occupied', !!p);
      const id = p ? p.color + p.type : '';
      if (c.dataset.piece === id) continue;
      c.setAttribute(
        'aria-label',
        s + (p ? ', ' + pieceNames[p.type] + (p.color === 'b' ? ', чёрные' : ', белые') : ''),
      );
      c.innerHTML = p ? `<span class="piece">${picture(p.color, p.type)}</span>` : '';
      c.dataset.piece = id;
    }
  }

  clear() {
    this.selected = null;
    this.moves = [];
    if (this.drag) {
      this.drag.piece.style.transform = '';
      this.drag = null;
    }
    for (const c of this.el.querySelectorAll(
      '.chosen,.target,.take,.forbidden,.dragging,.over,.hinted,.goal',
    )) {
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
    if (piece.type === 'k') this.checkShake?.cancel();
    c.classList.add('chosen');
    c.setAttribute('aria-pressed', 'true');
    animate(
      livePiece(c),
      [
        { transform: 'scale(1)' },
        { transform: 'translateY(-7%) scale(1.13)' },
        { transform: 'translateY(-4%) scale(1.06)' },
      ],
      180,
      { easing: curve.productiveStandard },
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
      // Start at the last displayed position, even on a quick tap or off-centre drop.
      const piece = livePiece(this.cells[move.from]).getBoundingClientRect();
      const dest = this.cells[s].getBoundingClientRect();
      const release = {
        x: ((piece.x - dest.x + (piece.width - dest.width) / 2) * 100) / dest.width,
        y: ((piece.y - dest.y + (piece.height - dest.height) / 2) * 100) / dest.height,
        scale: piece.width / dest.width,
        dragged,
      };
      this.clear();
      this.onMove(move, release);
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
    this.drag = { piece: livePiece(c), c, x: e.clientX, y: e.clientY, id: e.pointerId, selected };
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
    const width = (d.width ??= d.c.getBoundingClientRect().width);
    d.piece.style.transform = `translate(${(dx * 100) / width}%,${(dy * 100) / width}%) scale(1.19)`;
    const hover = document.elementFromPoint(e.clientX, e.clientY)?.closest('.cell');
    if (hover !== d.hover) {
      d.hover?.classList.remove('over');
      d.hover = hover;
      if (hover !== d.c) hover?.classList.add('over');
    }
  }

  up(e) {
    const d = this.drag;
    if (!d || d.id !== e.pointerId) return;
    if (!this.canMove()) return this.clear();
    if (!d.active) {
      this.drag = null;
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

  animateMove(move, release = null, backwards = false, last = move) {
    const { from, to, promotion, flags } = move;
    const leap = !release?.dragged && move.piece === 'n';
    const ms = release?.dragged ? 125 : leap ? 300 : 250;
    const taken = flags.includes('e') ? to[0] + from[1] : to;
    const ghost = !backwards && move.captured ? livePiece(this.cells[taken])?.cloneNode(true) : null;
    this.render(last);
    const glide = (a, b, main = false) => {
      if (backwards) [a, b] = [b, a];
      const piece = livePiece(this.cells[b]);
      if (!piece) return;
      const side = this.reverse ? -100 : 100;
      const { x, y, scale } =
        main && release
          ? release
          : {
              x: (file(a) - file(b)) * side,
              y: (rank(b) - rank(a)) * side,
              scale: 1,
            };
      piece.getAnimations().forEach((a) => a.cancel());
      const layer = main ? 'moving' : 'rook-shift';
      piece.classList.add(layer);
      // Keep the glide on the compositor. Sample a shallow arc for the knight
      // so it clears its neighbours and changes direction gradually at the top.
      const frames = [{ transform: pose(x, y, scale) }];
      if (leap) {
        for (let i = 1; i < 8; i++) {
          const t = i / 8;
          const lift = 4 * t * (1 - t);
          frames.push({
            transform: pose(x * (1 - t), y * (1 - t) - 24 * lift, scale * (1 - t) + t + 0.1 * lift),
            offset: t * 0.88,
          });
        }
      }
      frames.push({ transform: pose(0, 0, '1.025,.98'), offset: 0.88 }, { transform: pose(0, 0) });
      const animation = animate(piece, frames, ms, {
        easing: curve.productiveStandard,
        delay: main ? 0 : duration(38),
        fill: 'backwards',
      });
      const reset = () => piece.classList.remove(layer);
      if (animation) animation.finished.then(reset, reset);
      else reset();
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
      ghost.className = 'piece ghost';
      this.cells[taken].append(ghost);
      const vanish = animate(
        ghost,
        [
          { transform: 'scale(1)', opacity: 1 },
          { transform: 'scale(.93)', opacity: 0.84, offset: 0.32 },
          { transform: 'scale(.58)', opacity: 0 },
        ],
        225,
        {
          delay: duration(release?.dragged ? 0 : ms * 0.33),
          easing: curve.productiveStandard,
          fill: 'forwards',
        },
      );
      if (vanish) vanish.finished.catch(() => {}).then(() => ghost.remove());
      else ghost.remove();
    }
    if (!backwards && (move.captured || promotion)) this.burst(this.cells[to], ms * 0.62);
    if (!backwards && move.san.endsWith('#')) {
      this.burst(this.cells[to], ms + 160);
      animate(
        this.el,
        [{ transform: 'scale(1)' }, { transform: 'scale(1.014)' }, { transform: 'scale(1)' }],
        360,
        { delay: duration(ms) },
      );
    }
    if (!backwards && this.game.inCheck()) {
      // The king stays upright. Ease into each reversal and settle at centre.
      this.checkShake = animate(
        this.el.querySelector('.danger .piece img'),
        [0, -7, 6, -4, 2, 0].map((x) => ({ transform: `translateX(${x}%)`, easing: 'ease-in-out' })),
        540,
        { delay: duration(ms), easing: 'linear' },
      );
    }
  }

  burst(cell, wait) {
    if (!duration(1)) return;
    for (let i = 0; i < 7; i++) {
      const dot = document.createElement('i');
      const a = (i / 7) * 2 * Math.PI;
      cell.append(dot);
      const end = `translate(${Math.cos(a) * 565}%,${Math.sin(a) * 565}%) scale(.3)`;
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
