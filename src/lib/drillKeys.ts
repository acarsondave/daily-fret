// Keys for a day's `drillResults`. Each says what was played, not which task launched it, so
// results survive a renamed or rebuilt routine:
//   pair:A|D             two chords, changed between (src/lib/pairs.ts)
//   chord:F              one shape, placed from nothing
//   pool:A|C|D|E|G       one Chord Perfect block, scored across its pool
//   ring:A>E>D           an anchor rotation looping one way
//   sweep:D>A>E          an anchor rotation swept back and forth
//   find:open-naturals   one note finder run, at its rung
//   timing:80            one strum-timing block, at its tempo
//   pattern:D-DU-UD-~80  one strum pattern, at its tempo
// A count also carries the seconds it was counted over, as in pair:A|D@30 (see
// lib/drillWindow.ts). Without them it is read as a minute. A key with no prefix is an old result
// under a task id. Those are never rewritten; `resolveDrillLogs` reads them.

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
import { INTERVALS as PATH_INTERVALS, TUNES, type IntervalId } from '../ear/notes';
import { INTERVALS } from './intervalEar';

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
/** The ear training path that replaced the quiz above: one number per part of it. */
export const EAR_PATH_PREFIX = 'earpath:';
/**
 * Alternate picking on one string, at a tempo: `pick:70`. A share of picks that
 * landed in time, like `timing:`, and kept apart from it because one pick on a
 * single string and one strum across six are different motions with different
 * histories, even when the number means the same thing.
 */
export const PICK_PREFIX = 'pick:';

/**
 * Separates a pattern from its tempo. Not `@`, which marks the window a count was taken over:
 * `pattern:D-DU-UD-@80` would read as 80 seconds. A pattern is only D, U, X and -, so `~` can't be
 * confused with it.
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
 * A Chord Perfect block, named by its shapes, sorted and without duplicates because order doesn't
 * matter. The pool is part of the key: a score over five shapes can't be compared with one over
 * six.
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
 * An anchor rotation swept back and forth. It has its own key because a loop of D, A, E drills
 * three moves in one direction, while a sweep drills both directions of each neighbouring pair. A
 * path and its reverse are the same sweep, so the key uses whichever sorts first.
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
 * One strum pattern at the tempo it was played. The tempo is in the key because the score is the
 * share of strums within 50 ms, and 50 ms is a fifth of an eighth-note slot at 60 BPM but a third
 * at 100. Tempos are grouped in tens, as in a timing key.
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
  // D, U, the slap X and the slots the arm passes through, after an optional grid mark. Keep this
  // alphabet as wide as the matcher's: a pattern refused here is read as an old task id and its
  // runs disappear. The grid mark stays in the key, because the same letters in eighths and
  // sixteenths are different exercises. No mark means eighths.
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

/** One part of the ear training path: `learn:P5`, `tell:P4`, `test` or `tune:mary`. */
export const earPathKey = (part: string): string => `${EAR_PATH_PREFIX}${part}`;
export function describeEarPart(part: string): string | null {
  const [kind, on] = part.split(':');
  const short = PATH_INTERVALS[on as IntervalId]?.short;
  if (kind === 'learn' && short) return `Sing the ${short}`;
  if (kind === 'tell' && on === 'P4') return '5th or 4th';
  if (kind === 'tell' && on === 'P8') return '5th, 4th or octave';
  if (kind === 'test') return 'Ear practice test';
  if (kind === 'tune') return TUNES.find((t) => t.id === on)?.name ?? null;
  return null;
}
/** The numbers a task row shows: how the intervals went. A found tune is always 100%, so it would hide them. */
export const earPathKeys = (): string[] => ['learn:P5', 'learn:P4', 'learn:P8', 'tell:P4', 'tell:P8', 'test'].map(earPathKey);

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
 * A stored key as something a person would recognise. It names only the shapes, because the
 * drill's name would push them out of a Progress row on a phone. The separator and the unit show
 * which drill it was.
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
  if (key.startsWith(EAR_PATH_PREFIX)) {
    const label = describeEarPart(baseKey(key).slice(EAR_PATH_PREFIX.length));
    return label ? { kind: 'ear', label, unit: DRILL_UNIT['interval-ear'] } : RETIRED;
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
    key.startsWith(EAR_PATH_PREFIX) ||
    key.startsWith(SWEEP_PREFIX) ||
    key.startsWith(TIMING_PREFIX) ||
    key.startsWith(PICK_PREFIX) ||
    key.startsWith(PATTERN_PREFIX) ||
    key.startsWith(FIND_PREFIX) ||
    key.startsWith(CIRCLE_PREFIX) ||
    key.startsWith(EAR_PREFIX));

/**
 * Whether the number under this key is a count, which needs a window and can be turned into a
 * rate. Strum timing and pattern scores are shares, the same over 60 or 90 seconds. Unknown keys
 * are left alone.
 */
export const countedDrillKey = (key: string): boolean =>
  isDrillKey(key) &&
  !key.startsWith(TIMING_PREFIX) &&
  !key.startsWith(PICK_PREFIX) &&
  !key.startsWith(PATTERN_PREFIX) &&
  !key.startsWith(CIRCLE_PREFIX) &&
  !key.startsWith(EAR_PREFIX) &&
  !key.startsWith(EAR_PATH_PREFIX);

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
 * The key a task's score is written under, or null when it has no single one: a changes task has a
 * key per pair, and a song or timed block isn't measured. A drill without chords of its own is
 * refused, because guessing its pool could file numbers against shapes that were never played.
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
 * Records what each task id meant while its task still exists, since old results are filed under
 * task ids. Entries are only added, never overwritten: a task edited later is not the one the old
 * numbers came from. Returns `existing` itself when there is nothing new, so the caller can skip
 * the write.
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
