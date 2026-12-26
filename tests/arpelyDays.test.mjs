// Days practised in Arpely, counted in beside this app's own. What matters: one account shows one streak in
// both apps, and nothing read from Arpely can get into the document Arpely reads back.

import assert from 'node:assert/strict';
import { marksIn, tickedInArpely, withArpely } from '../src/lib/arpelyDays.ts';
import { daysRunning, longestRun, practisedDays } from '../src/lib/practisedDays.ts';
import { completedCount } from '../src/lib/taskSplit.ts';

let failures = 0;
const check = (label, fn) => {
  try {
    fn();
    console.log(`  ok    ${label}`);
  } catch (err) {
    failures += 1;
    console.log(`  FAIL  ${label}: ${err.message}`);
  }
};

const entries = new Map();
globalThis.localStorage = {
  getItem: (k) => entries.get(k) ?? null,
  setItem: (k, v) => entries.set(k, String(v)),
  removeItem: (k) => entries.delete(k),
};
const { useStore } = await import('../src/store/index.ts');
const { arpelyAccount, clearArpelyTick, keepArpelyDaysSignedOut, setArpelyDays, sharedLogsOf } =
  await import('../src/store/arpelyDays.ts');

const D = '2026-12-20';
const record = (marks, more = {}) => JSON.stringify({ date: D, marks, ...more });
const own = (date, ids) => ({ date, routineId: 'r1', completedTaskIds: ids });

console.log("\nReading one of Arpely's days\n");
check('a mark is a task done', () => assert.deepEqual(marksIn(D, record({ t1: { at: 5 } })), { t1: 5 }));
check('plays from Any drill count once per drill', () =>
  assert.deepEqual(marksIn(D, record({ 'free-scales-100': { at: 1 }, 'free-scales-200': { at: 2 }, 'free-ear-1': { at: 3 } })),
    { 'free-scales': 2, 'free-ear': 3 }));
check('a day with only a note has nothing done', () => assert.deepEqual(marksIn(D, record({}, { note: 'hi' })), {}));
check('a damaged record is refused', () => {
  for (const bad of ['', '{', 'null', undefined, '[]', '{"date":"2026-12-20"}', record({ t1: null }), record({ t1: { at: 'x' } }),
    JSON.stringify({ date: '2026-12-21', marks: {} })]) assert.equal(marksIn(D, bad), null, String(bad));
  assert.equal(marksIn(D, record({ t1: { at: 1 } }, { note: 7 })), null);
  for (const date of ['2026-13-45', '2026-00-10', '2026-02-30'])
    assert.equal(marksIn(date, JSON.stringify({ date, marks: { t1: { at: 1 } } })), null, date);
  assert.equal(marksIn('nonsense', JSON.stringify({ date: 'nonsense', marks: {} })), null);
});

console.log('\nThe two read together\n');
check('a gap filled in Arpely joins the run', () => {
  const logs = { '2026-12-18': own('2026-12-18', ['t1']), [D]: own(D, ['t1']) };
  assert.equal(daysRunning(practisedDays(logs), D), 1);
  const shared = practisedDays(withArpely(logs, { '2026-12-19': { t2: 1 } }, D));
  assert.equal(daysRunning(shared, D), 3);
  assert.equal(longestRun(shared), 3);
});
check('a task done in both counts once', () =>
  assert.equal(completedCount(withArpely({ [D]: own(D, ['t1']) }, { [D]: { t1: 9, t2: 9 } }, D)[D]), 2));
check("Arpely's parts of a task done here count once", () =>
  assert.equal(completedCount(withArpely({ [D]: own(D, ['p']) }, { [D]: { 'p:1': 9, 'p:2': 9 } }, D)[D]), 1));
check('a note alone is not a day', () => assert.equal(practisedDays(withArpely({}, { [D]: {} }, D)).size, 0));
check('a day still to come is left out', () => {
  const logs = { [D]: own(D, ['t1']) };
  assert.equal(withArpely(logs, { '2030-01-01': { t1: 1 }, '9999-12-31': { t1: 1 } }, D), logs);
});
check('today still empty keeps the run', () =>
  assert.equal(daysRunning(practisedDays(withArpely({}, { [D]: { t1: 1 } }, '2026-12-21')), '2026-12-21'), 1));
check('a heard run that finished no task is not a day', () =>
  assert.equal(practisedDays({ [D]: { ...own(D, []), drillResults: { t1: 20 } } }).size, 0));
check('nothing to add gives the same logs back', () => {
  const logs = { [D]: own(D, ['t1']) };
  assert.equal(withArpely(logs, undefined, D), logs);
  assert.equal(withArpely(logs, { [D]: { t1: 1 } }, D), logs);
});

