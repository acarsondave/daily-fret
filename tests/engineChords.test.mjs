// The ear-engine chord path (src/audio/engineChords.ts), driven by synthesized strums.
//
// What this pins down: a right chord is accepted, a wrong one is not, "unclear" can
// never read as a wrong chord, a capo is honoured, any sample rate works, and a
// disposed detector goes quiet. The browser suite (tests/browser/chordPerfect.mjs)
// runs the same on both flag states through the real drills.

import { EngineChordDetector, ENGINE_OTHER, STUCK_AFTER, STUCK_AFTER_ROTATION } from '../src/audio/engineChords.ts';
import { FRAME_SIZE } from '../src/audio/detector.ts';
import { applyDrillOptions } from '../src/audio/captureReuse.ts';
import { engineChordsOn, ENGINE_CHORDS_DEFAULT } from '../src/lib/engineChords.ts';
import { SAMPLE_RATE, VOICINGS, renderStrum, addRoom, silence, chordPerfectTake } from './browser/tone.mjs';

let failures = 0;
const check = (label, ok, detail) => {
  if (!ok) failures += 1;
  console.log(`  ${ok ? 'ok  ' : 'FAIL'}  ${label}${detail ? ` — ${detail}` : ''}`);
};

/** One strum of `chord` (optionally with a capo on), a second of lead-in and two of ring, at 44.1 kHz. */
function take(chord, { capo = 0, reps = 1 } = {}) {
  const frets = VOICINGS[chord].map((f) => (f < 0 ? -1 : f + capo));
  const out = new Float32Array(Math.round((1 + reps * 2.2) * SAMPLE_RATE));
  for (let r = 0; r < reps; r++) renderStrum(out, Math.round((0.6 + r * 2.2) * SAMPLE_RATE), frets, { amp: 0.5, dampAt: 1.8, seed: 7 + r });
  addRoom(out, 0.0015, 3);
  return out;
}

/** Linear-interpolation resample: good enough to move a test signal to another rate. */
function resample(pcm, from, to) {
  if (from === to) return pcm;
  const out = new Float32Array(Math.floor((pcm.length * to) / from));
  for (let i = 0; i < out.length; i++) {
    const x = (i * from) / to;
    const i0 = Math.floor(x);
    const f = x - i0;
    out[i] = pcm[i0] * (1 - f) + (pcm[Math.min(i0 + 1, pcm.length - 1)] ?? 0) * f;
  }
  return out;
}

function drive(pcm, { sampleRate = SAMPLE_RATE, target, restrictTo, offset = 0 }) {
  const accepted = [];
  const verdicts = [];
  const levelChords = new Set();
  const d = new EngineChordDetector({
    sampleRate, restrictTo, offset, target,
    onChord: (e) => accepted.push(e.chord),
    onVerdict: (v) => verdicts.push(v.verdict),
    onLevel: (l) => { if (l.chord !== null) levelChords.add(l.chord); },
  });
  for (let i = 0; i + FRAME_SIZE <= pcm.length; i += FRAME_SIZE) d.processFrame(pcm.subarray(i, i + FRAME_SIZE));
  return { accepted, verdicts, levelChords, d };
}

const POOL = ['Dm', 'Am', 'Em'];

console.log('\nthe flag\n');
check('defaults on', ENGINE_CHORDS_DEFAULT === true && engineChordsOn() === true);
globalThis.localStorage = { getItem: (k) => (k === 'df.engineChords' ? '0' : null) };
check("'0' turns it off", engineChordsOn() === false);
globalThis.localStorage = { getItem: () => { throw new Error('blocked'); } };
check('blocked storage falls back to the default', engineChordsOn() === ENGINE_CHORDS_DEFAULT);
delete globalThis.localStorage;

console.log('\nright chord accepted, wrong chord not\n');
{
  const right = drive(take('Am'), { target: 'Am', restrictTo: POOL });
  check('Am strum accepted with target Am', right.accepted.includes('Am'), right.verdicts.join(','));
  check('and nothing else is reported', right.accepted.every((c) => c === 'Am'));
  const wrong = drive(take('Dm'), { target: 'Am', restrictTo: POOL });
  check('Dm strum with target Am is not accepted', !wrong.accepted.includes('Am') && wrong.accepted.length === 0, wrong.verdicts.join(','));
  check('a wrong chord is never reported under the target\'s name', !wrong.levelChords.has('Am'));
  const other = drive(take('Em'), { target: 'Am', restrictTo: POOL });
  check('Em strum with target Am is not accepted', other.accepted.length === 0, other.verdicts.join(','));
}

