// The interval ear drill (JustinGuitar Ear Training, Grade 1: the perfect 5th,
// the perfect 4th and the perfect octave).
//
// Intervals are data. Grade 2 and 3 intervals are one row each in INTERVALS and
// become available to any task that names them in `DrillConfig.intervals`.

import { hzToMidiFloat, midiToHz } from '../audio/tuning';
import { checkSungInterval } from '../vendor/ear-engine/checks';
import { earEngineOn } from './earEngine';

export interface IntervalDef {
  id: string;
  label: string;
  semitones: number;
  /** The shortest button label that still says which it is. */
  short: string;
  /**
   * False where the in-house sing-back cannot test it: that check sees the note
   * name only, so a perfect octave (same name as the root) would pass by
   * repeating the first note. With the ear-engine path on, octave and direction
   * are checked and this flag is ignored (see `octaveAware`).
   */
  singable?: boolean;
}

export const INTERVALS: Readonly<Record<string, IntervalDef>> = {
  P5: { id: 'P5', label: 'Perfect 5th', semitones: 7, short: 'P5' },
  P4: { id: 'P4', label: 'Perfect 4th', semitones: 5, short: 'P4' },
  P8: { id: 'P8', label: 'Perfect octave', semitones: 12, short: 'P8', singable: false },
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

/**
 * The comfortable range for sing-back, inclusive MIDI: BOTH notes of the pair stay inside it (the singer matches the
 * second note, and the first has to be one they can find their place from). A2-E4 is a middle-of-the-road male voice;
 * a higher voice sings an octave up and is accepted by the 5th/4th "any octave" rule, so it is the sensible default.
 * Pass another range to earPool/earQuestion to move it.
 */
export interface SingRange { lo: number; hi: number }
export const DEFAULT_SING_RANGE: Readonly<SingRange> = { lo: 45, hi: 64 }; // A2-E4

/**
 * Sing-back items carry a `:sing` suffix, so the recall schedule of a sung item is its own: a pair the singer's range
 * rules out, or one that is simply hard to sing, must not push the same pair back in hear-and-name practice.
 * Name-mode ids are unchanged, so existing history stays where it is.
 */
export const earItemId = (interval: string, direction: Direction, region: RootRegion, mode: EarMode = 'name'): string =>
  `ear:${interval}:${direction}:${region}${mode === 'sing' ? ':sing' : ''}`;

/** The lowest and highest lower-note the item can use in the mode, or null if there is none (the item is skipped). */
function lowerRange(interval: string, region: RootRegion, mode: EarMode, range: SingRange): [number, number] | null {
  let [lo, hi] = REGION_RANGE[region];
  if (mode === 'sing') {
    lo = Math.max(lo, range.lo);
    hi = Math.min(hi, range.hi - INTERVALS[interval].semitones);
  }
  return lo <= hi ? [lo, hi] : null;
}

/** The pool of item ids a configuration asks from. Unknown ids are ignored; sing items the range rules out are left out. */
export function earPool(
  intervals: readonly string[] | undefined,
  directions: readonly string[] | undefined,
  mode: EarMode = 'name',
  range: SingRange = DEFAULT_SING_RANGE,
): string[] {
  const ivs = (intervals?.length ? intervals : GRADE_1_INTERVALS).filter((i) => i in INTERVALS);
  const dirs = (directions?.length ? directions : ['up']).filter((d): d is Direction =>
    (DIRECTIONS as readonly string[]).includes(d),
  );
  return ivs.flatMap((i) =>
    dirs.flatMap((d) => REGIONS.filter((r) => lowerRange(i, r, mode, range)).map((r) => earItemId(i, d, r, mode))),
  );
}

/**
 * The notes behind an item. `pick` chooses the lower note inside the region, so
 * the same item is heard from different starting notes across sessions.
 */
export function earQuestion(id: string, pick: () => number = Math.random, range: SingRange = DEFAULT_SING_RANGE): IntervalQuestion {
  const [prefix, interval, direction, region, suffix] = id.split(':');
  const def = INTERVALS[interval];
  if (
    prefix !== 'ear' || !def || !(DIRECTIONS as readonly string[]).includes(direction) || !(region in REGION_RANGE) ||
    (suffix !== undefined && suffix !== 'sing')
  ) {
    throw new Error(`unknown interval item: ${id}`);
  }
  const bounds = lowerRange(interval, region as RootRegion, suffix === 'sing' ? 'sing' : 'name', range);
  if (!bounds) throw new Error(`interval item outside the singing range: ${id}`);
  const [lo, hi] = bounds;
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
 * the pitch is folded onto the target's own octave before it is measured. This
 * checks the note NAME only, not the octave and not the direction (a note a 5th
 * below sounds as a 4th above), which is why the octave interval is not sung.
 * The deviation is in cents, signed from the nearest octave of the target.
 */
export function checkSung(hz: number, targetMidi: number, cents = SING_CENTS): { ok: boolean; deviation: number } {
  if (!(hz > 0)) return { ok: false, deviation: Infinity };
  const semis = hzToMidiFloat(hz) - targetMidi;
  const folded = semis - 12 * Math.round(semis / 12);
  const deviation = folded * 100;
  return { ok: Math.abs(deviation) <= cents, deviation };
}

/**
 * The ear-engine check: the sung note against the question, with direction and octave.
 *
 * The singer is judged on the note the interval asks for, on the right side of the root ("up" means above it).
 * A voice often cannot or will not sing in the guitar's octave, so for the 5th and 4th any octave of the right
 * note is accepted provided the direction is right; for the octave the answer IS the octave, so there it must be
 * the exact note. The tolerance is SING_CENTS (50 c), the same as the in-house check.
 */
export function checkSungQuestion(
  hz: number,
  q: Pick<IntervalQuestion, 'interval' | 'rootMidi' | 'targetMidi'>,
  cents = SING_CENTS,
): { ok: boolean; deviation: number; reason: string | null } {
  if (!(hz > 0)) return { ok: false, deviation: Infinity, reason: 'no-pitch' };
  const exact = INTERVALS[q.interval]?.semitones === 12;
  const r = checkSungInterval(
    { rootMidi: q.rootMidi, semitones: q.targetMidi - q.rootMidi, sungMidiFloat: hzToMidiFloat(hz) },
    { toleranceCents: cents, octave: exact ? 'exact' : 'direction' },
  );
  return { ok: r.verdict === 'match', deviation: r.centsOff ?? Infinity, reason: r.reason };
}

/** Milliseconds a fluent answer takes, by mode. */
export const EAR_SLOW_MS = { name: 6000, sing: 9000 } as const;

/** The intervals sing-back can actually test, in the order given. */
export function singIntervals(intervals: readonly string[] | undefined, octaveAware: boolean = earEngineOn()): string[] {
  return intervalChoices(intervals).filter((d) => octaveAware || d.singable !== false).map((d) => d.id);
}

export interface PlayedEar {
  mode: EarMode;
  intervals: string[];
  directions: Direction[];
}

/**
 * What a configuration really plays, which is not always what it says: sing-back
 * drops the octave (name only) and the harmonic direction (there is no second
 * note to sing after), and a sing task left with no interval falls back to
 * hear-and-name. The one definition, so the run files its score under the same
 * key the task row reads it from.
 */
export function playedEar(
  mode: EarMode,
  intervals: readonly string[] | undefined,
  directions: readonly string[] | undefined,
  octaveAware: boolean = earEngineOn(),
): PlayedEar {
  const all = intervalChoices(intervals).map((d) => d.id);
  const wanted = (directions ?? []).filter((d): d is Direction => (DIRECTIONS as readonly string[]).includes(d));
  const dirs = DIRECTIONS.filter((d) => wanted.includes(d));
  if (mode === 'sing') {
    const sing = singIntervals(intervals, octaveAware);
    const melodic = dirs.filter((d) => d !== 'harmonic');
    if (sing.length) return { mode: 'sing', intervals: sing, directions: melodic.length ? melodic : ['up'] };
  }
  return { mode: 'name', intervals: all, directions: dirs.length ? dirs : ['up'] };
}
