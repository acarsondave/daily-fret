import { NeckMap, type NeckMark } from '../NeckMap';
import type { Question } from '../../../ear/notes';

const NONE = {};
export function EarNeck({ from, to, marks }: { from: number; to: number; marks: readonly NeckMark[] }) {
  const words = marks.map((m) => `string ${m.stringPosition}, fret ${m.fret}`).join('; ');
  return <NeckMap map={NONE} words={`Marked: ${words}`} from={from} to={to} marks={marks} className="ear-neck" />;
}

/** The first note, and the second once it may be seen. Never an open string: the shapes move, open strings don't. */
export function QuestionNeck({ question, next }: { question: Question; next: 'hidden' | 'shown' | 'found' }) {
  const { root, next: to } = question;
  const from = Math.max(1, Math.min(root.fret, to.fret) - 1);
  return (
    <EarNeck
      from={from}
      to={from + 5}
      marks={[
        { stringPosition: root.string, fret: root.fret, kind: 'show', name: true },
        ...(next === 'hidden' ? [] : [{ stringPosition: to.string, fret: to.fret, kind: next === 'found' ? 'show' as const : 'found' as const, name: true }]),
      ]}
    />
  );
}
