// Regression tests for the engine-chords review (P1, P2a/b/c, P3a): the adapter driven through the same
// One-Minute-Changes / Chord-Perfect logic the drills use, on synthesized strums with a virtual clock.
//
//   P1  Chord Perfect with a lift ring counts every rep (engine accepts used to be wiped by the built-in strum flag)
//   P2a a restrum-with-lift is not a chord change; a real change with a lift counts once each
//   P2b a chord outside the drill's pair is not forced onto the pair
//   P2c passive calibration is not fed more than the built-in detector would feed it
//   P3a a verdict for a strike that began before a retarget is dropped
//
// Numbers asserted are the ones measured on the reviewer's harness; see docs/engine-chords.md.

import { EngineChordDetector } from '../src/audio/engineChords.ts';
import { ChordDetector, FRAME_SIZE } from '../src/audio/detector.ts';
import { PlacementCounter } from '../src/audio/placement.ts';
import { SAMPLE_RATE, VOICINGS, renderStrum, addRoom, chordPerfectTake } from './browser/tone.mjs';

let failures = 0;
const check = (label, ok, detail) => {
  if (!ok) failures += 1;
  console.log(`  ${ok ? 'ok  ' : 'FAIL'}  ${label}${detail ? ` — ${detail}` : ''}`);
};

// The built-in detector reads Date.now(); drive it from the sample clock so a run is deterministic and fast.
const T0 = 1e12;
let now = T0;
const realNow = Date.now;
Date.now = () => now;

function seq(items, { repSec = 1.0, ringSec = 0.85, lift = false, amp = 0.5, seed = 7, leadSec = 0.4, tailSec = 1.2 } = {}) {
  const out = new Float32Array(Math.ceil((leadSec + items.length * repSec + tailSec) * SAMPLE_RATE));
  items.forEach((c, r) => {
    const at = Math.round((leadSec + r * repSec) * SAMPLE_RATE);
    const frets = VOICINGS[c];
    renderStrum(out, at, frets, { amp, dampAt: ringSec, seed: seed + r });
    if (lift) {
      renderStrum(out, at + Math.round(ringSec * SAMPLE_RATE), frets.map((f) => (f < 0 ? -1 : 0)), {
        amp: amp * 0.45, spreadMs: 0, pick: false, fadeMs: 70, dampAt: Math.max(0.05, repSec - ringSec - 0.15), seed: seed + 100 + r,
      });
    }
  });
  addRoom(out, 0.0015, seed);
  return out;
}

function feed(det, pcm) {
  now = T0;
  for (let i = 0; i + FRAME_SIZE <= pcm.length; i += FRAME_SIZE) {
    now = T0 + Math.round(((i + FRAME_SIZE) / SAMPLE_RATE) * 1000);
    det.processFrame(pcm.subarray(i, i + FRAME_SIZE));
  }
}

/** One-Minute Changes' handleChord, ported: counts changes between `from` and `to`, then aims the engine at the other. */
function omc(pcm, from, to, engine) {
  let last = '', lastCountAt = 0, transitions = 0;
  let det;
  const handle = (chord) => {
    if (chord !== from && chord !== to) return;
    if (last !== '' && chord !== last && now - lastCountAt >= 130) { transitions++; lastCountAt = now; }
    last = chord;
    if (engine) det.setTarget(chord === from ? to : from);
  };
  const opts = { sampleRate: SAMPLE_RATE, restrictTo: [from, to], offset: 0, onChord: (e) => handle(e.chord) };
  det = engine ? new EngineChordDetector({ ...opts, target: null }) : new ChordDetector(opts);
  feed(det, pcm);
  return { transitions, phantomDrops: det.phantomDrops };
}

/** Chord Perfect's placement counter on level frames for one target. */
function chordPerfect(pcm, target, pool, engine) {
  const counter = new PlacementCounter();
  counter.begin(target);
  const opts = { sampleRate: SAMPLE_RATE, restrictTo: pool, offset: 0, onLevel: (ev) => { counter.frame(ev, now); } };
  feed(engine ? new EngineChordDetector({ ...opts, target }) : new ChordDetector(opts), pcm);
  return counter.count;
}

const POOL5 = ['Am', 'C', 'D', 'Em', 'G'];
const alternate = (a, b, n = 21) => Array.from({ length: n }, (_, i) => (i % 2 ? b : a));

