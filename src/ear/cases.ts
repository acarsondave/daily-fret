// The tests of this folder, run by both apps: Daily Fret through tests/ear.test.mjs, Arpely through ear.test.ts.
import { INTERVALS, ORDER, TUNES, TuneFollower, barLines, learnQuestion, midiAt, questionAt, shape, shapeWords, tab, tellSet, testSet, type IntervalId, type Question } from './notes';
import { LEARN_LEVELS, STEPS, addRuns, mergeLogs, readRun, songFor, standing, today, type EarLog, type EarRun, type Part } from './path';
import { FindNote, LearnSet, TellSet, TuneHunt, type EarIo, type Ears, type Sound } from './stages';
import { Turn, judgeSung, offBy, type Held } from './turn';

function same(got: unknown, want: unknown, what = ''): void {
  const [a, b] = [JSON.stringify(got), JSON.stringify(want)];
  if (a !== b) throw new Error(`${what} got ${a}, wanted ${b}`);
}
const ok = (is: boolean, what: string) => { if (!is) throw new Error(what); };

export function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
}

const C3: Question = questionAt('P5', { string: 5, fret: 3 });
const voice = (midi: number, sec = 0.6): Held => ({ midi, sec, voice: 0.95 });
const string = (midi: number, sec = 0.4): Held => ({ midi, sec, voice: 0.03 });
function turn(q: Question, ...notes: Held[]): Turn {
  const t = new Turn(q);
  for (const n of notes) t.hear(n);
  return t;
}

const DAY = 86_400_000, MONDAY = new Date(2026, 0, 5, 18).getTime();
/** Somebody practising ten minutes on weekdays. `skill` is the chance of a right answer after so many sets. */
export function simulate(days: number, skill: (sets: number, kind: string) => number, seed = 1, off: (day: number) => boolean = () => false) {
  const rng = seeded(seed);
  let log: EarLog = {}, sets = 0;
  const diary: { day: number; what: string; share: number }[] = [];
  for (let day = 0; day < days; day++) {
    if (day % 7 > 4 || off(day)) continue;
    let at = MONDAY + day * DAY;
    for (const part of today(log, at, 600)) {
      at += 300_000;
      const asked = part.kind === 'test' ? 20 : part.kind === 'learn' ? 8 : part.kind === 'tell' ? 10 : 1;
      const p = skill(sets, part.kind);
      const right = Array.from({ length: asked }, () => rng() < p).filter(Boolean).length;
      const run: EarRun = { at, kind: part.kind, on: part.on, level: part.level, right, asked, tune: part.tune, place: part.place };
      if (part.kind === 'note') Object.assign(run, { lo: 45, hi: 60 });
      if (part.kind === 'learn') run.song = songFor(standing(log, at), part.on!);
      if (part.kind === 'tell') Object.assign(run, { gut: Math.round(right * 0.7), mixed: Math.round((asked - right) * 0.7) });
      if (part.kind === 'test') Object.assign(run, { mixed: Math.round((asked - right) * 0.7) });
      if (part.kind !== 'tune' && part.kind !== 'about') sets++;
      log = addRuns(log, [run]);
      diary.push({ day, what: `${part.kind}${part.on ?? ''}${part.kind === 'learn' || part.kind === 'tell' ? part.level : ''}${part.tune ?? ''}${part.place ?? ''}`, share: right / asked });
    }
  }
  return { diary, log, end: standing(log, MONDAY + days * DAY) };
}
export const QUICK = () => 0.95;
export const STEADY = (sets: number) => Math.min(0.93, 0.6 + sets * 0.02);
export const SLOW = (sets: number) => Math.min(0.85, 0.35 + sets * 0.012);

const learned = (on: IntervalId, days: number, from = MONDAY, share = 1): EarRun[] =>
  Array.from({ length: days }, (_, d) => ({ at: from + d * DAY, kind: 'learn' as const, on, level: Math.min(d, LEARN_LEVELS - 1), right: Math.round(8 * share), asked: 8, song: 'twinkle' }));
const START: EarRun[] = [{ at: MONDAY - 2000, kind: 'about' }, { at: MONDAY - 1000, kind: 'note', lo: 43, hi: 60 }];
const at = (...runs: EarRun[]) => standing(addRuns({}, runs), runs.at(-1)!.at + 1000);

