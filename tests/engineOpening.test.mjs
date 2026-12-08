// One-Minute Changes / Chord Rotation opening (8 Dec 2026 fix round, worker "chords").
//
// The 7 Dec export: OMC Dm->D got 0 verdicts over 75 onsets. OMC and Rotation started with target = null and only aimed the
// ear-engine after the BUILT-IN detector's first chord event; on that input the built-in detector read LOW_SALIENCE on every
// frame, never emitted, and the drill was dead. These tests pin the repair:
//   - the drill hands the engine its opening (`opening: [pair]`): the verifier listens from the first strum;
//   - the opening is credited on the first engine STRIKE accept only (a ringing chord from the previous drill cannot count);
//   - an opening on the other chord of the pair is found (a reject of the seed flips the target);
//   - a stall of 3 s (strums, no verdict) falls back to engine-led targeting and says so (onStall + diag mark);
//   - wrong chords are still not credited, with the built-in detector healthy or deaf.
// "Deaf" = the built-in chord matcher sees a flat chroma (salience 1.0 -> LOW_SALIENCE on every frame), exactly the 7 Dec
// symptom, while its strum flag (an rms/onset rule) keeps working.

import { EngineChordDetector } from '../src/audio/engineChords.ts';
import { FRAME_SIZE } from '../src/audio/detector.ts';
import { applyDrillOptions } from '../src/audio/captureReuse.ts';
import { diag } from '../src/audio/diagnostics.ts';
import { SAMPLE_RATE, VOICINGS, renderStrum, addRoom } from './browser/tone.mjs';

let failures = 0;
const check = (label, ok, detail) => {
  if (!ok) failures += 1;
  console.log(`  ${ok ? 'ok  ' : 'FAIL'}  ${label}${detail ? ` — ${detail}` : ''}`);
};

const realNow = Date.now;
let clock = 1e12;
Date.now = () => clock;
const feed = (d, pcm) => {
  for (let i = 0; i + FRAME_SIZE <= pcm.length; i += FRAME_SIZE) {
    clock += (FRAME_SIZE / SAMPLE_RATE) * 1000;
    d.processFrame(pcm.subarray(i, i + FRAME_SIZE));
  }
};

/** A flat chroma: the built-in matcher can never clear its salience gate. */
function deafen(d) {
  const cg = d.legacy.chromagram;
  const orig = cg.next.bind(cg);
  cg.next = (f) => { const c = orig(f); return c ? c.map(() => 1) : c; };
}

/** Strums of `chords`, one every `gap` s, each damped before the next. */
function seq(chords, { gap = 1.4, amp = 0.5, gain = 1, shapes = VOICINGS } = {}) {
  const out = new Float32Array(Math.round((1 + chords.length * gap + 1.5) * SAMPLE_RATE));
  chords.forEach((c, i) => renderStrum(out, Math.round((0.6 + i * gap) * SAMPLE_RATE), shapes[c], { amp, dampAt: gap - 0.1, seed: 3 + i }));
  addRoom(out, 0.0015, 5);
  if (gain !== 1) for (let i = 0; i < out.length; i++) out[i] *= gain;
  return out;
}

/** The One-Minute Changes counting rule (OneMinuteChanges.handleChord), driven against a detector. */
function omcDrill(a, b, { opening = true, deaf = false, onStall } = {}) {
  const st = { n: 0, chords: [], last: '', lastAt: 0, verdicts: 0, stalls: 0, d: null };
  const d = new EngineChordDetector({
    sampleRate: SAMPLE_RATE, offset: 0, restrictTo: [a, b], target: null,
    onVerdict: () => st.verdicts++,
    onStall: (s) => { if (s) st.stalls++; onStall?.(s); },
    onChord: (e) => {
      const c = e.chord;
      if (c !== a && c !== b) return;
      st.chords.push(c);
      if (st.last !== '' && c !== st.last && clock - st.lastAt >= 130) { st.n++; st.lastAt = clock; }
      st.last = c;
      d.setTarget(c === a ? b : a);
    },
  });
  st.d = d;
  if (deaf) deafen(d);
  applyDrillOptions(d, { restrictTo: [a, b], target: null, offset: 0, ...(opening ? { opening: [a, b] } : {}) });
  return st;
}

