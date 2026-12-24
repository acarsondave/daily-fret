// Find a named note on the neck, confirmed by the pitch detector.
// A position never recalled is lit and simply played; once recalled from memory it is asked with
// nothing drawn, and a failed recall lights it again. `found` counts recalls and `shown` placements.
// A pitch does not carry its string (C at A string fret 3 and low E fret 8 are both 130.81 Hz), so the
// claim is only that the asked position's pitch came back. `judge` compares MIDI numbers when a string
// is named, the neck map records the position asked for, and `free` and `echo` write nothing to it.
// Rungs run from the open strings to the whole neck, then drop the string name. A session's rung comes
// from that rung's own history, as lib/tempo.ts does for BPM.

import { pitchClass, noteAtFret, fretOf, type PitchClass } from './noteCircle';
import { DEFAULT_TUNING_ID, getTuning } from '../audio/tuning';

const STANDARD = getTuning(DEFAULT_TUNING_ID);

/** Open-string MIDI by string position, 6 being the thickest. */
const OPEN_MIDI: ReadonlyMap<number, number> = new Map(
  STANDARD.strings.map((s) => [s.position, s.midi]),
);

/** Thickest first, which is how the strings are stacked on the instrument. */
export const STRING_POSITIONS: readonly number[] = [6, 5, 4, 3, 2, 1];

/** The highest fret any rung reaches. Twelve, because the thirteenth is the first again. */
export const TOP_FRET = 12;

export function openMidiOf(stringPosition: number): number {
  const midi = OPEN_MIDI.get(stringPosition);
  if (midi === undefined) {
    throw new Error(`Standard tuning has no string at position ${stringPosition}.`);
  }
  return midi;
}

/** MIDI of one position on the neck. */
export const midiAt = (stringPosition: number, fret: number): number =>
  openMidiOf(stringPosition) + fret;

/** The seven letters, which is where every player starts. */
export const NATURALS: readonly PitchClass[] = [9, 11, 0, 2, 4, 5, 7];
/**
 * The letters the open strings sound, which is where the ladder starts.
 *
 * Read off the tuning rather than written out, so a tuning with a different set
 * of open notes asks about the notes it actually has.
 */
export const OPEN_STRING_NOTES: readonly PitchClass[] = [
  ...new Set(STANDARD.strings.map((s) => pitchClass(s.midi))),
];
/** All twelve, in circle order from A. */
export const ALL_NOTES: readonly PitchClass[] = Array.from({ length: 12 }, (_, i) => pitchClass(9 + i));

/**
 * How the prompt is put.
 * - `string` names the note and string; the pitch that comes back settles the position.
 * - `free` names only the note; any position counts, so only the pitch class is checked.
 * - `echo` shows a position and no letter; the answer is the same note elsewhere, proved by a pitch
 *   with the same class that is not the pitch shown.
 */
export type PromptForm = 'string' | 'free' | 'echo';

export interface FinderRung {
  /**
   * Stable, and part of every key a run of this rung is filed under. Renaming
   * one would orphan its history, so these are never edited.
   */
  id: string;
  /** What a person would call it. */
  label: string;
  form: PromptForm;
  /** Pitch classes this rung may call. */
  notes: readonly PitchClass[];
  /** String positions its prompts may name. */
  strings: readonly number[];
  minFret: number;
  maxFret: number;
  /** A find inside this is what the rung is asking for. */
  budgetMs: number;
  /**
   * The course lesson that must be reached before this rung can be asked, stated as data so a gate
   * outside the drill can use it. A test checks it is one of the lessons src/data/skills.ts lists as
   * covering note names.
   */
  taughtBy: string;
  /**
   * True where the rung asks for exactly what that lesson teaches and no more.
   *
   * The six open strings by name is what `open-string-note-names` teaches and
   * all it teaches, so that rung may put the lesson's name to itself. Every rung
   * above it rests on the same lesson and goes a long way past it, and says so
   * by saying nothing: the app does not claim a fit with a course that has not
   * asked for the thing.
   */
  isLesson?: boolean;
}

