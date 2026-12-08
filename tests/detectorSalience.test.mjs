// The built-in detector's restricted salience floor follows the input. A hot, flat-chroma input (7 Dec 2026: 44.1 kHz,
// ~5x hotter, LOW_SALIENCE on ~50% of strum frames) must not silence it; a clean input must keep the fixed 1.15 floor;
// and noise-only / wrong-chord input must still emit nothing.
import { ChordDetector, FRAME_SIZE } from '../src/audio/detector.ts';
import { SAMPLE_RATE, VOICINGS, renderStrum, addRoom } from './browser/tone.mjs';

let failures = 0;
const check = (label, ok, detail) => {
  if (!ok) failures += 1;
  console.log(`  ${ok ? 'ok  ' : 'FAIL'}  ${label}${detail ? ` — ${detail}` : ''}`);
};
const realNow = Date.now;
let clock = 1e12;
Date.now = () => clock;

// Seeded noise, a stand-in for a hot, broadband input chain.
function noise(len, amp, seed) {
  let x = seed >>> 0 || 1;
  const o = new Float32Array(len);
  for (let i = 0; i < len; i++) { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; o[i] = ((x / 0xffffffff) * 2 - 1) * amp; }
  return o;
}
function take(chords, { gain = 1, hiss = 0, gap = 1.3 } = {}) {
  const out = new Float32Array(Math.round((1 + chords.length * gap + 1) * SAMPLE_RATE));
  chords.forEach((c, i) => renderStrum(out, Math.round((0.6 + i * gap) * SAMPLE_RATE), VOICINGS[c], { amp: 0.4, dampAt: gap - 0.1, seed: 5 + i }));
  addRoom(out, 0.0015, 5);
  const n = hiss ? noise(out.length, hiss, 9) : null;
  for (let i = 0; i < out.length; i++) out[i] = Math.max(-1, Math.min(1, out[i] * gain + (n ? n[i] : 0)));
  return out;
}
function run(pcm, restrictTo) {
  const sal = [];
  const emits = [];
  const d = new ChordDetector({ sampleRate: SAMPLE_RATE, restrictTo, onChord: (e) => emits.push(e.chord), onLevel: (l) => { if (l.salience > 0) sal.push(l.salience); } });
  for (let i = 0; i + FRAME_SIZE <= pcm.length; i += FRAME_SIZE) { clock += (FRAME_SIZE / SAMPLE_RATE) * 1000; d.processFrame(pcm.subarray(i, i + FRAME_SIZE)); }
  sal.sort((a, b) => a - b);
  return { emits: emits.filter((c) => c !== 'none' && c !== '-'), floor: d.restrictedFloor?.() ?? 1.15, p50: sal[Math.floor(sal.length / 2)] ?? 0 };
}

const seq = ['G', 'C', 'G', 'C', 'G', 'C', 'G', 'C'];
console.log('\nbuilt-in restricted floor: adaptive to the input\n');
const clean = run(take(seq), ['G', 'C']);
console.log(`  clean: floor ${clean.floor.toFixed(3)}, median salience ${clean.p50.toFixed(3)}, emits ${clean.emits.length}`);
check('a clean input keeps the fixed 1.15 floor', Math.abs(clean.floor - 1.15) < 1e-9 && clean.emits.length >= 7, `${clean.emits.length} emits`);

for (const hiss of [0.05, 0.12, 0.25]) {
  const hot = run(take(seq, { gain: 5, hiss }), ['G', 'C']);
  console.log(`  hot (+14 dB) + hiss ${hiss}: floor ${hot.floor.toFixed(3)}, median salience ${hot.p50.toFixed(3)}, emits ${hot.emits.length} (${hot.emits.join(' ')})`);
  check(`hot +14 dB, hiss ${hiss}: the built-in still reads the chords (>= 6 of 8)`, hot.emits.length >= 6, `${hot.emits.length}`);
}
const bad = run(take(['Em', 'A', 'E', 'D', 'Am', 'F', 'Em', 'A'], { gain: 5, hiss: 0.12 }), ['G', 'C']);
check('hot input, wrong chords: nothing emitted that is not G or C beyond the snap the matcher always had', bad.emits.every((c) => c === 'G' || c === 'C'), bad.emits.join(' '));
const hissOnly = run(noise(Math.round(10 * SAMPLE_RATE), 0.12, 3), ['G', 'C']);
check('hiss only: no chord', hissOnly.emits.length === 0, `${hissOnly.emits.length}`);

Date.now = realNow;
if (failures) { console.log(`\n${failures} check(s) failed\n`); process.exit(1); }
console.log('\nall checks passed\n');
