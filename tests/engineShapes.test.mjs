// Ear-engine m5 in Daily Fret: displayed shapes reach the verifier (quality drills), the string veto raises a hint, the speed drill
// stays any-voicing, capo shifts the shapes, the hint copy maps to the right string, and the D<->G lift ring at 0.6 s still counts.
// Numbers asserted come from the reviewer harness (see HANDOFF-engine-m5.md).

import { EngineChordDetector, STUCK_AFTER_ROTATION } from '../src/audio/engineChords.ts';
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
function take(frets, { reps = 12, repSec = 1.5, ringSec = 0.9, capo = 0, lift = true, globalCents = 0 } = {}) {
  const out = new Float32Array(Math.ceil((0.4 + reps * repSec + 1.2) * SAMPLE_RATE));
  const f = frets.map((x) => (x < 0 ? -1 : x + capo));
  for (let r = 0; r < reps; r++) {
    const at = Math.round((0.4 + r * repSec) * SAMPLE_RATE);
    renderStrum(out, at, f, { amp: 0.5, dampAt: ringSec, seed: 7 + r, globalCents });
    if (lift) renderStrum(out, at + Math.round(ringSec * SAMPLE_RATE), f.map((x) => (x < 0 ? -1 : capo)), { globalCents, amp: 0.225, spreadMs: 0, pick: false, fadeMs: 70, dampAt: Math.max(0.05, repSec - ringSec - 0.15), seed: 107 + r });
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
function perfect(target, frets, { pool = POOL, shapes, capo = 0, reps = 12, globalCents = 0 } = {}) {
  const counter = new PlacementCounter();
  counter.begin(target);
  const hints = [];
  const det = new EngineChordDetector({ sampleRate: SAMPLE_RATE, restrictTo: pool, offset: capo, target, shapes,
    onLevel: (ev) => { counter.frame(ev, now); }, onHint: (h) => hints.push(h) });
  feed(det, take(frets, { capo, reps, globalCents }));
  return { n: counter.count, hints };
}
const shown = (c) => getChordShape(c, 'two-finger').frets;

try {
  console.log('displayedShapes / hint copy');
  {
    const s = displayedShapes(['G', 'C', 'Zz'], 'two-finger');
    check('shapes are the displayed frets, unknown chords left out', JSON.stringify(s.G) === JSON.stringify(shown('G')) && !('Zz' in s) && 'C' in s);
    check('default grip is the default diagram (rotation)', JSON.stringify(displayedShapes(['G']).G) === JSON.stringify(getChordShape('G').frets));
    const h = (string, kind, confidence) => ({ chord: 'Em', suspects: [{ string, kind, confidence }] });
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
    check('a wrong fret is held back with a hint (never let through by the stuck rule)', w.n <= 3 && w.hints.length >= 8, `passed ${w.n}/12, ${w.hints.length} hints`);
    const extra = [...shown('C')]; extra[0] = 0; // low E rings open under C (Am with it is a listed alternative grip)
    const x = perfect('C', extra, { shapes: sh });
    check('an extra low string is held back with a hint', x.n <= 10 && x.hints.length >= 8, `passed ${x.n}/12, ${x.hints.length} hints`);
    check('the hint names the low E string', x.hints.some((h) => h.suspects[0]?.string === 6 && h.suspects[0].kind === 'extra'), JSON.stringify(x.hints[0]?.suspects?.[0]));
  }

  console.log('no shapes (One-Minute Changes) = any voicing, veto off');
  {
    const wrong = [...shown('C')]; wrong[2] += 1;
    const w = perfect('C', wrong, {});
    check('same wrong fret is not vetoed and raises no hint', w.n >= 8 && w.hints.length === 0, `passed ${w.n}/12, ${w.hints.length} hints`);
    const extra = [...shown('C')]; extra[0] = 0;
    const x = perfect('C', extra, {});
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

  console.log('m6 P1a: a learner stuck on the same fault is let through after 3 held-back strums when the fault is a ringing chord tone (hint stays)');
  {
    const sh = displayedShapes(ALL, 'two-finger');
    const INV = { C: [0, 3, 2, 0, 1, 0], D: [-1, 0, 0, 2, 3, 2], Dm: [-1, 0, 0, 2, 3, 1] };
    for (const c of Object.keys(INV)) {
      const r = perfect(c, INV[c], { pool: ALL, shapes: sh });
      check(`${c} with the open bass ringing: counted >= 10/12`, r.n >= 10, `${r.n}/12, ${r.hints.length} hints`);
      check(`${c}: the first strums are still held back, then the accepted hint says 'Got it'`, r.hints.some((h) => !h.accepted) && r.hints.some((h) => h.accepted), `${r.hints.filter((h) => h.accepted).length} accepted hints`);
    }
    const wrong = [...shown('C')]; wrong[2] += 1;
    const w = perfect('C', wrong, { shapes: displayedShapes(POOL, 'two-finger') });
    check('a wrong FRET (not a ringing chord tone) is never let through by the stuck rule', w.n <= 3 && w.hints.length >= 8, `${w.n}/12`);
    check("'Got it' copy names the string and says next time", stringHintText({ chord: 'Em', accepted: true, suspects: [{ string: 6, kind: 'extra', confidence: 0.95 }] }) === 'Got it · next time mute the low E string'
      && stringHintText({ chord: 'C', accepted: true, suspects: [] }) === 'Got it · check your strings next time');
  }

  console.log('m6 P1b: valid alternative grips are accepted with no hint (list: ear-engine ALTERNATE_SHAPES)');
  {
    const sh = displayedShapes(ALL, 'two-finger');
    const X = -1;
    const grips = [['G', [3, 2, 0, 0, 3, 3]], ['G', [3, X, 0, 0, 3, 3]], ['G', [3, 2, 0, 0, 0, 3]], ['G', [3, X, 0, 0, 0, 3]],
      ['C', [3, 3, 2, 0, 1, 0]], ['D', [2, 0, 0, 2, 3, 2]], ['Am', [0, 0, 2, 2, 1, 0]], ['A', [0, 0, 2, 2, 2, 0]]];
    for (const [c, f] of grips) {
      const r = perfect(c, f, { pool: ALL, shapes: sh });
      check(`${c} ${f.map((x) => (x < 0 ? 'x' : x)).join('')} counts >= 11/12 with no hint`, r.n >= 11 && r.hints.length === 0, `${r.n}/12, ${r.hints.length} hints`);
    }
    const rot = displayedShapes(['G', 'C', 'D', 'Em']);
    const rg = perfect('G', [3, X, 0, 0, 3, 3], { pool: ['G', 'C', 'D', 'Em', 'Am'], shapes: rot });
    check('Rotation (full G shown) accepts 3x0033 too', rg.n >= 11 && rg.hints.length === 0, `${rg.n}/12`);
    const bad = perfect('G', [3, 2, 0, 0, 0, 4], { pool: ALL, shapes: sh });
    check('a wrong high-e fret on G is not an alternative (hinted; a few slip by: one fret on the high string is the known weak spot)', bad.n <= 6 && bad.hints.length >= 6, `${bad.n}/12`);
  }

  console.log('m6 P2a: whole-guitar detune (tuning tolerance)');
  {
    const sh = displayedShapes(ALL, 'two-finger');
    const em = perfect('Em', shown('Em'), { pool: ALL, shapes: sh, reps: 8, globalCents: 15 });
    check('Em at +15 cents passes 8/8 (was 0/8)', em.n >= 8, `${em.n}/8`);
    for (const cents of [20, -20]) {
      let ok = 0;
      for (const c of ALL) ok += perfect(c, shown(c), { pool: ALL, shapes: sh, reps: 6, globalCents: cents }).n;
      check(`all open chords at ${cents > 0 ? '+' : ''}${cents} cents pass`, ok >= 52, `${ok}/54`);
    }
  }

  console.log('m6 P2b: Chord Rotation at pace and with a ringing bass');
  {
    const ringOf = ['C', 'G', 'Am', 'F'];
    const shapes = displayedShapes(ringOf);
    const run = (frets, repSec, strums = 17) => {
      const order = []; { let i = 0, d = 1; order.push(ringOf[0]); while (order.length < strums) { let n = i + d; if (n >= ringOf.length || n < 0) { d = -d; n = i + d; } i = n; order.push(ringOf[i]); } }
      const out = new Float32Array(Math.ceil((0.4 + order.length * repSec + 1.2) * SAMPLE_RATE));
      order.forEach((c, r) => renderStrum(out, Math.round((0.4 + r * repSec) * SAMPLE_RATE), frets(c), { amp: 0.5, dampAt: Math.min(0.9, repSec - 0.1), seed: 7 + r }));
      addRoom(out, 0.0015, 7);
      let last = '', lastAt = 0, idx = 0, dir = 1, changes = 0, det;
      const hints = [];
      const step = () => { let n = idx + dir; if (n >= ringOf.length || n < 0) { dir = -dir; n = idx + dir; } idx = n; det.setTarget(ringOf[idx]); };
      det = new EngineChordDetector({ sampleRate: SAMPLE_RATE, restrictTo: ringOf, offset: 0, target: null, shapes, stuckAfter: STUCK_AFTER_ROTATION, onHint: (h) => hints.push(h), onChord: (e) => {
        const chord = e.chord;
        if (last === '') { const at = ringOf.indexOf(chord); if (at < 0) return; last = chord; lastAt = now; idx = at; dir = at >= ringOf.length - 1 ? -1 : 1; step(); return; }
        if (chord !== ringOf[idx]) return;
        if (now - lastAt >= 130) { changes++; lastAt = now; }
        last = chord; step();
      } });
      feed(det, out);
      return { changes, hints };
    };
    const fluent = run((c) => getChordShape(c).frets, 0.75);
    check('fluent rotation at 0.75 s counts >= 15 of 16 changes, no hint', fluent.changes >= 15 && fluent.hints.length === 0, `${fluent.changes}/16, ${fluent.hints.length} hints`);
    const stuck = run((c) => (c === 'C' ? [0, 3, 2, 0, 1, 0] : getChordShape(c).frets), 1.5, 25);
    check('rotation with C bass ringing: >= 2/3 of changes still count', stuck.changes >= 16, `${stuck.changes}/24, ${stuck.hints.length} hints`);
  }

  console.log('m7 P0: Chord Rotation never credits a wrong (parallel / off-ring) chord');
  {
    const run = (ring, bad, wrong, repSec = 1.0, strums = 17) => {
      const shapes = displayedShapes(ring);
      const order = []; { let i = 0, d = 1; order.push(ring[0]); while (order.length < strums) { let n = i + d; if (n >= ring.length || n < 0) { d = -d; n = i + d; } i = n; order.push(ring[i]); } }
      const badIdx = new Set(order.map((c, i) => (c === bad ? i : -1)).filter((i) => i >= 0));
      const out = new Float32Array(Math.ceil((0.4 + order.length * repSec + 1.2) * SAMPLE_RATE));
      order.forEach((c, r) => renderStrum(out, Math.round((0.4 + r * repSec) * SAMPLE_RATE), (c === bad ? getChordShape(wrong).frets : getChordShape(c).frets), { amp: 0.5, dampAt: Math.min(0.9, repSec - 0.1), seed: 7 + r }));
      addRoom(out, 0.0015, 7);
      let last = '', idx = 0, dir = 1, credits = 0, det;
      const step = () => { let n = idx + dir; if (n >= ring.length || n < 0) { dir = -dir; n = idx + dir; } idx = n; det.setTarget(ring[idx]); };
      det = new EngineChordDetector({ sampleRate: SAMPLE_RATE, restrictTo: ring, offset: 0, target: null, shapes, stuckAfter: STUCK_AFTER_ROTATION, onChord: (e) => {
        if (last === '') { const at = ring.indexOf(e.chord); if (at < 0) return; last = e.chord; idx = at; dir = at >= ring.length - 1 ? -1 : 1; step(); return; }
        if (e.chord !== ring[idx]) return;
        if (badIdx.has(Math.floor((now - T0 - 450) / (repSec * 1000)))) credits++;
        last = e.chord; step();
      } });
      feed(det, out);
      return { credits, bad: badIdx.size };
    };
    for (const [ring, bad, wrong] of [[['C', 'G', 'Am', 'F'], 'Am', 'A'], [['G', 'C', 'D', 'Em'], 'D', 'Dm'], [['G', 'C', 'D', 'Em'], 'Em', 'E'], [['D', 'A', 'E'], 'D', 'G'], [['C', 'G', 'Am', 'F'], 'F', 'Dm']]) {
      const r = run(ring, bad, wrong);
      check(`ring ${ring.join('')}: ${wrong} played for ${bad} earns 0 changes`, r.credits === 0, `${r.credits}/${r.bad} credited`);
    }
  }
} finally {
  Date.now = realNow;
}

console.log(failures === 0 ? '\nALL PASS\n' : `\n${failures} FAILURE(S)\n`);
process.exit(failures ? 1 : 0);
