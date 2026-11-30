// Interval ear: question geometry, synthesis pitch, sing-back tolerance.
import { INTERVALS, earPool, earQuestion, questionHz, checkSung, intervalChoices, SING_CENTS } from '../src/lib/intervalEar.ts';
import { karplusStrong } from '../src/audio/pluck.ts';
let bad = 0;
const check = (l, ok, d) => { if (!ok) bad++; console.log(`  ${ok ? 'ok  ' : 'FAIL'}  ${l}${d ? ' - ' + d : ''}`); };

console.log('\nIntervals\n');
check('P5 = 7, P4 = 5, P8 = 12 semitones', INTERVALS.P5.semitones === 7 && INTERVALS.P4.semitones === 5 && INTERVALS.P8.semitones === 12);
check('default pool: 3 intervals x ascending x 3 regions', earPool(undefined, undefined).length === 9);
check('directions multiply the pool', earPool(['P5'], ['up', 'down', 'harmonic']).length === 9);
check('unknown intervals are ignored', earPool(['P5', 'M99'], ['up']).length === 3);
check('choices follow config order', intervalChoices(['P8', 'P5']).map((c) => c.id).join() === 'P8,P5');
for (const region of ['low', 'mid', 'high']) for (const iv of ['P4', 'P5', 'P8']) for (const dir of ['up', 'down', 'harmonic']) {
  for (const r of [0, 0.5, 0.999]) {
    const q = earQuestion(`ear:${iv}:${dir}:${region}`, () => r);
    const span = Math.abs(q.targetMidi - q.rootMidi);
    const [rootHz, targetHz] = questionHz(q);
    const ratio = Math.max(rootHz, targetHz) / Math.min(rootHz, targetHz);
    const want = 2 ** (INTERVALS[iv].semitones / 12);
    if (span !== INTERVALS[iv].semitones || Math.abs(ratio - want) > 1e-9 || (dir === 'down') !== (q.targetMidi < q.rootMidi)) {
      check(`${iv} ${dir} ${region}`, false, `${q.rootMidi}->${q.targetMidi}`);
    }
  }
}
check('geometry right for every interval, direction, region', bad === 0);
const fifth = questionHz(earQuestion('ear:P5:up:mid', () => 0));
check('P5 above D3 (146.83) is A3 (220.00)', Math.abs(fifth[0] - 146.83) < 0.01 && Math.abs(fifth[1] - 220) < 0.01, fifth.join());
check('the octave doubles', Math.abs(questionHz(earQuestion('ear:P8:up:low', () => 0.3)).reduce((a, b) => b / a) - 2) < 1e-9);
check('bad id throws', (() => { try { earQuestion('ear:P5:sideways:mid'); return false; } catch { return true; } })());

console.log('\nSynthesis: the plucked note is at the pitch asked\n');
const SR = 44100;
function measure(hz) {
  const y = karplusStrong(hz, SR, 0.6, 3);
  const from = Math.round(0.1 * SR), len = Math.round(0.25 * SR);
  let best = -Infinity, lag = 0;
  const lo = Math.round(SR / (hz * 1.3)), hi = Math.round(SR / (hz * 0.7));
  const corr = new Map();
  for (let l = lo - 1; l <= hi + 1; l++) { let c = 0; for (let i = 0; i < len; i++) c += y[from + i] * y[from + i + l]; corr.set(l, c); if (c > best) { best = c; lag = l; } }
  // parabolic refinement
  const a = corr.get(lag - 1), b = corr.get(lag), c = corr.get(lag + 1);
  const off = (a - c) / (2 * (a - 2 * b + c));
  return SR / (lag + off);
}
for (const hz of [82.41, 110, 146.83, 220, 329.63]) {
  const got = measure(hz);
  const cents = 1200 * Math.log2(got / hz);
  check(`${hz} Hz within 5 cents`, Math.abs(cents) < 5, `${got.toFixed(2)} Hz, ${cents.toFixed(1)} cents`);
}
const y = karplusStrong(220, SR, 1);
check('it decays', Math.max(...y.slice(0, 4000).map(Math.abs)) > Math.max(...y.slice(SR - 4000).map(Math.abs)) * 2);
check('and stays in range', y.every((v) => Math.abs(v) <= 1));
check('same seed, same note', karplusStrong(220, SR, 0.1, 9).every((v, i) => v === karplusStrong(220, SR, 0.1, 9)[i]));
check('bad frequency throws', (() => { try { karplusStrong(0, SR, 1); return false; } catch { return true; } })());

console.log('\nSing-back tolerance\n');
const A3 = 57; // target note
const hzAt = (midi, cents = 0) => 440 * 2 ** ((midi - 69 + cents / 100) / 12);
check('exact', checkSung(hzAt(A3), A3).ok);
check('+40 cents passes', checkSung(hzAt(A3, 40), A3).ok);
check('-40 cents passes', checkSung(hzAt(A3, -40), A3).ok);
check('+60 cents fails', !checkSung(hzAt(A3, 60), A3).ok);
check('-60 cents fails', !checkSung(hzAt(A3, -60), A3).ok);
check('a semitone off fails', !checkSung(hzAt(A3 + 1), A3).ok && !checkSung(hzAt(A3 - 1), A3).ok);
check('an octave up passes (voices)', checkSung(hzAt(A3 + 12), A3).ok);
check('an octave down passes', checkSung(hzAt(A3 - 12), A3).ok);
check('two octaves up, 40 cents sharp, passes', checkSung(hzAt(A3 + 24, 40), A3).ok);
check('octave up but 60 cents off fails', !checkSung(hzAt(A3 + 12, 60), A3).ok);
check('the wrong note of the interval fails (a fourth for a fifth)', !checkSung(hzAt(A3 - 2), A3).ok);
check('deviation is signed', checkSung(hzAt(A3, 30), A3).deviation > 29 && checkSung(hzAt(A3, -30), A3).deviation < -29);
check('silence and junk fail', !checkSung(0, A3).ok && !checkSung(-5, A3).ok && !checkSung(NaN, A3).ok);
check('tolerance is 50 cents', SING_CENTS === 50);

console.log('\nSing-back pool and played key\n');
{
  const { singIntervals, playedEar, INTERVALS } = await import('../src/lib/intervalEar.ts');
  const { earKey } = await import('../src/lib/drillKeys.ts');
  check('P8 is not singable', INTERVALS.P8.singable === false && !singIntervals(['P5', 'P4', 'P8']).includes('P8'));
  check('sing mode drops P8 and harmonic', JSON.stringify(playedEar('sing', ['P5', 'P8'], ['up', 'harmonic'])) === JSON.stringify({ mode: 'sing', intervals: ['P5'], directions: ['up'] }));
  check('sing with only P8 falls back to naming', playedEar('sing', ['P8'], ['down']).mode === 'name');
  check('name mode keeps every interval and direction', playedEar('name', ['P5', 'P8'], ['harmonic', 'up']).directions.join() === 'up,harmonic');
  check('key includes directions', earKey('name', ['P5'], ['up', 'down']) !== earKey('name', ['P5'], ['up']));
  check('key is the played config, not the configured one', earKey('sing', ['P5', 'P8'], ['up', 'harmonic']) === earKey('sing', ['P5'], ['up']));
  check('a sing task of only P8 files under the name key', earKey('sing', ['P8']) === earKey('name', ['P8']));
}

console.log(bad ? `\n${bad} FAILED\n` : '\nall passed\n');
process.exit(bad ? 1 : 0);
