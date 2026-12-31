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
  await admin('local');
  await sq('e2').dragTo(sq('e4'), { steps: 6 });
  assert.equal(await piece('e4'), 'wp');
  await move('e7e5');
  await tap('undo');
  assert.equal(await piece('e7'), 'bp');
  await tap('redo');
  assert.equal(await piece('e5'), 'bp');
  await admin('local');
  for (const a of ['f2f3', 'e7e5', 'g2g4', 'd8h4']) await move(a);
  await modal('next');
  await end();
  assert.equal((await stats()).games, 1);
  console.log('Passed drag, undo/redo and local checkmate');
  await tap('pick');
  await screen.locator('.segments button').last().click();
  await screen.locator('.dots button').last().click();
  await screen.locator('.ticket.center').click();
  await page.waitForSelector('.cell.recent');
  assert.equal(await screen.locator('.cell').first().getAttribute('data-square'), 'h1');
  await move('e7e5');
  await page.waitForFunction(() => document.querySelector('.caption').textContent.includes('чёрных'));
  await tap('back');
  await modal('give');
  await modal('next');
  await end();
  assert.equal((await stats()).games, 2);
  assert.equal((await stats()).best, 1);
  console.log('Passed side choice, bot moves, surrender and streak');
  await tap('map');
  await checkAssets();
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
  console.log('Passed lesson, wrong move and hint');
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
  assert.deepEqual(errors, []);
  console.log('Passed scenario previews and asset checks');
} finally {
  await browser.close();
}
