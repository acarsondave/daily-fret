// D / Dm cross-ticking (8 Dec 2026 fix round, worker "chords").
//
// 7 Dec export (mxcixecd, One-Minute Changes Dm->D): the player re-strummed Dm; the engine REJECTED those strikes for target D three
// times (wrong-chord, 0.9-1.0), then a 'sustain' re-check of the decaying ring ACCEPTED D (0.67-0.82), the drill moved the target to
// Dm and the next strike credited Dm 28-73 ms later: both ticked. Cause: a decayed Dm loses its high-E F first; D (F# on that string)
// then passes the vendored clear-margin pool accept with one of its four strings "absent" (poolCleanAbsent 0.3). The adapter now
// refuses a ring re-check that would overturn the engine's own reject of the strike that started that ring.
//
// The synthetic Dm below has a high-E string that dies fast (eDecay), which is what a decayed Dm sounds like to the engine.

import { EngineChordDetector } from '../src/audio/engineChords.ts';
import { FRAME_SIZE } from '../src/audio/detector.ts';
import { applyDrillOptions } from '../src/audio/captureReuse.ts';
import { SAMPLE_RATE, renderStrum, addRoom } from './browser/tone.mjs';

let failures = 0;
const check = (label, ok, detail) => {
  if (!ok) failures += 1;
  console.log(`  ${ok ? 'ok  ' : 'FAIL'}  ${label}${detail ? ` — ${detail}` : ''}`);
};

const realNow = Date.now;
let clock = 1e12;
Date.now = () => clock;
const feed = (d, pcm) => { for (let i = 0; i + FRAME_SIZE <= pcm.length; i += FRAME_SIZE) { clock += (FRAME_SIZE / SAMPLE_RATE) * 1000; d.processFrame(pcm.subarray(i, i + FRAME_SIZE)); } };

const BODY = [-1, -1, 0, 2, 3, -1]; // A string .. B string of D / Dm (identical)
const HIGH_E = { D: [-1, -1, -1, -1, -1, 2], Dm: [-1, -1, -1, -1, -1, 1] }; // the only string that tells them apart
function strum(out, at, chord, { eDecay, eAmp, seed }) {
  renderStrum(out, at, BODY, { amp: 0.5, seed });
  const hi = new Float32Array(out.length);
  renderStrum(hi, at + Math.round(0.05 * SAMPLE_RATE), HIGH_E[chord], { amp: 0.5 * eAmp, decay: eDecay, seed: seed + 100 });
  for (let i = 0; i < out.length; i++) out[i] += hi[i];
}

/** A One-Minute Changes D/Dm drill (pair opening, target flips on every credit) fed `plays`. Returns the credited chords in order. */
function drill(plays, { gap, eDecay, eAmp = 1 }) {
  const out = new Float32Array(Math.round((0.6 + plays.length * gap + 2) * SAMPLE_RATE));
  plays.forEach((c, i) => strum(out, Math.round((0.6 + i * gap) * SAMPLE_RATE), c, { eDecay, eAmp, seed: 3 + i }));
  addRoom(out, 0.0015, 5);
  const credited = [];
  const d = new EngineChordDetector({
    sampleRate: SAMPLE_RATE, offset: 0, restrictTo: ['D', 'Dm'], target: null,
    onChord: (e) => { credited.push(e.chord); d.setTarget(e.chord === 'D' ? 'Dm' : 'D'); },
  });
  applyDrillOptions(d, { restrictTo: ['D', 'Dm'], target: null, offset: 0, opening: ['D', 'Dm'] });
  feed(d, out);
  return { credited: credited.join(' '), d };
}

console.log('\nD/Dm: a decayed Dm ring is not credited as D after the engine rejected the strike\n');
{
  const dm = Array(6).fill('Dm');
  for (const eAmp of [1, 0.25]) {
    const r = drill(dm, { gap: 1.2, eDecay: 0.15, eAmp });
    check(`Dm re-strummed 6x (high E dies fast, eAmp ${eAmp}): credited Dm once, never D`, r.credited === 'Dm', r.credited);
  }
  const rd = drill(Array(6).fill('D'), { gap: 1.2, eDecay: 0.15 });
  check('D re-strummed 6x, same rig: credited D once (nothing lost)', rd.credited === 'D', rd.credited);
}

console.log('\nD/Dm: real changes with the same fast-dying high E all still count\n');
{
  const alt = ['D', 'Dm', 'D', 'Dm', 'D', 'Dm', 'D', 'Dm'];
  for (const eDecay of [0.15, 1.9]) {
    const r = drill(alt, { gap: 1.2, eDecay });
    check(`alternating D/Dm x8 (eDecay ${eDecay}): every strum credited once, in order`, r.credited === alt.join(' '), r.credited);
  }
  // A mistaken restrum of the old chord between two real changes: still 1 credit per real change, the restrum credits nothing.
  const r = drill(['Dm', 'D', 'D', 'Dm', 'Dm', 'D'], { gap: 1.2, eDecay: 0.15 });
  check('restrums in between (Dm D D Dm Dm D): only the 4 real changes are credited', r.credited === 'Dm D Dm D', r.credited);
}

console.log('\nD/Dm: per-drill state on a reused detector\n');
{
  const first = drill(['Dm', 'Dm', 'Dm'], { gap: 1.2, eDecay: 0.15 }); // ends with a standing reject for target D
  const d = first.d;
  const before = d.strikeRejectOnset;
  applyDrillOptions(d, { restrictTo: ['D', 'Dm'], target: null, offset: 0, opening: ['D', 'Dm'] }); // next drill on the same detector
  check('the standing reject belongs to the drill that made it (cleared on a reuse start)', before > -Infinity && d.strikeRejectOnset === -Infinity, `before ${before}`);
}

Date.now = realNow;
if (failures) {
  console.log(`\n${failures} check(s) failed\n`);
  process.exit(1);
}
console.log('\nall checks passed\n');
