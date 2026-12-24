import { RetryIcon, SkipIcon } from '../icons';

/**
 * The hand-off at the end of a coached drill. The countdown keeps the accent, because moving on by
 * itself is what normally happens. Again and Skip sit beside it, so a spoiled run can be retaken
 * without leaving the session.
 */
/**
 * How long the hand-off holds when the run was not filed. It is longer than the usual five seconds
 * because there is a choice to make with both hands on the guitar. It still expires, so an
 * unanswered question never ends the session.
 */
export const WITHHELD_ADVANCE_SECONDS = 12;

interface Props {
  /** What the session is moving toward, e.g. "Rest" or "Finishing". */
  nextLabel: string;
  /** Seconds until it moves there on its own. */
  advanceLeft: number;
  /** Run this segment again. Absent outside a coached session. */
  onAgain?: () => void;
  /** Move on, recording nothing for this segment. Absent outside a coached session. */
  onSkip?: () => void;
}

export function CoachAdvance({ nextLabel, advanceLeft, onAgain, onSkip }: Props) {
  return (
    <div className="coach-handoff">
      {onAgain && (
        <button
          className="coach-handoff-act"
          onClick={onAgain}
          aria-label="Run this drill again and keep the better result"
        >
          <RetryIcon size={17} />
          Again
        </button>
      )}
      <div className="coach-advance">
        <span className="coach-advance-label">{nextLabel} in</span>
        <span className="coach-advance-count">{advanceLeft}</span>
      </div>
      {onSkip && (
        <button
          className="coach-handoff-act"
          onClick={onSkip}
          aria-label="Move on without recording this drill"
        >
          <SkipIcon size={17} />
          Skip
        </button>
      )}
    </div>
  );
}
