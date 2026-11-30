// Direct-to-practice first run and existing-account safety. No microphone or cloud writes.
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, contextOptions, ENGINE } from './engine.mjs';
const BASE = process.env.PREVIEW_URL ?? 'http://localhost:4173/';
const OUT = process.argv[2] ?? 'tests/browser/.shots/direct-start';
mkdirSync(OUT, { recursive: true });
const browser = await launch();
const checks = [];
const check = (name, condition) => { checks.push({ name, pass: !!condition }); assert.ok(condition, name); console.log('ok ' + name); };
const savedAccount = page => page.evaluate(() => { const s = JSON.parse(localStorage.getItem('daily-fret-storage')).state; return s.accounts[s.currentAccountId]; });
try {
  for (const width of [390, 820, 1440]) {
    const ctx = await browser.newContext(contextOptions({ width, height: width === 390 ? 844 : 1000 }));
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(BASE, { waitUntil: 'domcontentloaded' });
    await page.locator('.task-row').first().waitFor();
    check(`${width}: cold visit goes straight to twelve practice tasks`, await page.locator('.task-row').count() === 12);
    check(`${width}: no onboarding overlay or resumed wizard`, await page.locator('.onboarding-panel').count() === 0);
    check(`${width}: both Module 6 songs are present`, await page.getByText('Song: Fade Into You', { exact: true }).count() === 1 && await page.getByText('Song: Stand By Me', { exact: true }).count() === 1);
    check(`${width}: no horizontal overflow`, await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    const initial = await savedAccount(page);
    check(`${width}: no borrowed history or course completion`, Object.keys(initial.dailyLogs).length === 0 && initial.currentLesson === undefined);
    await page.screenshot({ path: `${OUT}/${ENGINE}-${width}-first-run.png` });
    if (width === 390) {
      await page.locator('.task-row').first().click({ button: 'right' });
      await page.getByRole('menuitem', { name: 'Edit task', exact: true }).click();
      await page.getByPlaceholder('Task Title', { exact: true }).fill('My warm-up');
      await page.getByPlaceholder('Minutes', { exact: true }).fill('7');
      await page.getByRole('button', { name: 'Save task', exact: true }).click();
      check('phone: a visitor can change the default task and its duration', (await savedAccount(page)).routines[0].tasks[0].title === 'My warm-up' && (await savedAccount(page)).routines[0].tasks[0].duration.startsWith('7'));
      await page.reload({ waitUntil: 'domcontentloaded' });
      await page.getByText('My warm-up', { exact: true }).waitFor();
      check('phone: personal edits persist on reload', (await savedAccount(page)).routines[0].tasks[0].title === 'My warm-up');
      await page.getByRole('button', { name: 'Add quick task', exact: true }).click();
      await page.getByRole('textbox', { name: 'Task Title', exact: true }).fill('My extra exercise');
      await page.getByRole('textbox', { name: 'Duration', exact: true }).fill('4');
      await page.locator('.task-creator-form button[type="submit"]').click();
      await page.getByText('My extra exercise', { exact: true }).waitFor();
      check('phone: visitors can add their own tasks', (await savedAccount(page)).routines[0].tasks.length === 13);
      await page.locator('.account-btn').click();
      await page.getByRole('tab', { name: /Account/ }).click();
      await page.getByRole('button', { name: 'Sign in or create an account', exact: true }).click();
      await page.getByRole('button', { name: 'Sign in', exact: true }).waitFor();
      check('phone: optional sign-in remains available', await page.getByRole('button', { name: 'Sign in', exact: true }).count() === 1);
      await page.screenshot({ path: `${OUT}/${ENGINE}-390-account.png` });
    }
    check(`${width}: no uncaught application errors`, errors.length === 0);
    await ctx.close();
  }
  for (const empty of [false, true]) {
    const ctx = await browser.newContext(contextOptions({ width: 390, height: 844 }));
    const page = await ctx.newPage();
    const old = { routines: empty ? [] : [{ id: 'my-routine', name: 'My saved routine', description: '', tasks: [{ id: 'x', title: 'Existing personal task', duration: '2' }] }], activeRoutineId: empty ? '' : 'my-routine', dailyLogs: { '2026-10-31': { date: '2026-10-31', routineId: 'my-routine', completedTaskIds: ['x'] } }, updatedAt: 123 };
    await page.addInitScript(a => {
      if (localStorage.getItem('daily-fret-storage')) return;
      localStorage.setItem('daily-fret-storage', JSON.stringify({ state: { accounts: { anonymous: a }, currentAccountId: 'anonymous' }, version: 0 }));
      localStorage.setItem('daily-fret-onboarding', JSON.stringify({ screen: 'chords', known: ['D'] }));
    }, old);
    await page.goto(BASE, { waitUntil: 'domcontentloaded' });
    await page.locator(empty ? '.empty-state-placeholder' : '.task-row').first().waitFor();
    const after = await savedAccount(page);
    check(`${empty ? 'empty' : 'returning'} account: saved routines and logs unchanged`, JSON.stringify(after.routines) === JSON.stringify(old.routines) && JSON.stringify(after.dailyLogs) === JSON.stringify(old.dailyLogs));
    check(`${empty ? 'empty' : 'returning'} account: obsolete onboarding state cannot reopen the wizard`, await page.locator('.onboarding-panel').count() === 0);
    await ctx.close();
  }
} finally {
  writeFileSync(`${OUT}/${ENGINE}-checks.json`, JSON.stringify(checks, null, 2));
  await browser.close();
}
console.log(`${checks.length} checks passed (${ENGINE})`);
