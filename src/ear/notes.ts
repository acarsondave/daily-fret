// Intervals, where they sit on the neck, the songs that carry them, and the tunes to find by ear.
// Shared word for word by Daily Fret and Arpely. Pure: randomness is an argument.

export type IntervalId = 'P5' | 'P4' | 'P8';
/** Six is the thickest string. */
export type GuitarString = 1 | 2 | 3 | 4 | 5 | 6;
export interface Spot { string: GuitarString; fret: number }

export interface Song {
  id: string;
  name: string;
  /** Semitones from the first note. Only the two notes of the interval where the melody is still in copyright. */
  notes: readonly number[];
  /** Length of each note, in beats. */
  beats: readonly number[];
}

export interface Interval { id: IntervalId; semitones: number; name: string; short: string; songs: readonly Song[] }

export const INTERVALS: Readonly<Record<IntervalId, Interval>> = {
  P5: {
    id: 'P5', semitones: 7, name: 'perfect 5th', short: '5th',
    songs: [
      { id: 'twinkle', name: 'Twinkle Twinkle', notes: [0, 0, 7, 7], beats: [1, 1, 1, 2] },
      { id: 'star-wars', name: 'Star Wars', notes: [0, 7], beats: [2, 2] },
    ],
  },
  P4: {
    id: 'P4', semitones: 5, name: 'perfect 4th', short: '4th',
    songs: [
      { id: 'auld-lang-syne', name: 'Auld Lang Syne', notes: [0, 5, 5, 5, 9], beats: [1, 1.5, 0.5, 1, 2] },
      { id: 'bride', name: 'Here Comes the Bride', notes: [0, 5, 5, 5], beats: [1, 0.75, 0.25, 2] },
      { id: 'amazing-grace', name: 'Amazing Grace', notes: [0, 5, 9, 5, 9], beats: [1, 2, 0.5, 0.5, 2] },
    ],
  },
  P8: {
    id: 'P8', semitones: 12, name: 'octave', short: 'octave',
    songs: [
      { id: 'rainbow', name: 'Over the Rainbow', notes: [0, 12], beats: [2, 2] },
      { id: 'ball-game', name: 'Take Me Out to the Ball Game', notes: [0, 12, 9, 7, 4, 7], beats: [2, 1, 1, 1, 1, 3] },
    ],
  },
};
export const ORDER: readonly IntervalId[] = ['P5', 'P4', 'P8'];

const OPEN: Readonly<Record<GuitarString, number>> = { 6: 40, 5: 45, 4: 50, 3: 55, 2: 59, 1: 64 };
export const midiAt = (at: Spot): number => OPEN[at.string] + at.fret;

const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
export const noteName = (midi: number): string => NAMES[((Math.round(midi) % 12) + 12) % 12]!;
export const hzOf = (midi: number, a4 = 440): number => a4 * 2 ** ((midi - 69) / 12);

/** Where the second note of an interval sits: the next string for a 4th or 5th, two strings over for an octave. */
export function shape(interval: IntervalId, root: Spot): Spot | null {
  const string = root.string - (interval === 'P8' ? 2 : 1);
  if (string < 1) return null;
  const fret = midiAt(root) + INTERVALS[interval].semitones - OPEN[string as GuitarString];
  return { string: string as GuitarString, fret };
}

/** The shape in words, as frets up from the first note. */
export function shapeWords(interval: IntervalId, root: Spot): string {
  const up = (shape(interval, root)?.fret ?? root.fret) - root.fret;
  const where = interval === 'P8' ? 'Two strings over' : 'Next string';
  return up === 0 ? `${where}, same fret` : `${where}, ${up} fret${up === 1 ? '' : 's'} up`;
}

/** The strings the first note may be on. One pair of strings to begin with, then the others, then all of them. */
export function rootStrings(interval: IntervalId, level: number): GuitarString[] {
  if (level <= 1) return [5];
  const others: GuitarString[] = interval === 'P8' ? [6, 4, 3] : [6, 4, 3, 2];
  return level === 2 ? others : [5, ...others];
}

export interface Question { interval: IntervalId; root: Spot; next: Spot; rootMidi: number; nextMidi: number }

export function questionAt(interval: IntervalId, root: Spot): Question {
  const next = shape(interval, root)!;
  return { interval, root, next, rootMidi: midiAt(root), nextMidi: midiAt(next) };
}

const pick = <T,>(from: readonly T[], rng: () => number): T => from[Math.min(from.length - 1, Math.floor(rng() * from.length))]!;

