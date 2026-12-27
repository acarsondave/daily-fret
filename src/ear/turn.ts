// One question: sing the first note, sing the interval, then play both on the guitar to check.
// Shared word for word by Daily Fret and Arpely. Pure: it is fed the notes the engine holds.
import { INTERVALS, ORDER, type IntervalId, type Question } from './notes';

/** The part of the engine's held note this needs. The same object grows while the note lasts. */
export interface Held {
  readonly midi: number;
  readonly sec: number;
  /** 0 is surely a string, 1 surely a voice. */
  readonly voice: number;
}

/** Sung or hummed notes may be this far off, in semitones. 40 cents flat is a beginner on the right note. */
export const VOICE_OK = 0.65;
/** A fretted note is on its fret or on another one; this leaves room for a guitar that is out of tune. */
export const STRING_OK = 0.6;
const SUNG_SEC = 0.45, PLAYED_SEC = 0.28, LIKELY_SEC = 0.55;
/**
 * Where a string ends and a voice begins. In whole questions put together from real recordings, 97 to 99 sung answers in a hundred counted and
 * 93 to 97 were finished on the guitar. Somebody who only hums at the guitar's turn gets past one note 5 to 12 times in a hundred and past
 * both 2 to 3 times. Stricter would refuse more real guitar notes, which is worse; what was sung is judged before this either way.
 */
const SURE_STRING = 0.1, LIKELY_STRING = 0.3, SURE_VOICE = 0.9;
export const isSung = (n: Held): boolean => n.voice >= LIKELY_STRING;
export const isSurelyString = (n: Held): boolean => n.voice <= SURE_STRING;
/** A likely string is given longer than a sure one: most voices show by then. */
export const isPlayed = (n: Held): boolean => (n.voice <= SURE_STRING && n.sec >= PLAYED_SEC) || (n.voice < LIKELY_STRING && n.sec >= LIKELY_SEC);

/** After this many different notes that were not the first one, go on: he will hear it on the guitar. */
const ROOT_TRIES = 4;

/** How far `midi` is from `want` in the nearest octave, semitones: minus is low. */
export function offBy(midi: number, want: number): number {
  const d = (((midi - want) % 12) + 12) % 12;
  return d > 6 ? d - 12 : d;
}

export type Phase = 'sing-root' | 'sing-next' | 'play-root' | 'play-next' | 'done';
export type Hint = 'higher' | 'lower' | 'sing-first' | 'same-note' | null;

export interface Verdict {
  /** The interval was sung right. This is what the question is scored on. */
  right: boolean;
  /** How far the sung interval was off, semitones; minus is low. Null when nothing was sung. */
  off: number | null;
  /** Which other interval was sung instead, if it was one. */
  sang: IntervalId | null;
  /** The first note was matched. */
  rootRight: boolean;
  /** Both notes were found on the guitar with no wrong one before them. Null when the guitar was skipped. */
  guitar: boolean | null;
}

/** How far a sung second note is from the interval, measured from the note given and from the note actually sung: the kinder one counts. */
export function judgeSung(interval: IntervalId, rootMidi: number, sungRoot: number | null, sung: number): number {
  const up = INTERVALS[interval].semitones;
  if (interval === 'P8') {
    // Any octave would make the first note its own octave, so this one has to go up from what was sung.
    return sungRoot === null ? offBy(sung, rootMidi) : sung - sungRoot - up;
  }
  const fromGiven = offBy(sung, rootMidi + up);
  const fromSung = sungRoot === null ? fromGiven : offBy(sung, sungRoot + up);
  return Math.abs(fromSung) < Math.abs(fromGiven) ? fromSung : fromGiven;
}

export class Turn {
  phase: Phase = 'sing-root';
  hint: Hint = null;
  /** What was sung and played, for the picture; null until heard. */
  sungRoot: number | null = null;
  sungNext: number | null = null;
  /** The last wrong note on the guitar, in frets from the right one; null after a right one. */
  fretsOff: number | null = null;
  rootRight = false;
  private missedOnGuitar = false;
  private played = false;
  private playedRoot = 0;
  private spent: Held | null = null;
  private tries: Held[] = [];
  readonly question: Question;
  constructor(question: Question) {
    this.question = question;
  }

  /** The note being held now, or null. Returns true when the picture changed. */
  hear(note: Held | null): boolean {
    if (!note || note === this.spent || this.phase === 'done') return false;
    const before = `${this.phase}${this.hint}${this.sungNext}${this.fretsOff}`;
    if (this.phase === 'sing-root') this.singRoot(note);
    else if (this.phase === 'sing-next') this.singNext(note);
    else this.play(note);
    return before !== `${this.phase}${this.hint}${this.sungNext}${this.fretsOff}`;
  }

