// Scores a strumming pattern slot by slot. The arm swings in continuous eighths and the pattern is
// which slots sound, as in the Module 5 strumming lessons.
// `summariseTiming` scores quarter-note beats, so it penalises deliberate gaps and ignores upstrokes
// between beats. Here the analyser's sounding slots are compared with the pattern's.
// Silent "ghost" strokes cannot be heard, but a stopped arm makes the next strum late, so eighth-note
// grid accuracy measures the continuous motion indirectly. Direction is not in the signal and is not
// inferred.

import {
  IN_TIME_MS,
  MIN_STRUM_GAP_MS,
  TIMING_RESOLUTION_MS,
  type BeatGrid,
} from './strumTiming';

/**
 * What a pattern does at one slot; `null` is a ghost.
 * `X` is a percussive slap: the pick crosses deadened strings, so it is neither `D` nor `-`. It takes
 * the arm's direction at that slot. The mute is not verified: the analyser reports only onsets, so a
 * slap scores as any stroke in the right slot.
 */
export type SlotStroke = 'D' | 'U' | 'X' | null;

/**
 * Which way the arm is travelling through a slot, whatever the pattern asks.
 *
 * The pendulum, stated once. The arm is on its way down through every even slot
 * and up through every odd one, so a ghost and a slap both know their own
 * direction without being told, and a `D` or `U` can only ever agree with it.
 */
export const armDirectionAt = (slot: number): 'D' | 'U' => (slot % 2 === 0 ? 'D' : 'U');

export interface Pattern {
  /** The authored string, exactly as the task stores it, grid mark and all. */
  source: string;
  /** One entry per slot, in order. How wide a slot is, see `slotsPerBeat`. */
  slots: SlotStroke[];
  /**
   * Slots this pattern puts in one beat: 2 for eighths, 4 for sixteenths.
   *
   * Read from the string it was parsed out of, never assumed. Everything that
   * turns a slot into a time or into a count goes through this number, so a
   * pattern's grid is a property of that pattern and of nothing else.
   */
  slotsPerBeat: SlotResolution;
  /**
   * Clicks in one bar of this pattern: four in 4/4, six in 6/8.
   *
   * In 6/8 the click is the eighth note, so a 6/8 bar is six clicks and, at
   * eighth resolution, twelve slots: "1 + 2 + 3 + 4 + 5 + 6 +". Read from the
   * string's mark like the grid is, never inferred from its length.
   */
  beatsPerBar: number;
}

/** Beats in a bar of 4/4, which is every pattern without a 6/8 mark. */
export const BEATS_PER_BAR = 4;

/** Beats in a bar of 6/8, counted on the eighth-note click. */
export const SIX_EIGHT_BEATS = 6;

/**
 * How finely a pattern divides the beat: 2 is eighths (1 + 2 +, what Module 5 and the ladder use) and
 * 4 is sixteenths (1 e + a), for songs such as Get Lucky that would be misread as two bars of eighths.
 * 1 is one slot per click, only in 6/8 where the click is the eighth note: a "1 & 2 & 3 &" bar with
 * downs on clicks 1, 3, 5 and ups on 2, 4, 6, which the twelve-slot grid would refuse.
 * It is a property of each pattern, never a global constant; a song's grid is set in data/songs.ts.
 */
export type SlotResolution = 1 | 2 | 4;

/** One slot per click: a 6/8 bar strummed on the eighth note itself. */
export const CLICKS: SlotResolution = 1;
export const EIGHTHS: SlotResolution = 2;
export const SIXTEENTHS: SlotResolution = 4;

/**
 * Slots in one bar of 4/4, at eighth resolution: 1 + 2 + 3 + 4 +.
 *
 * The count Justin has the player say out loud, and the reason the pattern
 * alphabet is what it is. Still exported and still eight, because eighths are
 * still what almost everything here is: read a pattern's own bar length off
 * {@link slotsPerBarOf} rather than assuming this one.
 */
export const SLOTS_PER_BAR = 8;

