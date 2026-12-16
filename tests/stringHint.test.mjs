// Chord Perfect Dm coaching: an unwanted low E / A string on a chord whose shape starts higher says where to start the strum.
import { stringHintText, strumStartString } from '../src/lib/stringHint.ts';

let failures = 0;
const check = (label, ok, detail) => {
  if (!ok) failures += 1;
  console.log(`  ${ok ? 'ok  ' : 'FAIL'}  ${label}${detail ? ` — ${detail}` : ''}`);
};
const h = (chord, suspects, accepted) => ({ chord, suspects: suspects.map(([string, kind, confidence]) => ({ string, kind, confidence })), accepted });

console.log('\nstring hint: start the strum lower down\n');
check('Dm with 5:extra -> start from the D string', stringHintText(h('Dm', [[5, 'extra', 0.7]])) === 'Start the strum from the D string', stringHintText(h('Dm', [[5, 'extra', 0.7]])));
check('Dm with 6:extra -> start from the D string', stringHintText(h('Dm', [[6, 'extra', 0.95]])) === 'Start the strum from the D string');
check('D with 6:extra, accepted -> next-time wording', stringHintText(h('D', [[6, 'extra', 0.6]], true)) === 'Got it · next time start the strum from the D string');
check('C (starts on A) with 6:extra -> start from the A string', stringHintText(h('C', [[6, 'extra', 0.8]])) === 'Start the strum from the A string');
check('a low-confidence extra is not believed', strumStartString(h('Dm', [[5, 'extra', 0.2]])) === null);
check('G (starts on low E) keeps the old wording', stringHintText(h('G', [[6, 'extra', 0.95]])) === 'Almost · mute the low E string');
check('Dm with a wrong-note on the D string keeps the old wording', stringHintText(h('Dm', [[4, 'wrong-note', 0.95]])) === 'Almost · check the D string');
check('Dm with a high extra (string 2) keeps the old wording', stringHintText(h('Dm', [[2, 'extra', 0.95]])) === 'Almost · mute the B string');
check('C with 5:extra (the A string is in C) is not a start fault', strumStartString(h('C', [[5, 'extra', 0.9]])) === null);
check('no suspects keeps the generic line', stringHintText(h('Dm', [])) === 'Almost · check your strings');
// 16 Dec 2026: D credited with its high e measured flat (engine third tie-break) asks for a tune-up, not a fret check
check('D credited with the high e out of tune -> tune hint', stringHintText(h('D', [[1, 'detuned', 1]], true)) === 'Got it · tune the high e string', stringHintText(h('D', [[1, 'detuned', 1]], true)));

if (failures) { console.log(`\n${failures} check(s) failed\n`); process.exit(1); }
console.log('\nall checks passed\n');
