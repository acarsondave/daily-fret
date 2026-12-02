// The signal meter must not call a working microphone unreadable.
//
// Owner's real session (build 6371381): "one-minute G->C: 17 through a microphone unreadable for 97% of the run, not filed",
// while the ear engine was accepting and rejecting his strums at confidence ~1 (rms median ~0.05 over a 0.0045 noise floor).
// The meter judged on the built-in detector's chord label alone (null between strums in engine mode) and on chord salience
// (median 1.13 < 1.2 => 'weak'). Unreadable has to mean level/silence/dropout trouble, never low chord salience.

import { classifyLevel, UnreadableWindow, isStrongSignal } from '../src/components/practice/signalQuality.ts';

let failures = 0;
const check = (l, ok, d) => { if (!ok) failures++; console.log(`  ${ok ? 'ok  ' : 'FAIL'}  ${l}${d ? ' — ' + d : ''}`); };

const chroma = new Float32Array(12);
const frame = (o = {}) => ({ rms: 0.05, noiseFloor: 0.0045, salience: 1.13, chroma, chord: null, margin: 0, strum: false, strumRms: 0, strumRise: 0, ...o });
// 40 frames a second for `seconds`, through a fresh window, returning every quality it reported.
const run = (seconds, make) => {
  const w = new UnreadableWindow();
  const out = [];
  for (let i = 0; i < seconds * 40; i++) out.push(w.push(make(i), i * 25));
  return out;
};
const share = (xs, q) => xs.filter((x) => x === q).length / xs.length;

console.log('\nLevel is judged on level\n');
check('rms 10x the noise floor with salience 1.13 is not weak', classifyLevel(frame()) === 'good');
check('a signal barely above the room with low salience is still weak', classifyLevel(frame({ rms: 0.008, salience: 0.9 })) === 'weak');
check('a strong signal is rms >= max(strum floor, 4x floor)', isStrongSignal(frame()) && !isStrongSignal(frame({ rms: 0.012 })));
check('no chroma is silent', classifyLevel(frame({ chroma: null })) === 'silent');
check('very loud stays loud', classifyLevel(frame({ rms: 0.7 })) === 'loud');

console.log('\nThe owner\'s session: strong strums, engine hearing them, no chord label\n');
{
  // Engine verdicts roughly every 1.5 s; label null throughout (nothing held between strums); salience 1.13.
  const q = run(20, (i) => frame({ engineHeard: i % 60 < 40 }));
  check('never unreadable', share(q, 'unreadable') === 0, `unreadable ${share(q, 'unreadable')}`);
  check('never weak', share(q, 'weak') === 0);
  const low = run(20, (i) => frame({ engineHeard: i % 60 < 40, salience: i % 5 < 2 ? 1.0 : 1.4 }));
  check('~40% low-salience frames: still never unheard', share(low, 'unreadable') + share(low, 'weak') === 0);
}

console.log('\nUnreadable still means something\n');
{
  const q = run(10, () => frame());
  check('strong tonal signal, no label, no engine evidence for 10 s is unreadable', share(q.slice(150), 'unreadable') === 1);
  const w = run(10, () => frame({ rms: 0.004, noiseFloor: 0.004, salience: 0.5 }));
  check('a quiet room is weak, not unreadable', share(w, 'unreadable') === 0 && share(w, 'weak') > 0.9);
  const labelled = run(10, (i) => frame({ chord: i % 10 === 0 ? 'G' : null }));
  check('10% labelled frames (legacy path) are readable', share(labelled, 'unreadable') === 0);
  const s = run(10, () => frame({ chroma: null }));
  check('silence stays silent', share(s, 'silent') === 1);
}

process.exit(failures ? 1 : 0);
