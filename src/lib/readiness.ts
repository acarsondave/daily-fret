// Whether the player could do it again tomorrow. One run at the bar is a good day; three in a row
// is a skill, and a run under it resets the count. Runs are counted, never days, so a rest day
// costs nothing.

import { PATTERN_CLEAN_SCORE } from './strumPattern';

/**
 * One completed run of a drill, in that drill's own unit. When a day holds only its best value,
 * two runs in one day count as one, which makes this slightly generous.
 */
export interface DrillRun {
  /** The day the run was recorded, YYYY-MM-DD. */
  date: string;
  value: number;
}

/**
 * - `none`     nothing recorded.
 * - `working`  the latest run came in under the bar.
 * - `hit`      the latest run cleared the bar, but not enough of them yet.
 * - `held`     cleared on the last {@link HELD_RUNS} runs, and still fresh.
 * - `lapsed`   was held, and has not been run since it went cold.
 */
export type ReadinessState = 'none' | 'working' | 'hit' | 'held' | 'lapsed';

export interface Readiness {
  state: ReadinessState;
  /** Runs at or above the bar, counting back from the latest. */
  streak: number;
  bar: number;
  /** A word for a dense row. Null where the row should stay silent. */
  label: string | null;
  /** One sentence naming the evidence. Empty only when there is none. */
  evidence: string;
}

/** Consecutive clearing runs that turn a good day into a standing fact. */
export const HELD_RUNS = 3;

/**
 * How long a held result stands without another run. It must equal `RUST_DAYS` in lib/tempo.ts, or
 * the click would ease off while the mark still says the skill is current. The readiness test
 * checks that; it isn't imported because tempo.ts pulls in the audio output code.
 */
export const STALE_DAYS = 14;

/**
 * Justin's own gate, stated in the practice routine lesson of every beginner
 * module: "you can get around 30 chord changes in one minute". The app did not
 * invent this one and should not present it as its own.
 */
export const CHANGES_BAR = 30;

/**
 * A chord counts as under the hand once a pair using it moves at this rate.
 * This one *is* the app's own, inferred rather than taught: no lesson states a
 * per-chord number, so it must not be presented as the course's.
 */
export const CHORD_BAR = 20;

/** Anchor rotation is a harder motion than a single pair, so the bar is lower. */
export const ROTATION_BAR = 25;

/**
 * The bar for a rhythm block. Both rhythm drills store a percentage, and this is {@link
 * PATTERN_CLEAN_SCORE}, the level a pattern run needs before it counts, so the two can't drift
 * apart.
 */
export const RHYTHM_BAR = PATTERN_CLEAN_SCORE;

/**
 * Notes found a minute that count as knowing the neck at a rung: one every six seconds, wrong
 * turns included. This is the app's own figure, not the course's, so don't present it as taught.
 * It is above the six a run needs to clear a rung (src/lib/noteFinder.ts).
 */
export const FIND_BAR = 10;

const SPELLED = ['no', 'one', 'two', 'three'] as const;

/**
 * Small counts read as words; anything past the rule's window reads as a digit.
 * Capitalised because every call site so far opens a sentence with it, and
 * "38 on your last run. two more at 30 or better make it held" is the sort of
 * thing that reads as a machine talking.
 */
function spell(n: number): string {
  const word = SPELLED[n] ?? String(n);
  return word.charAt(0).toUpperCase() + word.slice(1);
}

/**
 * Whether the bar was ever cleared {@link HELD_RUNS} runs in a row. Unlike `readiness().state ===
 * 'held'` it never becomes false again. Use it only to decide what the course offers next, so one
 * bad run doesn't lock a skill again. Anything that reports competence must use the current state.
 */
export function everHeld(runs: readonly DrillRun[], bar: number): boolean {
  let consecutive = 0;
  for (const run of runs) {
    if (!Number.isFinite(run.value) || run.value <= 0) continue;
    consecutive = run.value >= bar ? consecutive + 1 : 0;
    if (consecutive >= HELD_RUNS) return true;
  }
  return false;
}

