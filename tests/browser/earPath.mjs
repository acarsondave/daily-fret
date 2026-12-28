// Ear training in the real app, with a singer, a guitar and the app's own speaker in the microphone (earRoom.mjs).
//
//   node tests/browser/earPath.mjs [outputDir]
//
// Set PREVIEW_URL for a build.
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { register } from 'node:module';
import { roomScript } from './earRoom.mjs';

register(new URL('../_resolve.mjs', import.meta.url).href);
const { midiAt, INTERVALS, TUNES } = await import('../../src/ear/notes.ts');

const BASE = process.env.PREVIEW_URL ?? 'http://localhost:4173/';
const OUT = process.argv[2] ?? 'tests/browser/.shots';
mkdirSync(OUT, { recursive: true });
let failures = 0;
const check = (label, ok, detail) => {
  if (!ok) failures++;
  console.log(`  ${ok ? 'ok  ' : 'FAIL'}  ${label}${!ok && detail !== undefined ? ` - ${detail}` : ''}`);
};

const T0 = Date.now() - 5 * 86_400_000;
const START = { a: { at: T0, kind: 'about' }, b: { at: T0 + 1000, kind: 'note', lo: 45, hi: 60 } };
const go = (to) => ({ ...START, g: { at: T0 + 2000, kind: 'go', to } });

async function open({ log = START, seconds = 60, refuse = false, echo = 0.5 } = {}) {
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const page = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  const errors = [];
  page.on('pageerror', (e) => { if (!/Cloud sync unavailable/.test(e.message)) errors.push(e.message); });
  await page.addInitScript(roomScript, { echo, refuse });
  await page.addInitScript((account) => {
    if (!localStorage.getItem('daily-fret-storage')) localStorage.setItem('daily-fret-storage', JSON.stringify({ state: { currentAccountId: 'anonymous', accounts: { anonymous: account } }, version: 0 }));
  }, {
    activeRoutineId: 'r1', currentLesson: 'b1-504', dailyLogs: {}, strumPatterns: [], songLinks: [], updatedAt: 1, earLog: log,
    // The shape an old routine has: the quiz's own settings, which mean nothing any more.
    routines: [{ id: 'r1', name: 'R', description: '', isDefault: true, tasks: [{ id: 't', title: 'Interval Ear Training', duration: '3 mins', drill: { kind: 'interval-ear', mode: 'name', directions: ['up'], intervals: ['P5', 'P4', 'P8'], durationSec: seconds } }] }],
  });
  await page.goto(BASE, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.task-container', { timeout: 25000 });
  await page.locator('.task-row', { hasText: 'Interval Ear Training' }).click();
  await page.waitForSelector('.practice-overlay', { timeout: 15000 });
  return { browser, page, errors };
}
const say = (page) => page.locator('[data-testid=ear-words] .ear-say').innerText();
const until = (page, text, timeout = 15000) => page.waitForFunction((t) => new RegExp(t).test(document.querySelector('[data-testid=ear-words]')?.textContent ?? ''), text, { timeout }).then(() => true).catch(() => false);
const start = (page) => page.locator('[data-testid=ear-home] .practice-btn').click();
const account = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('daily-fret-storage')).state.accounts.anonymous);
/** What an exercise left in the log. It is written as the screen closes, which takes a moment. */
async function keptRun(page, kind) {
  for (let i = 0; i < 30; i++) {
    const run = Object.values((await account(page)).earLog).find((r) => r.kind === kind);
    if (run) return run;
    await page.waitForTimeout(100);
  }
}
const shot = (page, name) => page.screenshot({ path: join(OUT, `ear-${name}.png`) });
const voice = (page, midi, sec = 0.9) => page.evaluate(([m, s]) => window.__voice(m, s), [midi, sec]);
const string = (page, midi, sec = 0.7) => page.evaluate(([m, s]) => window.__string(m, s), [midi, sec]);
/** The first note, read off the screen as a player would. */
async function rootOf(page) {
  await until(page, 'string \\d, fret \\d+');
  const [, s, f] = /string (\d), fret (\d+)/.exec(await page.locator('[data-testid=ear-words] .ear-sub').innerText());
  return midiAt({ string: Number(s), fret: Number(f) });
}

