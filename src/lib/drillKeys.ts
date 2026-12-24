// What a stored drill result is a result *of*.
//
// Every number in a day's `drillResults` needs a key, and for two of the four
// drills that key used to be the id of the task the drill was launched from. A
// task id names a row in a list. Rename the row, rebuild the routine, or
// generate a new one, and every number underneath it stops belonging to
// anything: Progress cannot find it, the tempo prescription reads an empty
// history and starts the player over, and months of practice quietly leave the
// app. Chord changes never had the problem, because `pair:A|D` names the thing
// that was played rather than the place it was played from.
//
// So every key states what was played:
//
//   pair:A|D        two chords, changed between (src/lib/pairs.ts)
//   chord:F         one shape, placed from nothing
//   pool:A|C|D|E|G  one Chord Perfect block, scored across the pool it drilled
//   ring:A>E>D      one turn of an anchor rotation, looping in one direction
//   sweep:D>A>E     an anchor rotation swept back and forth along the same path
//   find:open-naturals   one run of the note finder, at the rung it was run on
//   timing:80       one strum-timing block, at the tempo it was measured at
//   pattern:D-DU-UD-~80  one dealt strumming pattern, at the tempo it was held at
//
// Everything above the last two counts something, and a count needs the window
// it was counted over, so a run that knows its own length says so on the end:
//
//   pair:A|D@30     twenty seconds short of the usual minute
//   pool:A|C|D|E|G@100  a Chord Perfect block that really ran a hundred seconds
//
// See lib/drillWindow.ts for why it lives on the key and not beside the value.
// A key with no window is a run from before that existed; it is read as a minute
// and nothing about it is rewritten.
//
// A key with no prefix is a result written before this existed, under a task id.
// Those are never rewritten. They are read through `resolveDrillLogs`, which
// leaves the stored day exactly as it was recorded.

import type { DailyLog, DrillRun, Routine, Task } from '../types';
import { DRILL_UNIT } from './drills';
import { PAIR_PREFIX, parsePairKey } from './pairs';
import { ASSUMED_WINDOW_SEC, WINDOW_SEP, baseKey, keyWindow, perMinute } from './drillWindow';
import { patternName } from '../data/strumPatterns';
import { SIX_EIGHT_MARK, SIXTEENTH_MARK } from './strumPattern';
import { RETIRED_SONGS, SONGS } from '../data/songs';
import { songPatternName } from './songStrum';
import { getRung } from './noteFinder';
import { DEFAULT_THEORY_FAMILIES, THEORY_FAMILIES, THEORY_FAMILY_IDS } from './theoryQuestions';
import { INTERVALS, playedEar } from './intervalEar';

export const CHORD_PREFIX = 'chord:';
export const POOL_PREFIX = 'pool:';
export const RING_PREFIX = 'ring:';
export const SWEEP_PREFIX = 'sweep:';
export const TIMING_PREFIX = 'timing:';
export const PATTERN_PREFIX = 'pattern:';
export const FIND_PREFIX = 'find:';
/**
 * The note-circle quiz, named by the families of question it asked: `circle:next+tone`.
 * Its number is the share answered right first time, so it is not a count.
 */
export const CIRCLE_PREFIX = 'circle:';
/**
 * The interval ear drill, named by mode and intervals: `ear:name:P5+P4+P8`. Also
 * a share answered right, and kept apart by mode because hearing an interval and
 * producing one are different skills with different histories.
 */
export const EAR_PREFIX = 'ear:';
/**
 * Alternate picking on one string, at a tempo: `pick:70`. A share of picks that
 * landed in time, like `timing:`, and kept apart from it because one pick on a
 * single string and one strum across six are different motions with different
 * histories, even when the number means the same thing.
 */
export const PICK_PREFIX = 'pick:';

