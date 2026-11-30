// The note-circle quiz and the interval ear drill, in the real app.
//
//   node tests/browser/theoryEar.mjs [outputDir]
//
// Each drill is opened from a routine like any task, answered right and wrong,
// and the account is read back from storage: the percentage filed under the
// drill's key, and the per-item schedule the answers moved. Sing-back runs
// against a fake microphone that plays every pitch class in turn, so whatever
// note is asked for is sung within a few seconds. Set PREVIEW_URL for a build.

import { chromium } from 'playwright';
import { mkdtempSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { register } from 'node:module';
import { tone, silence, write } from './tone.mjs';

register(new URL('../_resolve.mjs', import.meta.url).href);
const { questionFor } = await import('../../src/lib/theoryQuestions.ts');
const { earQuestion } = await import('../../src/lib/intervalEar.ts');
const { circleKey, earKey } = await import('../../src/lib/drillKeys.ts');

const BASE = process.env.PREVIEW_URL ?? 'http://localhost:4173/';
const OUT = process.argv[2] ?? 'tests/browser/.shots';
mkdirSync(OUT, { recursive: true });

let failures = 0;
const check = (label, ok, detail) => {
  if (!ok) failures += 1;
  console.log(`  ${ok ? 'ok  ' : 'FAIL'}  ${label}${!ok && detail ? ` - ${detail}` : ''}`);
};
const handled = (t) => /Cloud sync unavailable/.test(t);

const DIR = mkdtempSync(join(tmpdir(), 'daily-fret-theory-'));
const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);

// Sung-back answers: every pitch class of the target octave, one after another.
{
  const parts = [silence(0.3)];
  for (let i = 0; i < 12; i++) parts.push(tone(hz(57 + i), 0.9, 0.38), silence(0.15));
  write(`${DIR}/sing.wav`, parts);
}

const account = (task) => ({
  activeRoutineId: 'r1',
  currentLesson: 'b1-504',
  routines: [{ id: 'r1', name: 'Theory', description: '', isDefault: true, tasks: [task] }],
  dailyLogs: {}, strumPatterns: [], songLinks: [], updatedAt: 1,
});

async function open(task, { wav, viewport = { width: 390, height: 844 } } = {}) {
  const browser = await chromium.launch({
    args: [
      '--use-fake-ui-for-media-stream',
      '--use-fake-device-for-media-stream',
      '--autoplay-policy=no-user-gesture-required',
      ...(wav ? [`--use-file-for-fake-audio-capture=${DIR}/${wav}`] : []),
    ],
  });
  const ctx = await browser.newContext({ viewport, permissions: ['microphone'] });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => { if (!handled(e.message)) errors.push(e.message); });
  page.on('console', (m) => { if (m.type() === 'error' && !handled(m.text())) errors.push(m.text()); });
  await page.addInitScript(
    (s) => localStorage.setItem('daily-fret-storage', JSON.stringify({
      state: { currentAccountId: 'anonymous', accounts: { anonymous: s } }, version: 0,
    })),
    account(task),
  );
  await page.goto(BASE, { waitUntil: 'domcontentloaded', timeout: 25000 });
  await page.waitForSelector('.task-container', { timeout: 25000 });
  await page.locator('.task-row', { hasText: task.title }).click();
  await page.waitForSelector('.practice-overlay', { timeout: 15000 });
  return { browser, page, errors };
}

const stored = (page) => page.evaluate(() => {
  const raw = localStorage.getItem('daily-fret-storage');
  return raw ? JSON.parse(raw).state.accounts.anonymous : null;
});
const sideways = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const startBtn = (page) => page.locator('.practice-overlay').getByRole('button', { name: /^Start/ }).first();
const itemOf = (page) => page.locator('[data-testid=te-prompt]').getAttribute('data-item', { timeout: 1500 });
const changed = (page, prev, timeout = 4000) =>
  page.waitForFunction((p) => document.querySelector('[data-testid=te-prompt]')?.getAttribute('data-item') !== p,
    prev, { timeout }).catch(() => {});

/** Every measurement filed on any day under `key`. */
const results = (acc, key) => {
  const found = [];
  const walk = (o) => {
    if (!o || typeof o !== 'object') return;
    if (key in o) found.push(o[key]);
    Object.values(o).forEach(walk);
  };
  walk(acc.dailyLogs ?? {});
  return found;
};

// --- Note circle -------------------------------------------------------------

const CIRCLE_TASK = {
  id: 't1', title: 'Note circle', duration: '1',
  drill: { kind: 'note-circle', durationSec: 12, families: ['next', 'tone', 'gap', 'string-name'] },
  lesson: { title: 'Understanding Music Notes', url: 'https://www.justinguitar.com/guitar-lessons/understanding-music-notes-b1-504' },
};