/**
 * The lesson every rung rests on: where a note lives, rather than what notes are.
 *
 * The last of the lessons src/data/skills.ts records against note names, which
 * is the one that first makes any of this askable.
 */
const NOTE_NAMES_LESSON = 'b1-605';

/**
 * The ladder, lowest first. It starts at the open strings (Grade 1 Module 6, after note names in
 * Module 5) because the course teaches nothing else on the neck until well after that.
 * Above them it is ordered by cost to the hand: naturals below fret five (chord roots), accidentals,
 * then the whole neck. The last two rungs stop naming the string.
 * Ids never change, so inserting a rung does not orphan history. A player is taken back down to new
 * easier rungs, because the ladder never runs above a proven pace.
 */
export const RUNGS: readonly FinderRung[] = [
  {
    id: 'open-strings',
    label: 'The six open strings',
    form: 'string',
    notes: OPEN_STRING_NOTES,
    strings: STRING_POSITIONS,
    minFret: 0,
    maxFret: 0,
    budgetMs: 10000,
    taughtBy: NOTE_NAMES_LESSON,
    isLesson: true,
  },
  {
    // One string, and the one whose notes a player uses first: the low E carries
    // the root of every E-shape barre chord and half of what the first position
    // is built from. Reaching the fifth fret rather than the third because four
    // naturals on one string is a rung and three is a rota.
    id: 'low-e-naturals',
    label: 'Naturals on the low E',
    form: 'string',
    notes: NATURALS,
    strings: [6],
    minFret: 0,
    maxFret: 5,
    budgetMs: 9000,
    taughtBy: NOTE_NAMES_LESSON,
  },
  {
    id: 'low-naturals',
    label: 'Naturals, low two strings',
    form: 'string',
    notes: NATURALS,
    strings: [6, 5],
    minFret: 0,
    maxFret: 3,
    budgetMs: 9000,
    taughtBy: NOTE_NAMES_LESSON,
  },
  {
    id: 'open-naturals',
    label: 'Naturals, first position',
    form: 'string',
    notes: NATURALS,
    strings: STRING_POSITIONS,
    minFret: 0,
    maxFret: 3,
    budgetMs: 8000,
    taughtBy: NOTE_NAMES_LESSON,
  },
  {
    id: 'naturals-five',
    label: 'Naturals to the fifth',
    form: 'string',
    notes: NATURALS,
    strings: STRING_POSITIONS,
    minFret: 0,
    maxFret: 5,
    budgetMs: 7000,
    taughtBy: NOTE_NAMES_LESSON,
  },
  {
    id: 'accidentals-five',
    label: 'Sharps and flats to the fifth',
    form: 'string',
    notes: ALL_NOTES,
    strings: STRING_POSITIONS,
    minFret: 0,
    maxFret: 5,
    budgetMs: 7000,
    taughtBy: NOTE_NAMES_LESSON,
  },
  {
    id: 'naturals-high',
    label: 'Naturals above the fifth',
    form: 'string',
    notes: NATURALS,
    strings: STRING_POSITIONS,
    minFret: 5,
    maxFret: TOP_FRET,
    budgetMs: 6000,
    taughtBy: NOTE_NAMES_LESSON,
  },
  {
    id: 'whole-neck',
    label: 'The whole neck',
    form: 'string',
    notes: ALL_NOTES,
    strings: STRING_POSITIONS,
    minFret: 0,
    maxFret: TOP_FRET,
    budgetMs: 6000,
    taughtBy: NOTE_NAMES_LESSON,
  },
  {
    id: 'any-string',
    label: 'Any string',
    form: 'free',
    notes: ALL_NOTES,
    strings: STRING_POSITIONS,
    minFret: 0,
    maxFret: TOP_FRET,
    budgetMs: 5000,
    taughtBy: NOTE_NAMES_LESSON,
  },
  {
    id: 'octaves',
    label: 'The same note, elsewhere',
    form: 'echo',
    notes: ALL_NOTES,
    strings: STRING_POSITIONS,
    minFret: 0,
    maxFret: TOP_FRET,
    budgetMs: 7000,
    taughtBy: NOTE_NAMES_LESSON,
  },
];