function daysBetween(from: string, to: string): number {
  const a = Date.parse(`${from}T00:00:00Z`);
  const b = Date.parse(`${to}T00:00:00Z`);
  if (Number.isNaN(a) || Number.isNaN(b)) return 0;
  return Math.round((b - a) / 86_400_000);
}

/**
 * One measured value, as the player would write it.
 *
 * Rounding is never allowed to carry a value across the bar it failed to
 * clear. A drill that came in at 29.6 against a bar of 30 printed as "30 on
 * your last run. Held is three runs running at 30 or better", which is the
 * sentence disagreeing with itself in the space of nine words. Where the round
 * number would lie, the decimal stays.
 */
function figure(value: number, bar: number): string {
  const rounded = Math.round(value);
  if (value < bar && rounded >= bar) return value.toFixed(1);
  return String(rounded);
}

/** "34", "34 and 36", "34, 31 and 36". */
function listOf(values: readonly number[], bar: number): string {
  const parts = values.map((v) => figure(v, bar));
  if (parts.length <= 1) return parts[0] ?? '';
  return `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`;
}

const nothing = (bar: number): Readiness => ({
  state: 'none',
  streak: 0,
  bar,
  label: null,
  evidence: '',
});

/**
 * Where one drill stands against its bar.
 *
 * `runs` must be in chronological order, which is the same precondition
 * `recentTrend` and `planTempo` already take on their own series, and which
 * every producer in the app satisfies by sorting on the way out.
 */
export function readiness(runs: readonly DrillRun[], bar: number, today: string): Readiness {
  // A stored zero is the signature of a run the microphone never heard, not of
  // a player who made no changes at all, and lib/tempo.ts already refuses to
  // treat one as a data point for the same reason. Counting it as a failed run
  // would let a blocked mic wipe out a real streak.
  const countedAt: number[] = [];
  runs.forEach((run, i) => {
    if (Number.isFinite(run.value) && run.value > 0) countedAt.push(i);
  });
  if (countedAt.length === 0) return nothing(bar);
  const counted = countedAt.map((i) => runs[i]);

  const latest = counted[counted.length - 1];
  const idle = daysBetween(latest.date, today);

  let streak = 0;
  for (let i = counted.length - 1; i >= 0 && counted[i].value >= bar; i -= 1) streak += 1;

  /**
   * "your last three runs", or "your last three counted runs" when a run the microphone never
   * heard was skipped.
   */
  const describedRuns = (shown: number): string => {
    const first = countedAt[counted.length - shown];
    const skipped = runs.length - first > shown;
    return `${skipped ? 'counted ' : ''}${shown === 1 ? 'run' : 'runs'}`;
  };

  if (streak >= HELD_RUNS) {
    if (idle > STALE_DAYS) {
      return {
        state: 'lapsed',
        streak,
        bar,
        label: 'Lapsed',
        evidence: `Held, then not run for ${idle} days. One run at ${bar} or better brings it back.`,
      };
    }
    const window = listOf(counted.slice(-HELD_RUNS).map((r) => r.value), bar);
    return {
      state: 'held',
      streak,
      bar,
      label: 'Held',
      evidence:
        streak > HELD_RUNS
          ? `${streak} runs in a row at ${bar} or better. The last three were ${window}.`
          : `${window} on your last three ${describedRuns(HELD_RUNS)}, all at ${bar} or better.`,
    };
  }

  if (streak > 0) {
    const seen = listOf(counted.slice(-streak).map((r) => r.value), bar);
    const left = HELD_RUNS - streak;
    return {
      state: 'hit',
      streak,
      bar,
      label: `${streak} of ${HELD_RUNS}`,
      evidence:
        `${seen} on your last ${streak === 1 ? '' : `${spell(streak).toLowerCase()} `}` +
        `${describedRuns(streak)}. ` +
        `${spell(left)} more at ${bar} or better ${left === 1 ? 'makes' : 'make'} it held.`,
    };
  }

  return {
    state: 'working',
    streak: 0,
    bar,
    label: null,
    evidence:
      `${figure(latest.value, bar)} on your last ${describedRuns(1)}. ` +
      `Held is three runs running at ${bar} or better.`,
  };
}