/** The app's side, on a clock that only moves when told to. */
function room(mic = true) {
  let now = 0, ears: Ears = {}, due: { at: number; fn: () => void }[] = [];
  const played: { at: number; notes: readonly Sound[] }[] = [];
  const io: EarIo = {
    play: (notes) => { played.push({ at: now, notes }); return Math.max(...notes.map((n) => n.at + n.sec)); },
    stop: () => {},
    listen: mic ? (e) => { ears = e; return () => { ears = {}; }; } : null,
    rng: seeded(3),
    later: (fn, sec) => { const t = { at: now + sec, fn }; due.push(t); return () => { due = due.filter((d) => d !== t); }; },
  };
  const wait = (sec: number) => {
    const end = now + sec;
    for (;;) {
      const next = due.filter((d) => d.at <= end).sort((a, b) => a.at - b.at)[0];
      if (!next) break;
      due = due.filter((d) => d !== next);
      now = next.at;
      next.fn();
    }
    now = end;
  };
  return { io, wait, played, sing: (midi: number, sec = 0.9) => ears.held?.(voice(midi, sec)), play: (midi: number, sec?: number) => ears.held?.(string(midi, sec)), pick: (midi: number) => ears.picked?.(midi) };
}
const LEARN: Part = { kind: 'learn', on: 'P5', level: 0, seconds: 300, why: '' };