const RUNG_BY_ID = new Map(RUNGS.map((r) => [r.id, r]));

export const getRung = (id: string): FinderRung | null => RUNG_BY_ID.get(id) ?? null;

/** Where a rung sits on the ladder, counting from one. */
export const rungNumber = (id: string): number => RUNGS.findIndex((r) => r.id === id) + 1;

export interface Position {
  /** 6 is the thickest string. */
  stringPosition: number;
  fret: number;
  midi: number;
  pc: PitchClass;
}

/** Every position a rung is allowed to call. */
export function rungPositions(rung: FinderRung): Position[] {
  const out: Position[] = [];
  for (const stringPosition of rung.strings) {
    const open = openMidiOf(stringPosition);
    for (let fret = rung.minFret; fret <= rung.maxFret; fret += 1) {
      const pc = noteAtFret(open, fret);
      if (!rung.notes.includes(pc)) continue;
      out.push({ stringPosition, fret, midi: open + fret, pc });
    }
  }
  return out;
}

/** Every position on the neck, up to the twelfth fret, that makes this note. */
export function positionsOf(pc: PitchClass): Position[] {
  const out: Position[] = [];
  for (const stringPosition of STRING_POSITIONS) {
    const open = openMidiOf(stringPosition);
    const first = fretOf(open, pc);
    for (let fret = first; fret <= TOP_FRET; fret += 12) {
      out.push({ stringPosition, fret, midi: open + fret, pc });
    }
  }
  return out;
}

/** Whether this exact pitch exists anywhere on the neck below the twelfth fret. */
export function reachable(midi: number): boolean {
  return STRING_POSITIONS.some((p) => {
    const fret = midi - openMidiOf(p);
    return fret >= 0 && fret <= TOP_FRET;
  });
}

/** Which fret of one string makes this pitch, or null when none of it does. */
export function fretOn(stringPosition: number, midi: number): number | null {
  const fret = midi - openMidiOf(stringPosition);
  return fret >= 0 && fret <= TOP_FRET ? fret : null;
}

/** Frets a drawn neck holds however narrow the question is. Fewer is not a neck. */
const MIN_DRAWN_FRETS = 4;

/**
 * The stretch of neck a rung draws: its frets plus one either side, so frets stay large and it still
 * reads as a neck. A floor on the width keeps the open-strings rung from being two huge cells.
 */
export function rungWindow(rung: FinderRung): { from: number; to: number } {
  const from = Math.max(0, rung.minFret - 1);
  return {
    from,
    to: Math.min(TOP_FRET, Math.max(rung.maxFret + 1, from + MIN_DRAWN_FRETS - 1)),
  };
}

// --- The neck map ---------------------------------------------------------
//
// One entry per position the drill has asked for and been answered at. This is
// the thing that fills in over months, and the note circle draws it.

export interface NoteFind {
  /**
   * Times this position was recalled: asked with nothing drawn on the neck, and
   * the note it makes came back. A placement made against a lit answer is never
   * counted here, which is the whole of what keeps the two apart.
   */
  found: number;
  /** Fastest of those, in milliseconds. Zero until something has been recalled. */
  bestMs: number;
  /**
   * The most recent times, oldest first, capped at what the standing reads.
   *
   * Kept rather than averaged because a standing that can only go up is not a
   * standing. Three quick finds and then a slow one has to read as slower, and
   * a mean over months cannot move far enough to say so.
   */
  recentMs: number[];
  /** Epoch ms of the most recent find here, of either kind. */
  at: number;
  /**
   * Times this position was played with its answer lit on the neck.
   *
   * Absent on everything recorded before the drill started showing answers, and
   * absent is exactly zero rather than unknown: nothing was ever lit then, so
   * every one of those finds was made from memory.
   */
  shown?: number;
}

