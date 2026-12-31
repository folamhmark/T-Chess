import { chromium } from 'playwright';
import assert from 'node:assert/strict';

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined });
const page = await browser.newPage({ viewport: { width: 375, height: 812 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
const url = process.env.URL || 'http://127.0.0.1:8071/prototype/';
const click = (s) => page.locator(s).click();
const admin = (k) => page.locator('#switcher [data-go="' + k + '"]').evaluate((b) => b.click());
const day = async (n) =>
  page.waitForFunction((value) => document.querySelector('.today b')?.textContent === String(value), n);
const count = async (n) =>
  page.waitForFunction((value) => document.querySelector('.streak')?.textContent === String(value), n);
const personal = () => page.evaluate(() => localStorage.getItem('t-chess.prototype.v2'));
try {
  await page.goto(url + '#profile');
  await page.waitForSelector('.month-calendar');
  const before = await personal();
  assert.equal(await page.locator('.date-cell.active').count(), 10);
  assert.equal(await page.locator('.date-cell .chess-crown').count(), 4);
  assert.equal(await page.locator('.date-cell:disabled').count(), 13);
  assert.deepEqual(await page.locator('.day-stats b').allTextContents(), ['6 дней', '4 дня', '4 дня']);
  await click('.dates button:nth-child(3)');
  assert.match(await page.locator('#modal p').first().textContent(), /партия.*пять задач/);
  await page.keyboard.press('Escape');
  await page.keyboard.press('ArrowLeft');
  await page.waitForSelector('.dates.leaving', { state: 'detached' });
  assert.equal(await page.locator('.month-nav h1').textContent(), 'Октябрь 2026');
  const area = await page.locator('.date-area').boundingBox();
  await page.mouse.move(area.x + 220, area.y + 80);
  await page.mouse.down();
  await page.mouse.move(area.x + 90, area.y + 76, { steps: 5 });
  await page.mouse.up();
  assert.equal(await page.locator('.month-nav h1').textContent(), 'Ноябрь 2026');
  assert.equal(await page.locator('#modal .sheet').count(), 0);
  await click('.profile-cta');
  await day(17);
  await count(4);
  await admin('tomorrow');
  await day(18);
  await count(4);
  await page.waitForSelector('.leaving-days', { state: 'detached' });
  await admin('skipDay');
  await day(19);
  await count(0);
  await admin('turnMonth');
  await day(1);
  await count(3);
  await page.waitForSelector('.leaving-days', { state: 'detached' });
  assert.deepEqual(await page.locator('.week .day b').allTextContents(), ['27', '28', '29', '30', '1']);
  await click('.day:nth-child(3)');
  await click('#modal [data-go=ok]');
  assert.equal(await page.locator('.date-cell.active').count(), 3);
  await click('.to-today');
  assert.equal(await page.locator('.month-nav h1').textContent(), 'Декабрь 2026');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await admin('timeline');
  await day(17);
  await count(2);
  assert.equal(await page.locator('.day .tui-check').count(), 4);
  assert.equal(await page.locator('.week').evaluate((el) => el.getAnimations({ subtree: true }).length), 0);
  await click('.demo-label');
  await click('.tabs [data-go=profile]');
  assert.equal(await page.locator('.lifetime').count(), 1);
  assert.equal(await personal(), before);
  for (const width of [320, 375, 430]) {
    await page.setViewportSize({ width, height: 720 });
    assert(await page.locator('.profile-scroll').evaluate((el) => el.scrollWidth === el.clientWidth));
  }
  assert.deepEqual(errors, []);
  console.log(
    'Passed monthly stats, date details, swipe, keyboard, streak, month rollover, demo isolation and Reduce Motion',
  );
} finally {
  await browser.close();
}