try {
  console.log('\nP1: Chord Perfect, 12 placements with the lift ring\n');
  for (const repSec of [1.5, 1.0]) {
    const row = [];
    let all = true;
    for (const t of ['C', 'G', 'Em', 'Am', 'D', 'F']) {
      const pcm = chordPerfectTake(t, 12, { liftRing: true, repSec, ringSec: repSec - 0.6 });
      const pool = POOL5.includes(t) ? POOL5 : ['A', 'Am', 'C', 'D', 'Dm', 'E', 'Em', 'G', 'F'];
      const n = chordPerfect(pcm, t, pool, true);
      row.push(`${t}:${n}`);
      if (n !== 12) all = false;
    }
    check(`engine counts 12/12 for every chord at ${repSec} s`, all, row.join(' '));
  }

  console.log('\nP2a: a restrum with a lift is not a change; real changes with a lift all count\n');
  for (const [a, b] of [['G', 'Em'], ['D', 'G'], ['E', 'Am']]) {
    const pcm = seq(Array(20).fill(a), { lift: true });
    const r = omc(pcm, a, b, true);
    check(`only ${a} restrummed with a lift (pair ${a},${b}): 0 changes`, r.transitions === 0, `${r.transitions}`);
  }
  for (const [a, b] of [['D', 'G'], ['Am', 'C'], ['G', 'Em'], ['C', 'F']]) {
    const pcm = seq(alternate(a, b), { lift: true });
    const e = omc(pcm, a, b, true).transitions, l = omc(pcm, a, b, false).transitions;
    check(`${a}<->${b}, 1.0 s, lift: 20 changes, same as the built-in`, e === 20 && l === 20, `engine ${e}, built-in ${l}`);
  }

  console.log('\nP2b: a chord outside the pair is not forced onto it\n');
  {
    // Am/C pair with Em played: 16 of 20 read as a change before the pool carried the standard chords.
    const pcm = seq(alternate('Am', 'Em'));
    const e = omc(pcm, 'Am', 'C', true).transitions, l = omc(pcm, 'Am', 'C', false).transitions;
    check('Am/C drill, player alternates Am/Em: far fewer false changes than the built-in', e <= 8 && e < l, `engine ${e}, built-in ${l}`);
    let total = 0;
    for (const [a, b, w] of [['C', 'Em', 'G'], ['G', 'Em', 'C'], ['D', 'G', 'Em'], ['Am', 'Em', 'C'], ['C', 'F', 'Am']]) total += omc(seq(alternate(a, w)), a, b, true).transitions;
    check('five other pairs with an off-pair chord: no false change', total === 0, `${total}`);
  }

  console.log('\nP2c: passive calibration ingest is not fed by engine labels\n');
  for (const t of ['C', 'Em', 'D']) {
    const pcm = chordPerfectTake(t, 12, { liftRing: true });
    const ingest = (engine) => {
      let n = 0;
      const opts = { sampleRate: SAMPLE_RATE, restrictTo: POOL5, offset: 0, onLevel: (ev) => {
        if (!ev.chroma || ev.chord !== t || ev.margin < 0.25) return;
        if (!(ev.rms > Math.max(ev.noiseFloor * 3, 0.02))) return;
        n++;
      } };
      feed(engine ? new EngineChordDetector({ ...opts, target: t }) : new ChordDetector(opts), pcm);
      return n;
    };
    const e = ingest(true), l = ingest(false);
    check(`${t}: frames ingested by the engine path <= built-in path`, e <= l, `engine ${e}, built-in ${l}`);
  }

  console.log('\nP3a: a verdict for a strike from before a retarget is dropped\n');
  {
    // A G strum with target Em is rejected after its second checkpoint. The drill retargets Em -> C -> Em around it, so a verdict
    // from the strike that began before the switch carries the name of the target now in force; only its onset says it is stale.
    const pcm = seq(['G'], { tailSec: 1.5 });
    let stale = 0, n = 0;
    for (let sw = 0.5; sw <= 0.9; sw += 0.05) {
      const det = new EngineChordDetector({
        sampleRate: SAMPLE_RATE, restrictTo: ['Em', 'G', 'C'], target: 'Em', onChord: () => {},
        onVerdict: (v) => { if (switched && v.onsetTime < sw - 0.15 - 1e-6) stale++; },
      });
      let switched = false;
      for (let i = 0; i + FRAME_SIZE <= pcm.length; i += FRAME_SIZE) {
        if (!switched && i / SAMPLE_RATE >= sw) { det.setTarget('C'); det.setTarget('Em'); switched = true; }
        det.processFrame(pcm.subarray(i, i + FRAME_SIZE));
      }
      n++;
    }
    check('no verdict from a strike that began before the retarget reaches the new target', stale === 0 && n > 5, `${stale} stale in ${n} switches`);
  }
} finally {
  Date.now = realNow;
}

console.log(failures === 0 ? '\nALL PASS\n' : `\n${failures} FAILURE(S)\n`);
process.exit(failures ? 1 : 0);