export type NoteMap = Record<string, NoteFind>;

/** `6:3` is the third fret of the thickest string. */
export const positionKey = (stringPosition: number, fret: number): string =>
  `${stringPosition}:${fret}`;

export function parsePositionKey(key: string): { stringPosition: number; fret: number } | null {
  const at = key.indexOf(':');
  if (at <= 0) return null;
  const stringPosition = Number(key.slice(0, at));
  const fret = Number(key.slice(at + 1));
  if (!Number.isInteger(stringPosition) || !STRING_POSITIONS.includes(stringPosition)) return null;
  if (!Number.isInteger(fret) || fret < 0 || fret > TOP_FRET) return null;
  return { stringPosition, fret };
}

/**
 * A find inside this counts as quick, wherever it was asked.
 *
 * One number rather than the asking rung's own budget, because the map is a
 * long-term record read years apart and a mark whose meaning moved with the rung
 * would be unreadable: a position drawn as quick in Grade 1 and plain in Grade 5
 * would be reporting a change in the question as a change in the player.
 */
export const QUICK_MS = 5000;
/** How many recent finds have to be quick before a position reads as quick. */
export const QUICK_RUNS = 3;

export type PositionStanding = 'unasked' | 'found' | 'quick';

/**
 * Recall standing of one position. Reads `found` only: copying a lit answer leaves it `unasked`.
 * `unasked` is not a failure and must never be drawn as one.
 */
export function positionStanding(find: NoteFind | undefined): PositionStanding {
  if (!find || find.found === 0) return 'unasked';
  const recent = find.recentMs.slice(-QUICK_RUNS);
  if (recent.length < QUICK_RUNS) return 'found';
  return recent.every((ms) => ms <= QUICK_MS) ? 'quick' : 'found';
}

/** Times this position has been played with its answer lit. */
export const timesShown = (find: NoteFind | undefined): number => find?.shown ?? 0;

/**
 * Whether the drill lights this position before asking for it.
 *
 * One recall retires the light for good; a failed recall brings it back for that
 * question only. Which makes the moment the light stops appearing a real
 * transition in what the player can do rather than an announcement about it.
 */
export const isShown = (find: NoteFind | undefined): boolean => !find || find.found === 0;

/**
 * One recall, folded into the map.
 *
 * Only ever called for a prompt that named a string and drew nothing. The other
 * two forms leave the map alone on purpose: the app was not told where to look,
 * so it has nothing true to write about a position.
 */
export function recordFind(
  map: NoteMap,
  stringPosition: number,
  fret: number,
  ms: number,
  at: number,
): NoteMap {
  if (!Number.isFinite(ms) || ms <= 0) {
    throw new Error(`A find cannot have taken ${ms} milliseconds.`);
  }
  const key = positionKey(stringPosition, fret);
  const previous = map[key];
  const recentMs = [...(previous?.recentMs ?? []), Math.round(ms)].slice(-QUICK_RUNS);
  const best = previous && previous.found > 0 ? previous.bestMs : Number.POSITIVE_INFINITY;
  return {
    ...map,
    [key]: {
      ...previous,
      found: (previous?.found ?? 0) + 1,
      bestMs: Math.min(best, Math.round(ms)),
      recentMs,
      at,
    },
  };
}

/**
 * One position played while its answer was lit.
 *
 * Carries no time, because there is no time worth carrying: how fast a hand
 * reaches a fret it is being pointed at says nothing about whether the player
 * knows where that fret is. It touches nothing `positionStanding` reads.
 */
export function recordShown(
  map: NoteMap,
  stringPosition: number,
  fret: number,
  at: number,
): NoteMap {
  const key = positionKey(stringPosition, fret);
  const previous = map[key];
  return {
    ...map,
    [key]: {
      found: previous?.found ?? 0,
      bestMs: previous?.bestMs ?? 0,
      recentMs: previous?.recentMs ?? [],
      shown: timesShown(previous) + 1,
      at,
    },
  };
}