console.log('\nunclear is never wrong\n');
{
  // Quiet room, then a strum far too soft to judge: whatever the verdict is, it must not be ENGINE_OTHER unless it is a reject.
  const soft = new Float32Array(Math.round(3 * SAMPLE_RATE));
  renderStrum(soft, Math.round(0.6 * SAMPLE_RATE), VOICINGS.Am, { amp: 0.01, dampAt: 1.8, seed: 3 });
  addRoom(soft, 0.0015, 3);
  const r = drive(soft, { target: 'Am', restrictTo: POOL });
  const notReject = !r.verdicts.includes('reject');
  check('a barely-audible strum is never accepted as a different chord', r.accepted.every((c) => c === 'Am'), r.verdicts.join(',') || 'no verdict');
  check('if it was not a reject, no frame says "other chord"', !notReject || !r.levelChords.has(ENGINE_OTHER));
  const quiet = drive(addRoom(silence(3), 0.0015), { target: 'Am', restrictTo: POOL });
  check('an empty room produces no chord at all', quiet.accepted.length === 0 && quiet.levelChords.size === 0);
}

console.log('\nno target: the built-in detector passes through\n');
{
  const r = drive(take('Am'), { target: null, restrictTo: POOL });
  check('Am is still reported with no target', r.accepted.includes('Am'));
  const retarget = drive(take('Am'), { target: 'Zz', restrictTo: POOL });
  check('a target outside the pool is ignored (built-in path)', retarget.accepted.includes('Am'));
}

console.log('\ncapo\n');
for (const capo of [2, 3]) {
  const r = drive(take('Am', { capo }), { target: 'Am', restrictTo: POOL, offset: capo });
  check(`Am shape with capo ${capo} accepted at offset ${capo}`, r.accepted.includes('Am'), r.verdicts.join(','));
  const wrongOffset = drive(take('Am', { capo }), { target: 'Am', restrictTo: POOL, offset: 0 });
  check(`...and not at offset 0 (the offset is doing work)`, wrongOffset.accepted.length === 0, wrongOffset.verdicts.join(','));
}

console.log('\nsample rates\n');
for (const sr of [44100, 48000, 96000]) {
  const pcm = resample(take('Em'), SAMPLE_RATE, sr);
  const ok = drive(pcm, { sampleRate: sr, target: 'Em', restrictTo: POOL });
  check(`${sr} Hz: Em accepted`, ok.accepted.includes('Em'), ok.verdicts.join(','));
  const bad = drive(resample(take('Dm'), SAMPLE_RATE, sr), { sampleRate: sr, target: 'Em', restrictTo: POOL });
  check(`${sr} Hz: Dm not accepted as Em`, bad.accepted.length === 0, bad.verdicts.join(','));
}

console.log('\nretarget and teardown\n');
{
  const accepted = [];
  const d = new EngineChordDetector({ sampleRate: SAMPLE_RATE, restrictTo: POOL, target: 'Em', onChord: (e) => accepted.push(e.chord) });
  const pcm = take('Am');
  const half = Math.floor(pcm.length / 2 / FRAME_SIZE) * FRAME_SIZE;
  d.setTarget('Am');
  for (let i = 0; i + FRAME_SIZE <= pcm.length; i += FRAME_SIZE) {
    d.processFrame(pcm.subarray(i, i + FRAME_SIZE));
    if (i === half) d.dispose();
  }
  check('retargeted to Am before the strum: accepted before dispose, nothing after', accepted.every((c) => c === 'Am'), accepted.join(','));
  const n = accepted.length;
  for (let i = 0; i + FRAME_SIZE <= pcm.length; i += FRAME_SIZE) d.processFrame(pcm.subarray(i, i + FRAME_SIZE));
  check('a disposed detector ignores frames and never throws', accepted.length === n);
  const wrongSize = new EngineChordDetector({ sampleRate: SAMPLE_RATE, restrictTo: POOL, target: 'Am' });
  wrongSize.processFrame(new Float32Array(10));
  check('a wrong-sized frame is ignored', true);
}

