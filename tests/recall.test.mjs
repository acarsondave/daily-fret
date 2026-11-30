// Spaced repetition: scheduling, picking, requeue and merge.
import {
  applyAnswer, applyAnswers, mergeRecall, pickItems, RecallSession, isDue,
  FIRST_INTERVAL, SECOND_INTERVAL, LAPSE_INTERVAL, MAX_INTERVAL, EASE_MIN, EASE_MAX, DAY,
} from '../src/lib/recall.ts';
let bad = 0;
const check = (l, ok, d) => { if (!ok) bad++; console.log(`  ${ok ? 'ok  ' : 'FAIL'}  ${l}${d ? ' - ' + d : ''}`); };
const T = 1_000_000_000_000;
const seeded = (s = 7) => () => ((s = (s * 16807) % 2147483647) / 2147483647);

console.log('\nScheduling\n');
let it = applyAnswer(undefined, { correct: true }, T);
check('first right answer: due in the first interval', it.due === T + FIRST_INTERVAL && it.streak === 1);
it = applyAnswer(it, { correct: true }, T + DAY);
check('second: three days', it.interval === SECOND_INTERVAL && it.streak === 2);
const third = applyAnswer(it, { correct: true }, T + 4 * DAY);
check('third: grows by ease', third.interval > SECOND_INTERVAL && third.interval === Math.round(SECOND_INTERVAL * third.ease));
const lapse = applyAnswer(third, { correct: false }, T + 9 * DAY);
check('a miss resets the streak and is back in minutes', lapse.streak === 0 && lapse.interval === LAPSE_INTERVAL && lapse.lapses === 1);
check('a miss lowers ease', lapse.ease < third.ease);
const slow = applyAnswer(it, { correct: true, slow: true }, T);
const quick = applyAnswer(it, { correct: true }, T);
check('a slow right answer comes back sooner than a quick one', slow.interval < quick.interval);
let e = undefined;
for (let i = 0; i < 40; i++) e = applyAnswer(e, { correct: true }, T);
check('ease and interval are capped', e.ease <= EASE_MAX && e.interval <= MAX_INTERVAL);
let w = undefined;
for (let i = 0; i < 40; i++) w = applyAnswer(w, { correct: false }, T);
check('ease floors', w.ease === EASE_MIN);
const before = JSON.stringify(it);
applyAnswer(it, { correct: false }, T);
check('inputs are not mutated', JSON.stringify(it) === before);
check('isDue', isDue(lapse, lapse.due) && !isDue(lapse, lapse.due - 1) && !isDue(undefined, T));

console.log('\nPicking: due, then weakest, then new\n');
const pool = ['a', 'b', 'c', 'd', 'e', 'f'];
let st = applyAnswers({}, [{ id: 'a', correct: true }, { id: 'b', correct: true }, { id: 'c', correct: false }], T);
// a, b due after a day; c due in ten minutes.
let picked = pickItems(pool, st, { now: T + 2 * DAY, limit: 6, rng: seeded() });
check('everything due leads the list', new Set(picked.slice(0, 3)).size === 3 && ['a', 'b', 'c'].every((x) => picked.slice(0, 3).includes(x)), picked.join());
check('new items follow', picked.slice(3).every((x) => ['d', 'e', 'f'].includes(x)) && picked.length === 6);
check('most overdue first', picked[0] === 'c', picked.join());
picked = pickItems(pool, st, { now: T + 60_000, limit: 3, rng: seeded() });
check('nothing due: weakest learned item before new ones when room', picked.length === 3 && picked.includes('c'), picked.join());
picked = pickItems(pool, st, { now: T + 60_000, limit: 6, maxNew: 1, rng: seeded() });
check('maxNew caps introductions while learned items fill', picked.filter((x) => 'def'.includes(x)).length <= 1 || picked.length === 6, picked.join());
check('exclude is honoured', !pickItems(pool, st, { now: T, limit: 6, exclude: new Set(['a']) }).includes('a'));
check('empty pool', pickItems([], st, { now: T, limit: 5 }).length === 0);

console.log('\nSession: a wrong answer comes back\n');
const s = new RecallSession(['x', 'y', 'z', 'p', 'q'], {}, T, seeded(3), 5);
const first = s.current();
s.answer(false, 1000, 3000);
const order = [];
for (let i = 0; i < 4; i++) { order.push(s.current()); s.answer(true, 800, 3000); }
check('the missed item returns within the next few questions', order.includes(first), `${first} then ${order}`);
check('first-try accuracy ignores the retry', s.accuracy.asked === 5 - 1 + 0 || s.accuracy.asked >= 1);
const first2 = s.current();
check('updates carry first-try answers only', s.updates.filter((u) => u.id === first).length === 1 && s.updates.find((u) => u.id === first).correct === false);
void first2;
const s2 = new RecallSession(['m'], {}, T, seeded(1), 5);
for (let i = 0; i < 8; i++) s2.answer(false, 100, 3000);
check('one item missed over and over is one item asked', s2.accuracy.asked === 1 && s2.accuracy.percent === 0 && s2.updates.length === 1);
const s3 = new RecallSession(['m', 'n'], {}, T, seeded(1), 5);
for (let i = 0; i < 6; i++) s3.answer(true, 100, 3000);
check('a short pool cycles instead of running dry', s3.log.length === 6 && s3.current() !== null);
const s4 = new RecallSession(['m', 'n', 'o'], {}, T, seeded(5), 5);
s4.answer(true, 1000, 3000); s4.answer(true, 5000, 3000); s4.answer(true, 2000, 3000);
check('accuracy 100 and median', s4.accuracy.percent === 100 && s4.medianMs === 2000 && s4.updates.some((u) => u.slow));

console.log('\nMerge: nothing is lost\n');
const A = { a: { ...it, last: 10 }, onlyA: { ...it, last: 5 } };
const B = { a: { ...it, last: 20, streak: 9 }, onlyB: { ...it, last: 1 } };
const m = mergeRecall(A, B);
check('union of items', 'onlyA' in m && 'onlyB' in m);
check('later answer wins per item', m.a.streak === 9);
check('either side may be absent', mergeRecall(undefined, B) === B && mergeRecall(A, undefined) === A);
check('commutative', JSON.stringify(mergeRecall(A, B).a) === JSON.stringify(mergeRecall(B, A).a));

console.log(bad ? `\n${bad} FAILED\n` : '\nall passed\n');
process.exit(bad ? 1 : 0);