/**
 * What separates a pattern from the tempo it was held at.
 *
 * Not `@`, which this drill was written with and which was right when it was
 * written: `@` has since been given to the window a count was counted over
 * (lib/drillWindow.ts), and one character cannot mean two things on the same
 * key. Left as it was, `pattern:D-DU-UD-@80` would have read as a pattern
 * measured over eighty seconds, and the score, which is a share and not a count,
 * would have been divided by it.
 *
 * `~` instead, for the reason `@` was chosen: a key is split on its first colon
 * everywhere it is read, and a pattern string is only D, U and -, so the two
 * halves can never be confused for one another. See `countedDrillKey` for the
 * second half of the fix, which is that a pattern score is never divided at all.
 */
const PATTERN_TEMPO_SEP = '~';

const POOL_SEP = '|';
const RING_SEP = '>';

/**
 * Tempos are bucketed to the nearest ten for the key.
 *
 * Holding 84 and holding 86 is the same practice, and keying them apart would
 * scatter a month of runs across a dozen series none of which has a trend in it.
 * Ten is coarse enough to keep a series together through the small adjustments a
 * player makes on the slider and fine enough that 80 and 100 stay the different
 * exercises they are.
 */
const TEMPO_BUCKET = 10;

/** Chord Perfect's pool when a task never said which shapes to drill. */
export const DEFAULT_TRAINER_POOL = ['A', 'D', 'E', 'G', 'C'];
/** The classic anchor ring, for a rotation with no ring of its own. */
export const DEFAULT_ROTATION_RING = ['D', 'A', 'E'];

/** One shape, placed and released. */
export function chordKey(chord: string): string {
  return `${CHORD_PREFIX}${chord}`;
}

export function parseChordKey(key: string): string | null {
  if (!key.startsWith(CHORD_PREFIX)) return null;
  return baseKey(key).slice(CHORD_PREFIX.length) || null;
}

/**
 * A Chord Perfect block, named by the shapes it drilled.
 *
 * Sorted and de-duplicated, because the pool is a set: the order the blocks
 * happened to run in is not a property of the practice, and two sessions over
 * the same five shapes are the same drill either way. Pool membership *is* a
 * property of it, though, and deliberately part of the key: the score is every
 * placement in the block, so a six-shape session and a five-shape session are
 * not comparable numbers and must not share a series.
 */
export function poolKey(chords: readonly string[]): string {
  return `${POOL_PREFIX}${[...new Set(chords)].sort().join(POOL_SEP)}`;
}

export function parsePoolKey(key: string): string[] | null {
  if (!key.startsWith(POOL_PREFIX)) return null;
  const chords = baseKey(key).slice(POOL_PREFIX.length).split(POOL_SEP).filter(Boolean);
  return chords.length ? chords : null;
}

/**
 * The lexicographically smallest rotation of a cycle.
 *
 * A rotation is a loop, so D→A→E and A→E→D are the same practice started at a
 * different point and have to land on the same key. Reversing it is not: E→A→D
 * is a different set of moves for the hand, and it keeps its own key.
 */
function canonicalRing(chords: readonly string[]): string[] {
  let best = [...chords];
  let bestJoined = best.join(RING_SEP);
  for (let i = 1; i < chords.length; i += 1) {
    const rotated = [...chords.slice(i), ...chords.slice(0, i)];
    const joined = rotated.join(RING_SEP);
    if (joined < bestJoined) {
      best = rotated;
      bestJoined = joined;
    }
  }
  return best;
}

export function ringKey(chords: readonly string[]): string {
  return `${RING_PREFIX}${canonicalRing(chords).join(RING_SEP)}`;
}

export function parseRingKey(key: string): string[] | null {
  if (!key.startsWith(RING_PREFIX)) return null;
  const chords = baseKey(key).slice(RING_PREFIX.length).split(RING_SEP).filter(Boolean);
  return chords.length ? chords : null;
}

/**
 * An anchor rotation swept back and forth: D → A → E → A → D → A → E, and on.
 *
 * Its own key rather than a ring's, because it is a different set of moves for
 * the hand. A loop of D, A, E only ever asks for D→A, A→E and E→D; sweeping the
 * same three asks for D→A, A→E, E→A and A→D, so both directions of every
 * neighbouring pair get drilled and the long jump from the end back to the start
 * never happens at all. Counting the two against one best would report a change
 * in the exercise as a change in the player.
 *
 * A path and its reverse are the same sweep, because sweeping visits both
 * directions anyway, so the key takes whichever reads smaller.
 */
