// The exercises themselves, without a screen: what sounds, what is listened for, and when to go on.
// Shared word for word by Daily Fret and Arpely; each draws them its own way. Sound, microphone and randomness come in from outside.
import {
  INTERVALS, NOTE_GAP, ORDER, PLAYS, PLAY_EVERY, TUNES, TuneFollower, learnQuestion, midiAt, tab, tellSet, testSet,
  type HeardPair, type IntervalId, type Question, type Range, type Song, type Spot, type Tune,
} from './notes';
import { knownWith, type EarRun, type Part } from './path';
import { Turn, VOICE_OK, isSurelyString, offBy, type Held, type Hint, type Phase, type Verdict } from './turn';

export interface Sound { midi: number; at: number; sec: number }
export interface Ears {
  /** The note being held, on every frame of the microphone. */
  held?: (note: Held | null) => void;
  /** A note picked on the guitar, once. */
  picked?: (midi: number) => void;
  /** Whether the guitar is what is waited for now. It is listened for harder then, also under somebody humming along. */
  guitarNext?: () => boolean;
}
/** The app's side. While its own sound is in the room, and a little after, it must pass nothing on, and forget what it heard. */
export interface EarIo {
  /** Stops what was sounding and plays this. Seconds until it is over. */
  play(notes: readonly Sound[]): number;
  stop(): void;
  /** Null without a microphone: the player marks it himself. */
  listen: ((ears: Ears) => () => void) | null;
  rng: () => number;
  /** Calls back after so many seconds; returns how to cancel it. */
  later: (fn: () => void, sec: number) => () => void;
}

/** Outside the test everything may be heard again as often as somebody likes, before an answer as well as after it. */
export interface Replayed {
  replays: number;
  /** Sounding again because it was asked for. The app stops its clock for this. */
  replaying: boolean;
}
const FRESH: Replayed = { replays: 0, replaying: false };

abstract class Stage<S extends Replayed> {
  state: S;
  private readonly watchers = new Set<() => void>();
  private readonly timers = new Set<() => void>();
  private unlisten: (() => void) | null = null;
  protected over = false;
  protected readonly io: EarIo;
  constructor(io: EarIo, state: S) {
    this.io = io;
    this.state = state;
  }

  readonly subscribe = (fn: () => void): (() => void) => {
    this.watchers.add(fn);
    return () => this.watchers.delete(fn);
  };
  readonly get = (): S => this.state;

  /** What it leaves behind, or null when nothing was done. Asked at any moment: somebody may leave halfway. */
  abstract run(at: number): EarRun | null;

  end(): void {
    this.over = true;
    this.clear();
    this.unlisten?.();
    this.unlisten = null;
    this.io.stop();
  }

  protected set(next: Partial<S>): void {
    this.state = { ...this.state, ...next };
    for (const fn of this.watchers) fn();
  }
  protected after(sec: number, fn: () => void): void {
    const cancel = this.io.later(() => {
      this.timers.delete(cancel);
      if (!this.over) fn();
    }, sec);
    this.timers.add(cancel);
  }
  protected clear(): void {
    for (const cancel of this.timers) cancel();
    this.timers.clear();
    if (this.state.replaying) this.state = { ...this.state, replaying: false };
  }
  /** Sounds it again, instead of whatever was about to happen, and then goes on. */
  protected replay(notes: readonly Sound[], then: () => void): void {
    this.clear();
    this.set({ replays: this.state.replays + 1, replaying: true } as Partial<S>);
    this.after(this.io.play(notes), () => {
      this.set({ replaying: false } as Partial<S>);
      then();
    });
  }
  protected hear(ears: Ears): void {
    this.unlisten?.();
    this.unlisten = this.io.listen?.(ears) ?? null;
  }
}

const RING = 1.3;
const pairSound = (root: number, next: number): Sound[] => [{ midi: root, at: 0, sec: NOTE_GAP + 0.1 }, { midi: next, at: NOTE_GAP, sec: RING }];
export function songSound(song: Song, root: number, beat = 0.55): Sound[] {
  let at = 0;
  return song.notes.map((n, i) => {
    const sec = song.beats[i]! * beat, s = { midi: root + n, at, sec: sec + 0.08 };
    at += sec;
    return s;
  });
}

