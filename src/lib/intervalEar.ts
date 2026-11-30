// The interval ear drill (JustinGuitar Ear Training, Grade 1: the perfect 5th,
// the perfect 4th and the perfect octave).
//
// Intervals are data. Grade 2 and 3 intervals are one row each in INTERVALS and
// become available to any task that names them in `DrillConfig.intervals`.

import { hzToMidiFloat, midiToHz } from '../audio/tuning';

export interface IntervalDef {
  id: string;
  label: string;
  semitones: number;
  /** The shortest button label that still says which it is. */
  short: string;
}

export const INTERVALS: Readonly<Record<string, IntervalDef>> = {
  P5: { id: 'P5', label: 'Perfect 5th', semitones: 7, short: 'P5' },
  P4: { id: 'P4', label: 'Perfect 4th', semitones: 5, short: 'P4' },
  P8: { id: 'P8', label: 'Perfect octave', semitones: 12, short: 'P8' },
};

/** Grade 1, in the order the course teaches them. */
export const GRADE_1_INTERVALS: readonly string[] = ['P5', 'P4', 'P8'];

export type Direction = 'up' | 'down' | 'harmonic';
export const DIRECTIONS: readonly Direction[] = ['up', 'down', 'harmonic'];
export type EarMode = 'name' | 'sing';

/** A register to put the lower note in. Guitar range, low E upwards. */
export type RootRegion = 'low' | 'mid' | 'high';
export const REGIONS: readonly RootRegion[] = ['low', 'mid', 'high'];
/** Inclusive MIDI range of the *lower* note of the pair, per region. */
const REGION_RANGE: Record<RootRegion, [number, number]> = {
  low: [43, 50], // G2-D3
  mid: [50, 57], // D3-A3
  high: [55, 62], // G3-D4
};

export interface IntervalQuestion {
  id: string;
  interval: string;
  direction: Direction;
  region: RootRegion;
  /** The first note played. */
  rootMidi: number;
  /** The second note, which is what is named or sung back. */
  targetMidi: number;
}

export const earItemId = (interval: string, direction: Direction, region: RootRegion): string =>
  `ear:${interval}:${direction}:${region}`;

/** The pool of item ids a configuration asks from. Unknown ids are ignored. */
export function earPool(
  intervals: readonly string[] | undefined,
  directions: readonly string[] | undefined,
): string[] {
  const ivs = (intervals?.length ? intervals : GRADE_1_INTERVALS).filter((i) => i in INTERVALS);
  const dirs = (directions?.length ? directions : ['up']).filter((d): d is Direction =>
    (DIRECTIONS as readonly string[]).includes(d),
  );
  return ivs.flatMap((i) => dirs.flatMap((d) => REGIONS.map((r) => earItemId(i, d, r))));
}

/**
 * The notes behind an item. `pick` chooses the lower note inside the region, so
 * the same item is heard from different starting notes across sessions.
 */
export function earQuestion(id: string, pick: () => number = Math.random): IntervalQuestion {
  const [prefix, interval, direction, region] = id.split(':');
  const def = INTERVALS[interval];
  if (prefix !== 'ear' || !def || !(DIRECTIONS as readonly string[]).includes(direction) || !(region in REGION_RANGE)) {
    throw new Error(`unknown interval item: ${id}`);
  }
  const [lo, hi] = REGION_RANGE[region as RootRegion];
  const lower = lo + Math.floor(pick() * (hi - lo + 1));
  const upper = lower + def.semitones;
  // Ascending starts on the lower note, descending on the upper one, harmonic
  // sounds both together and is named from the lower.
  const rootMidi = direction === 'down' ? upper : lower;
  const targetMidi = direction === 'down' ? lower : upper;
  return {
    id, interval, direction: direction as Direction, region: region as RootRegion, rootMidi, targetMidi,
  };
}

/** Frequencies of the two notes, for the synth and for the tests. */
export const questionHz = (q: IntervalQuestion): [number, number] => [midiToHz(q.rootMidi), midiToHz(q.targetMidi)];

/** The buttons for a configuration: one per interval, in course order. */
export function intervalChoices(intervals: readonly string[] | undefined): IntervalDef[] {
  return (intervals?.length ? intervals : GRADE_1_INTERVALS)
    .filter((i) => i in INTERVALS)
    .map((i) => INTERVALS[i]);
}

/** The tolerance a sung or played-back note is held to. */
export const SING_CENTS = 50;

/**
 * Whether a detected pitch is the target note, sung or played.
 *
 * A voice rarely lands in the octave of a guitar note, so the octave is ignored:
 * the pitch is folded onto the target's own octave before it is measured. The
 * deviation is in cents, signed from the nearest octave of the target.
 */
export function checkSung(hz: number, targetMidi: number, cents = SING_CENTS): { ok: boolean; deviation: number } {
  if (!(hz > 0)) return { ok: false, deviation: Infinity };
  const semis = hzToMidiFloat(hz) - targetMidi;
  const folded = semis - 12 * Math.round(semis / 12);
  const deviation = folded * 100;
  return { ok: Math.abs(deviation) <= cents, deviation };
}

/** Milliseconds a fluent answer takes, by mode. */
export const EAR_SLOW_MS = { name: 6000, sing: 9000 } as const;
