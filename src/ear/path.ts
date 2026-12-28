// The way through Grade 1 ear training: what today is for, and when to move on.
// Shared word for word by Daily Fret and Arpely. Pure: time is an argument.
//
// Progress is a log of finished parts. Where somebody stands is worked out from it every time, so two devices only have to put their logs together.
import { INTERVALS, ORDER, TUNES, type IntervalId, type Range } from './notes';

export type StepKind = 'about' | 'note' | 'learn' | 'tell' | 'test';
export interface EarRun {
  /** When it ended, epoch ms. Its key in the log. */
  at: number;
  kind: StepKind | 'tune' | 'go';
  /** The interval being learned, or the newest one being told apart. */
  on?: IntervalId;
  level?: number;
  right?: number;
  asked?: number;
  /** Tell apart: how many first answers were right. */
  gut?: number;
  /** Tell apart: 4ths taken for 5ths and the other way round. */
  mixed?: number;
  /** How often it was asked to sound again. It never counts against anyone; needing fewer is progress. */
  replays?: number;
  /** Done without the microphone, marked by the player. */
  quiet?: boolean;
  /** The song that carried the interval. */
  song?: string;
  lo?: number;
  hi?: number;
  tune?: string;
  place?: 0 | 1;
  /** Tune: the tab was opened, so it was not found by ear. */
  peeked?: boolean;
  /** Test: right and asked per interval. */
  per?: Partial<Record<IntervalId, [number, number]>>;
  /** Go: the step chosen by hand. */
  to?: number;
}
export type EarLog = Record<string, EarRun>;

export interface Step { kind: StepKind; on?: IntervalId }
/** One interval at a time, each told apart from the ones before it, then the test. */
export const STEPS: readonly Step[] = [
  { kind: 'about' }, { kind: 'note' },
  { kind: 'learn', on: 'P5' }, { kind: 'learn', on: 'P4' }, { kind: 'tell', on: 'P4' },
  { kind: 'learn', on: 'P8' }, { kind: 'tell', on: 'P8' }, { kind: 'test' },
];

export const LEARN_LEVELS = 4, TELL_LEVELS = 2;
export const PASS = 0.8;
/** Good enough to go on after `TRIES` sets on one level: being stuck teaches nothing. */
const CLOSE = 0.6, TRIES = 3, ENOUGH_SETS = 10, LEAST_ASKED = 3;
const DAY = 86_400_000;
const RUSTY_DAYS = 6;
/** Mixing up 4ths and 5ths this often in one set goes back to singing them. */
export const MIXED_UP = 3;
export const TEST_PASSES = 2;

const FIELDS: readonly (keyof EarRun)[] = ['level', 'right', 'asked', 'gut', 'mixed', 'lo', 'hi', 'to'];
const KINDS: readonly EarRun['kind'][] = ['about', 'note', 'learn', 'tell', 'test', 'tune', 'go'];
/** A run from a cloud copy or a file; null when it can't be trusted. */
export function readRun(raw: unknown): EarRun | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as EarRun;
  if (!Number.isFinite(r.at) || r.at <= 0 || !KINDS.includes(r.kind)) return null;
  if (FIELDS.some((f) => r[f] !== undefined && !Number.isFinite(r[f]))) return null;
  if (r.on !== undefined && !ORDER.includes(r.on)) return null;
  if ((r.kind === 'learn' || r.kind === 'tell') && r.on === undefined) return null;
  if (r.kind === 'go' && !(r.to! >= 0 && r.to! < STEPS.length)) return null;
  return r;
}

/** Two logs put together. The same object when the other adds nothing. */
export function mergeLogs(mine: EarLog | undefined, theirs: unknown): EarLog {
  const own = mine ?? {};
  if (!theirs || typeof theirs !== 'object') return own;
  const added = Object.entries(theirs as EarLog).filter(([k, r]) => !(k in own) && readRun(r));
  return added.length ? { ...own, ...Object.fromEntries(added) } : own;
}
/** Fields without a value are left out: a cloud copy may refuse them. */
const tidy = (r: EarRun): EarRun => Object.fromEntries(Object.entries(r).filter(([, v]) => v !== undefined)) as unknown as EarRun;
/** Adding a run twice is harmless: its time and kind are its key. */
export const addRuns = (log: EarLog | undefined, runs: readonly EarRun[]): EarLog =>
  ({ ...log, ...Object.fromEntries(runs.map((r) => [`${r.at.toString(36)}-${r.kind}`, tidy(r)])) });

export interface Standing {
  /** Index in STEPS; STEPS.length when the grade is done. */
  step: number;
  level: number;
  range: Range | null;
  /** The song last used for each interval, and whether it is time for another. */
  song: Partial<Record<IntervalId, string>>;
  tryAnother: Partial<Record<IntervalId, boolean>>;
  /** What to do again before the questions go on, and why. */
  again: { kind: 'learn' | 'tell'; on: IntervalId; why: string }[];
  /** Days since the last time, or null. */
  away: number | null;
  /** First answers right in the latest set of telling apart, as a share. */
  gut: number | null;
  testsPassed: number;
  runs: EarRun[];
}