// ---------------------------------------------------------------- find your note

export interface FindState extends Replayed { phase: 'hum' | 'match' | 'done'; n: number; of: number; hint: Hint; there: boolean; playing: boolean }
/** Around the note that was hummed: further out each time, low and high in turn. */
const AROUND = [0, 3, -3, 6, -5, 9];
export class FindNote extends Stage<FindState> {
  private centre = 0;
  private want = 0;
  private spent: Held | null = null;
  private late = false;
  private readonly sung: number[] = [];
  constructor(io: EarIo) {
    super(io, { phase: 'hum', n: 0, of: AROUND.length, hint: null, there: false, playing: false, ...FRESH });
    this.hear({ held: (note) => this.take(note) });
  }

  again(): void {
    if (this.state.phase !== 'match' || this.state.there) return;
    this.set({ playing: true, hint: null });
    this.replay(this.wanted(), () => this.set({ playing: false }));
  }

  /** Its time is up: what was found so far is the range. */
  timeUp(): void { this.late = true; }

  /** Too high or too low to sing: that is what this step is for. */
  skip(): void {
    if (this.state.phase === 'match') this.go();
  }

  run(at: number): EarRun | null {
    if (this.state.phase !== 'done' && !this.late) return null;
    if (!this.sung.length) return this.io.listen ? null : { at, kind: 'note', quiet: true };
    return { at, kind: 'note', replays: this.state.replays, lo: Math.round(Math.min(...this.sung)) - 1, hi: Math.round(Math.max(...this.sung)) + 2 };
  }

  private take(note: Held | null): void {
    if (!note || note === this.spent || note.sec < 0.45 || this.state.there) return;
    if (isSurelyString(note)) {
      if (this.state.hint !== 'sing-first') this.set({ hint: 'sing-first' });
      return;
    }
    if (this.state.phase === 'hum') {
      if (note.sec < 0.7) return;
      this.spent = note;
      this.centre = note.midi;
      this.sung.push(note.midi);
      this.set({ there: true, hint: null });
      this.after(0.9, () => { this.set({ phase: 'match', there: false }); this.next(); });
      return;
    }
    if (this.state.phase !== 'match') return;
    const off = offBy(note.midi, this.want);
    if (Math.abs(off) <= VOICE_OK) {
      this.spent = note;
      this.sung.push(note.midi);
      this.set({ there: true, hint: null });
      this.after(0.9, () => this.go());
    } else {
      const hint: Hint = off < 0 ? 'higher' : 'lower';
      if (hint !== this.state.hint) this.set({ hint });
    }
  }
  private go(): void {
    if (this.state.n + 1 >= AROUND.length) this.set({ phase: 'done', there: false });
    else { this.set({ n: this.state.n + 1, there: false, hint: null }); this.next(); }
  }
  private next(): void {
    this.clear();
    this.want = Math.round(this.centre + AROUND[this.state.n]!);
    this.set({ playing: true, hint: null });
    this.after(this.io.play(this.wanted()), () => this.set({ playing: false }));
  }
  /** The guitar plays it in its own octave: any octave of the voice counts. */
  private wanted(): Sound[] {
    let midi = Math.round(this.want);
    while (midi < 45) midi += 12;
    while (midi > 64) midi -= 12;
    return [{ midi, at: 0, sec: 1.4 }];
  }
}

// ---------------------------------------------------------------- learn one interval