console.log('\nreused detector: the verifier is rebuilt mid-stream (coached session, drill after drill)\n');
{
  /** `reps` strums of `chord`, 2 s apart, one second of lead-in. */
  const strums = (chord, reps) => {
    const out = new Float32Array(Math.round((1 + reps * 2) * SAMPLE_RATE));
    for (let r = 0; r < reps; r++) renderStrum(out, Math.round((0.6 + r * 2) * SAMPLE_RATE), VOICINGS[chord], { amp: 0.5, dampAt: 1.6, seed: 31 + r });
    addRoom(out, 0.0015, 5);
    return out;
  };
  const feed = (d, pcm) => { for (let i = 0; i + FRAME_SIZE <= pcm.length; i += FRAME_SIZE) d.processFrame(pcm.subarray(i, i + FRAME_SIZE)); };
  for (const order of ['restrict-first', 'target-first']) {
    const accepted = [];
    const d = new EngineChordDetector({ sampleRate: SAMPLE_RATE, restrictTo: ['A'], target: 'A', onChord: (e) => accepted.push(e.chord) });
    feed(d, strums('A', 10)); // ~20 s: the streamSec is far past 0 when the next drill arrives
    const a = accepted.filter((c) => c === 'A').length;
    check(`${order}: A drill counts`, a >= 5, `${a} accepts`);
    accepted.length = 0;
    if (order === 'restrict-first') { d.setRestrict(['G', 'C']); d.setTarget('G'); } else { d.setTarget('G'); d.setRestrict(['G', 'C']); }
    feed(d, strums('G', 10));
    const g = accepted.filter((c) => c === 'G').length;
    check(`${order}: the next drill (G) still counts after the rebuild`, g >= 5, `${g} accepts, accepted ${accepted.join(',')}`);
    // The previous drill's last accept must not survive into the next drill: it opened the phantom gate's change bypass
    // (review 2026-12-02 P1; the behavioural repro is a re-strummed opening chord counted as changes in the next OMC).
    d.setRestrict(['Em', 'C']);
    check(`${order}: a new drill forgets the previous drill's last accept`, d.lastAccepted === null && d.lastAcceptOnset === -Infinity);
  }
}

console.log('\nreused capture: the next drill\'s capo reaches the detector (review 2026-12-02)\n');
{
  const feed = (d, pcm) => { for (let i = 0; i + FRAME_SIZE <= pcm.length; i += FRAME_SIZE) d.processFrame(pcm.subarray(i, i + FRAME_SIZE)); };
  const accepted = [];
  // One detector for two drills, as useChordDetector keeps one capture. Drill 1: no capo.
  const d = new EngineChordDetector({ sampleRate: SAMPLE_RATE, offset: 0, restrictTo: ['Em', 'Am'], target: 'Em', onChord: (e) => accepted.push(e.chord) });
  feed(d, take('Em', { reps: 4 }));
  const first = accepted.filter((c) => c === 'Em').length;
  check('drill 1 (capo 0) counts', first >= 2, `${first} accepts`);
  accepted.length = 0;
  // Drill 2 reuses it with a capo on 2, through the same function the hook's reuse path calls; audio is transposed +2.
  applyDrillOptions(d, { restrictTo: ['Em', 'Am'], target: 'Em', offset: 2 });
  check('the reuse path moved the detector to the new capo', d.offset === 2, `offset ${d.offset}`);
  feed(d, take('Em', { capo: 2, reps: 4 }));
  const second = accepted.filter((c) => c === 'Em').length;
  check('drill 2 (capo 2, audio +2) is judged with the new offset', second >= 2, `${second} accepts`);
  // And back: an omitted offset means no capo, so a drill that starts without one is not left transposed.
  applyDrillOptions(d, { restrictTo: ['Em', 'Am'], target: 'Em' });
  check('a drill without an offset resets to capo 0', d.offset === 0, `offset ${d.offset}`);
}