/** Slots in one bar of this pattern. Eight for eighths, sixteen for sixteenths. */
export const slotsPerBarOf = (pattern: Pattern): number =>
  pattern.slotsPerBeat * pattern.beatsPerBar;

/**
 * What the player counts out loud at a slot: "1 & 2 & 3 & 4 &" in eighths,
 * "1 e & a" in sixteenths, the click number in 6/8 strummed per click. Starts
 * again on every bar, so a two-bar phrase reads as two bars.
 */
export function countAt(slot: number, pattern: Pattern): string {
  const within = slot % slotsPerBarOf(pattern);
  const beat = Math.floor(within / pattern.slotsPerBeat) + 1;
  const sub = within % pattern.slotsPerBeat;
  if (sub === 0) return String(beat);
  if (pattern.slotsPerBeat === SIXTEENTHS) return ['', 'e', '&', 'a'][sub];
  return '&';
}

/** The time signature a pattern is counted in. */
export const meterOfPattern = (pattern: Pattern): '4/4' | '6/8' =>
  pattern.beatsPerBar === SIX_EIGHT_BEATS ? '6/8' : '4/4';

/**
 * Prefix marking a pattern as sixteenths. It is on the string because only the string travels (decks
 * are `string[]`, drill keys are string plus tempo). It must not contain `:`, `~` or `@`, which keys
 * use as separators. No mark means eighths, so every stored key and built-in rung is unchanged.
 */
export const SIXTEENTH_MARK = '16.';

/**
 * What marks a written pattern as a bar of 6/8.
 *
 * On the string for the reason the sixteenth mark is: the string is all that
 * travels, from the task to the drill to the history key, and twelve slots of
 * 6/8 must never be mistaken for one and a half bars of 4/4 or filed in the same
 * series as them. Same character rules as `16.`, and absence still means 4/4,
 * so nothing ever written changes meaning.
 */
export const SIX_EIGHT_MARK = '68.';

/** A pattern's slots written as the string that carries its grid and bar with it. */
export function writePattern(slots: string, resolution: SlotResolution, beatsPerBar = BEATS_PER_BAR): string {
  if (beatsPerBar === SIX_EIGHT_BEATS) return `${SIX_EIGHT_MARK}${slots}`;
  return resolution === SIXTEENTHS ? `${SIXTEENTH_MARK}${slots}` : slots;
}

/**
 * Longest phrase, in bars. Two allows the variation "Exploring Strumming" asks for. A four-bar phrase
 * is a piece of music rather than a pattern, and MIN_PATTERN_GOES runs of two bars is already eight.
 */
export const MAX_PATTERN_BARS = 2;

/** Bars the phrase occupies. One for every pattern until two-bar phrases. */
export function barsIn(pattern: Pattern): number {
  return pattern.slots.length / slotsPerBarOf(pattern);
}

/**
 * How much later than contact each direction is detected, measured on synthesised `D-DU-UD-`,
 * `D-DUDUD-` and straight eighths at 80 BPM through the real analyser. A down sweeps from the wound E
 * so its onset builds slowly; an up starts on the thin E. Uncorrected, every up would read 20 ms early
 * inside a 50 ms budget, which looks like rushing the offbeat.
 */
export const DOWN_DETECTION_LAG_MS = 23;
export const UP_DETECTION_LAG_MS = 3;

/**
 * Detection lag for a stroke at a slot. A slap takes the lag of the arm's direction there, since it
 * sweeps the same strings. This is argued, not measured; any error is at most the 20 ms between the two.
 */
function detectionLagMs(expected: SlotStroke, slot: number): number {
  const direction = expected === 'D' || expected === 'U' ? expected : armDirectionAt(slot);
  return direction === 'U' ? UP_DETECTION_LAG_MS : DOWN_DETECTION_LAG_MS;
}

/**
 * Read a pattern string into slots. The mark decides the grid; length alone never does.
 * Eighths:          8 chars is one bar; 16 is two bars (MAX_PATTERN_BARS); 4 is quarter-note strums,
 *                   expanded with a ghost after each (`DDDD` becomes `D-D-D-D-`).
 * `16.` sixteenths: exactly 16 chars, one bar. Thirty-two slots would be too long to hold.
 * `68.` 6/8:        one bar of 12 chars (Justin's B1-604 count) or 6, one per click (CLICKS).
 * Anything else returns null. Six characters of 4/4 is three beats, so do not pad it.
 */
