// The tests of this folder, run by both apps: Daily Fret through tests/ear.test.mjs, Arpely through ear.test.ts.
import { INTERVALS, ORDER, TUNES, TuneFollower, learnQuestion, midiAt, questionAt, shape, shapeWords, tab, tellSet, testSet, type IntervalId, type Question } from './notes';
import { LEARN_LEVELS, STEPS, addRuns, mergeLogs, readRun, songFor, standing, today, type EarLog, type EarRun } from './path';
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
const voice = (midi: number, sec = 0.6): Held => ({ midi, sec, by: 'voice' });
const string = (midi: number, sec = 0.4): Held => ({ midi, sec, by: 'string' });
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
    const note = { midi: 48, sec: 0.5, by: 'voice' as const }, t = new Turn(C3);
    t.hear(note); note.sec = 3; note.midi = 48.2; t.hear(note);
    same([t.phase, t.sungNext], ['sing-next', null]);
  }],
  ['a string is not singing, and singing is not a string', () => {
    const t = turn(C3, string(48, 0.6));
    same([t.phase, t.hint], ['sing-root', 'sing-first']);
    const played = turn(C3, voice(48), voice(55), voice(48));
    same(played.phase, 'play-root');
  }],
  ['when it can not be told who made a note, a right one counts and a wrong one is not blamed', () => {
    const unsure = (midi: number): Held => ({ midi, sec: 0.6, by: 'unsure' });
    const t = turn(C3, unsure(48), unsure(55), unsure(51), unsure(48), unsure(55));
    same([t.phase, t.verdict().right, t.verdict().guitar], ['done', true, true]);
  }],
  ['a wrong fret says how far, and the note is still asked for', () => {
    const t = turn(C3, voice(48), voice(55), string(48), string(54));
    same([t.phase, t.fretsOff], ['play-next', -1]);
    t.hear(string(55));
    same([t.phase, t.verdict().guitar, t.verdict().right], ['done', false, true]);
  }],
  ['nothing sung is not right', () => { const t = new Turn(C3); t.skip(); t.skip(); t.skip(); same([t.phase, t.verdict().right, t.verdict().guitar], ['done', false, null]); }],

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
    same(today(after, MONDAY + 2 * DAY, 600)[0]!.kind, 'tell');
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
