// Ear training, Grade 1: one path that knows where the player is (src/ear/path.ts) and runs today's part of it.
// It replaced a quiz that asked all three intervals from the first day and never had them sung or played.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import clsx from 'clsx';
import { INTERVALS, FIRST_RANGE, ORDER, TUNES, type IntervalId } from '../../../ear/notes';
import {
  STEPS, TEST_PASSES, addRuns, nextTune, songFor, standing, today, type EarLog, type EarRun, type Part, type StepKind,
} from '../../../ear/path';
import { FindNote, LearnSet, TellSet, TuneHunt } from '../../../ear/stages';
import { useAdvance } from '../../../hooks/useAdvance';
import { earPathKey, describeEarPart } from '../../../lib/drillKeys';
import { earLessonFor } from '../../../lib/lessons';
import type { DrillMeasurement } from '../../../store/completion';
import { sfx } from '../../../audio/sfx';
import { unlockOutputAudio } from '../../../audio/outputContext';
import { loadEarNotes } from '../../../audio/earNotes';
import { ArrowRightIcon, CheckIcon, HourglassIcon, MicIcon, PlayIcon } from '../../icons';
import { CoachAdvance } from '../CoachAdvance';
import { MicGate } from '../MicGate';
import { LessonLink } from '../recallParts';
import { About } from './About';
import { FindView, LearnView, TellView, TuneView } from './stageViews';
import { useEarIo, type EarSetup } from './useEarIo';
import './ear.css';

/** What a finished run hands its host. */
export interface EarResult {
  runs: EarRun[];
  results: DrillMeasurement[];
  /** Something was really done, so the task may be ticked. */
  worked: boolean;
  /** Right answers to intervals, as a percentage; null when none were asked. */
  percent: number | null;
}

const STEP_NAME: readonly string[] = ['Root and fifth', 'Find your note', 'Sing the 5th', 'Sing the 4th', '5th or 4th', 'Sing the octave', 'All three', 'Practice test'];
const QUIET_KEY = 'df.earQuiet';
const readQuiet = () => { try { return localStorage.getItem(QUIET_KEY) === '1'; } catch { return false; } };
const keepQuiet = (on: boolean) => { try { localStorage.setItem(QUIET_KEY, on ? '1' : '0'); } catch { /* Private window: it lasts for this visit. */ } };
// Read in handlers and timers only; behind a name so the purity lint can see that.
const nowMs = () => Date.now();

const partName = (p: { kind: Part['kind']; on?: IntervalId; tune?: string }): string =>
  p.kind === 'about' ? STEP_NAME[0]! : p.kind === 'note' ? STEP_NAME[1]! : describeEarPart(`${p.kind}:${p.on ?? p.tune ?? ''}`) ?? '';
const needsMic = (kind: Part['kind']) => kind === 'note' || kind === 'learn' || kind === 'tune';
const minutes = (sec: number) => (sec < 60 ? `${sec} s` : `${Math.round(sec / 60)} min`);
/** Less time than this is not worth starting something new in, seconds. */
const LEAST = 60;

interface Props {
  seconds: number;
  log: EarLog | undefined;
  /** Every finished or broken-off part, and a step chosen by hand, kept at once: leaving halfway loses nothing. */
  onKeep?: (run: EarRun) => void;
  onResult?: (result: EarResult) => void;
  onClose?: () => void;
  onSessionStart?: () => void;
  autoStart?: boolean;
  autoAdvance?: boolean;
  nextLabel?: string;
  onNext?: () => void;
  onAgain?: () => void;
  onSkip?: () => void;
}