/** The range somebody sings in, MIDI. Any octave counts, so it only has to hold the notes once. */
export interface Range { lo: number; hi: number }
export const FIRST_RANGE: Range = { lo: 45, hi: 62 };

/** How far a pair of notes sticks out of the range, in the octave where it fits best. */
function strain(q: Question, range: Range): number {
  let best = Infinity;
  for (let shift = -24; shift <= 24; shift += 12)
    best = Math.min(best, Math.max(0, range.lo - (q.rootMidi + shift)) + Math.max(0, q.nextMidi + shift - range.hi));
  return best;
}

/** One question to sing and then find: easy to reach on the neck, inside the singer's range, and not the last one again. */
export function learnQuestion(interval: IntervalId, level: number, range: Range, last: Question | null, rng: () => number): Question {
  const all: Question[] = [];
  for (const string of rootStrings(interval, level))
    for (let fret = 1; fret <= 8; fret++) all.push(questionAt(interval, { string, fret }));
  const easiest = Math.min(...all.map((q) => strain(q, range)));
  const fits = all.filter((q) => strain(q, range) <= easiest + 1);
  const fresh = fits.filter((q) => q.rootMidi !== last?.rootMidi && (level < 2 || q.root.string !== last?.root.string));
  return pick(fresh.length ? fresh : fits, rng);
}

/** The first notes of the real test run from F#2 to E4. */
export const EAR_LO = 42, EAR_HI = 64;
export interface HeardPair { interval: IntervalId; rootMidi: number; nextMidi: number }
const pair = (interval: IntervalId, rootMidi: number): HeardPair => ({ interval, rootMidi, nextMidi: rootMidi + INTERVALS[interval].semitones });

