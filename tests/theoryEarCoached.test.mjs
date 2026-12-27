// The new drills are segments like any other, with their configuration intact.
import { buildSegments, restSecondsAfter } from '../src/lib/coached.ts';
import { defaultLesson, earLessonFor } from '../src/lib/lessons.ts';
let bad = 0;
const check = (l, ok, d) => { if (!ok) bad++; console.log(`  ${ok ? 'ok  ' : 'FAIL'}  ${l}${d ? ' - ' + d : ''}`); };
const routine = {
  id: 'r', name: 'R', description: '', isDefault: true,
  tasks: [
    { id: 'a', title: 'Note circle', duration: '1', drill: { kind: 'note-circle', durationSec: 45, families: ['tone'] } },
    { id: 'b', title: 'Interval ear', duration: '1', drill: { kind: 'interval-ear', durationSec: 30, mode: 'name', intervals: ['P4'], directions: ['up'] } },
  ],
};
const segs = buildSegments(routine);
console.log('\nCoached segments\n');
check('one segment per task', segs.length === 2, segs.map((s) => s.kind).join());
check('circle keeps families and length', segs[0].kind === 'circle' && segs[0].seconds === 45 && segs[0].families?.[0] === 'tone');
check('a task saved for the old quiz opens the path, with its own length', segs[1].kind === 'ear' && segs[1].seconds === 30);
check('a rest follows', restSecondsAfter(segs[0], segs[1]) > 0);
console.log('\nLessons\n');
const l = defaultLesson('note-circle');
check('note circle links the PMT notes module', l?.url === 'https://www.justinguitar.com/modules/notes-sharps-flats-octaves', JSON.stringify(l));
check('interval ear defaults to the Ear Training Grade 1 module', defaultLesson('interval-ear')?.url === 'https://www.justinguitar.com/modules/ear-training-grade-1');
check('each interval has its lesson', ['P5', 'P4', 'P8'].map((i) => earLessonFor(i).url.slice(-6)).join() === 'et-101,et-102,et-103');
check('a finished grade is sent to the real test', earLessonFor('real-test').url.endsWith('grade-1-ear-training-test-et-105'));
check('other drills have none', defaultLesson('note-finder') === undefined);
console.log(bad ? `\n${bad} FAILED\n` : '\nall passed\n');
process.exit(bad ? 1 : 0);