console.log('\nOMC opening: the 7 Dec dead start (built-in matcher deaf)\n');
{
  const chords = ['Dm', 'D', 'Dm', 'D', 'Dm', 'D', 'Dm', 'D'];
  const pcm = seq(chords);
  const A = omcDrill('Dm', 'D', { opening: false, deaf: true });
  feed(A.d, pcm);
  const B = omcDrill('Dm', 'D', { opening: true, deaf: true });
  feed(B.d, pcm);
  console.log(`  A. deaf built-in, not seeded: verdicts=${A.verdicts} changes=${A.n}   B. deaf built-in, seeded: verdicts=${B.verdicts} changes=${B.n} (7 played)`);
  check('unseeded the opening is lost until the 3 s watchdog rescues it: seeded counts more changes', B.n > A.n, `${B.n} vs ${A.n}`);
  check('seeded with the pair: the engine hears the drill (>= 6 of 7 changes)', B.n >= 6 && B.verdicts > 0, `${B.n} changes, ${B.verdicts} verdicts`);
  const C = omcDrill('D', 'Dm', { opening: true, deaf: true }); // player opens on Dm, the SECOND chord of the pair
  feed(C.d, pcm);
  check('opening on the other chord of the pair is found (>= 5 changes)', C.n >= 5, `${C.n} changes, chords ${C.chords.join(' ')}`);
}

console.log('\nOMC opening: healthy built-in detector never does worse than before\n');
for (const [a, b] of [['G', 'C'], ['G', 'Em'], ['D', 'G'], ['Am', 'C'], ['E', 'Am'], ['Dm', 'D'], ['A', 'D']]) {
  const chords = [a, b, a, b, a, b, a, b];
  const pcm = seq(chords);
  const base = omcDrill(a, b, { opening: false });
  feed(base.d, pcm);
  const seeded = omcDrill(a, b, { opening: true });
  feed(seeded.d, pcm);
  const rev = omcDrill(a, b, { opening: true });
  feed(rev.d, seq([b, a, b, a, b, a, b, a]));
  check(`${a}<->${b}: seeded counts >= unseeded (${seeded.n} vs ${base.n}); opening on ${b} still counts >= 5 (${rev.n})`, seeded.n >= base.n && seeded.n >= 6 && rev.n >= 5);
}

console.log('\nOMC opening: wrong chords are not credited (seeded pair, built-in healthy and deaf)\n');
{
  const odd = { ...VOICINGS,
    // C5b (x3555x: C G C, no third) is accepted as C by the engine's pool accept today, seeded or not: the engine worker's case.
    C5: [-1, 3, 5, 5, -1, -1], F5: [-1, -1, 3, 5, 6, -1], dyad: [-1, -1, 3, -1, 1, -1],
    '8-10': [8, 10, 10, -1, -1, -1], Cp1: [-1, 4, 3, 1, 2, 1], Gp1: [4, 3, 1, 1, 1, 4] };
  for (const [a, b, wrong] of [['G', 'C', ['Em', 'A', 'E', 'D', 'Am', 'F', 'Dm']], ['Dm', 'D', ['Em', 'G', 'C', 'A', 'Am']], ['G', 'C', ['C5', 'F5', 'dyad', '8-10', 'Cp1', 'Gp1']]]) {
    for (const deaf of [false, true]) {
      const pcm = seq(wrong, { shapes: odd });
      const s = omcDrill(a, b, { opening: process.env.NOOPEN ? false : true, deaf });
      const vs = []; s.d.handlers.onVerdict = (v) => vs.push(`${v.target}:${v.verdict}:${v.source}@${Math.round(v.onsetTime / 1.4 * 1) / 1}`);
      feed(s.d, pcm);
      if (process.env.DBG) console.log(vs.join(' '));
      check(`${a}<->${b} ${deaf ? 'deaf' : 'healthy'}, ${wrong.length} wrong chords (${wrong.join(' ')}): credited ${s.chords.length}`, s.chords.length === 0, `credited ${s.chords.join(',') || '-'}`);
    }
  }
}