console.log('\nreused detector: One-Minute Changes after a Chord Perfect drill (re-strummed opening chord is not a change)\n');
{
  const realNow = Date.now;
  let clock = 1e12;
  Date.now = () => clock;
  const feed = (d, pcm) => { for (let i = 0; i + FRAME_SIZE <= pcm.length; i += FRAME_SIZE) { clock += (FRAME_SIZE / SAMPLE_RATE) * 1000; d.processFrame(pcm.subarray(i, i + FRAME_SIZE)); } };
  // One-Minute Changes' handleChord, as the drill runs it: count a flip between a and b, then aim at the other.
  const omc = (a, b, getDet, st) => (e) => {
    const c = e.chord;
    if (c !== a && c !== b) return;
    if (st.last !== '' && c !== st.last && clock - st.lastAt >= 130) { st.n++; st.lastAt = clock; }
    st.last = c;
    getDet().setTarget(c === a ? b : a);
  };
  try {
    // [a, b, the chord the previous drill ended on]. The player only ever strums `a`, lifting the fingers after each.
    for (const [a, b, prev] of [['G', 'Em', 'C'], ['D', 'G', 'A'], ['E', 'Am', 'C']]) {
      const hooks = {};
      const pool = [prev, prev === 'C' ? 'G' : 'C'];
      const d = new EngineChordDetector({ sampleRate: SAMPLE_RATE, offset: 0, restrictTo: pool, target: prev, onChord: (e) => hooks.onChord?.(e) });
      feed(d, chordPerfectTake(prev, 8, { seed: 41 }));
      feed(d, addRoom(new Float32Array(6 * SAMPLE_RATE), 0.0015, 5)); // the between-drills announcement
      applyDrillOptions(d, { restrictTo: [a, b], target: null });
      const st = { last: '', lastAt: 0, n: 0 };
      hooks.onChord = omc(a, b, () => d, st);
      feed(d, chordPerfectTake(a, 20, { repSec: 1.0, ringSec: 0.85, liftRing: true }));
      check(`${prev} drill, then OMC ${a}<->${b} re-strumming only ${a}: 0 counted changes`, st.n === 0, `${st.n} counted`);
    }
  } finally {
    Date.now = realNow;
  }
}

console.log('\nreused detector: a drill that starts again with the same options (coached "Again", repeated segment) starts clean\n');
{
  const realNow = Date.now;
  let clock = 1e12;
  Date.now = () => clock;
  const feed = (d, pcm) => { for (let i = 0; i + FRAME_SIZE <= pcm.length; i += FRAME_SIZE) { clock += (FRAME_SIZE / SAMPLE_RATE) * 1000; d.processFrame(pcm.subarray(i, i + FRAME_SIZE)); } };
  const omc = (a, b, getDet, st) => (e) => {
    const c = e.chord;
    if (c !== a && c !== b) return;
    if (st.last !== '' && c !== st.last && clock - st.lastAt >= 130) { st.n++; st.lastAt = clock; }
    st.last = c;
    getDet().setTarget(c === a ? b : a);
  };
  const seq = (chords, gap = 2.0) => {
    const out = new Float32Array(Math.round((1 + chords.length * gap) * SAMPLE_RATE));
    chords.forEach((c, r) => renderStrum(out, Math.round((0.6 + r * gap) * SAMPLE_RATE), VOICINGS[c], { amp: 0.5, dampAt: 1.6, seed: 11 + r }));
    addRoom(out, 0.0015, 5);
    return out;
  };
  try {
    // Run 1 ends on `a`; "Again" reapplies the identical options (no setter rebuilds); the player re-strums only `a`.
    for (const [a, b] of [['G', 'Em'], ['D', 'G'], ['E', 'Am']]) {
      const hooks = {};
      const opts = { restrictTo: [a, b], target: null, offset: 0 };
      const d = new EngineChordDetector({ sampleRate: SAMPLE_RATE, offset: 0, restrictTo: [a, b], target: null, onChord: (e) => hooks.onChord?.(e) });
      const st1 = { last: '', lastAt: 0, n: 0 };
      hooks.onChord = omc(a, b, () => d, st1);
      feed(d, seq([a, b, a, b, a, b, a]));
      feed(d, addRoom(new Float32Array(6 * SAMPLE_RATE), 0.0015, 5));
      check(`${a}<->${b} run 1 ends on ${a} with real changes counted`, d.lastAccepted === a && st1.n >= 3, `lastAccepted ${d.lastAccepted}, ${st1.n} changes`);
      applyDrillOptions(d, opts); // Again
      check(`${a}<->${b} Again: the previous accept is forgotten`, d.lastAccepted === null && d.lastAcceptOnset === -Infinity);
      const st = { last: '', lastAt: 0, n: 0 };
      hooks.onChord = omc(a, b, () => d, st);
      feed(d, chordPerfectTake(a, 20, { repSec: 1.0, ringSec: 0.85, liftRing: true }));
      check(`${a}<->${b} Again, re-strumming only ${a}: 0 counted changes`, st.n === 0, `${st.n} counted`);
    }
  } finally {
    Date.now = realNow;
  }

  // Per-drill state cleared with no rebuild at all: stuck counts, held chord, parked/pending strikes, the retarget fence.
  const d = new EngineChordDetector({ sampleRate: SAMPLE_RATE, restrictTo: ['G', 'Em'], target: 'G', onChord: () => {} });
  d.stuck.set('G|silent', { n: 2, onset: 5 });
  d.held = 'G'; d.heldOnset = 5; d.lastAccepted = 'G'; d.lastAcceptOnset = 5; d.queuedChord = { chord: 'G', confidence: 1 };
  d.pendingHold = {}; d.parked = {}; d.legacyChordName = 'G'; d.legacyChordAt = 5;
  const verifier = d.verifier;
  applyDrillOptions(d, { restrictTo: ['G', 'Em'], target: 'G' });
  check('same options: no rebuild (the verifier is the same object)', d.verifier === verifier);
  check('same options: stuck counts, held label, queued accept and held-back strikes are cleared',
    d.stuck.size === 0 && d.held === null && d.heldOnset === -Infinity && d.queuedChord === null && d.pendingHold === null && d.parked === null
    && d.legacyChordName === null && d.legacyChordAt === -Infinity);
}