const MIXED: Standing['again'] = (['P4', 'P5'] as const).map((on) => ({ kind: 'learn', on, why: `Sing the ${INTERVALS[on].short} again: the 4th and 5th got mixed up` }));
/** A test that went badly says what to work on. Another test the next day would teach nothing. */
function afterTest(r: EarRun): Standing['again'] {
  const went = (on: IntervalId) => { const [right, asked] = r.per?.[on] ?? [0, 0]; return asked ? right / asked : 1; };
  const weakest = [...ORDER].sort((a, b) => went(a) - went(b))[0]!;
  const sing = (r.mixed ?? 0) >= MIXED_UP ? MIXED : [{ kind: 'learn' as const, on: weakest, why: `Sing the ${INTERVALS[weakest].short} again: the test found it hardest` }];
  return [...sing, { kind: 'tell', on: 'P8', why: 'Tell them apart once more, then the test again' }];
}

/** Two short sets of the same exercise, as one. */
const together = (a: EarRun, b: EarRun): EarRun => {
  const sum = (f: 'right' | 'asked' | 'gut' | 'mixed') => (a[f] ?? 0) + (b[f] ?? 0);
  return { ...b, right: sum('right'), asked: sum('asked'), gut: sum('gut'), mixed: sum('mixed'), ...((a.quiet || b.quiet) && { quiet: true }) };
};

const dayOf = (at: number): number => {
  const d = new Date(at);
  return Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())) / DAY);
};
const share = (r: EarRun): number => (r.asked ? (r.right ?? 0) / r.asked : 0);

export function standing(log: EarLog | undefined, now: number): Standing {
  const runs = Object.values(log ?? {}).map(readRun).filter((r): r is EarRun => r !== null && r.at <= now + DAY).sort((a, b) => a.at - b.at);
  const s: Standing = { step: 0, level: 0, range: null, song: {}, tryAnother: {}, again: [], away: null, gut: null, testsPassed: 0, runs };
  let here: EarRun[] = [], sets = 0;
  const enter = (step: number) => { s.step = step; s.level = 0; here = []; sets = 0; s.again = []; };
  const testDays = new Set<number>();
  const weak: Partial<Record<IntervalId, number>> = {};
  // A minute is over after two or three answers. Too few to judge by, so they wait for the next ones.
  let few: EarRun | null = null;
  for (const run of runs) {
    let r = run;
    if ((r.kind === 'learn' || r.kind === 'tell') && r.asked && r.asked < LEAST_ASKED) {
      if (few && few.kind === r.kind && few.on === r.on && few.level === r.level) r = together(few, r);
      few = r.asked! < LEAST_ASKED ? r : null;
    }
    if (r.kind === 'go') { few = null; enter(r.to!); continue; }
    if (r.kind === 'note' && r.lo !== undefined && r.hi !== undefined && r.hi - r.lo >= 3) s.range = { lo: r.lo, hi: r.hi };
    const counts = (r.asked ?? 0) >= LEAST_ASKED;
    if (counts && s.again[0]?.kind === r.kind && s.again[0].on === r.on) s.again.shift();
    if (r.kind === 'learn' && counts) {
      if (r.song && r.song !== s.song[r.on!]) { s.song[r.on!] = r.song; weak[r.on!] = 0; s.tryAnother[r.on!] = false; }
      weak[r.on!] = share(r) < CLOSE ? (weak[r.on!] ?? 0) + 1 : 0;
      s.tryAnother[r.on!] = weak[r.on!]! >= 2;
    }
    if (r.kind === 'tell' && counts) {
      s.gut = (r.gut ?? 0) / r.asked!;
      if ((r.mixed ?? 0) >= MIXED_UP) s.again = [...MIXED];
    }
    if (r.kind === 'test' && r.asked === 20) s.again = share(r) >= PASS ? [] : afterTest(r);
    if (r.kind === 'test' && share(r) >= PASS && r.asked === 20) testDays.add(dayOf(r.at));
    s.testsPassed = testDays.size;
    const step = STEPS[s.step];
    if (!step || r.kind !== step.kind || (step.on && r.on !== step.on)) continue;
    if (step.kind === 'about' || step.kind === 'note') { enter(s.step + 1); continue; }
    if (step.kind === 'test') { if (testDays.size >= TEST_PASSES) enter(s.step + 1); continue; }
    if (!counts) continue;
    sets++;
    if ((r.level ?? 0) < s.level) continue;
    here.push(r);
    const last = step.kind === 'learn' ? LEARN_LEVELS - 1 : TELL_LEVELS - 1;
    // Marked by yourself is worth half: it takes two good ones. The last level has to be good on two days.
    const good = here.filter((h) => share(h) >= PASS);
    const worth = good.reduce((sum, h) => sum + (h.quiet ? 0.5 : 1), 0);
    const passed = s.level < last ? worth >= 1 : worth >= 2 && new Set(good.map((h) => dayOf(h.at))).size >= 2;
    const recent = here.slice(-TRIES);
    const close = recent.length === TRIES && (s.level < last || new Set(recent.map((h) => dayOf(h.at))).size >= 2) && recent.reduce((sum, h) => sum + share(h), 0) / TRIES >= CLOSE;
    if (passed || close || sets >= ENOUGH_SETS) {
      if (s.level >= last || sets >= ENOUGH_SETS) enter(s.step + 1);
      else { s.level++; here = []; }
    }
  }
  const lastRun = runs.filter((r) => r.kind !== 'go').at(-1);
  if (lastRun) s.away = Math.max(0, dayOf(now) - dayOf(lastRun.at));
  return s;
}