console.log('\nOMC opening: a chord ringing from the previous drill / across Again cannot be credited (both directions)\n');
{
  for (const [a, b] of [['G', 'Em'], ['D', 'G'], ['C', 'G'], ['Dm', 'D']]) {
    for (const deaf of [false, true]) {
      for (const endsOn of [a, b]) {
        // Run 1 ends on `endsOn` (still ringing when run 2 starts); run 2 is seeded [a,b] and the player strums nothing for 1.2 s
        // while it rings, then plays the pair from the top.
        const d = new EngineChordDetector({ sampleRate: SAMPLE_RATE, offset: 0, restrictTo: [a, b], target: null, onChord: () => {} });
        if (deaf) deafen(d);
        const other = endsOn === a ? b : a;
        const pre = [other, endsOn];
        const buf = new Float32Array(Math.round(16 * SAMPLE_RATE));
        pre.forEach((c, i) => renderStrum(buf, Math.round((0.6 + i * 1.4) * SAMPLE_RATE), VOICINGS[c], { amp: 0.5, dampAt: i === 1 ? null : 1.3, seed: 40 + i }));
        const t2 = 0.6 + 1.4 + 1.3; // Again, 1.3 s after the last strike, while it rings
        [a, b, a, b, a, b].forEach((c, i) => renderStrum(buf, Math.round((t2 + 1.2 + i * 1.4) * SAMPLE_RATE), VOICINGS[c], { amp: 0.5, dampAt: 1.3, seed: 60 + i }));
        addRoom(buf, 0.0015, 5);
        const cutF = Math.floor((t2 * SAMPLE_RATE) / FRAME_SIZE) * FRAME_SIZE;
        const playF = Math.floor(((t2 + 1.2 - 0.05) * SAMPLE_RATE) / FRAME_SIZE) * FRAME_SIZE;
        const seen = [];
        const st = { n: 0, last: '', lastAt: 0 };
        d.handlers.onChord = (e) => {
          const c = e.chord;
          seen.push(c);
          if (c !== a && c !== b) return;
          if (st.last !== '' && c !== st.last && clock - st.lastAt >= 130) { st.n++; st.lastAt = clock; }
          st.last = c;
          d.setTarget(c === a ? b : a);
        };
        feed(d, buf.subarray(0, cutF));
        applyDrillOptions(d, { restrictTo: [a, b], target: null, offset: 0, opening: [a, b] }); // Again while `endsOn` rings
        st.n = 0; st.last = ''; seen.length = 0;
        feed(d, buf.subarray(cutF, playF));
        const early = seen.filter((c) => c === a || c === b);
        feed(d, buf.subarray(playF));
        check(`${a}<->${b} ${deaf ? 'deaf' : 'healthy'}, run 1 ends on ${endsOn}: nothing credited from the ring (${early.join(',') || '-'}), then ${st.n}/5 changes`, early.length === 0 && st.n >= 4 && st.n <= 5);
      }
    }
  }
}

console.log('\nOMC opening: a drill that never reaches the opening re-seeds on the next drill (state per drill)\n');
{
  const d = new EngineChordDetector({ sampleRate: SAMPLE_RATE, restrictTo: ['G', 'C'], target: null, onChord: () => {} });
  applyDrillOptions(d, { restrictTo: ['G', 'C'], target: null, opening: ['G', 'C'] });
  check('seeded: the verifier aims at the first chord of the pair', d.targetName === 'G' && d.opening !== null);
  d.setTarget('C');
  check('the drill taking over (setTarget) ends the opening', d.opening === null && d.targetName === 'C');
  applyDrillOptions(d, { restrictTo: ['G', 'C'], target: null, opening: ['G', 'C'] });
  check('the next drill seeds again (first chord, opening live)', d.targetName === 'G' && d.opening !== null);
  applyDrillOptions(d, { restrictTo: ['G', 'C'], target: null });
  check('a drill that asks for no opening is not left seeded by the last one', d.targetName === null && d.opening === null);
}

console.log('\nChord Rotation opening: the ring is heard from the first strum (shapes + veto on)\n');
{
  const { displayedShapes } = await import('../src/lib/stringHint.ts');
  const ring = ['G', 'C', 'D', 'Em'];
  const shapes = displayedShapes(ring);
  const rot = ({ deaf, opening }) => {
    const st = { n: 0, last: '', targetIdx: 0, dir: 1, d: null, verdicts: 0 };
    const step = (idx, dir) => { let n = idx + dir, nd = dir; if (n >= ring.length) { nd = -1; n = ring.length - 2; } else if (n < 0) { nd = 1; n = 1; } return { next: n, dir: nd }; };
    const d = new EngineChordDetector({
      sampleRate: SAMPLE_RATE, offset: 0, restrictTo: ring, target: null, shapes, stuckAfter: 2,
      onVerdict: () => st.verdicts++,
      onChord: (e) => {
        const chord = e.chord;
        if (st.last === '') {
          const at = ring.indexOf(chord);
          if (at < 0) return;
          st.last = chord;
          const o = step(at, at >= ring.length - 1 ? -1 : 1);
          st.dir = o.dir; st.targetIdx = o.next;
          d.setTarget(ring[o.next]);
          return;
        }
        if (chord !== ring[st.targetIdx]) return;
        st.n++;
        const m = step(st.targetIdx, st.dir);
        st.dir = m.dir; st.targetIdx = m.next;
        d.setTarget(ring[m.next]);
      },
    });
    st.d = d;
    if (deaf) deafen(d);
    applyDrillOptions(d, { restrictTo: ring, target: null, offset: 0, shapes, stuckAfter: 2, ...(opening ? { opening: ring } : {}) });
    return st;
  };
  // Played in ring order G C D Em Em->D C G ... 9 strums = 8 steps after the opening.
  const lap = ['G', 'C', 'D', 'Em', 'D', 'C', 'G', 'C', 'D'];
  const pcm = seq(lap, { gap: 1.2 });
  const A = rot({ deaf: true, opening: false });
  feed(A.d, pcm);
  const B = rot({ deaf: true, opening: true });
  feed(B.d, pcm);
  console.log(`  deaf built-in: unseeded verdicts=${A.verdicts} changes=${A.n}; seeded verdicts=${B.verdicts} changes=${B.n} (8 played)`);
  check('seeded beats unseeded (watchdog rescue only)', B.n > A.n, `${B.n} vs ${A.n}`);
  check('seeded: the ring is counted (>= 6 of 8)', B.n >= 6, `${B.n}`);
  const C = rot({ deaf: false, opening: true });
  feed(C.d, pcm);
  const D0 = rot({ deaf: false, opening: false });
  feed(D0.d, pcm);
  check(`healthy built-in: seeded ${C.n} >= unseeded ${D0.n}`, C.n >= D0.n && C.n >= 6);
  // Opening on the 3rd chord of the ring.
  const E = rot({ deaf: true, opening: true });
  feed(E.d, seq(['D', 'Em', 'D', 'C', 'G', 'C', 'D', 'Em'], { gap: 1.2 }));
  check('opening on D (3rd of the ring) is found and counted (>= 4)', E.n >= 4, `${E.n}`);
}