export function parsePattern(source: string): Pattern | null {
  const upper = source.trim().toUpperCase();
  const marked = upper.startsWith(SIXTEENTH_MARK.toUpperCase());
  const sixEight = upper.startsWith(SIX_EIGHT_MARK);
  const body = marked
    ? source.trim().slice(SIXTEENTH_MARK.length)
    : sixEight
      ? source.trim().slice(SIX_EIGHT_MARK.length)
      : source.trim();
  const trimmed = body.toUpperCase();
  if (!/^[DUX-]+$/.test(trimmed)) return null;

  const read = (chars: string): SlotStroke[] =>
    [...chars].map((c) => (c === 'D' ? 'D' : c === 'U' ? 'U' : c === 'X' ? 'X' : null));

  if (marked) {
    if (trimmed.length !== SIXTEENTHS * BEATS_PER_BAR) return null;
    const slots = read(trimmed);
    return travelsWithTheArm(slots)
      ? { source, slots, slotsPerBeat: SIXTEENTHS, beatsPerBar: BEATS_PER_BAR }
      : null;
  }

  if (sixEight) {
    // One bar of six eighth-note clicks, each split down and up. Exactly one
    // bar: a 6/8 phrase is new to the player and a two-bar one is not a thing
    // the lesson asks for.
    const slotsPerBeat =
      trimmed.length === EIGHTHS * SIX_EIGHT_BEATS ? EIGHTHS
        : trimmed.length === CLICKS * SIX_EIGHT_BEATS ? CLICKS
          : null;
    if (!slotsPerBeat) return null;
    const slots = read(trimmed);
    return travelsWithTheArm(slots)
      ? { source, slots, slotsPerBeat, beatsPerBar: SIX_EIGHT_BEATS }
      : null;
  }

  if (trimmed.length % SLOTS_PER_BAR === 0 && trimmed.length <= SLOTS_PER_BAR * MAX_PATTERN_BARS) {
    const slots = read(trimmed);
    return travelsWithTheArm(slots)
      ? { source, slots, slotsPerBeat: EIGHTHS, beatsPerBar: BEATS_PER_BAR }
      : null;
  }

  if (trimmed.length === SLOTS_PER_BAR / 2) {
    // Quarters. An up strum on a quarter note is not a thing this expansion can
    // represent, and a pattern that wanted one would have been written at
    // eighth resolution, so a `U` here is a pattern that has already been
    // written wrong rather than one to reinterpret.
    if (trimmed.includes('U')) return null;
    const slots: SlotStroke[] = [];
    for (const c of trimmed) {
      // A slap survives the expansion where an up strum cannot: it is played
      // with whatever direction the arm already has, and on a quarter note that
      // is always a down.
      slots.push(c === 'D' ? 'D' : c === 'X' ? 'X' : null);
      slots.push(null);
    }
    return { source, slots, slotsPerBeat: EIGHTHS, beatsPerBar: BEATS_PER_BAR };
  }

  return null;
}

/**
 * Whether every stroke faces the arm's direction: down on even slots, up on odd. A `U` on a downbeat
 * is impossible to play, would be drawn against the arm and would get the wrong detection lag.
 */
function travelsWithTheArm(slots: readonly SlotStroke[]): boolean {
  return slots.every(
    // A slap is exempt because it has no direction to disagree with: it is
    // played with whichever way the arm is already going through that slot.
    (stroke, slot) => !stroke || stroke === 'X' || stroke === armDirectionAt(slot),
  );
}

/**
 * Closest two strokes a pattern asks for, in ms. Measured round the loop, since the last and first
 * strokes are neighbours (`D------U`). Infinity when it sounds once or never.
 */
export function closestStrokesMs(pattern: Pattern, bpm: number): number {
  const slots = closestStrokesInSlots(pattern);
  if (slots === Infinity || bpm <= 0) return Infinity;
  return slots * (60000 / (bpm * pattern.slotsPerBeat));
}

