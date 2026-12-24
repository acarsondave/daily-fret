// What a saved clip is called.
//
// The name is all a player has to go on once the file is in a downloads folder,
// and a label can hold anything they typed. A character the system refuses does
// not fail loudly: the browser renames the file and the ending can go with it.

import { copyName } from '../src/media/saveCopy.ts';

let failures = 0;
const check = (l, ok, d) => { if (!ok) failures++; console.log(`  ${ok ? 'ok  ' : 'FAIL'}  ${l}${!ok && d ? ' · ' + d : ''}`); };

const clip = (over = {}) => ({
  id: 'c1', sessionId: 's1', kind: 'session', date: '2026-08-14', taskId: 't1', routineId: 'r1',
  label: 'Spider walk', startedAt: new Date(2026, 7, 14, 18, 5).getTime(), durationMs: 60000,
  bytes: 1000, mimeType: 'video/webm;codecs=vp9,opus', quality: 'standard', width: 1280, height: 720,
  hasAudio: true, starred: false, endedBy: 'complete', location: { backend: 'opfs', key: 'k' },
  ...over,
});
const is = (l, over, want) => { const got = copyName(clip(over)); check(l, got === want, got); };

console.log('\nthe name on a saved clip\n');
is('day, time and what was played', {}, 'Daily Fret 2026-08-14 18.05 Spider walk.webm');
is('an iPhone clip ends in mp4', { mimeType: 'video/mp4;codecs=avc1,mp4a' }, 'Daily Fret 2026-08-14 18.05 Spider walk.mp4');
is('characters a file system refuses are dropped', { label: 'G/C: "slow"?\n*take* 2.' }, 'Daily Fret 2026-08-14 18.05 G C slow take 2.webm');
is('a label of nothing usable still has a name', { label: '///' }, 'Daily Fret 2026-08-14 18.05.webm');
is('a drill named after its task is said once', { label: 'Spider walk · Spider walk' }, 'Daily Fret 2026-08-14 18.05 Spider walk.webm');
is('and a different one keeps both', { label: 'Chords · Em to G' }, 'Daily Fret 2026-08-14 18.05 Chords Em to G.webm');
is('accents survive', { label: 'Für Elise' }, 'Daily Fret 2026-08-14 18.05 Für Elise.webm');
{
  const got = copyName(clip({ label: '🎸'.repeat(200) }));
  check('a long label is cut without splitting a character', got.endsWith('🎸.webm') && !/\ufffd/.test(got) && Array.from(got).length < 100, got);
}
{
  const a = copyName(clip());
  const b = copyName(clip({ startedAt: new Date(2026, 7, 14, 19, 5).getTime() }));
  check('two takes of one drill on one day are told apart', a !== b, a);
}

process.exit(failures ? 1 : 0);