export interface LearnState extends Replayed {
  n: number;
  right: number;
  asked: number;
  question: Question;
  song: Song;
  /** 'song' and 'first' are the app sounding; then the turn; 'verdict' ends the question. */
  phase: 'song' | 'first' | Exclude<Phase, 'done'> | 'verdict';
  hint: Hint;
  fretsOff: number | null;
  verdict: Verdict | null;
  /** The second note may be drawn on the neck before it is found. */
  shape: boolean;
  quiet: boolean;
  /** No more questions: time is up, or the set is full. */
  full: boolean;
}
export const LEARN_MOST = 10;
/** With no answer for this long the first note sounds again, seconds. */
const REPEAT_AFTER = 9;
export class LearnSet extends Stage<LearnState> {
  private turn: Turn;
  private stopping = false;
  readonly part: Part;
  private readonly range: Range;
  constructor(io: EarIo, part: Part, range: Range, song: string) {
    const on = part.on!, question = learnQuestion(on, part.level, range, null, io.rng);
    super(io, {
      n: 1, right: 0, asked: 0, question, song: INTERVALS[on].songs.find((s) => s.id === song) ?? INTERVALS[on].songs[0]!,
      phase: 'song', hint: null, fretsOff: null, verdict: null, shape: part.level === 0, quiet: !io.listen, full: false, ...FRESH,
    });
    this.part = part;
    this.range = range;
    this.turn = new Turn(question);
    this.hear({ held: (note) => this.take(note), guitarNext: () => this.turn.phase === 'play-root' || this.turn.phase === 'play-next' });
  }

  start(): void { this.open(this.part.level < 3); }
  /** After this question there is no other one. */
  timeUp(): void { this.stopping = true; }

  /** What sounded last, once more. What was sung or played so far stays. */
  again(): void {
    const { phase, question: q, full } = this.state;
    if (phase === 'song') return this.open(true, true);
    if (phase !== 'verdict') return this.first(true);
    this.replay(pairSound(q.rootMidi, q.nextMidi), () => { if (!full) this.after(1.2, () => this.next()); });
  }
  /** Hear the song from this note, and go on where it was. */
  hearSong(): void { if (this.state.phase !== 'verdict') this.open(true, true); }
  useSong(id: string): void {
    const song = INTERVALS[this.part.on!].songs.find((s) => s.id === id);
    if (!song) return;
    this.set({ song });
    if (this.state.phase !== 'verdict') this.open(true);
  }

  /** Go on without waiting for the microphone. */
  skip(): void {
    if (this.state.phase === 'song' || this.state.phase === 'first') return;
    this.turn.skip();
    this.follow();
  }
  /** Without a microphone the player says how it went. */
  mark(right: boolean): void {
    if (this.state.quiet && this.state.phase !== 'verdict') this.settle({ right, off: null, sang: null, rootRight: right, guitar: null });
  }
  next(): void {
    if (this.state.phase !== 'verdict' || this.state.full) return;
    this.clear();
    const question = learnQuestion(this.part.on!, this.part.level, this.range, this.state.question, this.io.rng);
    this.turn = new Turn(question);
    this.set({ n: this.state.n + 1, question, verdict: null, hint: null, fretsOff: null, shape: this.part.level === 0 });
    this.open(false);
  }

  run(at: number): EarRun | null {
    const { asked, right, song, quiet, replays } = this.state;
    return asked ? { at, kind: 'learn', on: this.part.on, level: this.part.level, right, asked, replays, song: song.id, ...(quiet ? { quiet } : {}) } : null;
  }

  private open(withSong: boolean, asked = false): void {
    if (!withSong) return this.first();
    this.set({ phase: 'song', hint: null });
    this.sound(songSound(this.state.song, this.state.question.rootMidi), asked, () => this.after(0.9, () => this.first()));
  }
  private first(asked = false): void {
    this.set({ phase: 'first', hint: null });
    this.sound([{ midi: this.state.question.rootMidi, at: 0, sec: 1.5 }], asked, () => {
      this.set({ phase: this.turn.phase as LearnState['phase'] });
      if (!this.state.quiet) this.nudge();
    });
  }
  private sound(notes: readonly Sound[], asked: boolean, then: () => void): void {
    if (asked) return this.replay(notes, then);
    this.clear();
    this.after(this.io.play(notes), then);
  }
  private nudge(): void {
    this.after(REPEAT_AFTER, () => { if (this.state.phase === 'sing-root') this.first(); });
  }
  private take(note: Held | null): void {
    const { phase } = this.state;
    if (phase === 'song' || phase === 'first' || phase === 'verdict') return;
    if (this.turn.hear(note)) this.follow();
  }
  private follow(): void {
    const { turn } = this;
    if (turn.phase === 'done') return this.settle(turn.verdict());
    if (turn.phase !== this.state.phase) this.clear();
    this.set({ phase: turn.phase, hint: turn.hint, fretsOff: turn.fretsOff, shape: this.state.shape || (turn.phase === 'play-next' && turn.fretsOff !== null) });
  }
  private settle(verdict: Verdict): void {
    this.clear();
    const asked = this.state.asked + 1, full = this.stopping || asked >= LEARN_MOST;
    this.set({ phase: 'verdict', verdict, asked, right: this.state.right + Number(verdict.right), shape: true, hint: null, fretsOff: null, full });
    let wait = 1.8;
    if (!verdict.right) wait = this.io.play(pairSound(this.state.question.rootMidi, this.state.question.nextMidi)) + 1.6;
    if (!full) this.after(wait, () => this.next());
  }
}

