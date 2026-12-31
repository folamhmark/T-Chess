import { chromium } from 'playwright';
import { strict as assert } from 'node:assert';
import { lessons, dailySet } from '../content.js';
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined });
const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
const errors = [];
page.on('pageerror', (e) => {
  errors.push(e.message);
  console.error(e.message);
});
page.on('response', (r) => {
  if (r.status() >= 400) errors.push(r.url());
});
page.setDefaultTimeout(12000);
const screen = page.locator('#device');
const admin = (k) => page.locator('#switcher [data-go="' + k + '"]').click();
const tap = (k) =>
  screen
    .locator('[data-go="' + k + '"]')
    .first()
    .click();
const modal = (k) => page.locator('#modal [data-go="' + k + '"]').click();
const sq = (s) => screen.locator('[data-square="' + s + '"]');
const piece = (s) => sq(s).getAttribute('data-piece');
const move = async (a) => {
  await sq(a.slice(0, 2)).click();
  await sq(a.slice(2, 4)).click();
  if (a[4]) await modal(a[4]);
};
const stats = () => page.evaluate(() => JSON.parse(localStorage.getItem('t-chess.prototype.v2')));
const end = async () => {
  await page.waitForSelector('#screen.result');
  await tap('next');
  await page.waitForSelector('#screen.home');
};
const checkAssets = async () => {
  const broken = await page.evaluate(async () => {
    const imgs = Array.from(document.querySelectorAll('#device img'));
    await Promise.all(imgs.map((el) => el.decode().catch(() => {})));
    return imgs.filter((el) => !el.naturalWidth || !el.clientHeight || !el.clientWidth).map((el) => el.src);
  });
  assert.deepEqual(broken, []);
};
try {
  await page.goto(process.env.URL || 'http://127.0.0.1:8071/prototype/');
  await checkAssets();
  assert.equal(await page.title(), '2.0');
  const heading = async (selector, size, spacing) => {
    const css = await screen.locator(selector).evaluate((el) => {
      const s = getComputedStyle(el);
      return [
        s.fontFamily.split(',')[0].replaceAll('"', ''),
        s.fontWeight,
        parseFloat(s.fontSize),
        s.letterSpacing,
      ];
    });
    assert.equal(css[0], 'SF Pro Display');
    assert.equal(css[1], '700');
    assert(Math.abs(css[2] - size) < 0.1);
    assert.equal(css[3], spacing);
  };
  await heading('.daily-card b', 20, '0.38px');
  assert.equal(await screen.locator('.snowfall').isVisible(), false);
  await admin('local');
  await heading('.lesson-card h2', 20, '0.38px');
  assert.equal(await screen.locator('.snowfall').count(), 0);
  const paint = (square, pseudo) =>
    sq(square).evaluate((el, ps) => {
      const css = getComputedStyle(el, ps);
      return {
        background: css.backgroundColor,
        image: css.backgroundImage,
        shadow: css.boxShadow,
        width: css.width,
        radius: css.borderRadius,
      };
    }, pseudo);
  assert.equal((await paint('a8')).background, 'rgb(237, 243, 255)');
  assert.equal((await paint('a7')).background, 'rgb(191, 213, 245)');
  await sq('e2').click();
  assert.equal((await paint('e2', '::before')).background, 'rgb(32, 74, 128)');
  const target = await paint('e4', '::before');
  assert.equal(target.width, (await paint('e4')).width);
  assert.equal(target.radius, (await paint('e4')).radius);
  assert.equal(target.background, 'rgba(0, 0, 0, 0)');
  assert.match(target.image, /^linear-gradient\(/);
  assert.match(target.image, /rgba\(166, 225, 205, 0\./);
  assert.match(target.shadow, /rgba\(166, 225, 205,/);
  assert.deepEqual(await paint('e3', '::before'), target);
  await sq('e3').hover();
  assert.notEqual((await paint('e3', '::before')).shadow, target.shadow);
  await sq('e3').click();
  assert.deepEqual(await paint('e2'), await paint('e3'));
  assert.equal((await paint('e3')).background, 'rgb(255, 228, 122)');
  await admin('local');
  await sq('e2').dragTo(sq('e4'), { steps: 6 });
  assert.equal(await piece('e4'), 'wp');
  const source = await paint('e2');
  assert.equal(source.background, 'rgb(255, 228, 122)');
  assert.match(source.shadow, /rgba\(233, 188, 69, 0.25\)/);
  assert.deepEqual(await paint('e4'), source);
  await move('e7e5');
  await tap('undo');
  assert.equal(await piece('e7'), 'bp');
  await tap('redo');
  assert.equal(await piece('e5'), 'bp');
  await admin('local');
  for (const a of ['e2e4', 'd7d5']) await move(a);
  await sq('e4').click();
  const take = await paint('d5', '::before');
  assert.equal(take.background, 'rgb(104, 156, 224)');
  assert.deepEqual(await paint('e5', '::before'), target);
  await sq('e4').click();
  assert.deepEqual(await paint('d5'), source);
  await move('a2a3');
  await move('a7a6');
  await sq('e4').click();
  assert.deepEqual(await paint('d5', '::before'), take);
  await admin('local');
  for (const a of ['d2d4', 'e7e5']) await move(a);
  await sq('d4').click();
  assert.deepEqual(await paint('e5', '::before'), take);
  await sq('d4').click();
  await move('e2e3');
  await move('e5d4');
  await sq('e3').click();
  assert.deepEqual(await paint('d4', '::before'), take);
  await admin('local');
  for (const a of ['e2e4', 'e7e5', 'f1c4', 'f7f6']) await move(a);
  await sq('c4').click();
  assert.deepEqual(await paint('f7', '::before'), target);
  assert.equal((await paint('f7')).background, 'rgb(237, 243, 255)');
  await sq('c4').click();
  assert.deepEqual(await paint('f7'), source);
  await admin('local');
  for (const a of ['f2f3', 'e7e5', 'g2g4', 'd8h4']) await move(a);
  await modal('next');
  await end();
  assert.equal((await stats()).games, 1);
  console.log('Passed drag, undo/redo and local checkmate');
  assert.match(
    await screen.locator('.today .tui-check').evaluate((el) => getComputedStyle(el).maskImage),
    /tui-check.svg/,
  );
  await tap('titles');
  assert.equal(await screen.locator('.badges button').count(), 13);
  assert.equal(await screen.locator('.medal.earned').count(), 1);
  assert.equal(await screen.locator('[data-go="games"] .earned').count(), 1);
  assert.match(
    await screen.locator('.earned i').evaluate((el) => getComputedStyle(el).backgroundImage),
    /tui-check-circle.svg/,
  );
  await tap('blitz');
  await modal('ok');
  assert.match(await screen.locator('.time-choice').innerText(), /Блиц/);
  await heading('.intro h2', 30, '0.36px');
  await heading('.ticket.center strong', 28, '0.36px');
  await tap('clock');
  await heading('.sheet h2', 20, '0.38px');
  assert.match(await screen.locator('.time-check').getAttribute('src'), /tui-check.svg/);
  await modal('t15');
  assert.match(await screen.locator('.time-choice').innerText(), /Рапид/);
  await tap('clock');
  await modal('t5');
  await screen.locator('.segments button').last().click();
  await screen.locator('.dots button').last().click();
  await screen.locator('.ticket.center').click();
  await page.waitForSelector('.cell.recent');
  assert.match(await screen.locator('.timer').innerText(), /0[45]:/);
  assert.equal(await screen.locator('.cell').first().getAttribute('data-square'), 'h1');
  await move('e7e5');
  await page.waitForFunction(() => document.querySelector('.caption').textContent.includes('чёрных'));
  await tap('back');
  await modal('give');
  await modal('next');
  await end();
  assert.equal((await stats()).games, 2);
  assert.equal((await stats()).blitz, 1);
  assert.equal((await stats()).run, 0);
  assert.equal((await stats()).best, 1);
  console.log('Passed side choice, bot moves, surrender and streak');
  await tap('map');
  await checkAssets();
  assert.equal(await screen.locator('.map .lesson-card,.track').count(), 0);
  assert.equal(await screen.locator('.lesson-count').innerText(), 'Пройдено 0 из 4');
  assert.match(await screen.locator('.lesson-count img').getAttribute('src'), /tui-check-circle.svg/);
  await tap('list');
  assert.equal(await screen.locator('.sheet .choice').count(), 4);
  await modal('l1');
  await modal('go');
  await tap('back');
  await tap('start');
  await tap('hint');
  assert.equal(await sq('a6').evaluate((c) => c.classList.contains('goal')), true);
  await move('a1a4');
  await modal('next');
  await page.waitForSelector('[data-square=a1][data-piece=wr]');
  for (const [, a] of lessons[0].tasks) {
    await move(a);
    await modal('next');
  }
  await end();
  assert.equal((await stats()).lessons[0], 5);
  await tap('map');
  assert.equal(await screen.locator('.lesson-count').innerText(), 'Пройдено 1 из 4');
  assert.equal(await screen.locator('[data-go="start"]').getAttribute('data-lesson'), '1');
  await tap('home');
  console.log('Passed lesson, map progress, wrong move and hint');
  const today = Number(await page.locator('#screen').getAttribute('data-day'));
  await tap('daily');
  for (const [i, [, a]] of dailySet(today).entries()) {
    await move(a);
    await modal('next');
    if (i === 1) {
      await page.reload();
      assert.equal(await page.locator('.ring').innerText(), '2/5');
      await tap('daily');
    }
    if (i < 4) assert(!(await stats()).days[today].includes('Задачи дня'));
  }
  await end();
  const after = await stats();
  assert.equal(after.daily[today], 5);
  assert.equal(after.days[today].length, 3);
  assert.equal(after.best, 1);
  console.log('Passed 5 daily exercises with reload and three activities on one day');
  await tap('titles');
  await checkAssets();
  assert.deepEqual(
    await screen
      .locator('.badges .meter')
      .evaluateAll((bars) => bars.map((el) => el.parentElement.dataset.go)),
    ['gameDays', 'blitz', 'stacks', 'lessons', 'checks'],
  );
  await tap('stacks');
  assert.match(await screen.locator('.medal-detail').textContent(), /1 из 3/);
  await modal('cancel');
  await admin('showcase');
  assert.equal(await screen.locator('.medal.earned').count(), 13);
  await tap('fast');
  assert.match(await screen.locator('.medal-detail').textContent(), /Октябрь 2025/);
  await modal('ok');
  assert.deepEqual(await stats(), after);
  await tap('titles');
  assert.equal(await screen.locator('.medal.earned').count(), 1);
  await tap('profile');
  await checkAssets();
  for (const key of [
    'move',
    'capture',
    'castle',
    'passant',
    'promotion',
    'check',
    'mate',
    'stalemate',
    'correct',
    'wrong',
    'give',
    'offer',
    'timeout',
    'win',
    'loss',
    'passed',
    'stack',
    'draw',
  ]) {
    await admin(key);
    if (key === 'promotion') {
      await modal('n');
      assert.equal(await piece('g8'), 'wn');
    } else if (['mate', 'stalemate', 'correct', 'wrong', 'give', 'offer', 'timeout'].includes(key)) {
      await page.waitForSelector('.sheet');
    } else if (['move', 'capture', 'castle', 'passant', 'check'].includes(key))
      await page.waitForSelector('.recent');
    await checkAssets();
  }
  assert.deepEqual(await stats(), after);
  await page.locator('#hide').click();
  await page.locator('#show').click();
  // Examine the actual Web Animations curves at 60 Hz. Advancing currentTime
  // explicitly keeps this independent of the test runner's frame budget.
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  for (const key of ['home', 'map']) {
    await admin(key);
    const snow = await screen.locator('.snowfall').evaluate((el) => {
      const flake = el.querySelector('i');
      const anim = flake.getAnimations()[0];
      anim.pause();
      const { delay, duration } = anim.effect.getTiming();
      anim.currentTime = duration + delay + 500;
      const start = flake.getBoundingClientRect().y;
      anim.currentTime += 900;
      return [getComputedStyle(el).pointerEvents, flake.getBoundingClientRect().y - start];
    });
    assert.equal(snow[0], 'none');
    assert(snow[1] > 5);
  }
  assert.equal(await screen.locator('.cook').evaluate((el) => el.getAnimations().length), 0);
  assert.equal(await screen.locator('.cook').evaluate((el) => getComputedStyle(el).transform), 'none');
  await admin('local');
  for (const a of ['e2e4', 'e7e5', 'g1f3', 'd7d6']) await move(a);
  await sq('f1').click();
  const shake = await sq('b5').evaluate((dest) => {
    dest.click();
    const king = document.querySelector('[data-square=e8].danger .piece img');
    const animation = king.getAnimations()[0];
    animation.pause();
    const { delay, duration } = animation.effect.getTiming();
    const frames = Array.from({ length: 31 }, (_, i) => {
      animation.currentTime = delay + (duration * i) / 30;
      const { a, b, c, d, e, f } = new DOMMatrixReadOnly(getComputedStyle(king).transform);
      return [a, b, c, d, e, f];
    });
    animation.finish();
    return { duration, frames };
  });
  assert.equal(shake.duration, 540);
  const dx = shake.frames.map((f) => f[4]);
  assert(Math.min(...dx) < -1 && Math.max(...dx) > 1);
  assert.equal(dx.at(-1), 0);
  for (const [a, b, c, d, , y] of shake.frames) assert.deepEqual([a, b, c, d, y], [1, 0, 0, 1, 0]);
  console.log('Passed snow, static map penguin and horizontal king reaction');
  await admin('local');
  await move('e2e4');
  await move('d7d5');
  await sq('e4').click();
  assert.equal(await sq('d5').evaluate((c) => c.classList.contains('take')), true);
  const sampled = await sq('d5').evaluate((target) => {
    target.click();
    function sample(selector) {
      const piece = target.querySelector(selector);
      const animation = piece.getAnimations()[0];
      animation.pause();
      const { delay, duration } = animation.effect.getTiming();
      const values = [];
      for (let ms = 0; ms < duration; ms += 1000 / 60) {
        animation.currentTime = delay + ms;
        const css = getComputedStyle(piece);
        const matrix = new DOMMatrixReadOnly(css.transform);
        values.push({
          distance: Math.hypot(matrix.e, matrix.f),
          scale: matrix.a,
          opacity: Number(css.opacity),
        });
      }
      animation.finish();
      return { duration, values };
    }
    return { moving: sample('.piece.moving'), capture: sample('.piece.ghost') };
  });
  const { moving, capture } = sampled;
  assert.equal(moving.duration, 250);
  assert.equal(capture.duration, 225);
  const decreases = (values, metric) =>
    values.every((v, i) => !i || v[metric] <= values[i - 1][metric] + 0.001);
  assert(decreases(moving.values, 'distance'));
  assert(moving.values[2].distance > moving.values[0].distance * 0.75);
  assert(moving.values.at(-1).distance < 0.1);
  assert(decreases(capture.values, 'opacity'));
  assert(decreases(capture.values, 'scale'));
  assert(capture.values.at(-1).opacity < 0.05);
  await page.waitForSelector('.piece.ghost', { state: 'detached' });
  console.log('Passed square highlights, capture fade and movement curves');
  assert.deepEqual(errors, []);
  console.log('Passed scenario previews and asset checks');
} finally {
  await browser.close();
}