/**
 * Two maps of the same neck, folded into one.
 *
 * Devices practise independently, so each holds finds the other has never seen
 * and neither copy is a superset. The later entry wins per position rather than
 * the later account: a phone that synced yesterday still knows something true
 * about the frets it was the one that asked.
 */
export function mergeNoteMaps(local: NoteMap | undefined, remote: NoteMap | undefined): NoteMap {
  if (!remote) return local ?? {};
  if (!local) return remote;
  const merged: NoteMap = { ...local };
  for (const [key, find] of Object.entries(remote)) {
    const mine = merged[key];
    if (!mine || find.at > mine.at) merged[key] = find;
  }
  return merged;
}

// --- The prompt -----------------------------------------------------------

export interface FinderPrompt {
  form: PromptForm;
  /** The note being asked for. */
  pc: PitchClass;
  /**
   * The position the prompt was built from: the answer for `string`, the note
   * shown for `echo`, and one of the places the note lives for `free`.
   *
   * Always set, because the drawing needs somewhere to put the answer when it
   * is finally given. Whether the *player* was told it is `namesString(form)`,
   * and that, not this field, is what decides whether a find may be filed
   * against a position.
   */
  stringPosition: number;
  fret: number;
  /** MIDI of that position. */
  midi: number;
  rungId: string;
}

/**
 * Whether the prompt told the player which string to look on.
 *
 * The one question that decides what a correct answer is entitled to be written
 * down as. Told, and the pitch that comes back settles a single fret; not told,
 * and the app knows a note was found and has no idea where, so the neck map is
 * left alone.
 */
export const namesString = (form: PromptForm): boolean => form === 'string';

/**
 * How hard the drill leans on a position it has not settled.
 *
 * Weighted rather than sorted, for the reason the pattern deck is: drilling only
 * the worst three would never ask a quick position again, and a position that is
 * never asked cannot be shown to have gone cold.
 */
const WEIGHT: Record<PositionStanding, number> = { unasked: 6, found: 3, quick: 1 };
/**
 * A position that has been lit and played but never recalled.
 *
 * Between the two: seeing where a note lives is worth something and is worth
 * asking about again soon, but it is not the recall the rung is after, so it
 * still outweighs everything that has come back from memory.
 */
const WEIGHT_SHOWN = 4;

const weightOf = (find: NoteFind | undefined): number => {
  const standing = positionStanding(find);
  if (standing === 'unasked' && timesShown(find) > 0) return WEIGHT_SHOWN;
  return WEIGHT[standing];
};

/**
 * What to ask next, decided by the player's own history at this rung.
 *
 * Deterministic in `roll` so the choice can be stated in a test rather than
 * waited for. `previous` is never repeated: two identical prompts running is the
 * drill asking a question it has just answered.
 */
export function nextPrompt(
  rung: FinderRung,
  map: NoteMap,
  previous: FinderPrompt | null,
  roll: number,
): FinderPrompt | null {
  const all = rungPositions(rung);
  if (!all.length) return null;
  const eligible = all.filter(
    (p) => !previous || p.stringPosition !== previous.stringPosition || p.fret !== previous.fret,
  );
  const pool = eligible.length ? eligible : all;

  const weights = pool.map((p) => weightOf(map[positionKey(p.stringPosition, p.fret)]));
  const total = weights.reduce((sum, w) => sum + w, 0);
  let cursor = Math.min(Math.max(roll, 0), 0.999999) * total;
  let chosen = pool[pool.length - 1];
  for (let i = 0; i < pool.length; i += 1) {
    cursor -= weights[i];
    if (cursor < 0) {
      chosen = pool[i];
      break;
    }
  }

  return {
    form: rung.form,
    pc: chosen.pc,
    stringPosition: chosen.stringPosition,
    fret: chosen.fret,
    midi: chosen.midi,
    rungId: rung.id,
  };
}

