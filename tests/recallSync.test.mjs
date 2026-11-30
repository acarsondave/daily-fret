// A cloud read must never lose another device's recall items, whichever copy is newer.
import assert from 'node:assert/strict';

class MemoryDisk {
  entries = new Map();
  getItem(k) { return this.entries.get(k) ?? null; }
  setItem(k, v) { this.entries.set(k, v); }
  removeItem(k) { this.entries.delete(k); }
}
globalThis.localStorage = new MemoryDisk();
const { useStore, defaultUserData } = await import('../src/store/index.ts');

const UID = 'u1';
const item = (last, streak = 1) => ({ streak, ease: 2.2, interval: 1000, due: last + 1000, last, seen: 1, lapses: 0 });
const put = (local) => useStore.setState((s) => ({ accounts: { ...s.accounts, [UID]: { ...structuredClone(defaultUserData), ...local } } }));
const acc = () => useStore.getState().accounts[UID];
let failures = 0;
const check = (label, run) => {
  try { run(); console.log(`  ok    ${label}`); } catch (e) { failures++; console.log(`  FAIL  ${label}: ${e.message}`); }
};

console.log('\nRecall across devices\n');
check('local newer, remote has extra and newer items', () => {
  put({ updatedAt: 100, recall: { shared: item(10, 1), mine: item(20) } });
  useStore.getState().syncFromRemote(UID, { updatedAt: 50, recall: { shared: item(30, 4), theirs: item(40) } });
  const r = acc().recall;
  assert.deepEqual(Object.keys(r).sort(), ['mine', 'shared', 'theirs']);
  assert.equal(r.shared.streak, 4, 'the later answer wins per item');
  assert.equal(acc().updatedAt, 100, 'local stays the newer account');
});
check('local newer, remote has nothing new: the account is untouched', () => {
  put({ updatedAt: 100, recall: { a: item(10) } });
  const before = acc();
  useStore.getState().syncFromRemote(UID, { updatedAt: 50, recall: { a: item(5) } });
  assert.equal(acc(), before);
});
check('local newer with no recall of its own takes the remote items', () => {
  put({ updatedAt: 100 });
  useStore.getState().syncFromRemote(UID, { updatedAt: 50, recall: { theirs: item(40) } });
  assert.ok(acc().recall.theirs);
});
check('remote newer still unions', () => {
  put({ updatedAt: 10, recall: { mine: item(20) } });
  useStore.getState().syncFromRemote(UID, { updatedAt: 50, recall: { theirs: item(40) } });
  assert.deepEqual(Object.keys(acc().recall).sort(), ['mine', 'theirs']);
});
check('malformed remote items never reach the account', () => {
  put({ updatedAt: 100, recall: { a: item(10) } });
  useStore.getState().syncFromRemote(UID, { updatedAt: 50, recall: { bad: { streak: NaN }, ok: item(3) } });
  assert.ok(!('bad' in acc().recall) && acc().recall.ok);
});

console.log('\nOne run is one write\n');
check('score, schedule and tick land in a single account update', () => {
  put({ updatedAt: 1 });
  let writes = 0;
  const un = useStore.subscribe((s, p) => { if (s.accounts[UID] !== p.accounts[UID]) writes++; });
  useStore.setState({ currentAccountId: UID });
  writes = 0;
  useStore.getState().recordRecallRun('2026-10-01', 't1', [{ key: 'circle:next', value: 80, scored: true }], [{ id: 'q1', correct: true }], true);
  un();
  assert.equal(writes, 1);
  const a = acc();
  assert.equal(a.dailyLogs['2026-10-01'].drillResults['circle:next'], 80);
  assert.ok(a.recall.q1);
  assert.ok(a.dailyLogs['2026-10-01'].completedTaskIds.includes('t1'));
});
check('an answered quiz with every answer wrong is filed at 0% and completes the task', () => {
  put({ updatedAt: 1 });
  useStore.setState({ currentAccountId: UID });
  useStore.getState().recordRecallRun('2026-10-01', 't1', [{ key: 'circle:next', value: 0, scored: true }], [{ id: 'q1', correct: false }], true);
  const log = acc().dailyLogs['2026-10-01'];
  assert.equal(log.drillResults['circle:next'], 0);
  assert.equal(log.drillRuns['circle:next'].length, 1);
  assert.equal(log.taskRecords.t1.evidence, 'measured');
  assert.ok(log.completedTaskIds.includes('t1'));
});
check('a run nothing was answered in is still not a completion', () => {
  put({ updatedAt: 1 });
  useStore.setState({ currentAccountId: UID });
  useStore.getState().recordRecallRun('2026-10-01', 't1', [{ key: 'circle:next', value: 0, scored: false }], [], true);
  const log = acc().dailyLogs['2026-10-01'];
  assert.ok(!log.completedTaskIds.includes('t1'));
});

console.log(failures ? `\n${failures} FAILED\n` : '\nall passed\n');
process.exit(failures ? 1 : 0);
