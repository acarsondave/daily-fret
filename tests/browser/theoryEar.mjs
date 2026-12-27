// The note-circle quiz in the real app. Ear training has its own suite: earPath.mjs.
//
//   node tests/browser/theoryEar.mjs [outputDir]
//
// The drill is opened from a routine like any task, answered right and wrong,
// and the account is read back from storage: the percentage filed under the
// drill's key, and the per-item schedule the answers moved. Set PREVIEW_URL for
// a build.

import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { register } from 'node:module';

register(new URL('../_resolve.mjs', import.meta.url).href);
const { questionFor } = await import('../../src/lib/theoryQuestions.ts');
const { circleKey } = await import('../../src/lib/drillKeys.ts');

const BASE = process.env.PREVIEW_URL ?? 'http://localhost:4173/';
const OUT = process.argv[2] ?? 'tests/browser/.shots';
mkdirSync(OUT, { recursive: true });

let failures = 0;
const check = (label, ok, detail) => {
  if (!ok) failures += 1;
  console.log(`  ${ok ? 'ok  ' : 'FAIL'}  ${label}${!ok && detail ? ` - ${detail}` : ''}`);
};
const handled = (t) => /Cloud sync unavailable/.test(t);

const account = (task) => ({
  activeRoutineId: 'r1',
  currentLesson: 'b1-504',
  routines: [{ id: 'r1', name: 'Theory', description: '', isDefault: true, tasks: [task] }],
  dailyLogs: {}, strumPatterns: [], songLinks: [], updatedAt: 1,
});

async function open(task, { viewport = { width: 390, height: 844 } } = {}) {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport });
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

console.log(failures ? `\n${failures} FAILED\n` : '\nall passed\n');
process.exit(failures ? 1 : 0);
