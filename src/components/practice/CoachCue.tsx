import type { CSSProperties, ReactNode } from 'react';
import clsx from 'clsx';
import { ChordDiagram } from './ChordDiagram';
import { StrumRow } from './StrumRow';
import { SweepIcon, SwapIcon } from '../icons';
import type { CoachSegment } from '../../lib/coached';

/**
 * What is coming, shown as chord shapes instead of names, so the hand can be ready when the drill
 * starts. A strum pattern is drawn as arrows. A block with neither shows nothing.
 */

interface Props {
  segment: CoachSegment;
  size?: number;
  className?: string;
  /**
   * Shown only when there is nothing to draw. The announce screen used to carry
   * a caption naming the chords under the shapes it had just drawn and
   * labelled, which is the same statement twice; the words are the fallback for
   * a segment that cannot be pictured, never a caption on one that can.
   */
  fallback?: ReactNode;
}

export function SegmentCue({ segment, size = 84, className, fallback = null }: Props) {
  const shapes =
    segment.kind === 'changes'
      ? [segment.from, segment.to]
      : segment.kind === 'trainer' || segment.kind === 'rotation'
        ? segment.chords
        : [];

  if (shapes.length > 0) {
    // The separator says which exercise this is before a word of it is read:
    // a changes drill swaps between two shapes, a rotation sweeps along a path.
    const Separator = segment.kind === 'rotation' ? SweepIcon : SwapIcon;
    return (
      <div className={clsx('coach-cue', className)}>
        {shapes.map((chord, i) => (
          <span key={`${chord}-${i}`} className="coach-cue-shape">
            {i > 0 && <Separator size={16} className="coach-cue-sep" />}
            <span className="coach-cue-stack">
              <ChordDiagram chord={chord} size={size} showFingers={false} />
              <span className="coach-cue-name">{chord}</span>
            </span>
          </span>
        ))}
      </div>
    );
  }

  if (segment.kind === 'timed' && segment.pattern) {
    return (
      <div className={clsx('coach-cue', className)}>
        <StrumRow strum={segment.pattern} size={22} />
      </div>
    );
  }

  return <>{fallback}</>;
}

/**
 * The moment before a drill starts. With the coach voice on, the length of the announcement isn't
 * known, so a light travels across three beats without promising a time. The silent 3, 2, 1 lands
 * on the same three beats.
 */
export function CountIn({ at }: { at: number }) {
  // `at` is the silent fallback's countdown: 3, 2, 1, and 0 while the coach is
  // still talking. Filled beats are the ones already counted.
  const counting = at > 0;
  const filled = counting ? 3 - at + 1 : 0;
  return (
    <div
      className={counting ? 'count-in is-counting' : 'count-in'}
      role="status"
      aria-label={counting ? `Starting in ${at}` : 'Starting'}
    >
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className={clsx('count-in-beat', i < filled && 'is-lit')}
          style={{ '--beat': i } as CSSProperties}
        />
      ))}
    </div>
  );
}