function canonicalSweep(chords: readonly string[]): string[] {
  const forward = [...chords];
  const back = [...chords].reverse();
  return back.join(RING_SEP) < forward.join(RING_SEP) ? back : forward;
}

export function sweepKey(chords: readonly string[]): string {
  return `${SWEEP_PREFIX}${canonicalSweep(chords).join(RING_SEP)}`;
}

export function parseSweepKey(key: string): string[] | null {
  if (!key.startsWith(SWEEP_PREFIX)) return null;
  const chords = baseKey(key).slice(SWEEP_PREFIX.length).split(RING_SEP).filter(Boolean);
  return chords.length ? chords : null;
}

/** One strum-timing block, named by the tempo it was held at. */
export function timingKey(bpm: number): string {
  return `${TIMING_PREFIX}${Math.round(bpm / TEMPO_BUCKET) * TEMPO_BUCKET}`;
}

export function pickKey(bpm: number): string {
  return `${PICK_PREFIX}${Math.round(bpm / TEMPO_BUCKET) * TEMPO_BUCKET}`;
}

export function parsePickKey(key: string): number | null {
  if (!key.startsWith(PICK_PREFIX)) return null;
  const bpm = Number(baseKey(key).slice(PICK_PREFIX.length));
  return Number.isFinite(bpm) && bpm > 0 ? bpm : null;
}

export function parseTimingKey(key: string): number | null {
  if (!key.startsWith(TIMING_PREFIX)) return null;
  const bpm = Number(baseKey(key).slice(TIMING_PREFIX.length));
  return Number.isFinite(bpm) && bpm > 0 ? bpm : null;
}

/**
 * One dealt strumming pattern, named by the pattern and the tempo it was held at.
 *
 * The tempo is part of the key for the same reason it is part of a timing key:
 * the score is the share of the pattern's own strums that landed inside 50 ms,
 * and 50 ms is a fifth of an eighth-note slot at 60 BPM and a third of one at
 * 100. Holding Old Faithful at those two tempos is not one series, and a chart
 * that averaged them would report a tempo change as a change in the player.
 *
 * Bucketed to the same ten as a timing key, and by the same argument.
 */
export function patternKey(pattern: string, bpm: number): string {
  const bucket = Math.round(bpm / TEMPO_BUCKET) * TEMPO_BUCKET;
  return `${PATTERN_PREFIX}${pattern}${PATTERN_TEMPO_SEP}${bucket}`;
}

export function parsePatternKey(key: string): { pattern: string; bpm: number } | null {
  if (!key.startsWith(PATTERN_PREFIX)) return null;
  const body = key.slice(PATTERN_PREFIX.length);
  const at = body.lastIndexOf(PATTERN_TEMPO_SEP);
  if (at <= 0) return null;
  const pattern = body.slice(0, at);
  const bpm = Number(body.slice(at + 1));
  // D, U, the percussive slap X, and the slots the arm passes through, behind an
  // optional grid mark. A key whose pattern this refuses is read as a task id
  // from before drill keys existed, so an alphabet narrower than the matcher's
  // would quietly retire every run of a pattern that used the wider one: that is
  // not hypothetical, it is what happened to the slap before it was allowed here.
  //
  // The mark is part of the key on purpose. `16.D--UX--U-U-UDUDU` and
  // `D--UX--U-U-UDUDU` are the same sixteen characters counted two different ways
  // at two different tempos, which makes them two exercises, and a key that
  // dropped the mark would average one player's two different practices into a
  // single series. Absence of the mark is eighths, so every key ever written
  // still parses to exactly the pattern it always did.
  const marks = [SIXTEENTH_MARK, SIX_EIGHT_MARK].map((m) => m.replace('.', '\\.')).join('|');
  if (!new RegExp(`^(${marks})?[DUX-]+$`).test(pattern)) return null;
  return Number.isFinite(bpm) && bpm > 0 ? { pattern, bpm } : null;
}