export interface Part { kind: StepKind | 'tune'; on?: IntervalId; level: number; seconds: number; why: string; tune?: string; place?: 0 | 1 }

const LEARN_WHY = ['with the shape on screen', 'without looking', 'on other strings', 'anywhere on the neck'];

/** The tune to look for: the first one not yet found in both places. After all of them, round again. */
export function nextTune(runs: readonly EarRun[]): { tune: string; place: 0 | 1 } {
  const found = runs.filter((r) => r.kind === 'tune' && !r.peeked && r.asked && r.right === r.asked);
  for (const place of [0, 1] as const)
    for (const t of TUNES) if (!found.some((r) => r.tune === t.id && (r.place ?? 0) === place)) return { tune: t.id, place };
  return { tune: TUNES[found.length % TUNES.length]!.id, place: (found.length % 2) as 0 | 1 };
}

function main(s: Standing, seconds: number): Part {
  const step = STEPS[s.step];
  if (!step) {
    // The grade is done: a different part each time, so none of it fades.
    const on = [...ORDER, null][s.runs.filter((r) => r.kind === 'learn' || r.kind === 'tell').length % 4];
    return { kind: on ? 'learn' : 'tell', on: on ?? 'P8', level: on ? LEARN_LEVELS - 1 : TELL_LEVELS - 1, seconds, why: 'Keep them sharp' };
  }
  if (step.kind === 'about') return { kind: 'about', level: 0, seconds, why: 'What a root and a fifth are' };
  if (step.kind === 'note') return { kind: 'note', level: 0, seconds, why: 'Match a note with your voice' };
  const again = s.again[0];
  if (again && (step.kind === 'tell' || step.kind === 'test')) return { ...again, level: (again.kind === 'learn' ? LEARN_LEVELS : TELL_LEVELS) - 1, seconds };
  if (step.kind === 'test') return { kind: 'test', level: 0, seconds, why: 'A practice test, like the real one' };
  const rusty = (s.away ?? 0) >= RUSTY_DAYS && s.level > 0;
  const level = rusty ? s.level - 1 : s.level;
  const back = rusty ? 'Warm up again: ' : '';
  if (step.kind === 'tell') return { kind: 'tell', on: step.on!, level, seconds, why: `${back}${level === 0 ? 'Tell them apart from one note' : 'Same distances, new first notes'}` };
  return { kind: 'learn', on: step.on!, level, seconds, why: `${back}Sing the ${INTERVALS[step.on!].short}, ${LEARN_WHY[level]}` };
}

/** Today's practice. Ten minutes is half singing and half a tune; a short one does one of them, with the tune every third time. */
export function today(log: EarLog | undefined, now: number, seconds: number): Part[] {
  const s = standing(log, now);
  const first = main(s, seconds);
  const tune: Part = { kind: 'tune', level: 0, seconds, why: 'Find a tune by ear', ...nextTune(s.runs) };
  if (first.kind === 'about') return [{ ...first, seconds: 60 }, { ...main({ ...s, step: 1 }, seconds), seconds: Math.max(60, seconds - 60) }];
  if (first.kind === 'note' || first.kind === 'test') return [first];
  if (seconds >= 480) return [{ ...first, seconds: seconds / 2 }, { ...tune, seconds: seconds / 2 }];
  const last = s.runs.filter((r) => r.kind === 'tune' || r.kind === 'learn' || r.kind === 'tell').slice(-2);
  return last.length === 2 && last.every((r) => r.kind !== 'tune') ? [tune] : [first];
}

/** Which song to offer for an interval, given what has been failing. */
export function songFor(s: Standing, on: IntervalId): string {
  const songs = INTERVALS[on].songs, now = Math.max(0, songs.findIndex((x) => x.id === s.song[on]));
  return songs[s.tryAnother[on] ? (now + 1) % songs.length : now]!.id;
}
/** The intervals met so far, oldest first, as the tell-apart step uses them. */
export const knownWith = (on: IntervalId): IntervalId[] => ORDER.slice(0, ORDER.indexOf(on) + 1);
