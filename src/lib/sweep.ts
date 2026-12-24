// Moving back and forth along a path of chords: D, A, E, A, D. Every neighbouring pair is drilled
// both ways, with no jump from the last chord to the first. Kept on its own so the turn can be
// tested without a microphone.

export interface SweepStep {
  /** The index to cue next. */
  next: number;
  /** The direction to carry into the step after that. */
  dir: number;
}

/**
 * One step along a path of `length` chords, turning round at either end.
 *
 * A path of fewer than two chords cannot move, and says so by staying put rather
 * than wrapping. `rotationRing` already refuses to build one, and this must not
 * quietly become a loop if that ever changes.
 */
export function sweepStep(from: number, dir: number, length: number): SweepStep {
  if (length < 2) return { next: 0, dir: 1 };
  const ahead = from + dir;
  if (ahead >= length) return { next: from - 1, dir: -1 };
  if (ahead < 0) return { next: from + 1, dir: 1 };
  return { next: ahead, dir };
}