  /** The first note could not be matched, or the player would rather go on. */
  skipRoot(): void {
    if (this.phase === 'sing-root') this.to('sing-next', null);
  }

  /** Nothing was sung, or the guitar is out of reach: go to the next part with what there is. */
  skip(): void {
    if (this.phase === 'sing-root') this.skipRoot();
    else if (this.phase === 'sing-next') this.to('play-root', null);
    else this.to('done', null);
  }

  /** Somebody who sings the song on is still right: a right answer stays, a wrong one may be put right. */
  private get sungRight(): boolean {
    return this.sungNext !== null && Math.abs(judgeSung(this.question.interval, this.question.rootMidi, this.sungRoot, this.sungNext)) <= VOICE_OK;
  }

  verdict(): Verdict {
    const { interval, rootMidi } = this.question;
    const off = this.sungNext === null ? null : judgeSung(interval, rootMidi, this.sungRoot, this.sungNext);
    const right = this.sungRight;
    const sang = right || off === null ? null : (ORDER.find((o) => o !== interval && o !== 'P8' && Math.abs(judgeSung(o, rootMidi, this.sungRoot, this.sungNext!)) <= VOICE_OK) ?? null);
    return { right, off, sang, rootRight: this.rootRight, guitar: this.played ? !this.missedOnGuitar : null };
  }

  private to(phase: Phase, used: Held | null): void {
    this.phase = phase;
    this.spent = used;
    this.hint = null;
    this.fretsOff = null;
  }

  private singRoot(note: Held): void {
    if (note.sec < SUNG_SEC) return;
    if (!isSung(note)) {
      this.hint = 'sing-first';
      return;
    }
    const off = offBy(note.midi, this.question.rootMidi);
    if (Math.abs(off) <= VOICE_OK) {
      this.sungRoot = note.midi;
      this.rootRight = true;
      this.to('sing-next', note);
      return;
    }
    this.hint = off < 0 ? 'higher' : 'lower';
    if (!this.tries.includes(note)) this.tries.push(note);
    if (this.tries.length >= ROOT_TRIES) {
      this.sungRoot = note.midi;
      this.to('sing-next', note);
    }
  }

  private singNext(note: Held): void {
    if (note.sec < SUNG_SEC) return;
    if (!isSung(note)) {
      this.hint = 'sing-first';
      return;
    }
    // The first note was skipped: an octave is judged from the one that was heard. That note itself, or one below it, is only the start.
    if (this.sungRoot === null && this.question.interval === 'P8' && Math.abs(offBy(note.midi, this.question.rootMidi)) <= VOICE_OK) {
      const up = note.midi - this.question.rootMidi > 6;
      this.sungRoot = up ? note.midi - 12 : note.midi;
    }
    if (this.sungRoot !== null && Math.abs(note.midi - this.sungRoot) < 0.8) {
      this.hint = 'same-note';
      return;
    }
    this.sungNext = note.midi;
    this.to('play-root', note);
  }

  private play(note: Held): void {
    const { question: q } = this;
    // Until the guitar starts, a second go at the sung note replaces a wrong one.
    if (this.phase === 'play-root' && note.voice >= SURE_VOICE && note.sec >= SUNG_SEC) {
      if (!this.sungRight && (this.sungRoot === null || Math.abs(note.midi - this.sungRoot) >= 0.8)) this.sungNext = note.midi;
      return;
    }
    if (!isPlayed(note)) return;
    const want = this.phase === 'play-root' ? q.rootMidi : q.nextMidi;
    const exact = this.phase === 'play-next' && q.interval === 'P8';
    const off = exact ? note.midi - this.playedRoot - 12 : offBy(note.midi, want);
    if (Math.abs(off) <= STRING_OK) {
      this.played = true;
      if (this.phase === 'play-root') {
        this.playedRoot = note.midi;
        this.to('play-next', note);
      } else this.to('done', note);
      return;
    }
    // The right second note says the first one was played and went unheard. (An octave can't: it is the first note's own name.)
    if (this.phase === 'play-root' && q.interval !== 'P8' && Math.abs(offBy(note.midi, q.nextMidi)) <= STRING_OK) {
      this.played = true;
      this.to('done', note);
      return;
    }
    // Only a sure string is told it is wrong: it could be somebody talking.
    if (!isSurelyString(note)) return;
    if (this.phase === 'play-next' && Math.abs(offBy(note.midi, q.rootMidi)) <= STRING_OK) return;
    this.played = true;
    this.missedOnGuitar = true;
    this.fretsOff = Math.round(off);
  }
}