/** The same gap, counted in slots, which is a property of the pattern alone. */
function closestStrokesInSlots(pattern: Pattern): number {
  const sounded = pattern.slots.flatMap((s, i) => (s ? [i] : []));
  if (sounded.length < 2) return Infinity;
  let closest = pattern.slots.length - sounded[sounded.length - 1] + sounded[0];
  for (let i = 1; i < sounded.length; i += 1) {
    closest = Math.min(closest, sounded[i] - sounded[i - 1]);
  }
  return closest;
}

/**
 * Closest strokes a run may ask for and still be scored: the analyser's floor (MIN_STRUM_GAP_MS) plus
 * TIMING_RESOLUTION_MS of human leeway. At the floor, an early second stroke would be dropped and
 * reported as not played.
 */
export const MIN_GRADED_STROKE_GAP_MS = MIN_STRUM_GAP_MS + TIMING_RESOLUTION_MS;

/**
 * Whether this pattern at this tempo has strokes too close for the analyser, so a score would be
 * meaningless. This is a limit of the detector, never to be shown as a judgement of difficulty.
 * Get Lucky's sixteenths are 129 ms at 116 BPM and 200 ms at 75, both under the floor: a clean take
 * scored 20% with two thirds of strokes missing.
 */
export function strokesTooCloseToHear(pattern: Pattern, bpm: number): boolean {
  return closestStrokesMs(pattern, bpm) < MIN_GRADED_STROKE_GAP_MS;
}

/** The fastest click this pattern can be graded at, in whole BPM. */
export function gradableCeilingBpm(pattern: Pattern): number {
  const slots = closestStrokesInSlots(pattern);
  if (slots === Infinity) return Infinity;
  return Math.floor((slots * 60000) / (MIN_GRADED_STROKE_GAP_MS * pattern.slotsPerBeat));
}

/** Slots the pattern actually strikes. A pattern of all ghosts is not a pattern. */
export function soundedSlots(pattern: Pattern): number {
  return pattern.slots.filter((s) => s !== null).length;
}

export type SlotOutcomeKind =
  | 'hit'
  /** Expected and nothing arrived. The arm stopped, or the pick missed. */
  | 'missed'
  /** Correctly silent: the arm passed through with the pick off the strings. */
  | 'ghost'
  /**
   * Silent in the pattern, struck anyway.
   *
   * Not an error, and deliberately not named one. "Exploring Strumming" tells
   * the player in as many words that they can add strums and leave others out,
   * so an added strum is a variation. It is counted separately and shown
   * differently, and it never subtracts from the score.
   */
  | 'added';

export interface SlotOutcome {
  /**
   * Which time round the pattern this was, from zero.
   *
   * Not a bar. A phrase may be two bars long ({@link MAX_PATTERN_BARS}), and
   * what the drill and the summary both ask about is whether the pattern came
   * out whole this time round, which is a question about the phrase.
   */
  pass: number;
  /** Eighth-note slot within the pattern, from zero. */
  slot: number;
  expected: SlotStroke;
  kind: SlotOutcomeKind;
  /**
   * How far the strum was from the slot, in milliseconds, once the direction's
   * own detection lag is taken out. Early is negative. Only present on a strum.
   */
  offsetMs?: number;
  /** Within {@link IN_TIME_MS} of the slot. Only meaningful on a hit. */
  inTime?: boolean;
}

export interface PatternRun {
  onsets: readonly number[];
  grid: BeatGrid;
  pattern: Pattern;
  /**
   * The grid beat that the pattern's first slot sits on.
   *
   * The grid numbers beats from its own origin, which has nothing to do with
   * where the player was told to start, so the caller states it. Getting this
   * wrong rotates the whole pattern and scores a perfect take as a total miss,
   * which is exactly the failure a caller would otherwise blame on the player.
   */
  originBeat: number;
  /** Times round the pattern the run covers. */
  passes: number;
}