/**
 * Judges what arrived against what was asked. On a `string` prompt `right` is an exact MIDI match;
 * the same letter an octave away is a different fret.
 * Do not accept by pitch class there: the estimator does not mis-octave (tests/pitch.test.mjs asserts
 * zero octave errors), so it would only accept wrong placements such as fret 12 for the open string.
 */
export type FindOutcome =
  | { kind: 'right' }
  /** The letter is right and the octave is not, so it is a different fret. */
  | { kind: 'octave' }
  /** An `echo` answered with the very pitch that was shown. */
  | { kind: 'same' }
  | { kind: 'other' };

export function judge(prompt: FinderPrompt, midi: number): FindOutcome {
  const sameClass = pitchClass(midi) === prompt.pc;
  if (prompt.form === 'string') {
    if (midi === prompt.midi) return { kind: 'right' };
    return sameClass ? { kind: 'octave' } : { kind: 'other' };
  }
  if (prompt.form === 'free') {
    if (sameClass && reachable(midi)) return { kind: 'right' };
    return { kind: 'other' };
  }
  // echo
  if (!sameClass) return { kind: 'other' };
  if (midi === prompt.midi) return { kind: 'same' };
  return reachable(midi) ? { kind: 'right' } : { kind: 'other' };
}

// --- Where the player stands on the ladder --------------------------------

export type RungStanding = 'new' | 'learning' | 'clear';

/** Runs at a rung that have to hold before the next one opens. */
export const CLEAR_RUNS = 3;
/**
 * Finds a minute a run has to reach before it counts towards clearing a rung.
 *
 * Six, which is one find every ten seconds. Set below every rung's own budget on
 * purpose: the budget is the pace a single find is asked to arrive at, and a run
 * also contains the wrong answers, the reveals and the half second it takes to
 * hear a note die. A bar equal to the budget would mean no run ever cleared.
 */
export const CLEAR_FINDS_PER_MIN = 6;

export interface FinderRunRecord {
  /** YYYY-MM-DD. */
  date: string;
  /** Finds a minute, so runs of different lengths are one series. */
  findsPerMin: number;
  /** Median milliseconds a find took, or null on a run that found nothing. */
  medianMs: number | null;
}

/**
 * How a rung stands from the runs behind it.
 *
 * The three-run rule, the same one the pattern deck and lib/readiness.ts apply,
 * because it is the same claim: one good minute is a good minute and three in a
 * row is a skill. A run that dropped off the pace pulls the rung back to
 * learning, which is what makes this a standing rather than a score.
 */
export function rungStanding(
  runs: readonly FinderRunRecord[],
  rung: FinderRung,
): RungStanding {
  if (!runs.length) return 'new';
  const recent = runs.slice(-CLEAR_RUNS);
  if (recent.length < CLEAR_RUNS) return 'learning';
  const clear = recent.every(
    (r) => r.findsPerMin >= CLEAR_FINDS_PER_MIN && r.medianMs !== null && r.medianMs <= rung.budgetMs,
  );
  return clear ? 'clear' : 'learning';
}

/**
 * The rung today's session runs at.
 *
 * The lowest one not yet cleared, which is the same rule the metronome applies
 * to tempo: never above a pace the player has already proven. A rung that goes
 * soft therefore takes the session back down to it, and that is the intended
 * behaviour rather than a regression to work around.
 */
export function currentRung(history: Readonly<Record<string, readonly FinderRunRecord[]>>): FinderRung {
  for (const rung of RUNGS) {
    if (rungStanding(history[rung.id] ?? [], rung) !== 'clear') return rung;
  }
  return RUNGS[RUNGS.length - 1];
}

/** The median of a run's find times, or null when it found nothing. */
export function medianFindMs(times: readonly number[]): number | null {
  if (!times.length) return null;
  const sorted = [...times].sort((a, b) => a - b);
  const mid = sorted.length >> 1;
  return sorted.length % 2 ? sorted[mid] : Math.round((sorted[mid - 1] + sorted[mid]) / 2);
}
