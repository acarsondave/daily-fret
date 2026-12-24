/**
 * Puts a run's number and the previous best on one results ring: the best is a mark on the
 * circumference and the arc reaches past it or stops short, to scale. Counts with no natural maximum
 * and percentages both go through this, so all result screens read the same way.
 */

/**
 * Where the mark sits when the drill has no ceiling of its own.
 *
 * Fixed rather than derived, so the target is in the same place on every run of
 * every counting drill and the player learns one shape. It leaves a quarter of
 * the ring beyond the mark, which is the room a new best has to grow into: a
 * run that beats the mark by a quarter fills the ring, and anything past that
 * is already an exceptional day.
 */
export const BEST_AT = 0.8;

export interface RingScale {
  /** How much of the circumference the run itself covers, 0..1. */
  progress: number;
  /** Where the previous best sits, or null when this is the first run. */
  benchmark: number | null;
}

const clamp01 = (n: number): number => Math.max(0, Math.min(1, n));

/**
 * @param value  what this run has counted or scored so far
 * @param best   the best before this run started, 0 when there is none
 * @param ceiling the top of the drill's own scale, for a drill that has one
 */
export function ringScale(value: number, best: number, ceiling?: number): RingScale {
  if (ceiling !== undefined && ceiling > 0) {
    return {
      progress: clamp01(value / ceiling),
      benchmark: best > 0 ? clamp01(best / ceiling) : null,
    };
  }
  // No previous best and no ceiling: nothing to be a fraction of. The run lands
  // on the mark's own place, which is where the mark then appears, so a first
  // run is drawn as the benchmark being set rather than as a score out of
  // nothing.
  if (best <= 0) return { progress: value > 0 ? BEST_AT : 0, benchmark: null };
  return { progress: clamp01(value / (best / BEST_AT)), benchmark: BEST_AT };
}

/**
 * The same scale for a run still in progress. `ringScale` treats a first run's landing point as the
 * mark, which live would pin the arc there from the first count and it would never move. So with no
 * best or ceiling this returns null and the drill draws the count with no ring.
 */
export function liveRingScale(
  value: number,
  best: number,
  ceiling?: number,
): RingScale | null {
  // A ceiling is a real scale on its own, so a first run against one is fine to
  // draw: the arc is the score out of the top, and only the mark is missing.
  if (ceiling !== undefined && ceiling > 0) return ringScale(value, best, ceiling);
  if (best <= 0) return null;
  return ringScale(value, best);
}