/**
 * One run of the note finder, named by the rung it was run on.
 *
 * The rung is the whole of what makes two runs comparable. Finding naturals on
 * the two lowest strings in first position and finding accidentals anywhere
 * below the twelfth fret are not the same exercise, and a count that mixed them
 * would report the ladder moving as the player moving. Rung ids are stable for
 * exactly this reason (src/lib/noteFinder.ts).
 */
export function findKey(rungId: string): string {
  return `${FIND_PREFIX}${rungId}`;
}

export function parseFindKey(key: string): string | null {
  if (!key.startsWith(FIND_PREFIX)) return null;
  return baseKey(key).slice(FIND_PREFIX.length) || null;
}

const FAMILY_ORDER = THEORY_FAMILIES.map((f) => f.id as string);

/** The families a note-circle task asks, in the course's order, defaults filled in. */
export function circleFamilies(families: readonly string[] | undefined): string[] {
  const chosen = (families ?? []).filter((f) => THEORY_FAMILY_IDS.has(f));
  const use = chosen.length ? chosen : [...DEFAULT_THEORY_FAMILIES];
  return FAMILY_ORDER.filter((f) => use.includes(f));
}

export function circleKey(families: readonly string[] | undefined): string {
  return `${CIRCLE_PREFIX}${circleFamilies(families).join('+')}`;
}

export function parseCircleKey(key: string): string[] | null {
  if (!key.startsWith(CIRCLE_PREFIX)) return null;
  const list = baseKey(key).slice(CIRCLE_PREFIX.length).split('+').filter((f) => THEORY_FAMILY_IDS.has(f));
  return list.length ? list : null;
}

export function earKey(
  mode: 'name' | 'sing',
  intervals: readonly string[] | undefined,
  directions?: readonly string[] | undefined,
): string {
  // The played configuration, not the configured one (see playedEar). Deliberately NOT read from the engine flag:
  // the same task would otherwise file its history under two keys depending on which detector ran, and flipping the
  // flag back and forth would split it. It uses the in-house rule (no sung octave), which is also the rule every key
  // written before the engine existed was built with, so existing history stays attached.
  const played = playedEar(mode, intervals, directions, false);
  return `${EAR_PREFIX}${played.mode}:${[...new Set(played.intervals)].join('+')}:${played.directions.join('+')}`;
}

export function parseEarKey(
  key: string,
): { mode: 'name' | 'sing'; intervals: string[]; directions: string[] } | null {
  if (!key.startsWith(EAR_PREFIX)) return null;
  const [mode, list, dirs] = baseKey(key).slice(EAR_PREFIX.length).split(':');
  if ((mode !== 'name' && mode !== 'sing') || !list) return null;
  const intervals = list.split('+').filter(Boolean);
  const directions = (dirs ?? 'up').split('+').filter(Boolean);
  return intervals.length ? { mode, intervals, directions } : null;
}

/** The shapes a Chord Perfect block will drill, config first. */
export function trainerPool(chords: readonly string[] | undefined): string[] {
  return chords?.length ? [...new Set(chords)] : [...DEFAULT_TRAINER_POOL];
}

/** The ring a rotation will cycle. Two chords is the least that can rotate. */
export function rotationRing(chords: readonly string[] | undefined): string[] {
  return chords && chords.length >= 2 ? [...chords] : [...DEFAULT_ROTATION_RING];
}

export type DrillKeyKind =
  | 'pair' | 'chord' | 'pool' | 'ring' | 'sweep' | 'timing' | 'pick' | 'pattern' | 'find' | 'circle' | 'ear' | 'retired';

export interface DrillKeyDescription {
  kind: DrillKeyKind;
  /** What a person would call it. */
  label: string;
  /** What the number counts. Empty where the app no longer knows. */
  unit: string;
}

// A number whose key names a task the app can no longer find. Saying so is
// better than dropping the row: the practice happened, and a history that
// quietly loses days when a routine is edited is not a history. The wording
// matches src/lib/history.ts, which has said this about the same situation
// since before the keys were fixed.
const RETIRED: DrillKeyDescription = {
  kind: 'retired',
  label: 'A drill since removed',
  unit: '',
};