console.log('\nwatchdog: strums but no verdict for 3 s -> engine-led fallback + "Listening…" hint + diag mark\n');
{
  diag.start({ label: 'watchdog test', sampleRate: SAMPLE_RATE, restrictTo: ['Dm', 'D'], constants: {} });
  const stalls = [];
  // Not seeded (a drill that did not ask for an opening) and a deaf built-in: the verifier has no target at all.
  const s = omcDrill('Dm', 'D', { opening: false, deaf: true, onStall: (v) => stalls.push([+(clock - t0).toFixed(0), v]) });
  const t0 = clock;
  feed(s.d, seq(['Dm', 'D', 'Dm', 'D', 'Dm', 'D', 'Dm', 'D', 'Dm', 'D'], { gap: 1.0 }));
  console.log(`  stall events (ms since start): ${JSON.stringify(stalls)}; changes after fallback ${s.n}`);
  const first = stalls.find(([, v]) => v);
  check('the stall is reported once strums have gone unanswered for ~3 s', !!first && first[0] >= 3000 && first[0] <= 5200, JSON.stringify(first));
  check('the fallback makes the engine lead: changes are then counted', s.n >= 3, `${s.n} changes`);
  check('the hint clears when the engine answers', stalls.some(([, v]) => !v));
  const marks = diag.peek().marks.map((m) => m.label);
  check('a "no-verdict watchdog" mark is in the diagnostics', marks.some((m) => /no-verdict watchdog/.test(m)), marks.filter((m) => /watchdog/.test(m)).join(' | '));
  diag.end();
  // A live drill that is answered does not trip it.
  const quiet = [];
  const ok = omcDrill('G', 'C', { opening: true, onStall: (v) => quiet.push(v) });
  feed(ok.d, seq(['G', 'C', 'G', 'C', 'G', 'C', 'G', 'C'], { gap: 1.4 }));
  check('a healthy drill never trips the watchdog', quiet.length === 0, `${quiet.length} events`);
}

console.log('\nwatchdog: one unanswered strum then silence trips once, not every 3 s\n');
{
  const stalls = [];
  const d = new EngineChordDetector({ sampleRate: SAMPLE_RATE, offset: 0, restrictTo: ['G', 'C'], target: null, onStall: (v) => stalls.push(v) });
  applyDrillOptions(d, { restrictTo: ['G', 'C'], target: null, offset: 0, opening: ['G', 'C'] });
  let rebuilds = 0;
  const setOpening = d.setOpening.bind(d);
  d.setOpening = (c) => { rebuilds++; return setOpening(c); };
  // The engine says nothing about this one strum (every verifier of the opening is mute for it).
  const vs = [d.verifier, ...d.opening.extra.map((x) => x.v)];
  const real = vs.map((v) => v.push.bind(v));
  vs.forEach((v) => { v.push = () => []; });
  const one = new Float32Array(Math.round(1.5 * SAMPLE_RATE));
  renderStrum(one, Math.round(0.3 * SAMPLE_RATE), VOICINGS.G, { amp: 0.5, dampAt: 1, seed: 3 });
  addRoom(one, 0.0015, 5);
  feed(d, one);
  vs.forEach((v, i) => { v.push = real[i]; });
  feed(d, new Float32Array(20 * SAMPLE_RATE));
  check('stall reported once', stalls.filter(Boolean).length === 1, JSON.stringify(stalls));
  check('verifiers rebuilt once in 20 s of silence (not every 3 s)', rebuilds === 1, `${rebuilds}`);
}

Date.now = realNow;
if (failures) {
  console.log(`\n${failures} check(s) failed\n`);
  process.exit(1);
}
console.log('\nall checks passed\n');