console.log("\nKept out of this app's own practice\n");
useStore.setState((s) => ({
  currentAccountId: 'u1',
  accounts: { ...s.accounts, u1: { ...s.accounts.anonymous, dailyLogs: { [D]: own(D, ['t1']) }, updatedAt: 1 } },
}));
const before = JSON.stringify(useStore.getState().accounts);
setArpelyDays('u1', { [D]: { t2: 10 }, '2026-12-19': { t9: 10 } }, 1);
const splits = { c: ['c:1', 'c:2'] };
check('the shared days are there to read', () => assert.deepEqual(Object.keys(sharedLogsOf('u1')).sort(), ['2026-12-19', D]));
check('the account that uploads is untouched', () => assert.equal(JSON.stringify(useStore.getState().accounts), before));
check('a later edit uploads only what was done here', () => {
  useStore.getState().markTaskDone(D, 't3');
  assert.deepEqual(useStore.getState().accounts.u1.dailyLogs[D].completedTaskIds, ['t1', 't3']);
  assert.deepEqual(Object.keys(useStore.getState().accounts.u1.dailyLogs), [D]);
});

console.log('\nTaking a tick back\n');
check('a task done in Arpely shows done', () => assert.equal(tickedInArpely(arpelyAccount('u1'), D, 't2'), true));
check('cleared, it stays cleared, and the day still counts', () => {
  clearArpelyTick('u1', D, 't2', undefined, undefined);
  assert.equal(tickedInArpely(arpelyAccount('u1'), D, 't2'), false);
  assert.equal(practisedDays(sharedLogsOf('u1')).has(D), true);
});
check('done again on a device with a slow clock, it shows again', () => {
  setArpelyDays('u1', { ...arpelyAccount('u1').days, [D]: { t2: 5 } });
  assert.equal(tickedInArpely(arpelyAccount('u1'), D, 't2'), true);
});
check("a tick from a fast clock can be cleared", () => {
  setArpelyDays('u1', { [D]: { t2: Date.now() + 300_000 } });
  clearArpelyTick('u1', D, 't2', undefined, undefined);
  assert.equal(tickedInArpely(arpelyAccount('u1'), D, 't2'), false);
});
check("Arpely's late copy of a tick cleared here stays cleared", () => {
  clearArpelyTick('u1', D, 't4', undefined, 77);
  setArpelyDays('u1', { [D]: { t4: 77 } });
  assert.equal(tickedInArpely(arpelyAccount('u1'), D, 't4'), false);
});
check('one part of a task since split clears alone', () => {
  setArpelyDays('u1', { [D]: { c: 9 } });
  clearArpelyTick('u1', D, 'c:1', splits, undefined);
  assert.equal(tickedInArpely(arpelyAccount('u1'), D, 'c:1', splits), false);
  assert.equal(tickedInArpely(arpelyAccount('u1'), D, 'c:2', splits), true);
});
check("another tab's clear survives this tab's next write", () => {
  const saved = JSON.parse(entries.get('daily-fret-arpely-days'));
  saved.u1.cleared = { date: D, ids: { c: [9] } };
  entries.set('daily-fret-arpely-days', JSON.stringify(saved));
  setArpelyDays('u1', { [D]: { c: 9, t1: 3 } });
  assert.deepEqual(arpelyAccount('u1').cleared.ids, { c: [9] });
});
check("with storage full, a clear keeps what this tab has read", () => {
  const { setItem } = localStorage;
  localStorage.setItem = () => { throw new Error('full'); };
  setArpelyDays('u1', { [D]: { c: 9, t1: 3, t2: 4 } });
  clearArpelyTick('u1', D, 't2', undefined, undefined);
  setArpelyDays('u1', { [D]: { c: 9, t1: 3, t2: 4, t3: 5 } });
  localStorage.setItem = setItem;
  assert.equal(tickedInArpely(arpelyAccount('u1'), D, 't1', undefined), true);
  assert.equal(tickedInArpely(arpelyAccount('u1'), D, 't2', undefined), false);
  setArpelyDays('u1', { [D]: { c: 9, t1: 3 } });
});
check('a saved copy with the wrong shape is left out, not opened', () => {
  const good = entries.get('daily-fret-arpely-days');
  entries.set('daily-fret-arpely-days', JSON.stringify({ u3: { days: { [D]: null }, readAllAt: 1 }, u4: { days: { [D]: { t1: 1 } }, readAllAt: 1 } }));
  setArpelyDays('u5', { [D]: { t1: 1 } });
  assert.deepEqual([arpelyAccount('u3').days, arpelyAccount('u4').days], [{}, { [D]: { t1: 1 } }]);
  entries.set('daily-fret-arpely-days', good);
});

console.log('\nSigning out\n');
check('the days stay with the practice kept on this device', () => {
  keepArpelyDaysSignedOut('u1');
  assert.deepEqual(arpelyAccount('anonymous').days, arpelyAccount('u1').days);
});
check("an account with none doesn't keep the last one's", () => {
  keepArpelyDaysSignedOut('u2');
  assert.deepEqual(arpelyAccount('anonymous').days, {});
});

console.log(failures ? `\n${failures} FAILURE(S)\n` : '\nALL PASS\n');
process.exit(failures ? 1 : 0);
