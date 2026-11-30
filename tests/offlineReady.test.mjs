// The offline-ready decision: ready only for this build's active worker, and the
// download poll gives up instead of running for ever.
import assert from 'node:assert/strict';
const { offlineStateFor, pollDelayMs, GIVE_UP_MS, NO_WORKER_GIVE_UP_MS } = await import('../src/lib/offlineReady.ts');

let failures = 0;
const check = (l, run) => { try { run(); console.log(`  ok    ${l}`); } catch (e) { failures++; console.log(`  FAIL  ${l}: ${e.message}`); } };
const reg = (o) => ({ active: true, installing: false, waiting: false, ...o });

console.log('\nOffline-ready state\n');
check('active worker + pack cached is ready', () => assert.equal(offlineStateFor(reg({}), true, 0), 'ready'));
check('an old worker with a new one waiting is NOT ready', () => assert.equal(offlineStateFor(reg({ waiting: true }), true, 0), 'pending-update'));
check('still installing is downloading, not ready', () => assert.equal(offlineStateFor(reg({ installing: true }), true, 500), 'downloading'));
check('active but clips missing keeps downloading', () => assert.equal(offlineStateFor(reg({}), false, 5000), 'downloading'));
check('active but clips missing past the limit is failed', () => assert.equal(offlineStateFor(reg({}), false, GIVE_UP_MS), 'failed'));
check('no worker at all fails sooner', () => {
  assert.equal(offlineStateFor(null, false, NO_WORKER_GIVE_UP_MS - 1), 'downloading');
  assert.equal(offlineStateFor(null, false, NO_WORKER_GIVE_UP_MS), 'failed');
});
check('poll backs off and caps at 10 s', () => assert.deepEqual([0, 1, 2, 3, 4, 8].map(pollDelayMs), [1000, 2000, 4000, 8000, 10000, 10000]));

console.log(failures ? `\n${failures} failed\n` : '\nall passed\n');
process.exit(failures ? 1 : 0);
