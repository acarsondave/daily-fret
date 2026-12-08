// Adversarial false-accept census for the chord engine adapter (One-Minute Changes style drill: a pair, wrong playing).
//
// Run from the repo root:
//   node --import 'data:text/javascript,import{register}from"node:module";register("file://'$PWD'/tests/_resolve.mjs");' tests/adversarial/chordsAdv.mjs [--deaf] [--primed]
// The same file runs unchanged in a worktree of an older commit (e.g. 29b2f69), so before/after numbers come from one harness:
// `opening` is simply ignored by builds that do not know it. For each pair it plays 8 strums of one WRONG shape at a time (other open
// chords, D7/Dsus2/Dsus4 confusables, fret+1, lifted finger, C5 x35xxx, x355xx, 8-10-10, F5 xx356x, dyad xx3x1x) and counts the chords
// the drill CREDITED. Any credit is a false accept; a branch must not exceed its base (29b2f69).
import { EngineChordDetector } from '../../src/audio/engineChords.ts';
import { FRAME_SIZE } from '../../src/audio/detector.ts';
import { applyDrillOptions } from '../../src/audio/captureReuse.ts';
import { SAMPLE_RATE, VOICINGS, renderStrum, addRoom } from '../browser/tone.mjs';

const realNow = Date.now;
let clock = 1e12;
Date.now = () => clock;
const feed = (d, pcm) => { for (let i = 0; i + FRAME_SIZE <= pcm.length; i += FRAME_SIZE) { clock += (FRAME_SIZE / SAMPLE_RATE) * 1000; d.processFrame(pcm.subarray(i, i + FRAME_SIZE)); } };
/** The built-in matcher sees a flat chroma (the 7 Dec input): its strum flag still works, its chord never does. */
const deafen = (d) => { const cg = d.legacy.chromagram; const o = cg.next.bind(cg); cg.next = (f) => { const c = o(f); return c ? c.map(() => 1) : c; }; };

const SHAPES = {
  ...VOICINGS,
  D7: [-1, -1, 0, 2, 1, 2], Dsus2: [-1, -1, 0, 2, 3, 0], Dsus4: [-1, -1, 0, 2, 3, 3],
  C5: [-1, 3, 5, -1, -1, -1], C5b: [-1, 3, 5, 5, -1, -1], F5: [-1, -1, 3, 5, 6, -1], dyad: [-1, -1, 3, -1, 1, -1], '8-10-10': [8, 10, 10, -1, -1, -1],
};
/** Fretted notes one fret up (an open string stays open). */
const plus1 = (f) => f.map((x) => (x > 0 ? x + 1 : x));
/** One finger lifted: the highest-fretted string rings open. */
const lifted = (f) => { const g = [...f]; let k = -1; g.forEach((x, i) => { if (x > 0 && (k < 0 || x >= g[k])) k = i; }); if (k >= 0) g[k] = 0; return g; };

export const PAIRS = [['G', 'C'], ['D', 'Dm'], ['Am', 'C'], ['E', 'Am']];
export function wrongSet(pair) {
  const out = {};
  for (const [k, v] of Object.entries(SHAPES)) if (k !== 'open' && !pair.includes(k)) out[k] = v;
  for (const c of pair) { out[`${c}+1`] = plus1(VOICINGS[c]); out[`${c}-lifted`] = lifted(VOICINGS[c]); }
  return out;
}

/**
 * mode 'opening': the drill starts with no target and hands the engine its pair (this branch's start; a build without setOpening ignores
 *   it and is dead until the built-in detector names a chord, so its number is NOT a like-for-like false-accept rate).
 * mode 'primed': the drill is already aimed at pair[1], as it is once the built-in detector named pair[0] (the only start the base has).
 *   Both builds run the same path here: this is the like-for-like comparison.
 */
export function falseCredits(pair, frets, { deaf = false, mode = 'opening' } = {}) {
  const [a, b] = pair;
  const n = 8, gap = 1.4;
  const out = new Float32Array(Math.round((1 + n * gap + 1.5) * SAMPLE_RATE));
  for (let i = 0; i < n; i++) renderStrum(out, Math.round((0.6 + i * gap) * SAMPLE_RATE), frets, { amp: 0.5, dampAt: gap - 0.1, seed: 3 + i });
  addRoom(out, 0.0015, 5);
  let credited = 0;
  const d = new EngineChordDetector({
    sampleRate: SAMPLE_RATE, offset: 0, restrictTo: pair, target: null,
    onChord: (e) => { if (e.chord !== a && e.chord !== b) return; credited++; d.setTarget(e.chord === a ? b : a); },
  });
  if (deaf) deafen(d);
  applyDrillOptions(d, { restrictTo: pair, target: mode === 'primed' ? b : null, offset: 0, ...(mode === 'opening' ? { opening: pair } : {}) });
  feed(d, out);
  return credited;
}

if (process.argv[1]?.endsWith('chordsAdv.mjs')) {
  const modes = process.argv.includes('--deaf') ? [true] : [false, true];
  const mode = process.argv.includes('--primed') ? 'primed' : 'opening';
  let total = 0;
  for (const pair of PAIRS) for (const deaf of modes) {
    const fails = [];
    let sum = 0;
    for (const [name, frets] of Object.entries(wrongSet(pair))) {
      const n = falseCredits(pair, frets, { deaf, mode });
      sum += n;
      if (n) fails.push(`${name}:${n}`);
    }
    total += sum;
    console.log(`${mode} ${pair.join('/')} ${deaf ? 'deaf   ' : 'healthy'} false credits ${sum}  ${fails.join(' ')}`);
  }
  console.log(`TOTAL false credits ${total}`);
}
Date.now = realNow;