/**
 * A stored key as something a person would recognise.
 *
 * The labels name the shapes and nothing else. Spelling the drill out
 * ("Chord Perfect · A C D E G") truncated to "Chord Perfe..." in a Progress row
 * on a phone, which is the drill's name at the cost of the only part that says
 * what was played. Which drill it was is already carried by the separator and by
 * the unit sitting beside the number: shapes placed across a pool, changes
 * around a ring, changes a minute between a pair.
 */
export function describeDrillKey(key: string): DrillKeyDescription {
  const pair = parsePairKey(key);
  if (pair) {
    return {
      kind: 'pair',
      label: `${pair.from} ↔ ${pair.to}`,
      unit: DRILL_UNIT['one-minute-changes'],
    };
  }
  const chord = parseChordKey(key);
  if (chord) {
    return { kind: 'chord', label: `${chord} shape`, unit: DRILL_UNIT['chord-trainer'] };
  }
  const pool = parsePoolKey(key);
  if (pool) {
    return { kind: 'pool', label: pool.join(' '), unit: DRILL_UNIT['chord-trainer'] };
  }
  const ring = parseRingKey(key);
  if (ring) {
    return { kind: 'ring', label: ring.join(' → '), unit: DRILL_UNIT['chord-rotation'] };
  }
  const sweep = parseSweepKey(key);
  if (sweep) {
    // Drawn with the arrow pointing both ways, so a sweep never has to be
    // explained beside a loop; the two labels say which is which on sight.
    return { kind: 'sweep', label: sweep.join(' ↔ '), unit: DRILL_UNIT['chord-rotation'] };
  }
  const bpm = parseTimingKey(key);
  if (bpm) {
    return { kind: 'timing', label: `${bpm} BPM`, unit: DRILL_UNIT['strum-timing'] };
  }
  const picked = parsePickKey(key);
  if (picked) {
    return { kind: 'pick', label: `Picking \u00b7 ${picked} BPM`, unit: DRILL_UNIT['alternate-picking'] };
  }
  const dealt = parsePatternKey(key);
  if (dealt) {
    // The pattern's own name where it has one, and the string itself where it
    // does not, because a player who wrote `D-DUDU--` recognises that and would
    // not recognise anything the app made up for it. The tempo rides along for
    // the reason the key carries it: two tempos are two exercises.
    //
    // The ladder first, then the songs. A phrase that came off a song has no
    // rung to be named by (src/data/strumPatterns.ts says why), and without the
    // second lookup every run of Get Lucky's strum would appear in Progress as
    // the raw string, which is the pattern and is not its name.
    const named = patternName(dealt.pattern, []) ?? songPatternName(dealt.pattern, [...SONGS, ...RETIRED_SONGS]);
    return {
      kind: 'pattern',
      label: `${named ?? dealt.pattern} \u00b7 ${dealt.bpm} BPM`,
      unit: DRILL_UNIT['strum-pattern'],
    };
  }
  const rungId = parseFindKey(key);
  if (rungId) {
    // The rung's own label where the ladder still carries it, and the id itself
    // where it does not. A rung retired from the ladder still has months of runs
    // filed under it, and printing the raw id is a truer answer than inventing a
    // name for something the app no longer defines.
    return {
      kind: 'find',
      label: getRung(rungId)?.label ?? rungId,
      unit: DRILL_UNIT['note-finder'],
    };
  }
  const circle = parseCircleKey(key);
  if (circle) {
    const isDefault = circle.join('+') === circleFamilies(undefined).join('+');
    return {
      kind: 'circle',
      label: isDefault
        ? 'Note circle'
        : circle.map((f) => THEORY_FAMILIES.find((x) => x.id === f)?.label ?? f).join(', '),
      unit: DRILL_UNIT['note-circle'],
    };
  }
  const ear = parseEarKey(key);
  if (ear) {
    return {
      kind: 'ear',
      label: `${ear.mode === 'name' ? 'Hear' : 'Sing'} \u00b7 ${ear.intervals.map((i) => INTERVALS[i]?.short ?? i).join(' ')}${
        ear.directions.join('+') === 'up' ? '' : ` \u00b7 ${ear.directions.join('/')}`
      }`,
      unit: DRILL_UNIT['interval-ear'],
    };
  }
  return RETIRED;
}