// ---------------------------------------------------------------- tell them apart, and the practice test

export interface TellState extends Replayed {
  n: number;
  of: number;
  question: HeardPair;
  known: readonly IntervalId[];
  /** How often it has sounded. At most three times in the test. */
  plays: number;
  playing: boolean;
  gut: IntervalId | null;
  answer: IntervalId | null;
  /** The final answer is in, and whether it was right. Always null in the test until the end. */
  verdict: boolean | null;
  right: number;
  asked: number;
  gutRight: number;
  per: Partial<Record<IntervalId, [number, number]>>;
  test: boolean;
  full: boolean;
}
export const TELL_MOST = 12;
export class TellSet extends Stage<TellState> {
  private readonly questions: HeardPair[];
  private stopping = false;
  private mixed = 0;
  readonly part: Part;
  constructor(io: EarIo, part: Part) {
    const test = part.kind === 'test';
    const known = test ? ORDER : knownWith(part.on!);
    const questions = test ? testSet(io.rng) : tellSet(known, part.level === 0, TELL_MOST, io.rng);
    super(io, {
      n: 1, of: questions.length, question: questions[0]!, known, plays: 0, playing: false, gut: null, answer: null, verdict: null,
      right: 0, asked: 0, gutRight: 0, per: {}, test, full: false, ...FRESH,
    });
    this.part = part;
    this.questions = questions;
  }
  start(): void { this.play(); }
  timeUp(): void { if (!this.state.test) this.stopping = true; }

  /** Once more, as often as somebody likes. Only the test counts its plays. */
  again(): void {
    const { plays, test, question: q, verdict } = this.state;
    if (test || !plays) return;
    this.set({ plays: plays + 1, playing: true });
    this.replay(pairSound(q.rootMidi, q.nextMidi), () => {
      this.set({ playing: false });
      if (verdict !== null && !this.state.full) this.after(1.2, () => this.advance());
    });
    this.after(NOTE_GAP + 0.25, () => { this.heardBoth = true; });
  }
  pick(id: IntervalId): void {
    const { state: s } = this;
    if (s.test) {
      if (!s.full && s.plays > 0) this.set({ gut: s.gut ?? id, answer: id });
      return;
    }
    if (s.answer || !this.heardBoth) return;
    if (!s.gut) {
      // A second tap straight away is no second answer.
      this.heardBoth = false;
      this.clear();
      this.set({ gut: id });
      this.after(0.7, () => { this.heardBoth = true; this.play(); });
      return;
    }
    this.settle(id);
  }
  /** Test: on to the next one before its time is up. */
  next(): void {
    const { test, answer, verdict, full } = this.state;
    if (full) return;
    if (test ? answer : verdict !== null) { this.clear(); if (test) this.settle(answer!); else this.advance(); }
  }

  run(at: number): EarRun | null {
    const { asked, right, gutRight, per, test, replays } = this.state;
    if (!asked) return null;
    return test ? { at, kind: 'test', right, asked, per, mixed: this.mixed } : { at, kind: 'tell', on: this.part.on, level: this.part.level, right, asked, replays, gut: gutRight, mixed: this.mixed };
  }