{
  console.log('\nnote circle: intro, right answers, 100%\n');
  const { browser, page, errors } = await open(CIRCLE_TASK);
  await page.waitForSelector('.te-setup', { timeout: 10000 });
  check('the intro links the lesson', (await page.locator('.te-lesson').getAttribute('href'))?.includes('justinguitar.com'));
  check('no sideways scroll at 390px', (await sideways(page)) <= 1);
  await page.screenshot({ path: join(OUT, 'note-circle-intro.png') });
  await startBtn(page).click();
  await page.waitForSelector('[data-testid=te-prompt]', { timeout: 10000 });
  let answered = 0;
  let shot = false;
  const until = Date.now() + 9000;
  while (Date.now() < until) {
    const id = await itemOf(page).catch(() => null);
    if (!id) break;
    const q = questionFor(id);
    await page.locator(`.te-key[data-value="${q.answer}"]`).click({ timeout: 2000 }).catch(() => {});
    answered += 1;
    if (!shot) { await page.screenshot({ path: join(OUT, 'note-circle-question.png') }); shot = true; }
    await changed(page, id);
  }
  await page.waitForSelector('[data-testid=te-score]', { timeout: 15000 });
  const score = Number(await page.locator('.te-score-value').innerText());
  check(`all answers right scores 100 (${answered} answered)`, score === 100 && answered > 2, String(score));
  await page.screenshot({ path: join(OUT, 'note-circle-results.png') });
  const acc = await stored(page);
  const filed = results(acc, circleKey(CIRCLE_TASK.drill.families));
  check('the percentage is filed under the drill key', filed.length >= 1, JSON.stringify(Object.keys(acc.dailyLogs)));
  const items = Object.keys(acc.recall ?? {});
  check('every asked item has a schedule', items.length >= 3 && items.every((k) => acc.recall[k].streak === 1 && acc.recall[k].due > Date.now()), items.join());
  check('no page errors', errors.length === 0, errors.join(' | '));
  await browser.close();
}

{
  console.log('\nnote circle: a wrong answer shows the right one and is asked again\n');
  const task = { ...CIRCLE_TASK, drill: { kind: 'note-circle', durationSec: 12, families: ['next'] } };
  const { browser, page, errors } = await open(task);
  await startBtn(page).click();
  await page.waitForSelector('[data-testid=te-prompt]', { timeout: 10000 });
  const first = await itemOf(page);
  const q = questionFor(first);
  const wrong = await page.locator('.te-key').evaluateAll((els, ans) => els.map((e) => e.dataset.value).find((v) => v !== ans), q.answer);
  await page.locator(`.te-key[data-value="${wrong}"]`).click();
  check('the wrong key is marked', (await page.locator('.te-key.is-wrong').count()) === 1);
  check('the right key is lit', (await page.locator(`.te-key.is-answer[data-value="${q.answer}"]`).count()) === 1);
  // Keep answering correctly; the missed item has to come back.
  let returned = false;
  let prev = first;
  const until = Date.now() + 9000;
  while (Date.now() < until && !returned) {
    await changed(page, prev);
    const id = await itemOf(page).catch(() => null);
    if (!id) break;
    if (id === first) { returned = true; break; }
    prev = id;
    await page.locator(`.te-key[data-value="${questionFor(id).answer}"]`).click({ timeout: 2000 }).catch(() => {});
  }
  check('the missed item came back in the same sitting', returned);
  await page.waitForSelector('[data-testid=te-score]', { timeout: 15000 });
  const score = Number(await page.locator('.te-score-value').innerText());
  check('the score is under 100', score < 100, String(score));
  const acc = await stored(page);
  check('the missed item is scheduled as a lapse', acc.recall[first]?.lapses === 1 && acc.recall[first]?.streak === 0, JSON.stringify(acc.recall?.[first]));
  check('a miss is filed with its percentage', results(acc, circleKey(['next'])).length >= 1);
  check('no page errors', errors.length === 0, errors.join(' | '));
  await browser.close();
}

{
  console.log('\nnote circle: recite the circle by tapping\n');
  const task = { ...CIRCLE_TASK, drill: { kind: 'note-circle', durationSec: 20, families: ['recite-forward'] } };
  const { browser, page, errors } = await open(task);
  await startBtn(page).click();
  await page.waitForSelector('[data-testid=te-prompt]', { timeout: 10000 });
  const q = questionFor(await itemOf(page));
  for (const n of q.sequence) await page.locator(`.te-key[data-value="${n}"]`).click();
  check('a recital is accepted', (await page.locator('[data-testid=te-prompt].is-right').count()) === 1);
  await page.waitForSelector('[data-testid=te-score]', { timeout: 25000 });
  check('a clean recital is 100', Number(await page.locator('.te-score-value').innerText()) === 100);
  check('no page errors', errors.length === 0, errors.join(' | '));
  await browser.close();
}

// --- Interval ear: hear and name ----------------------------------------------

const EAR_TASK = {
  id: 't2', title: 'Interval ear', duration: '1',
  drill: { kind: 'interval-ear', durationSec: 14, mode: 'name', intervals: ['P5', 'P4', 'P8'] },
};

