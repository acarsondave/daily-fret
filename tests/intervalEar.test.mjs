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

console.log('\nSing-back pool and played key (in-house path: ear-engine off)\n');
{
  const { singIntervals, playedEar, INTERVALS } = await import('../src/lib/intervalEar.ts');
  const { earKey } = await import('../src/lib/drillKeys.ts');
  check('P8 is not singable', INTERVALS.P8.singable === false && !singIntervals(['P5', 'P4', 'P8'], false).includes('P8'));
  check('sing mode drops P8 and harmonic', JSON.stringify(playedEar('sing', ['P5', 'P8'], ['up', 'harmonic'], false)) === JSON.stringify({ mode: 'sing', intervals: ['P5'], directions: ['up'] }));
  check('sing with only P8 falls back to naming', playedEar('sing', ['P8'], ['down'], false).mode === 'name');
  check('name mode keeps every interval and direction', playedEar('name', ['P5', 'P8'], ['harmonic', 'up'], false).directions.join() === 'up,harmonic');
  check('key includes directions', earKey('name', ['P5'], ['up', 'down'], false) !== earKey('name', ['P5'], ['up'], false));
  check('key is the played config, not the configured one', earKey('sing', ['P5', 'P8'], ['up', 'harmonic'], false) === earKey('sing', ['P5'], ['up'], false));
  check('a sing task of only P8 files under the name key', earKey('sing', ['P8'], undefined, false) === earKey('name', ['P8'], undefined, false));
}

console.log('\nSing-back with the ear-engine: octave and direction are checked\n');
{
  const { singIntervals, playedEar, checkSungQuestion, earQuestion, earItemId } = await import('../src/lib/intervalEar.ts');
  const { earKey } = await import('../src/lib/drillKeys.ts');
  const { EAR_ENGINE_DEFAULT } = await import('../src/lib/earEngine.ts');
  check('the engine path is the default', EAR_ENGINE_DEFAULT === true);
  check('P8 is singable', singIntervals(['P5', 'P4', 'P8'], true).includes('P8'));
  check('sing keeps P8, still drops harmonic', JSON.stringify(playedEar('sing', ['P5', 'P8'], ['up', 'harmonic'], true)) === JSON.stringify({ mode: 'sing', intervals: ['P5', 'P8'], directions: ['up'] }));
  check('sing with only P8 is sung', playedEar('sing', ['P8'], ['down'], true).mode === 'sing');
  check('the key does not depend on the engine flag (P8 included)', earKey('sing', ['P5', 'P8'], ['up']) === earKey('sing', ['P5'], ['up']) && earKey('sing', ['P8'], ['up']) === earKey('name', ['P8'], ['up']));
  const q = (interval, direction, root) => ({ ...earQuestion(earItemId(interval, direction, 'mid'), () => (root - 50) / 8) });
  const up5 = q('P5', 'up', 52);   // root E3 (52), target B3 (59)
  const down5 = q('P5', 'down', 52); // root B3 (59), target E3 (52)
  const p8up = q('P8', 'up', 52);  // root 52, target 64
  const p8down = q('P8', 'down', 52); // root 64, target 52
  const at = (midi, c = 0) => hzAt(midi, c);
  check('question geometry is what the test assumes', up5.rootMidi === 52 && up5.targetMidi === 59 && down5.rootMidi === 59 && down5.targetMidi === 52 && p8up.targetMidi === 64 && p8down.targetMidi === 52);
  check('5th up: the target passes', checkSungQuestion(at(59, 20), up5).ok);
  check('5th up: the target an octave higher passes (voices)', checkSungQuestion(at(71), up5).ok);
  check('5th up: the same note BELOW the root fails as wrong direction', !checkSungQuestion(at(47), up5).ok && checkSungQuestion(at(47), up5).reason === 'wrong-direction');
  check('5th up: repeating the root fails', !checkSungQuestion(at(52), up5).ok);
  check('5th down: the target and the target an octave lower pass', checkSungQuestion(at(52), down5).ok && checkSungQuestion(at(40), down5).ok);
  check('5th down: the same note ABOVE the root fails', !checkSungQuestion(at(64), down5).ok);
  check('P8 up: the exact octave passes', checkSungQuestion(at(64, -30), p8up).ok);
  check('P8 up: repeating the root fails (the old limit)', !checkSungQuestion(at(52), p8up).ok);
  check('P8 up: two octaves up fails', !checkSungQuestion(at(76), p8up).ok);
  check('P8 down: the exact octave passes, the root fails', checkSungQuestion(at(52), p8down).ok && !checkSungQuestion(at(64), p8down).ok);
  check('tolerance is 50 cents like the in-house check: 45 passes, 55 fails', checkSungQuestion(at(59, 45), up5).ok && !checkSungQuestion(at(59, 55), up5).ok && !checkSungQuestion(at(59, 59), up5).ok);
  check('junk fails', !checkSungQuestion(0, up5).ok && !checkSungQuestion(NaN, up5).ok);
}

console.log('\nSing-back register: both notes inside a singable range, separate recall items\n');
{
  const { earPool, earQuestion, earItemId, DEFAULT_SING_RANGE, REGIONS } = await import('../src/lib/intervalEar.ts');
  const { lo, hi } = DEFAULT_SING_RANGE;
  const dirs = ['up', 'down'];
  const ids = earPool(['P5', 'P4', 'P8'], dirs, 'sing');
  let inRange = true;
  for (const id of ids) for (const pick of [0, 0.5, 0.999]) {
    const q = earQuestion(id, () => pick);
    for (const m of [q.rootMidi, q.targetMidi]) if (m < lo || m > hi) inRange = false;
  }
  check('every sing question keeps root and target inside A2-E4', inRange && lo === 45 && hi === 64);
  check('the old rule put sing targets down to G2 and up to D5', earQuestion('ear:P5:up:high', () => 0.999).targetMidi === 69);
  check('impossible sing items are skipped (P8 high needs a target above E4)', !earPool(['P8'], ['up'], 'sing').some((i) => i.includes(':high')) && earPool(['P8'], ['up'], 'sing').length === 2);
  check('name mode keeps all three regions', earPool(['P8'], ['up'], 'name').length === REGIONS.length);
  check('sing ids differ from name ids, name ids are unchanged', earItemId('P5', 'up', 'mid', 'sing') === 'ear:P5:up:mid:sing' && earItemId('P5', 'up', 'mid') === 'ear:P5:up:mid' && earPool(['P5'], ['up'], 'sing').every((i) => i.endsWith(':sing')));
  check('the two modes share no recall item', !earPool(['P5', 'P4', 'P8'], ['up'], 'sing').some((i) => earPool(['P5', 'P4', 'P8'], ['up'], 'name').includes(i)));
  let threw = false;
  try { earQuestion('ear:P8:up:high:sing'); } catch { threw = true; }
  check('a range-impossible sing item is refused rather than made up', threw);
  const wide = earPool(['P8'], ['up'], 'sing', { lo: 40, hi: 80 });
  check('the range is configurable', wide.length === 3 && earQuestion(wide[2], () => 0.999, { lo: 40, hi: 80 }).targetMidi > hi);
}

console.log(bad ? `\n${bad} FAILED\n` : '\nall passed\n');
process.exit(bad ? 1 : 0);
