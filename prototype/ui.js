import { curve, time } from './motion.js';
import { animate, duration } from './board.js';

export const $ = (sel) => document.querySelector(sel);
export const screen = $('#screen');
export const modal = $('#modal');
export const img = (name, cls = '') =>
  `<img class="${cls}" alt="" draggable="false" src="${name.includes('/') ? name : 'assets/' + name}">`;
export const original = '../adaptivy/chess-marathon/game/assets/';
export const status = `<div class="status" aria-hidden="true">${img('../gift-appearance/assets/time.svg')}${img('../gift-appearance/assets/signal-wifi.svg')}${img('../gift-appearance/assets/battery.svg')}</div>`;
export const back = `<button class="back" aria-label="Назад" data-go="back">${img(original + 'back.svg')}</button>`;
export const bar = (content = '') => status + `<div class="bar">${back}${content}</div>`;
export const tabs = (active) =>
  `<nav class="tabs">${['Игра', 'Титулы', 'Профиль']
    .map((name, i) => {
      const id = ['home', 'titles', 'profile'][i];
      const icon =
        i === 0
          ? active === 'home'
            ? 'play'
            : 'play-muted'
          : i === 1 && active === 'titles'
            ? 'titles-active'
            : id;
      return `<button data-go="${id}" aria-pressed="${id === active}">${img(icon + '.svg')}${name}</button>`;
    })
    .join('')}</nav><i class="indicator"></i>`;
let dispose, cancelSheet, replay;

export function bind(root, handlers) {
  for (const button of root.querySelectorAll('[data-go]')) {
    if (handlers[button.dataset.go]) button.onclick = () => handlers[button.dataset.go](button);
  }
}
export function display(name, markup, { cleanup, repeat, handlers = {}, active = name } = {}) {
  dispose?.();
  dispose = cleanup;
  dismiss();
  const sameDemo = screen.dataset.demo && name === 'home' && screen.className === name;
  delete screen.dataset.demo;
  screen.className = name;
  screen.innerHTML = markup;
  screen.scrollTop = 0;
  bind(screen, handlers);
  for (const b of document.querySelectorAll('#switcher button'))
    b.setAttribute('aria-pressed', String(b.dataset.go === active));
  replay = repeat;
  $('#replay').disabled = !repeat;
  if (name !== 'map' && !sameDemo) animate(screen, [{ opacity: 0.55 }, { opacity: 1 }], time.moderate);
}
export function dismiss() {
  cancelSheet = null;
  screen.inert = false;
  modal.replaceChildren();
}
export function sheet(content, handlers, { cancel, plain = false } = {}) {
  const focus = document.activeElement;
  screen.inert = true;
  function close() {
    const curtain = modal.firstChild;
    dismiss();
    focus?.focus({ preventScroll: true });
    if (!curtain || !duration(1)) return;
    curtain.inert = true;
    curtain.style.pointerEvents = 'none';
    $('#device').append(curtain);
    animate(curtain.firstChild, [{}, { transform: 'translateY(102%)' }], time.moderate, {
      easing: curve.expressiveExit,
    });
    animate(curtain, [{ opacity: 1 }, { opacity: 0 }], time.moderate).finished.then(
      () => curtain.remove(),
      () => curtain.remove(),
    );
  }
  if (cancel === dismiss) cancel = close;
  cancelSheet = cancel;
  modal.innerHTML = `<div class="curtain ${plain ? 'plain' : ''}"><div class="sheet" role="dialog" aria-modal="true" aria-label="Действия"><i></i>${content}</div></div>`;
  bind(
    modal,
    Object.fromEntries(Object.entries(handlers).map(([id, fn]) => [id, fn === dismiss ? close : fn])),
  );
  const c = modal.firstChild;
  c.onclick = (e) => {
    if (e.target === c) cancel?.();
  };
  let y;
  c.firstChild.onpointerdown = (e) => {
    y = e.clientY;
  };
  c.firstChild.onpointerup = (e) => {
    if (e.clientY - y > 50) cancel?.();
  };
  modal.querySelector('button')?.focus({ preventScroll: true });
  animate(c.firstChild, [{ transform: 'translateY(102%)' }, { transform: 'translateY(0)' }], time.slow, {
    easing: curve.expressiveEntrance,
  });
}
export function pressed(group, idx) {
  for (const [i, b] of [...group.querySelectorAll('button')].entries())
    b.setAttribute('aria-pressed', String(i === idx));
}
export function controls(groups, actions) {
  $('#switcher').innerHTML = groups
    .map(
      ([title, list]) =>
        `<section><h2>${title}</h2><div class="grid">${Object.entries(list)
          .map(([id, label]) => `<button data-go="${id}">${label}</button>`)
          .join('')}</div></section>`,
    )
    .join('');
  bind(
    $('#switcher'),
    Object.fromEntries(
      Object.entries(actions).map(([key, fn]) => [
        key,
        () => {
          fn();
          if (matchMedia('(max-width:760px)').matches)
            window.scrollTo({ top: 0, behavior: duration(1) ? 'smooth' : 'instant' });
        },
      ]),
    ),
  );
  for (const [i, b] of [...document.querySelectorAll('[data-rate]')].entries())
    b.onclick = () => {
      document.body.dataset.rate = b.dataset.rate;
      document.body.style.setProperty('--factor', 1 / b.dataset.rate);
      pressed(b.parentElement, i);
    };
  $('#replay').onclick = () => {
    replay?.();
    window.scrollTo(0, 0);
  };
  $('#hide').onclick = () => {
    $('#show').hidden = false;
    $('#admin').hidden = true;
    window.scrollTo(0, 0);
  };
  $('#show').onclick = () => {
    $('#show').hidden = true;
    $('#admin').hidden = false;
    $('#admin').scrollIntoView({ block: 'nearest' });
  };
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (modal.firstChild) cancelSheet?.();
      else if ($('#show').hidden === false) $('#show').click();
      else if (!screen.querySelector('.chosen')) screen.querySelector('[data-go=back]')?.click();
    }
  });
}

function fit() {
  document.body.style.setProperty('--fit', Math.max(0.66, Math.min(1, (innerHeight - 32) / 816)));
}
window.addEventListener('resize', fit);
fit();