console.log('\nreused detector: the built-in detector also starts a drill clean\n');
{
  const { ChordDetector } = await import('../src/audio/detector.ts');
  const d = new ChordDetector({ sampleRate: SAMPLE_RATE, restrictTo: ['G', 'Em'] });
  d.lastEmittedChord = 'G'; d.chordHistory = ['G', 'G']; d.onsetSinceEmit = false; d.ambiguousChord = 'G'; d.ambiguousRun = 3; d.candidateFrames = 2; d.strumPending = true;
  d.beginDrill();
  check('lastEmittedChord, vote history, arming and ambiguity run are reset',
    d.lastEmittedChord === null && d.chordHistory.length === 0 && d.onsetSinceEmit === false && d.lastEmitAt === Number.POSITIVE_INFINITY && d.ambiguousChord === null && d.ambiguousRun === 0 && d.candidateFrames === 0 && d.strumPending === false);
}

console.log('\nreused detector: a chord still ringing across Again is not re-emitted into the new drill\n');
{
  const { ChordDetector } = await import('../src/audio/detector.ts');
  const realNow = Date.now;
  let clock = 1e12;
  Date.now = () => clock;
  const feedC = (d, pcm) => { for (let i = 0; i + FRAME_SIZE <= pcm.length; i += FRAME_SIZE) { clock += (FRAME_SIZE / SAMPLE_RATE) * 1000; d.processFrame(pcm.subarray(i, i + FRAME_SIZE)); } };
  const fa = (s) => Math.round((s * SAMPLE_RATE) / FRAME_SIZE) * FRAME_SIZE;
  const legacyCap = (d) => ({ beginDrill: () => d.beginDrill(), setStuckAfter() {}, setOffset: (o) => d.setOffset(o), setRestrict: (r) => d.setRestrict(r), setShapes() {}, setTarget() {}, setOpening() {} });
  try {
    for (const [a, b] of [['G', 'Em'], ['C', 'G']]) {
      for (const kind of ['engine', 'legacy']) {
        let h = null;
        const Det = kind === 'engine' ? EngineChordDetector : ChordDetector;
        const d = new Det({ sampleRate: SAMPLE_RATE, offset: 0, restrictTo: [a, b], onChord: (e) => h?.(e) });
        const cap = kind === 'engine' ? d : legacyCap(d);
        const lastT = 0.6 + 3 * 1.5, delta = 1.5;
        const strums = [a, b, a, b].map((c, i) => ({ c, t: 0.6 + i * 1.5, ring: i < 3 ? 1.3 : null }))
          .concat([a, b, a, b, a, b].map((c, i) => ({ c, t: lastT + delta + 1.0 + i * 1.5, ring: 1.3 })));
        const len = lastT + delta + 1.0 + 6 * 1.5 + 1;
        const buf = new Float32Array(Math.round(len * SAMPLE_RATE));
        strums.forEach((s, i) => renderStrum(buf, Math.round(s.t * SAMPLE_RATE), VOICINGS[s.c], { amp: 0.5, dampAt: s.ring ?? null, seed: 17 + i }));
        addRoom(buf, 0.0015, 5);
        let last = '', lastAt = 0, n = 0, seen = [];
        h = (e) => { const c = e.chord; seen.push(c); if (c !== a && c !== b) return; if (last !== '' && c !== last && clock - lastAt >= 130) { n++; lastAt = clock; } last = c; d.setTarget?.(c === a ? b : a); };
        const cut = fa(lastT + delta);
        feedC(d, buf.subarray(0, cut));
        applyDrillOptions(cap, { restrictTo: [a, b], target: null, offset: 0 }); // Again while b rings
        last = ''; lastAt = 0; n = 0; seen = [];
        const playAt = fa(lastT + delta + 1.0);
        feedC(d, buf.subarray(cut, playAt));
        const pre = seen.filter((c) => c === a || c === b);
        feedC(d, buf.subarray(playAt));
        check(`${kind} ${a}<->${b}: the ringing ${b} is not emitted before the first strum, and no extra change`, pre.length === 0 && n >= 4 && n <= 5, `pre-strum ${pre.join(',') || '-'}, ${n}/5 changes`);
      }
    }
  } finally {
    Date.now = realNow;
  }
}