{
  console.log('\nThe first time: what a root and a fifth are, then his own range\n');
  const { browser, page, errors } = await open({ log: {}, seconds: 200 });
  await shot(page, 'home');
  await start(page);
  for (const text of ['The root is where you start', 'Count names, not frets', 'One shape that moves']) {
    check(text, await page.getByText(text).isVisible());
    await page.waitForTimeout(400);
    await shot(page, `about-${text.split(' ')[0].toLowerCase()}`);
    await page.locator('.ear-foot .practice-btn').click();
  }
  check('it asks for any note', await until(page, 'Hum any note'));
  await voice(page, 47, 1.1);
  check('a hummed note is taken', await until(page, 'That\u2019s it'));
  check('then a note to match', await until(page, 'Sing that note'));
  await voice(page, 44);
  check('it says higher', await until(page, 'Go higher'), await say(page));
  await shot(page, 'find');
  await voice(page, 47);
  check('and there', await until(page, 'That\u2019s it'), await say(page));
  check('no page errors', !errors.length, errors.join());
  await browser.close();
}
{
  console.log('\nA whole question: sung, then found on the guitar\n');
  const { browser, page, errors } = await open({ seconds: 40 });
  await start(page);
  check('it starts with the song', await until(page, 'Sing along'));
  await page.waitForTimeout(600);
  const a = await rootOf(page), b = a + INTERVALS.P5.semitones, low = a >= 52 ? 12 : 0;
  check('its own song and note in the microphone answer nothing', (await until(page, 'Humming is fine')) && /Sing this note/.test(await say(page)), await say(page));
  await page.waitForTimeout(1200);
  check('nor after they have died away', /Sing this note/.test(await say(page)), await say(page));
  await shot(page, 'sing');
  await voice(page, a - low);
  check(`the first note${low ? ', an octave down,' : ''} is right`, await until(page, 'Now sing the 5th'), await say(page));
  await page.waitForTimeout(500);
  await string(page, a);
  check('the guitar is not taken for singing', await until(page, 'Sing the 5th first'), await say(page));
  await voice(page, b - low);
  check('then the guitar', await until(page, 'Now play the first note'), await say(page));
  await voice(page, a - low);
  check('singing is not taken for the guitar', /Now play the first note/.test(await say(page)), await say(page));
  await string(page, a);
  check('and the 5th', await until(page, 'Now play the 5th'), await say(page));
  await string(page, b - 1);
  check('a wrong fret says which way', await until(page, '1 fret too low'), await say(page));
  await shot(page, 'play');
  await string(page, b);
  check('right', await until(page, 'That\u2019s it'), await say(page));
  await shot(page, 'right');
  check('the next one starts from another note', (await until(page, 'Listen')) && (await rootOf(page)) !== a);
  const c = await rootOf(page);
  await until(page, 'Sing this note');
  await voice(page, c); await until(page, 'Now sing the 5th');
  await voice(page, c + 5); await until(page, 'play the first');
  await string(page, c); await until(page, 'Now play the 5th');
  await string(page, c + 7);
  check('a 4th sung for a 5th is named', await until(page, 'too low.*That was a 4th'), await page.locator('[data-testid=ear-words]').innerText());
  await shot(page, 'wrong');
  await page.waitForSelector('[data-testid=ear-done]', { timeout: 60000 });
  await shot(page, 'done');
  const acc = await account(page);
  const run = Object.values(acc.earLog).find((r) => r.kind === 'learn');
  check('kept: 1 of 2, on the 5th', run?.right === 1 && run.asked === 2 && run.on === 'P5', JSON.stringify(run));
  check('filed under the part, and the task is ticked', JSON.stringify(acc.dailyLogs).includes('"earpath:learn:P5":50') && Object.values(acc.dailyLogs)[0].completedTaskIds.includes('t'), JSON.stringify(acc.dailyLogs));
  check('no page errors', !errors.length, errors.join());
  await browser.close();
}
{
  console.log('\nTelling apart, and the practice test\n');
  const { browser, page, errors } = await open({ log: go(4), seconds: 60 });
  await start(page);
  await until(page, 'Which one is it');
  await page.waitForTimeout(3200);
  check('two buttons for two intervals', (await page.locator('.ear-key').count()) === 2);
  await page.locator('.ear-key').first().click();
  check('a first guess, then the song', await until(page, 'Check with the song'), await say(page));
  await shot(page, 'tell');
  await page.waitForTimeout(1500);
  await page.locator('.ear-key').first().click();
  check('a verdict', await until(page, 'Right|It was a'), await say(page));
  await browser.close();
  const t = await open({ log: go(7), seconds: 60 });
  await start(t.page);
  check('the test counts to 20', await until(t.page, '1 of 20'));
  await t.page.waitForTimeout(3000);
  await t.page.locator('.ear-key').first().click();
  await shot(t.page, 'test');
  check('and gives nothing away', (await t.page.locator('.is-right, .is-wrong').count()) === 0);
  await t.page.getByRole('button', { name: 'Next' }).click();
  check('on to the second', await until(t.page, '2 of 20'));
  check('no page errors', !errors.length && !t.errors.length, [...errors, ...t.errors].join());
  await t.browser.close();
}
for (const [width, height] of [[390, 844], [1440, 900]]) {
  console.log(`\nHearing it again five times before answering, ${width} wide\n`);
  const seconds = (page) => page.locator('.te-clock').innerText().then((t) => { const [m, s] = t.trim().split(':').map(Number); return m * 60 + s; });
  const five = async (page, name, sounds) => {
    const button = page.getByRole('button', { name, exact: true }), from = await page.evaluate(() => window.__plays.length), clock = await seconds(page);
    for (let i = 0; i < 5; i++) { check(`${name}, ${i + 1}: it can be pressed`, await button.isVisible() && await button.isEnabled()); await button.click(); await page.waitForTimeout(sounds * 1000 + 200); }
    const plays = await page.evaluate((n) => window.__plays.slice(n).length, from), spent = clock - await seconds(page);
    return { plays, spent };
  };
  const tell = await open({ log: go(4), seconds: 60 });
  await tell.page.setViewportSize({ width, height });
  await start(tell.page);
  check('it says what to do', await until(tell.page, 'Which one is it'));
  await tell.page.waitForTimeout(3200);
  const a = await five(tell.page, 'Hear again', 2.7);
  check('five times two notes sounded', a.plays === 10, a.plays);
  check('for next to no time off the clock', a.spent <= 3, `${a.spent} s`);
  check('and it is still the first question, not answered', (await until(tell.page, 'Which one is it')) && (await tell.page.locator('.ear-key[aria-pressed=true]').count()) === 0);
  await shot(tell.page, `replay-${width}`);
  for (const [w, h] of [[320, 568], [568, 320], [844, 390], [width, height]]) {
    await tell.page.setViewportSize({ width: w, height: h });
    await tell.page.waitForTimeout(300);
    const clash = await tell.page.evaluate(() => {
      const box = (q) => document.querySelector(q).getBoundingClientRect(), r = box('.ear-replay span'), body = box('.practice-body');
      const over = (b) => Math.min(r.bottom, b.bottom) - Math.max(r.top, b.top) > 1 && Math.min(r.right, b.right) - Math.max(r.left, b.left) > 1;
      const next = box('.ear-foot button');
      return ['.ear-top > :first-child', '.ear-top .te-clock', '.ear-words', '.te-tray', '.ear-foot'].filter((q) => over(box(q))).concat(r.top < body.top ? ['cut at the top'] : [], Math.max(next.bottom, box('.te-tray').bottom) > innerHeight ? ['a button is below the screen'] : []);
    });
    check(`the replay button keeps clear at ${w}x${h}`, !clash.length, clash.join());
  }
  await tell.page.locator('.ear-key').first().click();
  await until(tell.page, 'Check with the song');
  await tell.page.waitForTimeout(3500);
  await tell.page.locator('.ear-key').first().click();
  await until(tell.page, 'Right|It was');
  await tell.page.keyboard.press('Escape');
  const kept = await keptRun(tell.page, 'tell');
  check('five are written down', kept?.replays === 5, JSON.stringify(kept));
  await tell.browser.close();
  const learn = await open({ seconds: 60 });
  await learn.page.setViewportSize({ width, height });
  await start(learn.page);
  await until(learn.page, 'Humming is fine');
  const b = await five(learn.page, 'Hear again', 1.5);
  check('singing: the first note sounded five times', b.plays === 5, b.plays);
  check('for next to no time off the clock', b.spent <= 3, `${b.spent} s`);
  check('no page errors', !tell.errors.length && !learn.errors.length, [...tell.errors, ...learn.errors].join());
  await learn.browser.close();
}
{
  console.log('\nThree answers on small screens\n');
  const { browser, page, errors } = await open({ log: go(6), seconds: 60 });
  await start(page);
  await until(page, 'Which one is it');
  check('three answers', await page.locator('.ear-key').count() === 3);
  for (const [w, h] of [[320, 568], [568, 320], [667, 375], [844, 390]]) {
    await page.setViewportSize({ width: w, height: h });
    await page.waitForTimeout(300);
    const cut = await page.evaluate(() => [...document.querySelectorAll('.ear-stage button')].filter((b) => { const r = b.getBoundingClientRect(); return r.top < 0 || r.bottom > innerHeight; }).map((b) => b.textContent));
    check(`every button is on the screen at ${w}x${h}`, !cut.length, cut.join());
  }
  check('no page errors', !errors.length, errors.join());
  await browser.close();
}
{
  console.log('\nFinding a tune\n');
  const log = { ...START, l1: { at: T0 + 3000, kind: 'learn', on: 'P5', level: 0, right: 7, asked: 8 }, l2: { at: T0 + 4000, kind: 'learn', on: 'P5', level: 1, right: 7, asked: 8 } };
  const { browser, page, errors } = await open({ log, seconds: 50 });
  await start(page);
  check('it says where to start', await until(page, 'string 3, fret 5'));
  await page.waitForTimeout(2200);
  await string(page, 61, 0.5);
  check('a wrong note only waits', await until(page, 'Not that one'), await say(page));
  for (const n of TUNES[0].notes.slice(0, 7)) await string(page, 60 + n, 0.45);
  await page.waitForTimeout(400);
  const done = await page.locator('.ear-pips .is-done').count();
  check('seven notes on', done === 7, done);
  await shot(page, 'tune');
  await page.getByRole('button', { name: 'Show tab' }).click();
  await page.waitForTimeout(300);
  await shot(page, 'tune-tab');
  const drawn = await page.locator('.tab-staff').evaluate((el) => (el.textContent.match(/\d+/g) ?? []).length);
  if (process.env.VERBOSE) console.log(drawn, await page.locator('.tab-staff').evaluate((el) => el.innerHTML.slice(0, 1500)));
  for (const [width, height] of [[320, 568], [568, 320], [1440, 900]]) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(300);
    const clash = await page.evaluate(() => {
      const box = (q) => document.querySelector(q).getBoundingClientRect();
      const [t, w, b] = [box('.tab-staff'), box('.ear-words'), box('.ear-top')];
      return Math.min(t.bottom, w.bottom) - Math.max(t.top, w.top) > 1 && Math.min(t.right, w.right) - Math.max(t.left, w.left) > 1 || t.top < b.top;
    });
    check(`the tab and the words keep apart at ${width}`, !clash);
    await shot(page, `tab-${width}`);
  }
  check('no page errors', !errors.length, errors.join());
  await browser.close();
}
{
  console.log('\nLeaving halfway\n');
  const { browser, page, errors } = await open({ log: go(4), seconds: 60 });
  await start(page);
  await until(page, 'Which one is it');
  await page.waitForTimeout(3200);
  await page.locator('.ear-key').first().click();
  await page.waitForTimeout(3500);
  await page.locator('.ear-key').first().click();
  await until(page, 'Right|It was a');
  await page.keyboard.press('Escape');
  const kept = await keptRun(page, 'tell');
  check('what was answered is kept', kept?.asked === 1, JSON.stringify(kept));
  check('no page errors', !errors.length, errors.join());
  await browser.close();
}
{
  console.log('\nThe microphone refused\n');
  const { browser, page, errors } = await open({ refuse: true });
  await start(page);
  const without = page.getByRole('button', { name: 'Go on without it' });
  check('it offers to go on without', await without.waitFor({ timeout: 10000 }).then(() => true).catch(() => false));
  await shot(page, 'mic-refused');
  await without.click();
  check('he judges himself, and it says so', await page.getByText('Without the mic you judge it yourself').waitFor({ timeout: 10000 }).then(() => true).catch(() => false));
  await until(page, 'Sing this note');
  await page.getByRole('button', { name: 'I sang it' }).click();
  await page.getByRole('button', { name: 'I sang it' }).click();
  await shot(page, 'quiet');
  await page.getByRole('button', { name: 'I had it' }).click();
  check('and goes on', await until(page, 'That\u2019s it'), await say(page));
  check('no page errors', !errors.length, errors.join());
  await browser.close();
}
console.log(failures ? `\n${failures} FAILED\n` : '\nall passed\n');
process.exit(failures ? 1 : 0);