{
  console.log('\ninterval ear: hear and name\n');
  const { browser, page, errors } = await open(EAR_TASK);
  await page.waitForSelector('.te-setup', { timeout: 10000 });
  check('the intro links the Ear Training Grade 1 module', (await page.locator('.te-lesson').getAttribute('href')) === 'https://www.justinguitar.com/modules/ear-training-grade-1');
  await page.screenshot({ path: join(OUT, 'interval-ear-intro.png') });
  await startBtn(page).click();
  await page.waitForSelector('[data-testid=te-prompt]', { timeout: 10000 });
  check('three interval buttons', (await page.locator('.te-key').count()) === 3);
  check('a replay button', (await page.getByRole('button', { name: /Hear again/ }).count()) === 1);
  await page.screenshot({ path: join(OUT, 'interval-ear-question.png') });
  // The drill ignores taps until the notes have sounded.
  await page.waitForTimeout(2600);
  const first = await itemOf(page);
  const iv = first.split(':')[1];
  const wrongIv = ['P5', 'P4', 'P8'].find((x) => x !== iv);
  await page.locator(`.te-key[data-value="${wrongIv}"]`).click();
  check('a wrong pick lights the right interval', (await page.locator(`.te-key.is-answer[data-value="${iv}"]`).count()) === 1);
  let right = 0;
  let prev = first;
  const until = Date.now() + 9000;
  while (Date.now() < until) {
    await changed(page, prev, 5000);
    const id = await itemOf(page).catch(() => null);
    if (!id) break;
    prev = id;
    await page.waitForTimeout(2600);
    await page.locator(`.te-key[data-value="${id.split(':')[1]}"]`).click({ timeout: 1500 }).catch(() => {});
    right += 1;
  }
  await page.waitForSelector('[data-testid=te-score]', { timeout: 20000 });
  await page.screenshot({ path: join(OUT, 'interval-ear-results.png') });
  const score = Number(await page.locator('.te-score-value').innerText());
  check('a run with a miss scores under 100', score < 100, `${score} / ${right}`);
  const acc = await stored(page);
  check('the results lesson link matches the missed interval', (await page.locator('.te-lesson').getAttribute('href')) === (iv === 'P5' ? 'https://www.justinguitar.com/guitar-lessons/the-perfect-5th-interval-et-101' : 'https://www.justinguitar.com/modules/ear-training-grade-1'), iv);
  check('the result is filed under the ear key', results(acc, earKey('name', ['P5', 'P4', 'P8'])).length >= 1);
  check('the missed item is a lapse in the schedule', acc.recall[first]?.lapses === 1, JSON.stringify(acc.recall?.[first]));
  check('no sideways scroll', (await sideways(page)) <= 1);
  check('no page errors', errors.length === 0, errors.join(' | '));
  await browser.close();
}

// --- Interval ear: sing it back -----------------------------------------------

{
  console.log('\ninterval ear: sing it back against a fake microphone\n');
  const task = { ...EAR_TASK, id: 't3', title: 'Sing intervals', drill: { kind: 'interval-ear', durationSec: 40, mode: 'sing', intervals: ['P5'] } };
  const { browser, page, errors } = await open(task, { wav: 'sing.wav' });
  await page.waitForSelector('.te-setup', { timeout: 10000 });
  check('the intro says sing mode checks direction and octave', /went the right way/.test(await page.locator('[data-testid=sing-note]').innerText()));
  await startBtn(page).click();
  await page.waitForSelector('[data-testid=te-prompt]', { timeout: 15000 });
  check('a listening indicator with a level meter is shown', (await page.locator('[data-testid=te-listen] .signal-meter').count()) === 1);
  await page.screenshot({ path: join(OUT, 'interval-ear-sing.png') });
  const first = await itemOf(page);
  const q = earQuestion(first);
  check('the prompt names the interval', /Perfect 5th/.test(await page.locator('[data-testid=te-prompt]').innerText()));
  // The fake mic cycles every pitch class; the right one has to be heard and accepted.
  const ok = await page.waitForFunction(() => document.querySelector('[data-testid=te-prompt]')?.classList.contains('is-right'),
    null, { timeout: 30000 }).then(() => true).catch(() => false);
  check('the sung note is accepted from the microphone', ok, `target midi ${q.targetMidi}`);
  await page.waitForSelector('[data-testid=te-score]', { timeout: 60000 });
  const acc = await stored(page);
  check('a sing-back result is filed apart from hear-and-name', results(acc, earKey('sing', ['P5'])).length >= 1);
  check('and the item has a schedule', Object.keys(acc.recall ?? {}).some((k) => k.startsWith('ear:P5:up:')));
  check('no page errors', errors.length === 0, errors.join(' | '));
  await browser.close();
}

console.log(failures ? `\n${failures} FAILED\n` : '\nall passed\n');
process.exit(failures ? 1 : 0);
