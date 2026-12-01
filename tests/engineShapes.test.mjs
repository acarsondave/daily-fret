// Ear-engine m5 in Daily Fret: displayed shapes reach the verifier (quality drills), the string veto raises a hint, the speed drill
// stays any-voicing, capo shifts the shapes, the hint copy maps to the right string, and the D<->G lift ring at 0.6 s still counts.
// Numbers asserted come from the reviewer harness (see HANDOFF-engine-m5.md).

import { EngineChordDetector } from '../src/audio/engineChords.ts';
import { FRAME_SIZE } from '../src/audio/detector.ts';
import { PlacementCounter } from '../src/audio/placement.ts';
import { getChordShape } from '../src/data/chordShapes.ts';
import { displayedShapes, stringHintText, HINT_NAME_AT } from '../src/lib/stringHint.ts';
import { SAMPLE_RATE, VOICINGS, renderStrum, addRoom } from './browser/tone.mjs';

let failures = 0;
const check = (label, ok, detail) => {
  if (!ok) failures += 1;
  console.log(`  ${ok ? 'ok  ' : 'FAIL'}  ${label}${detail ? ` — ${detail}` : ''}`);
};
const T0 = 1e12;
let now = T0;
const realNow = Date.now;
Date.now = () => now;

const ALL = ['A', 'Am', 'C', 'D', 'Dm', 'E', 'Em', 'G', 'F'];
const POOL = ['Am', 'C', 'D', 'Em', 'G'];

/** `reps` strums of `frets` (already capo-shifted by the caller), each followed by a lift ring when asked. */
function take(frets, { reps = 12, repSec = 1.5, ringSec = 0.9, capo = 0, lift = true } = {}) {
  const out = new Float32Array(Math.ceil((0.4 + reps * repSec + 1.2) * SAMPLE_RATE));
  const f = frets.map((x) => (x < 0 ? -1 : x + capo));
  for (let r = 0; r < reps; r++) {
    const at = Math.round((0.4 + r * repSec) * SAMPLE_RATE);
    renderStrum(out, at, f, { amp: 0.5, dampAt: ringSec, seed: 7 + r });
    if (lift) renderStrum(out, at + Math.round(ringSec * SAMPLE_RATE), f.map((x) => (x < 0 ? -1 : capo)), { amp: 0.225, spreadMs: 0, pick: false, fadeMs: 70, dampAt: Math.max(0.05, repSec - ringSec - 0.15), seed: 107 + r });
  }
  addRoom(out, 0.0015, 5);
  return out;
}
function feed(det, pcm) {
  now = T0;
  for (let i = 0; i + FRAME_SIZE <= pcm.length; i += FRAME_SIZE) {
    now = T0 + Math.round(((i + FRAME_SIZE) / SAMPLE_RATE) * 1000);
    det.processFrame(pcm.subarray(i, i + FRAME_SIZE));
  }
}
/** Chord Perfect on one target: placements counted and hints raised. */
function perfect(target, frets, { pool = POOL, shapes, capo = 0 } = {}) {
  const counter = new PlacementCounter();
  counter.begin(target);
  const hints = [];
  const det = new EngineChordDetector({ sampleRate: SAMPLE_RATE, restrictTo: pool, offset: capo, target, shapes,
    onLevel: (ev) => { counter.frame(ev, now); }, onHint: (h) => hints.push(h) });
  feed(det, take(frets, { capo }));
  return { n: counter.count, hints };
}
const shown = (c) => getChordShape(c, 'two-finger').frets;

