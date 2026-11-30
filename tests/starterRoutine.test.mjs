import assert from 'node:assert/strict';
class Disk {
  entries = new Map();
  getItem(k) { return this.entries.get(k) ?? null; }
  setItem(k, v) { this.entries.set(k, v); }
  removeItem(k) { this.entries.delete(k); }
}
globalThis.localStorage = new Disk();
const { useStore, defaultUserData } = await import('../src/store/index.ts');
const account = () => useStore.getState().accounts[useStore.getState().currentAccountId];
const starter = structuredClone(account());
let failed = 0;
const check = (name, fn) => {
  try { fn(); console.log('  ok   ' + name); }
  catch (e) { failed++; console.error('  FAIL ' + name + ': ' + e.message); }
};
check('a fresh visit opens the owner-approved Module 6 task list without borrowing progress', () => {
  assert.equal(starter.routines.length, 1);
  const routine = starter.routines[0];
  assert.equal(routine.id, starter.activeRoutineId);
  assert.equal(routine.name, 'Module 6 · G, 6/8 & picking');
  assert.deepEqual(routine.tasks.map(t => t.title), [
    'Spider Exercises', 'Alternate Picking', 'G Chord Perfect', 'D Chord Perfect',
    'Module 6 Changes · G ↔ C', 'Module 6 Changes · G ↔ D',
    'Module 6 Changes · C ↔ D', 'Module 6 Changes · Am ↔ D',
    'Module 5 Changes · C ↔ Em', '6/8 Strumming',
    'Song: Fade Into You', 'Song: Stand By Me',
  ]);
  assert.deepEqual(starter.dailyLogs, {});
  assert.equal(starter.currentLesson, undefined);
  assert.equal(starter.claimedSkills, undefined);
  assert.equal(starter.chordProfiles, undefined);
  assert.equal(starter.updatedAt, 0);
});
check('a never-seen uid starts empty until its cloud read resolves', () => {
  useStore.getState().switchAccount('pending-uid');
  assert.deepEqual(account().routines, []);
  assert.equal(account().activeRoutineId, '');
  assert.equal(account().updatedAt ?? 0, 0);
});
check('existing cloud data replaces a pending placeholder even after a local stamp', () => {
  useStore.getState().switchAccount('slow-read');
  const remote = { routines: [{ id: 'saved', name: 'Saved', description: '', tasks: [{ id: 's', title: 'Saved task' }] }], activeRoutineId: 'saved', dailyLogs: { '2026-11-01': { date: '2026-11-01', routineId: 'saved', completedTaskIds: ['s'] } }, updatedAt: 5 };
  // firebaseSync drops the placeholder for a uid it did not know before applying the read.
  useStore.setState((s) => { const { ['slow-read']: _p, ...rest } = s.accounts; return { accounts: { ...rest, 'slow-read': { ...s.accounts['slow-read'], updatedAt: Date.now() } } }; });
  useStore.setState((s) => { const { ['slow-read']: _p, ...rest } = s.accounts; return { accounts: rest }; });
  useStore.getState().syncFromRemote('slow-read', remote);
  assert.deepEqual(account().routines, remote.routines);
  assert.deepEqual(account().dailyLogs, remote.dailyLogs);
});
check('guest and new accounts get independent editable starter copies', () => {
  useStore.setState({ accounts: { anonymous: structuredClone(defaultUserData) }, currentAccountId: 'anonymous' });
  const a = structuredClone(account());
  useStore.getState().switchAccount('new-b');
  useStore.getState().syncFromRemote('new-b', JSON.parse(JSON.stringify(useStore.getState().accounts.anonymous)));
  const b = account();
  assert.ok(a.routines.length > 0);
  assert.notEqual(a, b);
  assert.notEqual(a.routines[0], b.routines[0]);
  assert.notEqual(a.routines[0], defaultUserData.routines[0]);
  const routine = b.routines[0];
  useStore.getState().updateTask(routine.id, routine.tasks[0].id, { duration: '7', title: 'My warm-up' });
  useStore.getState().addTask(routine.id, { id: 'my-task', title: 'My own exercise', duration: '4' });
  assert.equal(account().routines[0].tasks[0].duration, '7');
  assert.equal(a.routines[0].tasks[0].duration, '3');
  assert.equal(account().routines[0].tasks.at(-1).title, 'My own exercise');
});
check('custom task edits survive a reload without resetting the starter', () => {
  const before = structuredClone(account());
  useStore.persist.rehydrate();
  assert.deepEqual(account().routines, before.routines);
  assert.deepEqual(account().dailyLogs, before.dailyLogs);
  assert.equal(account().updatedAt, before.updatedAt);
});
check('existing cloud routines and practice history win over an untouched starter', () => {
  useStore.getState().switchAccount('returning');
  const remote = { routines: [{ id: 'mine', name: 'My routine', description: '', tasks: [{ id: 'x', title: 'My task' }] }], activeRoutineId: 'mine', dailyLogs: { '2026-10-31': { date: '2026-10-31', routineId: 'mine', completedTaskIds: ['x'] } }, updatedAt: 1 };
  useStore.getState().syncFromRemote('returning', remote);
  assert.deepEqual(account().routines, remote.routines);
  assert.deepEqual(account().dailyLogs, remote.dailyLogs);
  assert.equal(account().activeRoutineId, 'mine');
});
check('an explicitly empty remote routine list stays empty instead of resurrecting a starter', () => {
  useStore.getState().switchAccount('empty-cloud');
  useStore.getState().syncFromRemote('empty-cloud', { routines: [], dailyLogs: {}, updatedAt: 1 });
  assert.deepEqual(account().routines, []);
  assert.equal(account().activeRoutineId, '');
});
check('an existing deliberately empty local account stays empty after hydration', () => {
  useStore.setState({ accounts: { kept: { routines: [], dailyLogs: {}, activeRoutineId: '', updatedAt: 10 } }, currentAccountId: 'kept' });
  useStore.persist.rehydrate();
  assert.deepEqual(account().routines, []);
  assert.equal(account().updatedAt, 10);
});
if (failed) process.exit(1);
