import { RecordIcon } from '../icons';
import { recoveryFor, type RecordingError } from '../../media/failure';
import './recording.css';

/**
 * Tells the player they are being filmed, unmissably but calmly: a hairline frame round the viewport
 * breathes slowly in peripheral vision, and a small pill in the top bar shows elapsed time.
 * Neither moves quickly, so it does not distract from playing.
 */

interface Props {
  rolling: boolean;
  elapsedMs: number;
  failure: RecordingError | null;
  onDismissFailure: () => void;
}

function clock(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

export function RecordingIndicator({ rolling, elapsedMs, failure, onDismissFailure }: Props) {
  if (!rolling && !failure) return null;

  return (
    <>
      {rolling && (
        <>
          <span className="capture-frame" aria-hidden="true" />
          <span className="capture-pill">
            <RecordIcon size={14} className="capture-pill-mark" />
            {/* The word is what makes the mark unambiguous; the clock is what
                makes it useful. On a phone the word goes and the clock stays,
                because a red dot beside a running timer has never meant
                anything else. */}
            <span className="capture-pill-word">Recording</span>
            <span className="capture-pill-clock">{clock(elapsedMs)}</span>
          </span>
        </>
      )}

      {/* Announced once when it starts, not once a second. The clock above is
          deliberately outside this. */}
      <span className="sr-only" role="status">
        {rolling ? 'The camera is recording this drill.' : ''}
      </span>

      {failure && (
        <div className="capture-notice" role="alert">
          <div className="capture-notice-text">
            <p className="capture-notice-head">{failure.message}</p>
            {/* The drill is the product. Saying so here is not reassurance, it
                is the fact that stops someone abandoning a session over a
                camera. */}
            <p className="capture-notice-help">
              {recoveryFor(failure.kind)} Your practice is still being counted.
            </p>
          </div>
          <button type="button" className="capture-notice-dismiss" onClick={onDismissFailure}>
            Got it
          </button>
        </div>
      )}
    </>
  );
}