/**
 * Assign every onset to at most one slot, and every slot an outcome.
 *
 * An onset belongs to the slot it is nearest, within half a slot either side, so
 * the assignment is total and unambiguous rather than greedy in playing order: a
 * player who is consistently 40 ms late should not have their first strum eat
 * the slot before it and cascade the rest.
 */
export function matchPattern(run: PatternRun): SlotOutcome[] {
  const { onsets, grid, pattern, originBeat, passes } = run;
  const slots = pattern.slots.length;
  // How wide a slot is comes from the pattern and from nothing else. The phrase's
  // length says how many slots there are; its grid says how long one lasts. This
  // used to be `grid.period / 2` under a comment saying a slot is always half a
  // beat, which was true of every pattern that existed at the time and is exactly
  // the assumption a sixteenth-note phrase breaks.
  const slotPeriod = grid.period / pattern.slotsPerBeat;
  const half = slotPeriod / 2;

  // Ideal time of every slot in the run, and the direction expected there.
  const ideal: { pass: number; slot: number; at: number; expected: SlotStroke }[] = [];
  for (let pass = 0; pass < passes; pass += 1) {
    for (let slot = 0; slot < slots; slot += 1) {
      const beat = originBeat + (pass * slots + slot) / pattern.slotsPerBeat;
      ideal.push({
        pass,
        slot,
        at: grid.origin + beat * grid.period,
        expected: pattern.slots[slot],
      });
    }
  }

  const claimed = new Map<number, { at: number; distance: number }>();
  for (const onset of onsets) {
    let best = -1;
    let bestDistance = Infinity;
    for (let i = 0; i < ideal.length; i += 1) {
      // Compare against where a strum of the expected direction would be *heard*,
      // not where it would be played, so the comparison is like for like.
      const lag = detectionLagMs(ideal[i].expected, ideal[i].slot);
      const distance = Math.abs(onset - (ideal[i].at + lag / 1000));
      if (distance < bestDistance) {
        bestDistance = distance;
        best = i;
      }
    }
    if (best < 0 || bestDistance > half) continue;
    const held = claimed.get(best);
    // Two onsets inside one slot is a flam or a detector double. The nearer one
    // is the strum; keeping the first would let a stray early transient decide.
    if (!held || bestDistance < held.distance) claimed.set(best, { at: onset, distance: bestDistance });
  }

  return ideal.map((s, i) => {
    const struck = claimed.get(i);
    if (!struck) {
      return { pass: s.pass, slot: s.slot, expected: s.expected, kind: s.expected ? 'missed' : 'ghost' };
    }
    const lag = detectionLagMs(s.expected, s.slot);
    const offsetMs = (struck.at - s.at) * 1000 - lag;
    if (!s.expected) {
      return { pass: s.pass, slot: s.slot, expected: null, kind: 'added', offsetMs };
    }
    return {
      pass: s.pass,
      slot: s.slot,
      expected: s.expected,
      kind: 'hit',
      offsetMs,
      inTime: Math.abs(offsetMs) <= IN_TIME_MS,
    };
  });
}

/** How one slot of the pattern went across every pass of the run. */
export interface SlotReliability {
  slot: number;
  expected: SlotStroke;
  /** Passes in which this slot was struck at all. */
  struck: number;
  /** Passes in which it was struck within {@link IN_TIME_MS}. */
  inTime: number;
  passes: number;
  /** Median offset across the passes it was struck in. Early is negative. */
  medianMs: number;
}

export interface PatternSummary {
  /** False when the run is too short to say anything. Nothing is recorded. */
  enough: boolean;
  passes: number;
  /** One entry per slot in the pattern, in order. This is the diagnosis. */
  slots: SlotReliability[];
  /** Expected strums that landed in time, as a percentage of those expected. */
  score: number;
  expected: number;
  played: number;
  /** Strums in slots the pattern leaves silent. Never subtracts from the score. */
  added: number;
  /**
   * First pass in which every sounded slot landed in time (0 means at once), or null. The drill deals
   * patterns at random to test recall after a switch, which a long average would hide.
   * The name `settledBar` is kept because it is already stored in daily logs.
   */
  settledBar: number | null;
}

