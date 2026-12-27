// What the ear drill says while it runs: one short line, and at most one under it.

import { INTERVALS, noteName, shapeWords } from '../../../ear/notes';
import type { FindState, LearnState } from '../../../ear/stages';

export interface Words { say: string; sub?: string; tone?: 'right' | 'wrong' | 'nudge' }

const frets = (n: number) => `${Math.abs(n)} fret${Math.abs(n) === 1 ? '' : 's'} too ${n > 0 ? 'high' : 'low'}`;

export function learnWords(s: LearnState): Words {
  const { question: q, hint, verdict: v } = s, it = INTERVALS[q.interval].short;
  const root = `${noteName(q.rootMidi)}: string ${q.root.string}, fret ${q.root.fret}`;
  switch (s.phase) {
    case 'song': return { say: 'Sing along', sub: s.song.name };
    case 'first': return { say: 'Listen', sub: root };
    case 'sing-root':
      if (s.quiet) return { say: 'Sing this note', sub: root };
      if (hint === 'sing-first') return { say: 'Sing it first', sub: 'Then play it', tone: 'nudge' };
      if (hint === 'higher' || hint === 'lower') return { say: hint === 'higher' ? 'Go higher' : 'Go lower', sub: root, tone: 'nudge' };
      return { say: 'Sing this note', sub: 'Humming is fine, in any octave' };
    case 'sing-next':
      if (hint === 'sing-first') return { say: `Sing the ${it} first`, sub: 'Then play it', tone: 'nudge' };
      if (hint === 'same-note') return { say: 'Go up from there', sub: `Think of ${s.song.name}`, tone: 'nudge' };
      return { say: `Now sing the ${it}`, sub: s.song.name };
    case 'play-root':
      if (s.fretsOff !== null) return { say: frets(s.fretsOff), sub: root, tone: 'nudge' };
      return { say: s.quiet ? 'Check it on the guitar' : 'Now play the first note', sub: root };
    case 'play-next':
      if (s.fretsOff !== null) return { say: frets(s.fretsOff), sub: shapeWords(q.interval, q.root), tone: 'nudge' };
      return { say: `Now play the ${it}`, sub: s.shape ? shapeWords(q.interval, q.root) : undefined };
    case 'verdict':
      if (v!.right) return { say: 'That\u2019s it', sub: v!.guitar === false ? 'You sang it right. The fret took a second go.' : undefined, tone: 'right' };
      if (v!.off === null) return { say: 'Listen again', sub: s.song.name, tone: 'wrong' };
      return { say: v!.off < 0 ? 'You sang too low' : 'You sang too high', sub: v!.sang ? `That was a ${INTERVALS[v!.sang].short}. Listen again.` : 'Listen again', tone: 'wrong' };
  }
}

export function findWords(s: FindState): Words {
  if (s.there) return { say: 'That\u2019s it', tone: 'right' };
  if (s.hint === 'sing-first') return { say: 'Use your voice', sub: 'The guitar comes later', tone: 'nudge' };
  if (s.phase === 'hum') return { say: 'Hum any note', sub: 'Hold it for a second' };
  if (s.playing) return { say: 'Listen' };
  if (s.hint === 'higher') return { say: 'Go higher', tone: 'nudge' };
  if (s.hint === 'lower') return { say: 'Go lower', tone: 'nudge' };
  return { say: 'Sing that note', sub: 'Any octave counts' };
}
