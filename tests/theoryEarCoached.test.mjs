// The new drills are segments like any other, with their configuration intact.
import { buildSegments, restSecondsAfter } from '../src/lib/coached.ts';
import { defaultLesson } from '../src/lib/lessons.ts';
let bad = 0;
const check = (l, ok, d) => { if (!ok) bad++; console.log(`  ${ok ? 'ok  ' : 'FAIL'}  ${l}${d ? ' - ' + d : ''}`); };
const routine = {
  id: 'r', name: 'R', description: '', isDefault: true,
  tasks: [
    { id: 'a', title: 'Note circle', duration: '1', drill: { kind: 'note-circle', durationSec: 45, families: ['tone'] } },
    { id: 'b', title: 'Interval ear', duration: '1', drill: { kind: 'interval-ear', durationSec: 30, mode: 'sing', intervals: ['P4'], directions: ['up', 'down'] } },
  ],
};
const segs = buildSegments(routine);
console.log('\nCoached segments\n');
check('one segment per task', segs.length === 2, segs.map((s) => s.kind).join());
check('circle keeps families and length', segs[0].kind === 'circle' && segs[0].seconds === 45 && segs[0].families?.[0] === 'tone');
check('ear keeps mode, intervals, directions', segs[1].kind === 'ear' && segs[1].mode === 'sing' && segs[1].intervals?.[0] === 'P4' && segs[1].directions?.length === 2);
check('a rest follows', restSecondsAfter(segs[0], segs[1]) > 0);
console.log('\nLessons\n');
const l = defaultLesson('note-circle');
check('note circle has a lesson link', !!l && l.url.startsWith('https://www.justinguitar.com/guitar-lessons/'), JSON.stringify(l));
check('interval ear has a lesson link', !!defaultLesson('interval-ear'));
check('other drills have none', defaultLesson('note-finder') === undefined);
console.log(bad ? `\n${bad} FAILED\n` : '\nall passed\n');
process.exit(bad ? 1 : 0);