try {
  console.log('displayedShapes / hint copy');
  {
    const s = displayedShapes(['G', 'C', 'Zz'], 'two-finger');
    check('shapes are the displayed frets, unknown chords left out', JSON.stringify(s.G) === JSON.stringify(shown('G')) && !('Zz' in s) && 'C' in s);
    check('default grip is the default diagram (rotation)', JSON.stringify(displayedShapes(['G']).G) === JSON.stringify(getChordShape('G').frets));
    const h = (string, kind, confidence) => ({ chord: 'C', suspects: [{ string, kind, confidence }] });
    check('extra string, confident -> names it', stringHintText(h(6, 'extra', 0.95)) === 'Almost · mute the low E string');
    check('wrong note, confident -> names it', stringHintText(h(2, 'wrong-note', 0.95)) === 'Almost · check the B string');
    check('high e is named high e', stringHintText(h(1, 'missing', 1)).endsWith('high e string'));
    check('low confidence -> generic', stringHintText(h(4, 'extra', HINT_NAME_AT - 0.01)) === 'Almost · check your strings');
    check('no suspects -> generic', stringHintText({ chord: 'C', suspects: [] }) === 'Almost · check your strings');
  }

  console.log('Chord Perfect with shapes (veto on)');
  {
    let ok = 0, hints = 0;
    for (const c of ALL) { const r = perfect(c, shown(c), { pool: ALL, shapes: displayedShapes(ALL, 'two-finger') }); ok += r.n; hints += r.hints.length; }
    check('every correct shape passes 12/12 at 1.5 s, no hint', ok === 108 && hints === 0, `${ok}/108, ${hints} hints`);
    let okc = 0;
    for (const c of ALL) okc += perfect(c, shown(c), { pool: ALL, shapes: displayedShapes(ALL, 'two-finger'), capo: 2 }).n;
    check('capo 2: the same shapes pass 12/12 each (shape + offset)', okc === 108, `${okc}/108`);
    const sh = displayedShapes(POOL, 'two-finger');
    const wrong = [...shown('C')]; wrong[2] += 1; // D string fretted one too high
    const w = perfect('C', wrong, { shapes: sh });
    check('a wrong fret is held back with a hint', w.n <= 2 && w.hints.length >= 8, `passed ${w.n}/12, ${w.hints.length} hints`);
    const extra = [...shown('Am')]; extra[0] = 0; // low E rings open under Am
    const x = perfect('Am', extra, { shapes: sh });
    check('an extra low string is held back with a hint', x.n <= 2 && x.hints.length >= 8, `passed ${x.n}/12, ${x.hints.length} hints`);
    check('the hint names the low E string', x.hints.some((h) => h.suspects[0]?.string === 6 && h.suspects[0].kind === 'extra'), JSON.stringify(x.hints[0]?.suspects?.[0]));
  }

  console.log('no shapes (One-Minute Changes) = any voicing, veto off');
  {
    const wrong = [...shown('C')]; wrong[2] += 1;
    const w = perfect('C', wrong, {});
    check('same wrong fret is not vetoed and raises no hint', w.n >= 8 && w.hints.length === 0, `passed ${w.n}/12, ${w.hints.length} hints`);
    const extra = [...shown('Am')]; extra[0] = 0;
    const x = perfect('Am', extra, {});
    check('same extra low string passes without a hint', x.n >= 8 && x.hints.length === 0, `passed ${x.n}/12, ${x.hints.length} hints`);
    const det = new EngineChordDetector({ sampleRate: SAMPLE_RATE, restrictTo: POOL, offset: 0, target: 'C', shapes: displayedShapes(POOL, 'two-finger'), onHint: (h) => hints2.push(h) });
    const hints2 = [];
    det.setShapes(null);
    feed(det, take(wrong));
    check('setShapes(null) switches the veto off at runtime', hints2.length === 0, `${hints2.length} hints`);
  }

  console.log('fast changes: D<->G with a lift ring at 0.6 s (the un-parked-strike patch)');
  {
    const countChanges = (a, b, repSec, lift) => {
      const items = Array.from({ length: 21 }, (_, i) => (i % 2 ? b : a));
      const out = new Float32Array(Math.ceil((0.4 + items.length * repSec + 1.2) * SAMPLE_RATE));
      items.forEach((c, r) => {
        const at = Math.round((0.4 + r * repSec) * SAMPLE_RATE);
        const f = VOICINGS[c];
        const ring = Math.min(0.85, repSec - 0.1);
        renderStrum(out, at, f, { amp: 0.5, dampAt: ring, seed: 7 + r });
        if (lift) renderStrum(out, at + Math.round(ring * SAMPLE_RATE), f.map((x) => (x < 0 ? -1 : 0)), { amp: 0.225, spreadMs: 0, pick: false, fadeMs: 70, dampAt: Math.max(0.05, repSec - ring - 0.15), seed: 107 + r });
      });
      addRoom(out, 0.0015, 7);
      let last = '', lastAt = 0, n = 0, det;
      const handle = (chord) => {
        if (chord !== a && chord !== b) return;
        if (last !== '' && chord !== last && now - lastAt >= 130) { n++; lastAt = now; }
        last = chord;
        det.setTarget(chord === a ? b : a);
      };
      det = new EngineChordDetector({ sampleRate: SAMPLE_RATE, restrictTo: [a, b], offset: 0, target: null, onChord: (e) => handle(e.chord) });
      feed(det, out);
      return n;
    };
    const live = countChanges('D', 'G', 0.6, true);
    check('D<->G lift 0.6 s counts >= 19 of 20 (live 19; the unfixed patch gave 14)', live >= 19, `${live}/20`);
    const one = countChanges('D', 'G', 1.0, true);
    check('D<->G lift 1.0 s counts 20/20', one === 20, `${one}/20`);
    const restrum = (() => {
      let n = 0, last = '', det;
      det = new EngineChordDetector({ sampleRate: SAMPLE_RATE, restrictTo: ['D', 'G'], offset: 0, target: null, onChord: (e) => {
        if (e.chord !== 'D' && e.chord !== 'G') return;
        if (last !== '' && e.chord !== last) n++;
        last = e.chord;
        det.setTarget(e.chord === 'D' ? 'G' : 'D');
      } });
      feed(det, take(VOICINGS.D, { reps: 20, repSec: 0.6, ringSec: 0.5 }));
      return n;
    })();
    check('re-strumming one chord is never a change (0 transitions)', restrum === 0, `${restrum} transitions`);
  }
} finally {
  Date.now = realNow;
}

console.log(failures === 0 ? '\nALL PASS\n' : `\n${failures} FAILURE(S)\n`);
process.exit(failures ? 1 : 0);