function shuffle<T>(items: readonly T[], rng: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.min(i, Math.floor(rng() * (i + 1)));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

/** Never the same first note twice running, unless the whole set keeps one. */
function roots(count: number, same: boolean, rng: () => number): number[] {
  const one = 45 + Math.floor(rng() * 12);
  const out: number[] = [];
  while (out.length < count) {
    const next = EAR_LO + Math.floor(rng() * (EAR_HI - EAR_LO + 1));
    if (same) out.push(one);
    else if (next !== out.at(-1)) out.push(next);
  }
  return out;
}

/** A set for telling intervals apart. The newest one comes up as often as the others put together, or evenly with one other. */
export function tellSet(known: readonly IntervalId[], sameRoot: boolean, count: number, rng: () => number): HeardPair[] {
  const newest = known.at(-1)!, others = known.slice(0, -1);
  const kinds = Array.from({ length: count }, (_, i) => (i % 2 === 0 || !others.length ? newest : others[(i >> 1) % others.length]!));
  const from = roots(count, sameRoot, rng);
  return shuffle(kinds, rng).map((k, i) => pair(k, from[i]!));
}

export const TEST_QUESTIONS = 20;
/** Twenty questions, mostly 5ths and 4ths, at least three octaves, first notes over the whole range of the real test. */
export function testSet(rng: () => number): HeardPair[] {
  const octaves = 3 + Math.floor(rng() * 2), fifths = 8 + Math.floor(rng() * 2);
  const kinds = Array.from({ length: TEST_QUESTIONS }, (_, i): IntervalId => (i < octaves ? 'P8' : i < octaves + fifths ? 'P5' : 'P4'));
  const from = roots(TEST_QUESTIONS, false, rng);
  return shuffle(kinds, rng).map((k, i) => pair(k, from[i]!));
}
/** Seconds: from the first note to the second, and from one play to the next. */
export const NOTE_GAP = 1.4, PLAY_EVERY = 6, PLAYS = 3;

export interface Tune {
  id: string;
  name: string;
  /** Semitones from the first note. All of them long out of copyright. */
  notes: readonly number[];
  beats: readonly number[];
  /** Beats in a bar, and beats before the first bar line. */
  bar: readonly [number, number];
  /** Two places to start: with the first finger, then with the little finger. The hand stays where it is. */
  starts: readonly [Spot, Spot];
}

const HIGH: readonly [Spot, Spot] = [{ string: 3, fret: 5 }, { string: 4, fret: 10 }];
export const TUNES: readonly Tune[] = [
  {
    id: 'mary', name: 'Mary Had a Little Lamb', starts: HIGH, bar: [4, 0],
    notes: [0, -2, -4, -2, 0, 0, 0, -2, -2, -2, 0, 3, 3, 0, -2, -4, -2, 0, 0, 0, 0, -2, -2, 0, -2, -4],
    beats: [1, 1, 1, 1, 1, 1, 2, 1, 1, 2, 1, 1, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 4],
  },
  {
    id: 'twinkle', name: 'Twinkle Twinkle', starts: HIGH, bar: [4, 0],
    notes: [0, 0, 7, 7, 9, 9, 7, 5, 5, 4, 4, 2, 2, 0],
    beats: [1, 1, 1, 1, 1, 1, 2, 1, 1, 1, 1, 1, 1, 2],
  },
  {
    id: 'birthday', name: 'Happy Birthday', starts: HIGH, bar: [3, 1],
    notes: [0, 0, 2, 0, 5, 4, 0, 0, 2, 0, 7, 5, 0, 0, 12, 9, 5, 4, 2, 10, 10, 9, 5, 7, 5],
    beats: [0.75, 0.25, 1, 1, 1, 2, 0.75, 0.25, 1, 1, 1, 2, 0.75, 0.25, 1, 1, 1, 1, 2, 0.75, 0.25, 1, 1, 1, 2],
  },
  {
    id: 'auld', name: 'Auld Lang Syne', starts: [{ string: 4, fret: 5 }, { string: 5, fret: 10 }], bar: [4, 1],
    notes: [0, 5, 5, 5, 9, 7, 5, 7, 9, 5, 5, 9, 12, 14],
    beats: [1, 1.5, 0.5, 1, 1, 1.5, 0.5, 1, 1, 1.5, 0.5, 1, 1, 3],
  },
];

/** The tune written out in one position: the first finger's fret and the three or four after it. */
export function tab(tune: Tune, place: 0 | 1): Spot[] {
  const start = tune.starts[place], from = place === 0 ? start.fret : start.fret - 3;
  return tune.notes.map((n) => {
    const midi = midiAt(start) + n;
    for (const reach of [0, 1])
      for (const string of [6, 5, 4, 3, 2, 1] as const) {
        const fret = midi - OPEN[string];
        if (fret >= from - reach && fret <= from + 3 + reach) return { string, fret };
      }
    throw new Error(`${tune.id} leaves its position`);
  });
}

/** Which notes a bar line comes before. */
export function barLines(tune: Tune): boolean[] {
  let beat = -tune.bar[1];
  return tune.beats.map((b, i) => {
    const line = i > 0 && beat >= 0 && beat % tune.bar[0] === 0;
    beat += b;
    return line;
  });
}

/**
 * Follows somebody finding a tune. Hunting is the exercise, so a wrong note only waits; it never sends them back.
 * One missed note in a row is let through, and any number of repeats: a right note the microphone lost is worse than a gap.
 */
export class TuneFollower {
  /** How many notes of the tune are right so far, from its start. */
  at = 0;
  best = 0;
  wrong = 0;
  private shift: number | null = null;
  private recent: number[] = [];
  private readonly tune: Tune;
  private readonly startMidi: number;
  constructor(tune: Tune, startMidi: number) {
    this.tune = tune;
    this.startMidi = startMidi;
  }

  get done(): boolean {
    return this.at >= this.tune.notes.length;
  }

  /** What the note did: moved the tune on, was not the next one, or started it again. */
  hear(midi: number): 'right' | 'wrong' | 'again' {
    const { notes } = this.tune;
    const from = midi - this.startMidi;
    if (this.done) this.restart();
    this.recent = [...this.recent.slice(-2), from];
    if (this.shift === null) {
      if (from % 12 !== 0) return this.miss();
      this.shift = from;
    }
    const is = (i: number) => i < notes.length && from - this.shift! === notes[i];
    if (is(this.at)) return this.step(1);
    // The same note picked again before the last one died can sound like one long note.
    let after = this.at;
    while (this.at > 0 && after < notes.length && notes[after] === notes[this.at - 1]) after++;
    if (is(after)) return this.step(after - this.at + 1);
    if (is(this.at + 1) && notes[this.at + 1] !== notes[this.at]) return this.step(2);
    if (this.at >= 3 && this.recent.length === 3 && this.recent.every((n, i) => n - this.recent[0]! === notes[i]! - notes[0]! && (n - notes[i]!) % 12 === 0)) {
      this.shift = this.recent[0]!;
      this.at = 3;
      return 'again';
    }
    return this.miss();
  }

  restart(): void {
    this.at = 0;
    this.shift = null;
    this.recent = [];
  }

  private step(by: number): 'right' {
    this.at += by;
    this.best = Math.max(this.best, this.at);
    return 'right';
  }

  private miss(): 'wrong' {
    this.wrong++;
    return 'wrong';
  }
}