/**
 * Times round the pattern a run needs before it is allowed an opinion.
 *
 * Four, because settling is the thing being measured and two passes cannot
 * distinguish "came out right immediately" from "there was only time for one
 * attempt". For a two-bar phrase that is eight bars, which is the cost of asking
 * the same question about a longer thing rather than a discount on it.
 */
export const MIN_PATTERN_PASSES = 4;

const median = (values: readonly number[]): number => {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
};

export function summarisePattern(outcomes: readonly SlotOutcome[], pattern: Pattern): PatternSummary {
  const passes = outcomes.length ? Math.max(...outcomes.map((o) => o.pass)) + 1 : 0;
  const empty: PatternSummary = {
    enough: false, passes, slots: [], score: 0, expected: 0, played: 0, added: 0, settledBar: null,
  };
  if (passes < MIN_PATTERN_PASSES || !soundedSlots(pattern)) return empty;

  const slots: SlotReliability[] = pattern.slots.map((expected, slot) => {
    const mine = outcomes.filter((o) => o.slot === slot);
    const hits = mine.filter((o) => o.kind === 'hit');
    return {
      slot,
      expected,
      struck: mine.filter((o) => o.kind === 'hit' || o.kind === 'added').length,
      inTime: hits.filter((o) => o.inTime).length,
      passes: mine.length,
      medianMs: median(hits.map((o) => o.offsetMs ?? 0)),
    };
  });

  const expected = outcomes.filter((o) => o.expected !== null).length;
  const played = outcomes.filter((o) => o.kind === 'hit').length;
  const inTime = outcomes.filter((o) => o.kind === 'hit' && o.inTime).length;

  let settledBar: number | null = null;
  for (let pass = 0; pass < passes; pass += 1) {
    const wanted = outcomes.filter((o) => o.pass === pass && o.expected !== null);
    if (wanted.length && wanted.every((o) => o.kind === 'hit' && o.inTime)) {
      settledBar = pass;
      break;
    }
  }

  return {
    enough: true,
    passes,
    slots,
    score: expected ? Math.round((inTime / expected) * 100) : 0,
    expected,
    played,
    added: outcomes.filter((o) => o.kind === 'added').length,
    settledBar,
  };
}

/**
 * How established a pattern is, from its recent runs. Three clean runs, as for a change pair.
 * `automatic` requires settling on the first pass, not just a high score.
 */
export type PatternStanding = 'new' | 'learning' | 'automatic';

export const AUTOMATIC_RUNS = 3;
/** Below this, a run did not hold the pattern well enough to count towards anything. */
export const PATTERN_CLEAN_SCORE = 80;

export interface PatternRunRecord {
  /** YYYY-MM-DD. */
  date: string;
  score: number;
  settledBar: number | null;
}

export function patternStanding(runs: readonly PatternRunRecord[]): PatternStanding {
  if (!runs.length) return 'new';
  const recent = runs.slice(-AUTOMATIC_RUNS);
  if (recent.length < AUTOMATIC_RUNS) return 'learning';
  const clean = recent.every((r) => r.score >= PATTERN_CLEAN_SCORE && r.settledBar === 0);
  return clean ? 'automatic' : 'learning';
}

/**
 * Which pattern to deal next, weighted to the least established. One automatic pattern always stays
 * eligible, so there is something solid to switch away from and recall.
 * The caller supplies the roll, so it is testable.
 */
export function dealNext(
  deck: readonly { pattern: string; standing: PatternStanding }[],
  previous: string | null,
  roll: number,
): string | null {
  if (!deck.length) return null;
  const eligible = deck.filter((d) => d.pattern !== previous);
  const pool = eligible.length ? eligible : [...deck];
  const weight = (s: PatternStanding): number => (s === 'new' ? 4 : s === 'learning' ? 3 : 1);
  const total = pool.reduce((sum, d) => sum + weight(d.standing), 0);
  let cursor = Math.min(Math.max(roll, 0), 0.999999) * total;
  for (const d of pool) {
    cursor -= weight(d.standing);
    if (cursor < 0) return d.pattern;
  }
  return pool[pool.length - 1].pattern;
}
