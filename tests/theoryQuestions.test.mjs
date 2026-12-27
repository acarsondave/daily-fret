// Note-circle questions: every answer is right, spelled right, for all twelve notes.
import { THEORY_FAMILIES, itemsOf, questionFor, poolOf, trayOptions, familyOfItem } from '../src/lib/theoryQuestions.ts';
import { circleKey, parseCircleKey, circleFamilies, earPathKey, parseEarKey, describeDrillKey, isDrillKey, countedDrillKey } from '../src/lib/drillKeys.ts';
let bad = 0;
const check = (l, ok, d) => { if (!ok) bad++; console.log(`  ${ok ? 'ok  ' : 'FAIL'}  ${l}${d ? ' - ' + d : ''}`); };
const NAMES = ['A', 'A#', 'B', 'C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#'];
const idx = (n) => NAMES.indexOf(n);
const FLATS = { 'A#': 'B♭', 'C#': 'D♭', 'D#': 'E♭', 'F#': 'G♭', 'G#': 'A♭' };
const BAD = /^(E#|B#|C♭|F♭|Cb|Fb|Bb#)/;

console.log('\nCounts per family\n');
for (const f of THEORY_FAMILIES) {
  const n = itemsOf(f.id).length;
  check(`${f.id}: ${n} items`, n > 0);
}
check('next covers all 12', itemsOf('next').length === 12);
check('tone: 12 notes x 2 directions', itemsOf('tone').length === 24);
check('enharmonic: 5 sharps + 5 flats', itemsOf('enharmonic').length === 10);
check('gap: 7 naturals', itemsOf('gap').length === 7);
check('strings: 6 each', itemsOf('string-name').length === 6 && itemsOf('string-number').length === 6);

console.log('\nAnswers\n');
let ok = true;
for (const n of NAMES) {
  const next = questionFor(`next:${n}`).answer;
  const prev = questionFor(`previous:${n}`).answer;
  if (next !== NAMES[(idx(n) + 1) % 12] || prev !== NAMES[(idx(n) + 11) % 12]) ok = false;
  for (const d of ['up', 'down']) {
    const s = questionFor(`semitone:${d}:${n}`).answer;
    const t = questionFor(`tone:${d}:${n}`).answer;
    const sg = d === 'up' ? 1 : -1;
    if (s !== NAMES[(idx(n) + sg + 12) % 12] || t !== NAMES[(idx(n) + 2 * sg + 12) % 12]) ok = false;
  }
}
check('next, previous, semitone and tone right for all 12 notes', ok);
check('A tone up from E is F#', questionFor('tone:up:E').answer === 'F#');
check('A semitone up from B is C', questionFor('semitone:up:B').answer === 'C');
check('A semitone down from C is B', questionFor('semitone:down:C').answer === 'B');

console.log('\nEnharmonics and gaps\n');
for (const [sharp, flat] of Object.entries(FLATS)) {
  const a = questionFor(`enharmonic:${sharp}`);
  const b = questionFor(`enharmonic:${flat}`);
  check(`${sharp} = ${flat}`, a.answer === flat && a.tray === 'flat' && b.answer === sharp && b.tray === 'sharp', `${a.answer} / ${b.answer}`);
}
const gaps = Object.fromEntries(['C', 'D', 'E', 'F', 'G', 'A', 'B'].map((n) => [n, questionFor(`gap:${n}`).answer]));
check('no sharp between B-C and E-F, one elsewhere', gaps.B === 'no' && gaps.E === 'no' && ['C', 'D', 'F', 'G', 'A'].every((n) => gaps[n] === 'yes'), JSON.stringify(gaps));
check('gap prompts name the next note', questionFor('gap:B').prompt.includes('C') && questionFor('gap:E').prompt.includes('F'));

console.log('\nSpelling: no E#, B#, Cb, Fb anywhere\n');
const all = poolOf(THEORY_FAMILIES.map((f) => f.id));
let spelled = true;
for (const id of all) {
  const q = questionFor(id);
  const shown = [q.answer, ...(q.sequence ?? []), q.prompt, ...trayOptions(q.tray).map((o) => o.label)];
  if (shown.some((s) => BAD.test(s) || /\b(E#|B#|Cb|Fb)\b/.test(s))) { spelled = false; console.log('   ', id, shown.join(' ')); }
}
check('every prompt, answer and button', spelled);
check('every answer is one of the buttons shown', all.every((id) => { const q = questionFor(id); return trayOptions(q.tray).some((o) => o.value === q.answer); }));
check('every id round-trips its family', all.every((id) => questionFor(id).family === familyOfItem(id)));
check('item ids are unique', new Set(all).size === all.length);

console.log('\nStrings and recitals\n');
check('string 6 is E, 5 A, 4 D, 3 G, 2 B, 1 E', [[6, 'E'], [5, 'A'], [4, 'D'], [3, 'G'], [2, 'B'], [1, 'E']].every(([n, l]) => questionFor(`string-name:${n}`).answer === l));
check('letter to number', questionFor('string-number:5').answer === '5' && questionFor('string-number:5').prompt.startsWith('A'));
const fw = questionFor('recite-forward:G');
check('forwards from G: 11 notes, G# first, F# last', fw.sequence.length === 11 && fw.sequence[0] === 'G#' && fw.sequence[10] === 'F#');
const bw = questionFor('recite-backward:C');
check('backwards from C: B first, C# last', bw.sequence[0] === 'B' && bw.sequence[10] === 'C#');
check('a recital never repeats a note', new Set(fw.sequence).size === 11);
check('default pool leaves out recitals', !poolOf(undefined).some((i) => i.startsWith('recite')));
check('unknown families fall back to the default', poolOf(['nope']).length === poolOf(undefined).length);
check('bad id throws', (() => { try { questionFor('wat:1'); return false; } catch { return true; } })());

console.log('\nDrill keys\n');
check('circle key round-trips', JSON.stringify(parseCircleKey(circleKey(['tone', 'next']))) === JSON.stringify(['next', 'tone']));
check('circle key default', circleFamilies(undefined).length === 8);
check('the old quiz still reads its history', parseEarKey('ear:sing:P5+P4:up')?.mode === 'sing' && describeDrillKey('ear:name:P5+P4+P8:up').kind === 'ear');
check('each part of the ear path has a name', describeDrillKey(earPathKey('learn:P5')).label === 'Sing the 5th' && describeDrillKey(earPathKey('tune:mary')).label === 'Mary Had a Little Lamb' && describeDrillKey(earPathKey('learn:P9')).kind === 'retired');
check('keys are drill keys with a label', isDrillKey(circleKey()) && isDrillKey(earPathKey('test')) && describeDrillKey(earPathKey('test')).kind === 'ear' && describeDrillKey(circleKey()).label === 'Note circle');
check('scores are not divided by a window', countedDrillKey(circleKey()) === false && countedDrillKey(earPathKey('test')) === false);

console.log(bad ? `\n${bad} FAILED\n` : '\nall passed\n');
process.exit(bad ? 1 : 0);