export function EarPath(p: Props) {
  const { seconds, autoStart = false, autoAdvance = false, nextLabel = 'Next', onResult } = p;
  const [log, setLog] = useState<EarLog>(() => p.log ?? {});
  const [view, setView] = useState<'home' | 'about' | 'run' | 'done'>(autoStart ? 'run' : 'home');
  const [opened] = useState(nowMs);
  const [quiet, setQuiet] = useState(readQuiet);
  const [parts, setParts] = useState<Part[]>(() => (autoStart ? today(p.log, opened, seconds) : []));
  const [i, setI] = useState(0);
  const [result, setResult] = useState<EarResult | null>(null);
  const runs = useRef<EarRun[]>([]);
  const deadline = useRef(opened + seconds * 1000);
  const until = useRef<{ part: Part; at: number } | null>(null);
  const endOf = useCallback((part: Part, paused = 0) => {
    if (until.current?.part !== part) until.current = { part, at: nowMs() + part.seconds * 1000 };
    deadline.current += paused;
    return until.current.at += paused;
  }, []);
  const setup = useEarIo();
  const plan = useMemo(() => today(log, opened, seconds), [log, opened, seconds]);
  const left = useAdvance(autoAdvance && view === 'done', p.onNext);

  const start = () => {
    unlockOutputAudio();
    sfx.go();
    runs.current = [];
    deadline.current = nowMs() + seconds * 1000;
    setParts(plan);
    setI(0);
    setResult(null);
    setView('run');
    p.onSessionStart?.();
  };

  const { closeMic } = setup;
  const finish = useCallback((all: EarLog) => {
    closeMic();
    const done = runs.current, scored = done.filter((r) => r.kind === 'learn' || r.kind === 'tell' || r.kind === 'test');
    const asked = scored.reduce((n, r) => n + (r.asked ?? 0), 0), right = scored.reduce((n, r) => n + (r.right ?? 0), 0);
    const out: EarResult = {
      runs: done,
      worked: done.length > 0,
      percent: asked ? Math.round((right / asked) * 100) : null,
      results: done.filter((r) => r.asked).map((r) => ({
        key: earPathKey([r.kind, r.on ?? r.tune].filter(Boolean).join(':')),
        value: Math.round(((r.right ?? 0) / r.asked!) * 100),
        scored: true,
      })),
    };
    if (done.length) sfx.complete();
    setLog(all);
    setResult(out);
    setView('done');
    onResult?.(out);
  }, [closeMic, onResult]);

  const { onKeep } = p;
  const keep = useCallback((run: EarRun | null) => {
    if (!run) return;
    runs.current = [...runs.current, run];
    onKeep?.(run);
  }, [onKeep]);

  const partOver = useCallback((run: EarRun | null) => {
    const part = parts[i]!;
    keep(run);
    const all = addRuns(log, runs.current);
    if (i + 1 < parts.length) return setI(i + 1);
    const spare = Math.round((deadline.current - nowMs()) / 1000);
    let more: Part[] = [];
    // Finding a note takes two minutes, a tune sometimes one: go on with what the time is for.
    if (run && spare >= LEAST && (part.kind === 'note' || part.kind === 'about')) more = today(all, nowMs(), spare);
    else if (run && spare >= LEAST && part.kind === 'tune') more = [{ ...part, ...nextTune(standing(all, nowMs()).runs), seconds: spare }];
    if (!more.length) return finish(all);
    setParts([...parts, ...more]);
    setI(i + 1);
  }, [finish, i, keep, log, parts]);

  if (view === 'home') {
    return (
      <Home
        log={log} now={opened} plan={plan} quiet={quiet} seconds={seconds}
        onQuiet={(on) => { setQuiet(on); keepQuiet(on); }}
        onAbout={() => setView('about')}
        onGo={(to) => {
          const run: EarRun = { at: nowMs(), kind: 'go', to };
          setLog(addRuns(log, [run]));
          p.onKeep?.(run);
        }}
        onStart={start}
      />
    );
  }
  if (view === 'about') return <About onDone={() => setView('home')} doneLabel="Got it" />;
  if (view === 'done' && result) {
    return (
      <Done
        result={result} log={log} left={left} auto={autoAdvance} nextLabel={nextLabel}
        onNext={p.onNext} onAgain={p.onAgain} onSkip={p.onSkip} onClose={p.onClose} onRestart={() => setView('home')}
      />
    );
  }
  const part = parts[i];
  if (!part) return null;
  if (part.kind === 'about') return <About doneLabel="Start" onDone={() => { unlockOutputAudio(); partOver({ at: nowMs(), kind: 'about' }); }} />;
  return <PartRun key={`${i}-${quiet}`} part={part} log={log} quiet={quiet} setup={setup} endOf={endOf} onQuiet={() => setQuiet(true)} onOver={partOver} onLeft={keep} />;
}

function Home({ log, now, plan, quiet, seconds, onQuiet, onAbout, onGo, onStart }: {
  log: EarLog; now: number; plan: Part[]; quiet: boolean; seconds: number;
  onQuiet: (on: boolean) => void; onAbout: () => void; onGo: (to: number) => void; onStart: () => void;
}) {
  const s = standing(log, now);
  const main = plan.find((x) => x.kind !== 'about') ?? plan[0]!;
  return (
    <div className="om-setup te-setup ear-home" data-testid="ear-home">
      <div className="ear-today">
        <h2 className="te-intro">{main.why}</h2>
        <ul className="ear-plan">
          {plan.map((x, n) => <li key={n}><span>{partName(x)}</span><span>{minutes(x.seconds)}</span></li>)}
        </ul>
      </div>
      <details className="ear-steps">
        <summary>
          <span className="ear-bar" aria-hidden="true">{STEPS.map((_, n) => <span key={n} className={clsx(n < s.step && 'is-done', n === s.step && 'is-here')} />)}</span>
          {s.step < STEPS.length ? `Step ${s.step + 1} of ${STEPS.length}` : 'Grade 1 done'}
        </summary>
        <ol>
          {STEPS.map((_, n) => (
            <li key={n}>
              <button type="button" className={clsx(n === s.step && 'is-here')} aria-current={n === s.step ? 'step' : undefined} onClick={() => { if (n !== s.step) onGo(n); }}>
                {STEP_NAME[n]}{n < s.step && <CheckIcon size={16} />}
              </button>
            </li>
          ))}
        </ol>
      </details>
      <div className="ear-foot">
        <button type="button" className="te-aux" role="switch" aria-checked={!quiet} onClick={() => onQuiet(!quiet)}><MicIcon size={16} /> {quiet ? 'Mic off: you judge' : 'Mic on'}</button>
        <button type="button" className="te-aux" onClick={onAbout}>What is a 5th?</button>
      </div>
      <LessonLink lesson={earLessonFor(main.on ?? main.kind)} />
      <button type="button" className="practice-btn primary" onClick={onStart}><PlayIcon size={20} /> Start {minutes(seconds)}</button>
    </div>
  );
}