console.log('\nreused detector: stuckAfter is per drill (Rotation after Chord Perfect / One-Minute Changes)\n');
{
  const d = new EngineChordDetector({ sampleRate: SAMPLE_RATE, restrictTo: ['G', 'Em'], target: 'G', onChord: () => {} });
  check('default is STUCK_AFTER (3)', d.stuckAfter === STUCK_AFTER && STUCK_AFTER === 3);
  applyDrillOptions(d, { restrictTo: ['G', 'Em'], target: 'G', stuckAfter: STUCK_AFTER_ROTATION });
  check('a reuse start applies the Rotation threshold (2)', d.stuckAfter === 2, `stuckAfter ${d.stuckAfter}`);
  applyDrillOptions(d, { restrictTo: ['G', 'Em'], target: 'G' });
  check('the next drill without one goes back to the default', d.stuckAfter === STUCK_AFTER, `stuckAfter ${d.stuckAfter}`);
}

console.log('\ndiagnostics: verdict records\n');
{
  const { diag } = await import('../src/audio/diagnostics.ts');
  diag.start({ label: 't', sampleRate: SAMPLE_RATE, restrictTo: ['G', 'C'], constants: {} });
  const d = new EngineChordDetector({ sampleRate: SAMPLE_RATE, restrictTo: ['G', 'C'], target: 'G', onChord: () => {} });
  const pcm = take('G');
  for (let i = 0; i + FRAME_SIZE <= pcm.length; i += FRAME_SIZE) d.processFrame(pcm.subarray(i, i + FRAME_SIZE));
  d.setTarget('C');
  d.setOffset(2);
  const s = diag.peek();
  check('verdicts are recorded', s.verdicts.length > 0, JSON.stringify(s.verdicts[0]));
  const v = s.verdicts[0];
  check('a record has every field', v.length === s.verdictFields.length && v[1] === 'G' && ['accept', 'partial', 'reject', 'unclear'].includes(v[2]));
  check('capo change is marked', s.marks.some((m) => m.label.startsWith('capo/offset 0 -> 2')));
  check('build is stamped', typeof s.build === 'string' && s.build.length > 0);
  console.log('  example verdict record:', JSON.stringify(v));
  console.log('  example accept record:', JSON.stringify(s.verdicts.find((x) => x[2] === 'accept') ?? null));
  console.log('  fields:', JSON.stringify(s.verdictFields));
}

console.log(failures === 0 ? '\nALL PASS\n' : `\n${failures} FAILURE(S)\n`);
process.exit(failures ? 1 : 0);