/** Whether a key names a drill at all, or a task id from before these existed. */
export const isDrillKey = (key: string): boolean =>
  // A key that says it carries a window has to carry a readable one. Without
  // this, "pair:A|D@later" would be treated as a real pair and quietly collect
  // A to D's runs under a window nothing can divide by.
  (!key.includes(WINDOW_SEP) || keyWindow(key) !== null) &&
  (key.startsWith(PAIR_PREFIX) ||
    key.startsWith(CHORD_PREFIX) ||
    key.startsWith(POOL_PREFIX) ||
    key.startsWith(RING_PREFIX) ||
    key.startsWith(SWEEP_PREFIX) ||
    key.startsWith(TIMING_PREFIX) ||
    key.startsWith(PICK_PREFIX) ||
    key.startsWith(PATTERN_PREFIX) ||
    key.startsWith(FIND_PREFIX) ||
    key.startsWith(CIRCLE_PREFIX) ||
    key.startsWith(EAR_PREFIX));

/**
 * Whether the number under this key is a count of things done, rather than
 * something already independent of how long the block ran.
 *
 * Only a count needs the window recorded on it, and only a count may be divided
 * by one. Strum timing stores the share of strums that landed in time, and the
 * pattern drill stores the share of a pattern's own slots that were struck in
 * time: both are the same figure over ninety seconds as over sixty, and turning
 * either into a rate would make a grade out of nonsense. A key the app no longer
 * recognises is left alone for the same reason it is still shown at all: it
 * happened, and the app no longer knows in what unit.
 */
export const countedDrillKey = (key: string): boolean =>
  isDrillKey(key) &&
  !key.startsWith(TIMING_PREFIX) &&
  !key.startsWith(PICK_PREFIX) &&
  !key.startsWith(PATTERN_PREFIX) &&
  !key.startsWith(CIRCLE_PREFIX) &&
  !key.startsWith(EAR_PREFIX);

/**
 * One stored number, as the per-minute rate it stands for.
 *
 * The one place a count becomes comparable with another count. Everything that
 * ranks, charts or judges a drill result reads it through here, so a block
 * length can never again change what a bar or a personal best means. Values that
 * are not counts come back untouched.
 */
export function ratePerMinute(key: string, value: number): number {
  if (!countedDrillKey(key)) return value;
  return perMinute(value, keyWindow(key) ?? ASSUMED_WINDOW_SEC);
}

/**
 * The key a task's *score* is written under, or null when it has no single one.
 *
 * Only the two drills that used to key by task id have one: a changes task fans
 * out into a key per pair, and a song or a timed block is never measured.
 *
 * Deliberately refuses a drill with no chords of its own. A pool has to be
 * guessed for one of those, and a guessed key would file real numbers against a
 * set of shapes that may never have been played. Every door that creates one of
 * these tasks writes its chords, so this is a legacy shape rather than a case.
 */
export function sessionKeyForTask(task: Task): string | null {
  const drill = task.drill;
  if (!drill?.chords?.length) return null;
  if (drill.kind === 'chord-trainer') return poolKey(drill.chords);
  // Deliberately the ring key and not the sweep key, even though a rotation run
  // today writes a sweep key. This function's only caller repairs results that
  // were filed under a task id before drill keys existed, and every one of those
  // was played on the old looping rotation. Naming them as sweeps would move
  // months of one exercise's numbers onto another exercise's chart, which is the
  // exact failure the key system exists to prevent.
  if (drill.kind === 'chord-rotation') return ringKey(drill.chords);
  return null;
}

/**
 * What each task id used to mean, captured while the tasks are still here.
 *
 * This is the whole migration. The routines as they stand are the only thing
 * that can still connect a task id to the drill whose numbers were filed under
 * it, and that connection is gone the moment the task is renamed away, rebuilt
 * or regenerated. So it is snapshotted the first time this build sees the
 * routines, and after that it is append-only: an entry is never overwritten,
 * because a task whose chords were edited afterwards was not the task the old
 * numbers were played on.
 *
 * Returns `existing` unchanged when there is nothing new, so a caller can tell
 * a real capture from a no-op by identity and skip the write.
 */