type Stage = FindNote | LearnSet | TellSet | TuneHunt;
/** Somebody who has put the guitar down is not kept in a question for ever, seconds. */
const GRACE = 25;

function PartRun({ part, log, quiet, setup, endOf, onQuiet, onOver, onLeft }: {
  part: Part; log: EarLog; quiet: boolean; setup: EarSetup; onQuiet: () => void; onOver: (run: EarRun | null) => void;
  /** When this part ends. Kept by the host, so going on without the microphone doesn't start the clock again. */
  endOf: (part: Part, paused?: number) => number;
  /** Broken off: closed, or the microphone went away. */
  onLeft: (run: EarRun | null) => void;
}) {
  const [stage, setStage] = useState<Stage | null>(null);
  const [clock, setClock] = useState(part.seconds);
  const [take, setTake] = useState(0);
  const [here] = useState(() => standing(log, nowMs()));
  const over = useRef(onOver);
  const leftOff = useRef(onLeft);
  useEffect(() => { over.current = onOver; leftOff.current = onLeft; }, [onOver, onLeft]);
  const running = useRef<Stage | null>(null);
  const mic = needsMic(part.kind) && !quiet;

  const end = useCallback(() => {
    const now = running.current;
    if (!now) return;
    running.current = null;
    now.end();
    over.current(now.run(nowMs()));
  }, []);

  const breakOff = useCallback(() => {
    const was = running.current;
    running.current = null;
    if (!was) return;
    was.end();
    leftOff.current(was.run(nowMs()));
  }, []);
  // Without its microphone an exercise would go on asking a player it can't hear.
  const lost = mic && setup.mic.is === 'failed';
  useEffect(() => { if (lost) breakOff(); }, [lost, breakOff]);

  useEffect(() => {
    let gone = false, ticking: ReturnType<typeof setInterval> | undefined, last: ReturnType<typeof setTimeout> | undefined, off = () => {};
    void (async () => {
      if (mic) { if (!(await setup.openMic())) return; } else setup.closeMic();
      await loadEarNotes();
      if (gone) return;
      const io = setup.io(quiet);
      const made: Stage = part.kind === 'note' ? new FindNote(io)
        : part.kind === 'learn' ? new LearnSet(io, part, here.range ?? FIRST_RANGE, songFor(here, part.on!))
          : part.kind === 'tune' ? new TuneHunt(io, part) : new TellSet(io, part);
      running.current = made;
      // After a microphone that went away, the rest of the time and not all of it again.
      endOf(part);
      let before = nowMs();
      const watch = () => {
        const s = made.get() as { full?: boolean; phase?: string; replaying: boolean };
        const ended = made instanceof FindNote ? s.phase === 'done' : s.full;
        // The last answer stays up long enough to be read, and heard when it was wrong.
        const wrong = made instanceof TellSet ? made.state.verdict === false : made instanceof LearnSet && made.state.verdict?.right === false;
        if (s.replaying) { clearTimeout(last); last = undefined; } else if (ended && !last) last = setTimeout(end, wrong ? 4500 : 1600);
      };
      off = made.subscribe(watch);
      if (!(made instanceof TellSet) || part.kind !== 'test') {
        ticking = setInterval(() => {
          // Hearing it again costs no time.
          const now = nowMs(), endsAt = endOf(part, made.get().replaying ? now - before : 0);
          before = now;
          const remaining = Math.ceil((endsAt - now) / 1000);
          setClock(Math.max(0, remaining));
          if (remaining > 0) return;
          made.timeUp();
          if (made instanceof TuneHunt || made instanceof FindNote || remaining < -GRACE) end();
        }, 250);
      }
      setStage(made);
      if (!(made instanceof FindNote)) made.start();
    })();
    return () => {
      gone = true;
      off();
      clearInterval(ticking);
      clearTimeout(last);
      breakOff();
    };
    // One stage per part and try; the parts themselves never change under it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [take, mic]);

  if (lost) {
    return <MicGate error={setup.mic.is === 'failed' ? setup.mic.why : ''} onRetry={() => { setStage(null); setTake((n) => n + 1); }} onTimer={onQuiet} timerLabel="Go on without it" timerIcon={<PlayIcon size={18} />} />;
  }
  if (part.kind === 'note' && quiet) {
    return (
      <div className="te-stage ear-stage" data-testid="ear-note-quiet">
        <div className="ear-words"><p className="ear-say">This one needs the mic</p><p className="ear-sub">It finds the notes you sing easily. Without it, a common range is used.</p></div>
        <div className="ear-foot"><button type="button" className="practice-btn primary" onClick={() => onOver({ at: nowMs(), kind: 'note', quiet: true })}>Go on</button></div>
      </div>
    );
  }
  if (!stage) {
    return <div className="mic-gate" role="status">{mic && <MicIcon size={40} color="var(--accent-primary)" />}<p>{mic ? 'Allow the microphone to begin' : 'Getting the notes ready'}</p></div>;
  }
  return (
    <div className="te-stage ear-stage" data-testid="ear-stage" data-kind={part.kind}>
      <div className="ear-top">
        <span>{part.why}</span>
        {part.kind !== 'test' && <span className="om-timer te-clock"><HourglassIcon size={18} /> {Math.floor(clock / 60)}:{String(clock % 60).padStart(2, '0')}</span>}
      </div>
      {stage instanceof FindNote ? <FindView stage={stage} setup={setup} />
        : stage instanceof LearnSet ? <LearnView stage={stage} setup={setup} />
          : stage instanceof TellSet ? <TellView stage={stage} songs={Object.fromEntries(ORDER.map((on) => [on, songFor(here, on)]))} />
            : <TuneView stage={stage} setup={setup} onNext={end} />}
    </div>
  );
}

function lineOf(r: EarRun): { name: string; value: string } | null {
  const name = partName({ ...r, kind: r.kind as StepKind | 'tune' });
  if (r.kind === 'note') return { name, value: r.quiet ? 'skipped' : 'done' };
  if (r.kind === 'about') return { name, value: 'seen' };
  if (r.kind === 'tune') return { name, value: r.quiet ? 'you said so' : r.right === r.asked ? 'found' : `${r.right} of ${TUNES.find((t) => t.id === r.tune)?.notes.length} notes` };
  return { name, value: `${r.right} of ${r.asked} right` };
}

function Done({ result, log, left, auto, nextLabel, onNext, onAgain, onSkip, onClose, onRestart }: {
  result: EarResult; log: EarLog; left: number; auto: boolean; nextLabel: string;
  onNext?: () => void; onAgain?: () => void; onSkip?: () => void; onClose?: () => void; onRestart: () => void;
}) {
  const [now] = useState(nowMs);
  const s = standing(log, now);
  const next = today(log, now, 300)[0]!;
  const test = result.runs.find((r) => r.kind === 'test'), tell = result.runs.find((r) => r.kind === 'tell');
  const quiet = result.runs.some((r) => r.quiet && r.kind === 'learn');
  const passed = s.testsPassed >= TEST_PASSES;
  return (
    <div className="om-results te-results ear-done" data-testid="ear-done">
      <h2 className="te-intro">{result.worked ? 'Done for today' : 'Nothing answered'}</h2>
      <ul className="ear-plan">
        {result.runs.map((r, n) => { const line = lineOf(r); return line && <li key={n}><span>{line.name}</span><span>{line.value}</span></li>; })}
        {test && ORDER.map((on) => test.per?.[on] && <li key={on} className="is-part"><span>{INTERVALS[on].name}</span><span>{test.per[on]![0]} of {test.per[on]![1]}</span></li>)}
        {tell && <li className="is-part"><span>First guess right</span><span>{tell.gut} of {tell.asked}</span></li>}
      </ul>
      {quiet && <p className="ear-quiet">You marked these yourself, so they count half</p>}
      {passed
        ? <LessonLink lesson={earLessonFor('real-test')} />
        : result.worked && <p className="ear-next">Next time: {next.why.charAt(0).toLowerCase() + next.why.slice(1)}</p>}
      {auto ? <CoachAdvance nextLabel={nextLabel} advanceLeft={left} onAgain={onAgain} onSkip={onSkip} /> : (
        <div className="om-actions">
          <button type="button" className="practice-btn ghost" onClick={() => onClose?.()}>{onNext ? 'End session' : 'Done'}</button>
          <button type="button" className="practice-btn primary" onClick={onNext ?? onRestart} autoFocus>{onNext ? 'Next drill' : 'Again'} <ArrowRightIcon size={18} /></button>
        </div>
      )}
    </div>
  );
}