  private heardBoth = false;
  private play(): void {
    const { question: q, plays, test } = this.state;
    this.set({ plays: plays + 1, playing: true });
    const sec = this.io.play(pairSound(q.rootMidi, q.nextMidi));
    this.after(NOTE_GAP + 0.25, () => { this.heardBoth = true; });
    this.after(sec, () => this.set({ playing: false }));
    if (test) this.after(PLAY_EVERY, () => (plays + 1 < PLAYS ? this.play() : this.settle(this.state.answer)));
  }
  private settle(answer: IntervalId | null): void {
    const { state: s } = this, want = s.question.interval, right = answer === want;
    this.clear();
    if (!right && answer && answer !== 'P8' && want !== 'P8') this.mixed++;
    const [r, a] = s.per[want] ?? [0, 0];
    const asked = s.asked + 1, full = asked >= s.of || this.stopping;
    this.set({
      playing: false, answer, verdict: s.test ? null : right, asked, right: s.right + Number(right), gutRight: s.gutRight + Number(s.gut === want),
      per: { ...s.per, [want]: [r + Number(right), a + 1] }, full,
    });
    if (full) return;
    if (s.test) return this.advance();
    let wait = 1.3;
    if (!right) wait = this.io.play(pairSound(s.question.rootMidi, s.question.nextMidi)) + 1.2;
    this.after(wait, () => this.advance());
  }
  private advance(): void {
    const n = this.state.n + 1;
    this.heardBoth = false;
    this.io.stop();
    this.set({ n, question: this.questions[n - 1]!, plays: 0, gut: null, answer: null, verdict: null });
    this.after(0.5, () => this.play());
  }
}

// ---------------------------------------------------------------- find a tune

export interface TuneState extends Replayed { tune: Tune; place: 0 | 1; start: Spot; at: number; best: number; last: 'right' | 'wrong' | 'again' | null; tab: Spot[] | null; peeked: boolean; playing: boolean; done: boolean; quiet: boolean }
export class TuneHunt extends Stage<TuneState> {
  private readonly follower: TuneFollower;
  constructor(io: EarIo, part: Part) {
    const tune = TUNES.find((t) => t.id === part.tune) ?? TUNES[0]!, place = part.place ?? 0, start = tune.starts[place];
    super(io, { tune, place, start, at: 0, best: 0, last: null, tab: null, peeked: false, playing: false, done: false, quiet: !io.listen, ...FRESH });
    this.follower = new TuneFollower(tune, midiAt(start));
    this.hear({ picked: (midi) => this.take(midi), guitarNext: () => true });
  }
  start(): void {
    this.clear();
    this.set({ playing: true });
    this.after(this.io.play(this.firstNote()), () => this.set({ playing: false }));
  }
  timeUp(): void {}

  /** The first note, to start from. The place in the tune is kept. */
  again(): void { this.sound(this.firstNote()); }
  /** The whole tune, for somebody who doesn't have it in their head. */
  hearTune(): void { this.sound(songSound(this.state.tune as unknown as Song, midiAt(this.state.start), 0.5)); }
  restart(): void {
    if (this.state.done) return;
    this.follower.restart();
    this.set({ at: 0, last: null });
    this.start();
  }
  peek(): void { this.set({ tab: tab(this.state.tune, this.state.place), peeked: this.state.peeked || !this.state.done }); }
  /** Without a microphone the player says he found it. */
  mark(): void { if (this.state.quiet) this.set({ done: true, best: this.state.tune.notes.length, at: this.state.tune.notes.length }); }

  run(at: number): EarRun | null {
    const { tune, place, best, peeked, quiet, replays } = this.state;
    return best ? { at, kind: 'tune', tune: tune.id, place, right: best, asked: tune.notes.length, replays, ...(peeked ? { peeked } : {}), ...(quiet ? { quiet } : {}) } : null;
  }

  private firstNote(): Sound[] { return [{ midi: midiAt(this.state.start), at: 0, sec: 1.4 }]; }
  private sound(notes: Sound[]): void {
    this.set({ playing: true });
    this.replay(notes, () => this.set({ playing: false }));
  }
  private take(midi: number): void {
    if (this.state.done) return;
    const last = this.follower.hear(midi);
    this.set({ at: this.follower.at, best: this.follower.best, last, done: this.follower.done });
  }
}

