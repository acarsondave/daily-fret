// A new device's placeholder account whose first cloud read never completed
// must not win against the saved cloud copy, even after the user touches it.
import assert from 'node:assert/strict';

class MemoryDisk {
  entries = new Map();
  getItem(k) { return this.entries.get(k) ?? null; }
  setItem(k, v) { this.entries.set(k, v); }
  removeItem(k) { this.entries.delete(k); }
}
globalThis.localStorage = new MemoryDisk();
const { useStore } = await import('../src/store/index.ts');
const { retryDelayMs } = await import('../src/lib/syncRetry.ts');

let failures = 0;
const check = (label, run) => {
  try { run(); console.log(`  ok    ${label}`); } catch (e) { failures++; console.log(`  FAIL  ${label}: ${e.message}`); }
};
const st = () => useStore.getState();
const UID = 'newdev';
const cloudRoutine = { id: 'r-cloud', name: 'Cloud routine', tasks: [] };
const cloud = { routines: [cloudRoutine], activeRoutineId: 'r-cloud', updatedAt: 1000 };

console.log('\nUnresolved placeholder accounts\n');
check('switchAccount to an unseen uid marks it unresolved, persisted', () => {
  st().switchAccount(UID);
  assert.equal(st().unresolvedAccounts[UID], true);
  assert.equal(st().accounts[UID].routines.length, 0);
  assert.ok(JSON.parse(localStorage.getItem('daily-fret-storage')).state.unresolvedAccounts[UID]);
});
check('a routine created on the placeholder does NOT beat the cloud copy', () => {
  st().addRoutine({ id: 'r-local', name: 'Typed offline', tasks: [] });
  assert.ok(st().accounts[UID].updatedAt > cloud.updatedAt, 'local is stamped newer');
  st().applyCloudSnapshot(UID, cloud);
  const a = st().accounts[UID];
  assert.deepEqual(a.routines.map((r) => r.id), ['r-cloud']);
  assert.equal(a.activeRoutineId, 'r-cloud');
  assert.equal(st().unresolvedAccounts[UID], undefined, 'resolved afterwards');
});
check('a resolved account keeps last-write-wins (local newer wins)', () => {
  st().addRoutine({ id: 'r-local2', name: 'Resolved edit', tasks: [] });
  st().applyCloudSnapshot(UID, { ...cloud, updatedAt: 5 });
  assert.ok(st().accounts[UID].routines.some((r) => r.id === 'r-local2'));
});
check('the flag is never part of the uploaded account', () => {
  st().switchAccount('another');
  assert.equal('unresolved' in st().accounts.another, false);
});
check('markResolved clears a placeholder whose cloud doc does not exist', () => {
  st().markResolved('another');
  assert.equal(st().unresolvedAccounts.another, undefined);
});

console.log('\nRetry backoff\n');
check('15 s, 30 s, then 60 s capped', () => {
  assert.deepEqual([0, 1, 2, 3, 9].map(retryDelayMs), [15000, 30000, 60000, 60000, 60000]);
});

console.log(failures ? `\n${failures} failed\n` : '\nall passed\n');
process.exit(failures ? 1 : 0);