export function captureDrillKeyAliases(
  routines: readonly Routine[],
  existing: Record<string, string> | undefined,
): Record<string, string> | undefined {
  let next: Record<string, string> | undefined;
  for (const routine of routines) {
    for (const task of routine.tasks) {
      if (existing?.[task.id] !== undefined || next?.[task.id] !== undefined) continue;
      const key = sessionKeyForTask(task);
      if (!key) continue;
      next ??= { ...existing };
      next[task.id] = key;
    }
  }
  return next ?? existing;
}

/**
 * Two alias maps folded into one, losing nothing.
 *
 * Devices capture independently, so the cloud copy and the local one can each
 * hold entries the other has never seen. An alias is a statement about a task
 * that has already been practised, so the older claim is the one to keep and a
 * union is the only merge that cannot drop a task id.
 */
export function mergeDrillKeyAliases(
  local: Record<string, string> | undefined,
  remote: Record<string, string> | undefined,
): Record<string, string> | undefined {
  if (!remote) return local;
  if (!local) return remote;
  let merged: Record<string, string> | undefined;
  for (const [taskId, key] of Object.entries(remote)) {
    if (local[taskId] !== undefined) continue;
    merged ??= { ...local };
    merged[taskId] = key;
  }
  return merged ?? local;
}

// One resolved copy per (logs, aliases) pair. The resolution is a read adapter
// over the whole history, so recomputing it per render would fold months of
// logs on every keystroke elsewhere; caching on the two input references also
// keeps the result referentially stable, which is what the memoised hooks
// downstream are counting on.
const resolvedCache = new WeakMap<
  Record<string, DailyLog>,
  { aliases: Record<string, string>; logs: Record<string, DailyLog> }
>();

function resolveLog(log: DailyLog, aliases: Record<string, string>): DailyLog {
  const results = log.drillResults;
  const runs = log.drillRuns;
  const touches =
    (results !== undefined && Object.keys(results).some((k) => aliases[k] !== undefined)) ||
    (runs !== undefined && Object.keys(runs).some((k) => aliases[k] !== undefined));
  if (!touches) return log;

  const next: DailyLog = { ...log };
  if (results) {
    const moved: Record<string, number> = {};
    for (const [key, value] of Object.entries(results)) {
      const to = aliases[key] ?? key;
      const have = moved[to];
      // A day can hold both an old task-keyed number and a new one, on the day
      // the keys changed under someone mid-practice. The day's best is what
      // this field has always meant, so that is what survives the move.
      moved[to] = have === undefined ? value : Math.max(have, value);
    }
    next.drillResults = moved;
  }
  if (runs) {
    const moved: Record<string, DrillRun[]> = {};
    for (const [key, list] of Object.entries(runs)) {
      const to = aliases[key] ?? key;
      const have = moved[to];
      moved[to] = have === undefined ? list : [...have, ...list];
    }
    next.drillRuns = moved;
  }
  return next;
}

/**
 * The practice logs as today's key vocabulary reads them.
 *
 * Nothing is written. The stored day is byte-identical to the day it was
 * recorded, which is what lets the author's other device keep opening it on an
 * older build while this one is rolling out, and what makes the whole migration
 * reversible: if an alias were ever wrong, the numbers it moved are still
 * sitting under the key they were written with.
 */
export function resolveDrillLogs(
  dailyLogs: Record<string, DailyLog>,
  aliases: Record<string, string> | undefined,
): Record<string, DailyLog> {
  if (!aliases || Object.keys(aliases).length === 0) return dailyLogs;
  const cached = resolvedCache.get(dailyLogs);
  if (cached && cached.aliases === aliases) return cached.logs;

  let changed = false;
  const out: Record<string, DailyLog> = {};
  for (const [date, log] of Object.entries(dailyLogs)) {
    const resolved = resolveLog(log, aliases);
    if (resolved !== log) changed = true;
    out[date] = resolved;
  }
  const logs = changed ? out : dailyLogs;
  resolvedCache.set(dailyLogs, { aliases, logs });
  return logs;
}
