import type { DrillKind } from '../types';

// What each drill's stored number means, in one place. These labels appear on
// the task row, in Progress and in the coached summary, and they were drifting:
// the row printed "cpm" for a rotation's change count and "nailed" for a score
// Chord Perfect reports as "placed".
export const DRILL_UNIT: Record<DrillKind, string> = {
  'one-minute-changes': 'cpm',
  'chord-rotation': 'changes',
  'chord-trainer': 'placed',
  'strum-timing': '% in time',
  'strum-pattern': '% in time',
  'note-finder': 'finds',
  'note-circle': '% right',
  'interval-ear': '% right',
  'alternate-picking': '% in time',
  song: '',
};

export const DRILL_LABEL: Record<DrillKind, string> = {
  'one-minute-changes': '1-minute changes',
  'chord-rotation': 'Anchor changes',
  'chord-trainer': 'Chord Perfect',
  'strum-timing': 'Strum timing',
  'strum-pattern': 'Strum patterns',
  'note-finder': 'Note finder',
  'note-circle': 'Note circle quiz',
  'interval-ear': 'Interval ear training',
  'alternate-picking': 'Alternate picking',
  song: 'Song play-along',
};

/**
 * Shortest sensible Chord Perfect block, per shape.
 *
 * Below this a chord gets a couple of placements and nothing sticks, which is
 * the whole point of the drill.
 */
export const MIN_CHORD_SECONDS = 20;

/** Seconds each shape in a Chord Perfect pool is drilled for. */
export function trainerChordSeconds(durationSec: number, poolSize: number): number {
  return Math.max(MIN_CHORD_SECONDS, Math.round(durationSec / Math.max(1, poolSize)));
}

/**
 * How long a Chord Perfect block really runs: each shape gets at least MIN_CHORD_SECONDS, so a 90 s
 * task over five shapes runs 100 s. lib/tempo.ts divides the score by this length; using the
 * configured 90 would read the block 11% fast and set the click too high.
 */
export function trainerBlockSeconds(durationSec: number, poolSize: number): number {
  const size = Math.max(1, poolSize);
  return trainerChordSeconds(durationSec, size) * size;
}
