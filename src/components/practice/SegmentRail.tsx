import clsx from 'clsx';
import './segmentRail.css';

/**
 * Session progress drawn as a neck, readable at arm's length without a number: a wire filled as far
 * as the session has gone, one inlay per segment (played solid, current lit, rest faint).
 * It stays on screen through every phase.
 */

interface Props {
  total: number;
  /** Zero-based position of the segment on screen. */
  index: number;
  /** True once the last segment is behind the player, so the rail reads as run through. */
  complete?: boolean;
  className?: string;
}

export function SegmentRail({ total, index, complete = false, className }: Props) {
  if (total <= 1) return null;
  const at = complete ? total : Math.min(index, total - 1);
  // The lit inlay sits at the head of the travelled length, so the fill runs to
  // the dot rather than through it. A finished session fills the whole neck.
  const travelled = complete ? 1 : total > 1 ? at / (total - 1) : 1;

  return (
    <div
      className={clsx('segment-rail', complete && 'is-complete', className)}
      role="img"
      aria-label={
        complete
          ? `All ${total} drills done.`
          : `Drill ${Math.min(index + 1, total)} of ${total}.`
      }
    >
      <span className="segment-rail-wire" aria-hidden="true" />
      <span
        className="segment-rail-run"
        aria-hidden="true"
        style={{ transform: `scaleX(${travelled.toFixed(4)})` }}
      />
      {Array.from({ length: total }, (_, i) => (
        <span
          key={i}
          aria-hidden="true"
          className={clsx(
            'segment-rail-inlay',
            i < at && 'is-played',
            !complete && i === at && 'is-now',
          )}
          style={{ left: `${((i / (total - 1)) * 100).toFixed(4)}%` }}
        />
      ))}
    </div>
  );
}
