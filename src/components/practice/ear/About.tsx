// What a root and a fifth are, in three pictures. Shown before the first step, and again whenever he asks.

import { useState } from 'react';
import { playEarNotes } from '../../../audio/earNotes';
import { midiAt, noteName, questionAt } from '../../../ear/notes';
import type { NeckMark } from '../NeckMap';
import { PlayIcon } from '../../icons';
import { EarNeck } from './EarNeck';

const C = questionAt('P5', { string: 5, fret: 3 }), D = questionAt('P5', { string: 5, fret: 5 });
const marks = (q: typeof C, both = true): NeckMark[] => [
  { stringPosition: q.root.string, fret: q.root.fret, kind: 'show', name: true },
  ...(both ? [{ stringPosition: q.next.string, fret: q.next.fret, kind: 'found' as const, name: true }] : []),
];
const COUNT = ['C', 'D', 'E', 'F', 'G'];

export function About({ onDone, doneLabel }: { onDone: () => void; doneLabel: string }) {
  const [page, setPage] = useState(0);
  const pair = (q: typeof C, at = 0) => [{ midi: q.rootMidi, at, sec: 1 }, { midi: q.nextMidi, at: at + 0.9, sec: 1.2 }];
  const hear = () => playEarNotes(page === 0 ? [{ midi: midiAt(C.root), at: 0, sec: 1.4 }] : page === 1 ? pair(C) : [...pair(C), ...pair(D, 2.6)]);
  return (
    <div className="te-stage ear-stage" data-testid="ear-about" data-page={page}>
      <div className="ear-picture" key={page}>
        {page === 1 ? (
          <ol className="ear-count" aria-label="C is 1, D is 2, E is 3, F is 4, G is 5">
            {COUNT.map((name, i) => (
              <li key={name} className={i === 0 ? 'is-root' : i === 4 ? 'is-next' : undefined}>
                <span>{name}</span><small>{i + 1}</small>
              </li>
            ))}
          </ol>
        ) : (
          <EarNeck from={2} to={8} marks={page === 0 ? marks(C, false) : [...marks(C), ...marks(D)]} />
        )}
      </div>
      <h2 className="ear-say">{['The root is where you start', 'Count names, not frets', 'One shape that moves'][page]}</h2>
      <p className="ear-sub">
        {[
          `Here it is ${noteName(C.rootMidi)}: string 5, fret 3. Any note can be one.`,
          'The root is 1. From C, the 5th is G. It has nothing to do with fret 5.',
          'C to G, D to A: next string, 2 frets up. The same distance every time.',
        ][page]}
      </p>
      <div className="ear-foot">
        <button type="button" className="te-aux" onClick={hear}><PlayIcon size={16} /> Hear it</button>
        <button type="button" className="practice-btn primary" onClick={() => (page < 2 ? setPage(page + 1) : onDone())}>
          {page < 2 ? 'Next' : doneLabel}
        </button>
      </div>
    </div>
  );
}