export const cases: readonly (readonly [string, () => void])[] = [
  ['C on string 5, fret 3 goes to G on string 4, fret 5', () => { same(C3.next, { string: 4, fret: 5 }); same([C3.rootMidi, C3.nextMidi], [48, 55]); }],
  ['the shapes shift by one fret over the B string', () => {
    same(shape('P5', { string: 3, fret: 5 }), { string: 2, fret: 8 });
    same(shape('P4', { string: 3, fret: 5 }), { string: 2, fret: 6 });
    same(shape('P4', { string: 6, fret: 5 }), { string: 5, fret: 5 });
    same(shape('P8', { string: 6, fret: 5 }), { string: 4, fret: 7 });
    same(shape('P8', { string: 4, fret: 5 }), { string: 2, fret: 8 });
    same(shape('P8', { string: 3, fret: 5 }), { string: 1, fret: 8 });
    same(shape('P5', { string: 1, fret: 5 }), null);
    same(shapeWords('P5', { string: 5, fret: 3 }), 'Next string, 2 frets up');
    same(shapeWords('P4', { string: 5, fret: 3 }), 'Next string, same fret');
  }],
  ['every question is on the neck, in reach and really that interval', () => {
    const rng = seeded(4);
    for (const on of ORDER) for (let level = 0; level < LEARN_LEVELS; level++) {
      let last: Question | null = null;
      for (let i = 0; i < 200; i++) {
        const q = learnQuestion(on, level, { lo: 43, hi: 60 }, last, rng);
        ok(q.nextMidi - q.rootMidi === INTERVALS[on].semitones && q.next.fret >= 1 && q.next.fret <= 12, `${on} ${level} ${JSON.stringify(q)}`);
        ok(q.rootMidi !== last?.rootMidi, 'the same note twice running');
        if (level < 2) same(q.root.string, 5);
        last = q;
      }
    }
  }],
  ['a narrow voice still gets questions, and more than one', () => {
    const rng = seeded(8);
    const seen = new Set(Array.from({ length: 60 }, () => learnQuestion('P8', 3, { lo: 50, hi: 56 }, null, rng).rootMidi));
    ok(seen.size >= 2, `${seen.size}`);
  }],
  ['every tune stays in one position from both starts, on its own notes', () => {
    for (const t of TUNES) {
      same(t.beats.length, t.notes.length, t.id);
      const total = t.beats.reduce((a, b) => a + b, 0);
      ok(barLines(t).filter(Boolean).length === Math.ceil((total - t.bar[1]) / t.bar[0]) - Number(!t.bar[1]), `${t.id}: no note crosses a bar line`);
      for (const place of [0, 1] as const) {
        const spots = tab(t, place), frets = spots.map((s) => s.fret);
        same(spots[0], t.starts[place], t.id);
        spots.forEach((s, i) => same(midiAt(s) - midiAt(t.starts[place]), t.notes[i], t.id));
        ok(Math.max(...frets) - Math.min(...frets) <= 5, `${t.id} ${place} ${frets}`);
      }
    }
  }],
  ['hunting for a tune: wrong notes wait, a lost one is let through, starting again works', () => {
    const t = TUNES[1]!, f = new TuneFollower(t, 60);
    same([60, 60, 67, 66, 67, 69].map((m) => f.hear(m)), ['right', 'right', 'right', 'wrong', 'right', 'right']);
    f.hear(69); f.hear(65); // the 67 between them went unheard
    same(f.at, 8);
    f.restart();
    for (const n of t.notes) f.hear(60 + n);
    ok(f.done, 'done');
    const blurred = new TuneFollower(TUNES[0]!, 60);
    TUNES[0]!.notes.forEach((n, i, all) => { if (n !== all[i - 1]) blurred.hear(60 + n); });
    ok(blurred.done, 'repeats heard as one long note');
    const other = new TuneFollower(t, 60);
    for (const n of t.notes) other.hear(48 + n);
    ok(other.done, 'an octave lower is the same tune');
  }],
  ['the practice test: 20 going up, enough of each, the real range, no first note twice running', () => {
    for (let seed = 1; seed < 40; seed++) {
      const set = testSet(seeded(seed));
      const of = (k: IntervalId) => set.filter((q) => q.interval === k).length;
      ok(set.length === 20 && of('P8') >= 3 && of('P5') >= 7 && of('P4') >= 7, `${of('P5')} ${of('P4')} ${of('P8')}`);
      ok(set.every((q, i) => q.rootMidi >= 42 && q.rootMidi <= 64 && q.nextMidi - q.rootMidi === INTERVALS[q.interval].semitones && q.rootMidi !== set[i - 1]?.rootMidi), 'range');
    }
  }],
  ['telling apart starts from one note, then from any, and the new interval is half of it', () => {
    const one = tellSet(['P5', 'P4'], true, 10, seeded(2)), any = tellSet(['P5', 'P4', 'P8'], false, 10, seeded(2));
    same(new Set(one.map((q) => q.rootMidi)).size, 1);
    ok(new Set(any.map((q) => q.rootMidi)).size > 4, 'different first notes');
    same(any.filter((q) => q.interval === 'P8').length, 5);
  }],

  ['sung right, then found on the guitar', () => {
    const t = turn(C3, voice(48), voice(55), string(48), string(55));
    same(t.phase, 'done');
    same(t.verdict(), { right: true, off: 0, sang: null, rootRight: true, guitar: true });
  }],
  ['any octave of the voice is right, and 40 cents flat is right', () => {
    for (const shift of [-12, 12]) ok(turn(C3, voice(48 + shift), voice(55 + shift)).verdict().right, `${shift}`);
    ok(turn(C3, voice(47.6), voice(54.6)).verdict().right, 'flat');
    ok(turn(C3, voice(47.6), voice(54.2)).verdict().right, 'flat all the way, but a true 5th');
  }],
  ['a wrong interval is wrong, says which way, and names the one it was', () => {
    const v = turn(C3, voice(48), voice(53)).verdict();
    same([v.right, v.off, v.sang], [false, -2, 'P4']);
    ok(turn(C3, voice(48), voice(57)).verdict().off! > 0, 'too high');
  }],
  ['an octave has to go up from the note that was sung', () => {
    same(judgeSung('P8', 45, 45, 57), 0);
    ok(Math.abs(judgeSung('P8', 45, 45, 52)) > 4, 'a 5th is not an octave');
    same(turn(questionAt('P8', { string: 5, fret: 3 }), voice(48), voice(48.1)).hint, 'same-note');
  }],
  ['the first note: higher, lower, there, and on after enough tries', () => {
    same(turn(C3, voice(46)).hint, 'higher');
    same(turn(C3, voice(50)).hint, 'lower');
    same(turn(C3, voice(46), voice(50), voice(45), voice(51)).phase, 'sing-next');
    same(offBy(47, 60), -1);
  }],
  ['one long note is used once: it can not also be the interval', () => {
    const note = { midi: 48, sec: 0.5, voice: 0.95 }, t = new Turn(C3);
    t.hear(note); note.sec = 3; note.midi = 48.2; t.hear(note);
    same([t.phase, t.sungNext], ['sing-next', null]);
  }],
  ['a string is not singing, and singing is not a string', () => {
    const t = turn(C3, string(48, 0.6));
    same([t.phase, t.hint], ['sing-root', 'sing-first']);
    const played = turn(C3, voice(48), voice(55), voice(48));
    same(played.phase, 'play-root');
  }],
  ['when it is not quite clear who made a note, a right one counts and a wrong one is not blamed', () => {
    const unsure = (midi: number): Held => ({ midi, sec: 0.6, voice: 0.2 }), hum = (midi: number): Held => ({ midi, sec: 0.6, voice: 0.4 });
    const t = turn(C3, hum(48), hum(55), hum(48), unsure(51), unsure(48), hum(55), unsure(55));
    same([t.phase, t.verdict().right, t.verdict().guitar], ['done', true, true]);
    const early = turn(C3, voice(48), voice(55), { ...unsure(48), sec: 0.4 });
    same(early.phase, 'play-root', 'not before there was time to tell');
  }],
  ['a wrong fret says how far, and the note is still asked for', () => {
    const t = turn(C3, voice(48), voice(55), string(48), string(54));
    same([t.phase, t.fretsOff], ['play-next', -1]);
    t.hear(string(55));
    same([t.phase, t.verdict().guitar, t.verdict().right], ['done', false, true]);
  }],
  ['a guitar that sounds a little like a voice does not replace what was sung', () => {
    const t = turn(C3, voice(48), voice(55), { midi: 50, sec: 0.6, voice: 0.6 });
    same([t.phase, t.verdict().right], ['play-root', true]);
    t.hear(voice(53, 0.6)); same(t.verdict().right, true, 'nor does singing on after a right one');
    const wrong = turn(C3, voice(48), voice(53), voice(55, 0.6));
    same(wrong.verdict().right, true, 'a wrong one may be put right');
  }],
  ['a song sung through to its end is right, whichever one it is', () => {
    for (const on of ORDER) for (const song of INTERVALS[on].songs) {
      same(song.notes.at(-1), INTERVALS[on].semitones, `${song.id} stops on the interval`);
      const t = new Turn(questionAt(on, { string: 5, fret: 3 }));
      t.hear(voice(48));
      for (const n of [...song.notes, INTERVALS[on].semitones + 4]) t.hear(voice(48 + n));
      same([on, t.verdict().right], [on, true], song.id);
    }
  }],
  ['an octave after skipping the first note still has to go up', () => {
    const q = questionAt('P8', { string: 5, fret: 3 }), t = new Turn(q);
    t.skip(); t.hear(voice(48));
    same([t.phase, t.hint], ['sing-next', 'same-note']);
    t.hear(voice(60)); same(t.verdict().right, true);
    const straight = new Turn(q);
    straight.skip(); straight.hear(voice(60));
    same([straight.phase, straight.verdict().right], ['play-root', true], 'the octave straight away is right');
  }],
  ['a first guitar note that went unheard is not held against him', () => {
    const t = turn(C3, voice(48), voice(55), string(55));
    same([t.phase, t.verdict().guitar], ['done', true]);
  }],
  ['the guitar is listened for only when it is its turn', () => {
    let ears: Ears = {};
    const io: EarIo = { ...room().io, listen: (e) => { ears = e; return () => {}; } };
    const learn = new LearnSet(io, { kind: 'learn', on: 'P5', level: 3, seconds: 300, why: '' }, { lo: 45, hi: 60 }, 'twinkle');
    same(ears.guitarNext?.(), false);
    learn.skip(); learn.skip();
    new TuneHunt(io, { kind: 'tune', tune: 'mary', place: 0, level: 0, seconds: 300, why: '' });
    same(ears.guitarNext?.(), true);
  }],
  ['nothing sung is not right', () => { const t = new Turn(C3); t.skip(); t.skip(); t.skip(); same([t.phase, t.verdict().right, t.verdict().guitar], ['done', false, null]); }],

  ['a whole question: the song, the note, the voice, the guitar, then the next one', () => {
    const r = room(), set = new LearnSet(r.io, LEARN, { lo: 43, hi: 62 }, 'twinkle'), seen: string[] = [];
    set.subscribe(() => { if (seen.at(-1) !== set.state.phase) seen.push(set.state.phase); });
    const { rootMidi: a, nextMidi: b } = set.state.question;
    set.start();
    same(r.played[0]!.notes.map((n) => n.midi - a), [0, 0, 7, 7]);
    r.wait(4); same(r.played[1]!.notes.map((n) => n.midi), [a]);
    r.wait(1.6); r.sing(a); r.sing(b); r.play(a); r.play(b);
    same([set.state.phase, set.state.right, set.state.asked], ['verdict', 1, 1]);
    r.wait(2);
    same(seen, ['song', 'first', 'sing-root', 'sing-next', 'play-root', 'play-next', 'verdict', 'first']);
    same(set.run(5), { at: 5, kind: 'learn', on: 'P5', level: 0, right: 1, asked: 1, replays: 0, song: 'twinkle' });
  }],
  ['nothing is heard while the app itself is sounding', () => {
    const r = room(), set = new LearnSet(r.io, LEARN, { lo: 43, hi: 62 }, 'twinkle');
    set.start(); r.sing(set.state.question.rootMidi); r.wait(4); r.sing(set.state.question.rootMidi);
    same(set.state.phase, 'first');
  }],
  ['a wrong one is played back, and the set ends when time is up', () => {
    const r = room(), set = new LearnSet(r.io, { ...LEARN, level: 3 }, { lo: 43, hi: 62 }, 'twinkle');
    set.start(); r.wait(2);
    const { rootMidi: a, nextMidi: b } = set.state.question;
    set.timeUp(); r.sing(a); r.sing(b - 2); r.play(a); r.play(b);
    same([set.state.verdict!.sang, set.state.full, r.played.at(-1)!.notes.map((n) => n.midi)], ['P4', true, [a, b]]);
    r.wait(20); same(set.state.n, 1);
  }],
  ['without a microphone he marks it himself, and it is kept as less', () => {
    const r = room(false), set = new LearnSet(r.io, LEARN, { lo: 43, hi: 62 }, 'twinkle');
    set.start(); r.wait(6); set.skip(); set.skip(); set.mark(true);
    same([set.state.right, set.run(1)!.quiet], [1, true]);
  }],
  ['telling apart: a first answer, the sound once more, a final answer', () => {
    const r = room(), set = new TellSet(r.io, { kind: 'tell', on: 'P4', level: 0, seconds: 300, why: '' });
    set.start();
    const { rootMidi, nextMidi, interval } = set.state.question, other: IntervalId = interval === 'P5' ? 'P4' : 'P5';
    same(r.played[0]!.notes.map((n) => [n.midi, n.at]), [[rootMidi, 0], [nextMidi, 1.4]]);
    set.pick(other); same(set.state.gut, null);
    r.wait(3); set.pick(other); set.pick(interval);
    same([set.state.gut, set.state.answer], [other, null]);
    r.wait(1); same(set.state.plays, 2);
    r.wait(20); same(set.state.plays, 2, 'it waits, however long he thinks');
    set.pick(interval);
    same([set.state.verdict, set.state.right, set.state.gutRight], [true, 1, 0]);
  }],
  ['telling apart: heard again five times before the first answer, after it, and after the verdict', () => {
    const r = room(), set = new TellSet(r.io, { kind: 'tell', on: 'P4', level: 0, seconds: 300, why: '' });
    set.start(); r.wait(3);
    const { rootMidi, nextMidi, interval } = set.state.question, sounded = () => r.played.at(-1)!.notes.map((n) => n.midi);
    for (let i = 1; i <= 5; i++) {
      set.again(); same([set.state.replaying, sounded(), r.played.length], [true, [rootMidi, nextMidi], i + 1]);
      r.wait(4); same([set.state.replaying, set.state.gut, set.state.n], [false, null, 1]);
    }
    set.again(); set.pick(interval); same(set.state.gut, interval, 'who knows it need not wait for the end');
    r.wait(4); set.again(); r.wait(4); set.pick(interval);
    same([set.state.verdict, set.state.gutRight, set.state.right], [true, 1, 1], 'and it costs nothing');
    set.again(); r.wait(2); same([set.state.n, sounded()], [1, [rootMidi, nextMidi]], 'the next one waits for it');
    r.wait(3); same([set.state.n, set.run(1)!.replays], [2, 8]);
    const test = new TellSet(r.io, { kind: 'test', level: 0, seconds: 600, why: '' });
    test.start(); const before = r.played.length; test.again(); same([r.played.length, test.state.replays], [before, 0], 'the test has its own three');
  }],
  ['learning: heard again at every moment, and nothing done so far is lost', () => {
    const r = room(), set = new LearnSet(r.io, { ...LEARN, level: 3 }, { lo: 43, hi: 62 }, 'twinkle');
    set.start(); r.wait(2);
    const { rootMidi: a, nextMidi: b } = set.state.question;
    const again = (phase: string) => {
      for (let i = 0; i < 5; i++) { set.again(); same(set.state.replaying, true); r.wait(2); }
      same([set.state.phase, set.state.n, r.played.at(-1)!.notes[0]!.midi], [phase, 1, a]);
    };
    again('sing-root'); r.sing(a);
    again('sing-next'); r.sing(b);
    again('play-root'); r.play(a);
    again('play-next'); set.hearSong(); r.wait(8); same(set.state.phase, 'play-next'); r.play(b);
    same([set.state.phase, set.state.verdict!.right], ['verdict', true]);
    set.again(); r.wait(1); same([set.state.phase, r.played.at(-1)!.notes.map((n) => n.midi)], ['verdict', [a, b]]);
    r.wait(4); same([set.state.n, set.run(1)!.replays], [2, 22]);
  }],
  ['learning: picking a song, the same one too, stops the clock and is counted', () => {
    const r = room(), set = new LearnSet(r.io, { ...LEARN, level: 3 }, { lo: 43, hi: 62 }, 'twinkle');
    set.start(); r.wait(2); r.sing(set.state.question.rootMidi);
    const [first, second] = INTERVALS.P5.songs;
    for (const song of [first!, second!]) {
      set.useSong(song.id); same([set.state.replaying, set.state.song.id], [true, song.id]);
      r.wait(8); same([set.state.replaying, set.state.phase], [false, 'sing-next']);
    }
    same(set.state.replays, 2);
  }],
  ['a tune: the first note and the whole tune again without losing the place', () => {
    const r = room(), hunt = new TuneHunt(r.io, { kind: 'tune', tune: 'mary', place: 0, level: 0, seconds: 300, why: '' });
    hunt.start(); r.wait(2);
    for (const n of TUNES[0]!.notes.slice(0, 5)) r.pick(60 + n);
    for (let i = 0; i < 5; i++) { hunt.again(); r.wait(2); }
    hunt.hearTune(); same(hunt.state.replaying, true); r.wait(20);
    same([hunt.state.at, hunt.state.replaying, hunt.run(1)!.replays], [5, false, 6]);
    hunt.restart(); same(hunt.state.at, 0);
  }],
  ['finding a note: heard again without skipping one', () => {
    const r = room(), find = new FindNote(r.io);
    r.sing(47); r.wait(3);
    for (let i = 0; i < 5; i++) { find.again(); r.wait(2); }
    same([find.state.n, find.state.phase, find.state.playing, find.state.replays], [0, 'match', false, 5]);
    r.sing(47); find.again(); r.wait(3); same(find.state.n, 1, 'the next one still comes');
  }],
  ['the test keeps the pace of the real one and says nothing until the end', () => {
    const r = room(), set = new TellSet(r.io, { kind: 'test', level: 0, seconds: 600, why: '' });
    set.start(); r.wait(12.5);
    same(r.played.map((p) => p.at), [0, 6, 12]);
    set.pick(set.state.question.interval); same(set.state.verdict, null);
    r.wait(6); same([set.state.n, set.state.right], [2, 1]);
    r.wait(400); same([set.state.full, set.state.asked, set.state.right], [true, 20, 1]);
  }],
  ['finding a note: hum any, then match the guitar around it', () => {
    const r = room(), find = new FindNote(r.io);
    r.sing(47); same([find.state.phase, find.state.there], ['hum', true]);
    r.wait(3); same(r.played.at(-1)!.notes[0]!.midi, 47);
    r.play(47, 0.6); same([find.state.hint, find.state.there], ['sing-first', false], 'the guitar is no voice');
    r.sing(45); same(find.state.hint, 'higher');
    r.sing(47.3);
    r.wait(3); r.sing(38); r.wait(3); r.sing(44); r.wait(3);
    for (let i = 0; i < 3; i++) { find.skip(); r.wait(3); }
    same(find.state.phase, 'done');
    same([find.run(1)!.lo, find.run(1)!.hi], [37, 49]);
  }],
  ['finding a tune: done when its last note is, and opening the tab is remembered', () => {
    const r = room(), hunt = new TuneHunt(r.io, { kind: 'tune', tune: 'mary', place: 0, level: 0, seconds: 300, why: '' });
    hunt.start(); same(r.played[0]!.notes[0]!.midi, 60);
    for (const n of TUNES[0]!.notes) r.pick(60 + n);
    same([hunt.state.done, hunt.run(1)!.right, hunt.run(1)!.peeked], [true, 26, undefined]);
    const peek = new TuneHunt(r.io, { kind: 'tune', tune: 'mary', place: 0, level: 0, seconds: 300, why: '' });
    peek.peek(); r.pick(60); same(peek.run(1)!.peeked, true);
  }],

  ['the first day explains the idea, then finds the voice', () => same(today({}, MONDAY, 600).map((p) => p.kind), ['about', 'note'])],
  ['ten minutes is half singing, half a tune; three minutes takes turns', () => {
    const log = addRuns({}, START);
    same(today(log, MONDAY, 600).map((p) => [p.kind, p.seconds]), [['learn', 300], ['tune', 300]]);
    same(today(log, MONDAY, 180).map((p) => p.kind), ['learn']);
    same(today(addRuns(log, learned('P5', 2)), MONDAY + 3 * DAY, 180).map((p) => p.kind), ['tune']);
  }],
  ['an interval is learned over at least five days, the last level on two of them', () => {
    same([at(...START, ...learned('P5', 4)).step, at(...START, ...learned('P5', 4)).level], [2, 3]);
    same(at(...START, ...learned('P5', 5)).step, 3);
    const oneDay = Array.from({ length: 9 }, (_, i) => ({ ...learned('P5', 1)[0]!, at: MONDAY + i * 1000, level: Math.min(i, 3) }));
    same(at(...START, ...oneDay).step, 2);
  }],
  ['marked by yourself is worth half', () => {
    const quiet = learned('P5', 1).map((r) => ({ ...r, quiet: true }));
    same(at(...START, ...quiet).level, 0);
    same(at(...START, ...quiet, ...quiet.map((r) => ({ ...r, at: r.at + DAY }))).level, 1);
  }],
  ['nobody is stuck: close goes on after three sets, and ten sets go on anyway', () => {
    const sets = (n: number, right: number) => Array.from({ length: n }, (_, i): EarRun => ({ at: MONDAY + i * DAY, kind: 'learn', on: 'P5', level: 0, right, asked: 8 }));
    same(at(...START, ...sets(3, 5)).level, 1);
    same(at(...START, ...sets(9, 2)).step, 2);
    same(at(...START, ...sets(10, 2)).step, 3);
  }],
  ['a song that keeps failing gets another one', () => {
    const bad = learned('P5', 2, MONDAY, 0.25).map((r) => ({ ...r, level: 0 }));
    same(songFor(at(...START, bad[0]!), 'P5'), 'twinkle');
    same(songFor(at(...START, ...bad), 'P5'), 'star-wars');
  }],
  ['mixing up 4ths and 5ths goes back to singing, not to more questions', () => {
    const go: EarRun = { at: MONDAY, kind: 'go', to: 4 };
    const tell: EarRun = { at: MONDAY + 1, kind: 'tell', on: 'P4', level: 0, right: 5, asked: 10, mixed: 5, gut: 3 };
    const log = addRuns({}, [...START, go, tell]);
    const [first] = today(log, MONDAY + DAY, 600);
    same([first!.kind, first!.on], ['learn', 'P4']);
    const after = addRuns(log, [{ at: MONDAY + DAY, kind: 'learn', on: 'P4', level: 3, right: 7, asked: 8 }]);
    same([today(after, MONDAY + 2 * DAY, 600)[0]!.kind, today(after, MONDAY + 2 * DAY, 600)[0]!.on], ['learn', 'P5']);
    const both = addRuns(after, [{ at: MONDAY + 2 * DAY, kind: 'learn', on: 'P5', level: 3, right: 7, asked: 8 }]);
    same(today(both, MONDAY + 3 * DAY, 600)[0]!.kind, 'tell');
  }],
  ['one or two answers a day still get somewhere', () => {
    for (const asked of [1, 2]) {
      let log = addRuns({}, START);
      for (let day = 1; day <= 60; day++) {
        const part = today(log, MONDAY + day * DAY, 60)[0]!;
        const run = { at: MONDAY + day * DAY, level: part.level, right: asked, asked };
        log = addRuns(log, [part.kind === 'tune' ? { ...run, kind: 'tune', tune: part.tune!, place: part.place! } : { ...run, kind: part.kind as 'learn', on: part.on!, gut: asked, mixed: 0 }]);
      }
      ok(standing(log, MONDAY + 60 * DAY).step >= 3, `${asked} a day: step ${standing(log, MONDAY + 60 * DAY).step}`);
    }
    const level = (...sets: Partial<EarRun>[]) => standing(addRuns({}, [...START, ...sets.map((r, n): EarRun => ({ at: MONDAY + n * DAY, kind: 'learn', on: 'P5', level: 0, asked: 2, ...r }))]), MONDAY + 3 * DAY).level;
    same([level({ right: 0 }, { right: 2 }), level({ right: 2 }, { right: 2 }), level({ right: 2 }, { kind: 'go', to: 2 }, { right: 1, asked: 1 })], [0, 1, 0], 'half right is not good, and a step picked by hand starts afresh');
  }],
  ['a test that went badly is followed by practice, not by another test', () => {
    const go: EarRun = { at: MONDAY, kind: 'go', to: 7 };
    const test: EarRun = { at: MONDAY + 1, kind: 'test', right: 11, asked: 20, per: { P5: [8, 9], P4: [2, 8], P8: [1, 3] }, mixed: 1 };
    const parts = today(addRuns({}, [...START, go, test]), MONDAY + DAY, 600);
    same(parts.map((p) => [p.kind, p.on]), [['learn', 'P4'], ['tune', undefined]]);
    for (const p of [0.5, 0.6, 0.7]) {
      const r = simulate(140, () => p, 2), days = new Set(r.diary.map((d) => d.day)).size, tests = r.diary.filter((d) => d.what === 'test').length;
      ok(tests < days / 3 && r.diary.filter((d) => d.what.startsWith('tune')).length > days / 2, `at ${p}: ${tests} tests in ${days} days`);
    }
  }],
  ['an exercise broken off leaves what was answered, and nothing when nothing was', () => {
    const r = room(), find = new FindNote(r.io);
    r.sing(47); r.wait(3); same(find.run(1), null, 'one hum is not a range');
    const tune: Part = { kind: 'tune', tune: 'mary', place: 0, level: 0, seconds: 300, why: '' };
    same(new TuneHunt(room(false).io, tune).run(1), null);
    const tell = new TellSet(r.io, { kind: 'tell', on: 'P4', level: 0, seconds: 300, why: '' });
    tell.start(); r.wait(3); tell.pick('P5'); r.wait(4); tell.pick(tell.state.question.interval);
    same(tell.run(1)!.asked, 1);
    r.wait(4.6); const before = tell.state.n; tell.pick('P5'); same([before, tell.state.gut === null || tell.state.plays > 0], [2, true]);
  }],
  ['after a week away the first day is one level easier', () => {
    const log = addRuns({}, [...START, ...learned('P5', 2)]);
    same([today(log, MONDAY + 2 * DAY, 600)[0]!.level, today(log, MONDAY + 9 * DAY, 600)[0]!.level], [2, 1]);
  }],
  ['the test has to go well twice, on different days', () => {
    const go: EarRun = { at: MONDAY, kind: 'go', to: STEPS.length - 1 };
    const test = (ms: number, right: number): EarRun => ({ at: MONDAY + ms, kind: 'test', right, asked: 20 });
    same(at(...START, go, test(1, 17), test(2, 18)).step, STEPS.length - 1);
    same(at(...START, go, test(1, 17), test(DAY, 15)).step, STEPS.length - 1);
    same(at(...START, go, test(1, 17), test(DAY, 16)).step, STEPS.length);
  }],
  ['going on or back by hand is always allowed', () => {
    same(at(...START, { at: MONDAY, kind: 'go', to: 5 }).step, 5);
    same(at(...START, { at: MONDAY, kind: 'go', to: 5 }, { at: MONDAY + 1, kind: 'go', to: 2 }).step, 2);
  }],
  ['two devices put their logs together, and junk is left out', () => {
    const a = addRuns({}, START), b = addRuns({}, learned('P5', 1));
    same(standing(mergeLogs(a, b), MONDAY + DAY).level, 1);
    same(mergeLogs(a, b), { ...a, ...b });
    ok(mergeLogs(a, a) === a, 'the same object when nothing is new');
    same(readRun({ at: NaN, kind: 'learn' }), null);
    same(Object.keys(mergeLogs({}, { x: { at: 1, kind: 'nonsense' }, y: null })), []);
  }],
  ['a month: a quick learner moves on, a slow one is never stuck, a missed week costs little', () => {
    const quick = simulate(56, QUICK), slow = simulate(56, SLOW), away = simulate(56, STEADY, 1, (d) => d >= 14 && d < 21), steady = simulate(56, STEADY);
    ok(quick.end.step >= 6, `quick ${quick.end.step}`);
    ok(slow.end.step >= 3, `slow ${slow.end.step}`);
    ok(steady.end.step - away.end.step <= 1, `away ${away.end.step} of ${steady.end.step}`);
    for (const { diary } of [quick, slow, away, steady]) {
      const main = diary.filter((d) => !d.what.startsWith('tune')).map((d) => d.what);
      let run = 1;
      main.forEach((w, i) => { run = w === main[i - 1] ? run + 1 : 1; ok(run <= 10, `${w} ${run} days running`); });
    }
  }],
];
