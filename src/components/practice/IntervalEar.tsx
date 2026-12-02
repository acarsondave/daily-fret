// The interval ear drill (JustinGuitar Ear Training, Grade 1).
//
// Two ways to answer the same question. Hear and name: two plucked notes sound
// and the player picks the interval. Sing or play it back: the first note sounds,
// the interval is named, and the microphone listens for the second. Which
// interval, direction and register comes next is the spaced-repetition layer's
// choice (src/lib/recall.ts); every (interval, direction, register) is its own
// item and is remembered separately.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import clsx from 'clsx';
import { HourglassIcon, MicIcon, PlayIcon, SpeakerIcon, TapFretIcon } from '../icons';
import { SignalMeter } from './SignalMeter';
import type { SignalQuality } from './signalQuality';
import { MicGate } from './MicGate';
import { earEngineOn } from '../../lib/earEngine';
import { usePitchDetector } from '../../hooks/usePitchDetector';
import { playPlucks, type PluckHandle } from '../../audio/pluck';
import { midiToHz, midiToName } from '../../audio/tuning';
import { sfx } from '../../audio/sfx';
import { RecallSession, type RecallState } from '../../lib/recall';
import { defaultLesson, earLesson } from '../../lib/lessons';
import { earKey } from '../../lib/drillKeys';
import {
  EAR_SLOW_MS, INTERVALS, checkSung, checkSungQuestion, earPool, earQuestion, intervalChoices, playedEar, singIntervals,
  type Direction, type EarMode, type IntervalQuestion,
} from '../../lib/intervalEar';
import { LessonLink, RecallResults, StartButton, type RecallRun } from './recallParts';
import { useAdvance } from '../../hooks/useAdvance';
import type { DrillConfig, Task } from '../../types';

type View = 'setup' | 'playing' | 'results';

// Read in handlers and timers only; behind a name so the purity lint can see that.
const nowMs = () => Date.now();

/** Seconds between the two notes of a melodic interval. */
const GAP = 0.9;
/** A sung note has to hold this long, steady, to count. */
const HOLD_MS = 350;
/** Silence after the prompt before the microphone is believed, so it cannot hear the speaker. */
const SETTLE_MS = 350;
/** Time allowed to answer a sing-back question. */
const SING_TIMEOUT_MS = 15000;
const REVEAL_MS = 2600;
const RIGHT_MS = 400;

const DIRECTION_WORD: Record<Direction, string> = { up: 'Up', down: 'Down', harmonic: 'Together' };

interface Props {
  config?: DrillConfig;
  recall: RecallState;
  lesson?: Task['lesson'];
  onResult?: (run: RecallRun) => void;
  onClose?: () => void;
  autoStart?: boolean;
  onNext?: () => void;
  autoAdvance?: boolean;
  nextLabel?: string;
  onAgain?: () => void;
  onSkip?: () => void;
  onSessionStart?: () => void;
}

/**
 * Sound the question: both notes, in the order its direction says. Whatever this drill was still sounding is faded out
 * first, so a repeated tap restarts the phrase instead of stacking copies. Returns seconds, or null with no audio.
 */
function sound(voice: { current: PluckHandle | null }, q: IntervalQuestion, only?: 'root' | 'target' | 'both'): number | null {
  voice.current?.stop();
  voice.current = null;
  const [root, target] = [midiToHz(q.rootMidi), midiToHz(q.targetMidi)];
  let h: PluckHandle | null;
  if (only === 'root') h = playPlucks([{ hz: root, at: 0 }]);
  else if (only === 'target') h = playPlucks([{ hz: target, at: 0 }]);
  else if (q.direction === 'harmonic') h = playPlucks([{ hz: root, at: 0, gain: 0.35 }, { hz: target, at: 0, gain: 0.35 }]);
  else h = playPlucks([{ hz: root, at: 0 }, { hz: target, at: GAP }]);
  voice.current = h;
  return h ? h.seconds : null;
}

const noteLabel = (midi: number) => {
  const n = midiToName(midi);
  return `${n.name}${n.octave}`;
};

export function IntervalEar({
  config, recall, lesson, onResult, onClose, autoStart = false, onNext,
  autoAdvance = false, nextLabel = 'Up next', onAgain, onSkip, onSessionStart,
}: Props) {
  const duration = config?.durationSec ?? 60;
  const [mode, setMode] = useState<EarMode>(config?.mode === 'sing' ? 'sing' : 'name');
  const modeRef = useRef<EarMode>(mode);
  const { status, error, pitch, levelRef, start: openMic, stop: closeMic } = usePitchDetector();
  const [view, setView] = useState<View>(autoStart ? 'playing' : 'setup');
  const [timeLeft, setTimeLeft] = useState(duration);
  const [question, setQuestion] = useState<IntervalQuestion | null>(null);
  const [verdict, setVerdict] = useState<'right' | 'wrong' | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [run, setRun] = useState<RecallRun | null>(null);
  const [missed, setMissed] = useState<string[]>([]);
  const advanceLeft = useAdvance(view === 'results' && autoAdvance, onNext);

  const sessionRef = useRef<RecallSession | null>(null);
  const clock = useRef<ReturnType<typeof setInterval> | null>(null);
  const hold = useRef<ReturnType<typeof setTimeout> | null>(null);
  const listenTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const done = useRef(false);
  const busy = useRef(true);
  const answerFrom = useRef(0);
  const missedRef = useRef<string[]>([]);
  const missedIntervalRef = useRef<string | undefined>(undefined);
  const [missedInterval, setMissedInterval] = useState<string | undefined>(undefined);
  // The microphone is not believed until this time: the first note, or a replay
  // of it, is coming out of the speaker and would be heard as the answer.
  const mutedUntil = useRef(0);
  // The phrase this drill is sounding now, if any: a new sound stops it first, and leaving the drill stops it.
  const voice = useRef<PluckHandle | null>(null);
  const [muted, setMuted] = useState(false);
  const [quality, setQuality] = useState<SignalQuality>('silent');
  const pitchRef = useRef(pitch);
  useEffect(() => {
    pitchRef.current = pitch;
  }, [pitch]);
  const questionRef = useRef<IntervalQuestion | null>(null);
  const askNextRef = useRef<() => void>(() => {});

  const choices = useMemo(() => intervalChoices(config?.intervals), [config?.intervals]);
  const engineOn = earEngineOn();
  const singable = useMemo(() => singIntervals(config?.intervals).length > 0, [config?.intervals]);

  const stopClock = () => {
    if (clock.current) clearInterval(clock.current);
    clock.current = null;
  };
  const stopListening = () => {
    if (listenTimer.current) clearInterval(listenTimer.current);
    listenTimer.current = null;
  };

  const finish = useCallback(() => {
    if (done.current) return;
    done.current = true;
    stopClock();
    stopListening();
    if (hold.current) clearTimeout(hold.current);
    voice.current?.stop();
    voice.current = null;
    void closeMic();
    const s = sessionRef.current;
    const acc = s?.accuracy ?? { right: 0, asked: 0, percent: 0 };
    const result: RecallRun = {
      key: earKey(modeRef.current, config?.intervals, config?.directions),
      percent: acc.percent,
      right: acc.right,
      asked: acc.asked,
      medianMs: s?.medianMs ?? null,
      updates: s?.updates ?? [],
    };
    if (result.percent === 100 && result.asked > 0) sfx.best();
    else sfx.complete();
    setMissed(missedRef.current);
    setMissedInterval(missedIntervalRef.current);
    setRun(result);
    setView('results');
    onResult?.(result);
  }, [closeMic, config?.directions, config?.intervals, onResult]);

  /** File the answer, reveal if it was wrong, and go on. */
  const settle = useCallback((correct: boolean) => {
    const q = questionRef.current;
    if (!q || busy.current) return;
    busy.current = true;
    stopListening();
    const ms = nowMs() - answerFrom.current;
    sessionRef.current?.answer(correct, ms, EAR_SLOW_MS[modeRef.current]);
    setVerdict(correct ? 'right' : 'wrong');
    if (!correct) {
      const text = `${INTERVALS[q.interval].short} ${DIRECTION_WORD[q.direction].toLowerCase()} from ${noteLabel(q.rootMidi)}`;
      if (!missedRef.current.includes(text)) missedRef.current = [...missedRef.current, text];
      missedIntervalRef.current ??= q.interval;
      sound(voice, q);
    } else sfx.tick();
    hold.current = setTimeout(() => askNextRef.current(), correct ? RIGHT_MS : REVEAL_MS);
  }, []);

  const listen = useCallback((q: IntervalQuestion) => {
    stopListening();
    let since: number | null = null;
    let begin = nowMs();
    listenTimer.current = setInterval(() => {
      // Deaf while the speaker is sounding the first note, and the clock for
      // the answer does not run down meanwhile.
      if (nowMs() < mutedUntil.current) {
        since = null;
        begin += 100;
        return;
      }
      if (nowMs() - begin > SING_TIMEOUT_MS) return settle(false);
      const p = pitchRef.current;
      if (!p || p.provisional || p.fading || !(earEngineOn() ? checkSungQuestion(p.hz, q) : checkSung(p.hz, q.targetMidi)).ok) {
        since = null;
        return;
      }
      since ??= nowMs();
      if (nowMs() - since >= HOLD_MS) settle(true);
    }, 100);
  }, [settle]);

  const playQuestion = useCallback((q: IntervalQuestion) => {
    const m = modeRef.current;
    const seconds = sound(voice, q, m === 'sing' ? 'root' : 'both') ?? 0;
    const lead = seconds ? (m === 'sing' ? 1.3 : q.direction === 'harmonic' ? 1.4 : GAP + 1.0) : 0;
    stopListening();
    if (m === 'sing') mutedUntil.current = nowMs() + lead * 1000 + SETTLE_MS;
    hold.current = setTimeout(() => {
      answerFrom.current = nowMs();
      busy.current = false;
      if (m === 'sing') listen(q);
    }, lead * 1000 + (m === 'sing' ? SETTLE_MS : 0));
  }, [listen]);

  const askNext = useCallback(() => {
    const id = sessionRef.current?.current();
    if (!id || done.current) return;
    const q = earQuestion(id);
    questionRef.current = q;
    setQuestion(q);
    setVerdict(null);
    setPicked(null);
    busy.current = true;
    playQuestion(q);
  }, [playQuestion]);
  useEffect(() => {
    askNextRef.current = askNext;
  }, [askNext]);

  const begin = useCallback(async (asMode: EarMode) => {
    sfx.go();
    done.current = false;
    missedRef.current = [];
    missedIntervalRef.current = undefined;
    // What will really be asked: sing-back leaves out the octave and the
    // harmonic direction, and falls back to naming if nothing singable is left.
    const played = playedEar(asMode, config?.intervals, config?.directions);
    modeRef.current = played.mode;
    setMode(played.mode);
    setView('playing');
    onSessionStart?.();
    if (played.mode === 'sing') {
      const live = await openMic();
      if (!live) return; // the gate takes over
    }
    // Sing items keep to the singer's range; if that leaves nothing, the run is hear-and-name instead.
    let pool = earPool(played.intervals, played.directions, played.mode);
    if (!pool.length && played.mode === 'sing') {
      modeRef.current = 'name';
      setMode('name');
      pool = earPool(played.intervals, played.directions, 'name');
    }
    sessionRef.current = new RecallSession(pool, recall, nowMs());
    setTimeLeft(duration);
    askNext();
    stopClock();
    const deadline = nowMs() + duration * 1000;
    clock.current = setInterval(() => {
      const remaining = Math.max(0, Math.ceil((deadline - nowMs()) / 1000));
      setTimeLeft(remaining);
      if (remaining <= 0) finish();
    }, 200);
  }, [askNext, config?.directions, config?.intervals, duration, finish, onSessionStart, openMic, recall]);

  // Level meter for sing-back, read from the detector's ref on a timer so a
  // frame never renders.
  useEffect(() => {
    if (view !== 'playing' || mode !== 'sing') return;
    const id = setInterval(() => {
      const rms = levelRef.current ?? 0;
      setQuality(rms > 0.6 ? 'loud' : rms < 0.008 ? 'silent' : rms < 0.02 ? 'weak' : 'good');
      setMuted(nowMs() < mutedUntil.current);
    }, 120);
    return () => clearInterval(id);
  }, [view, mode, levelRef]);

  useEffect(() => {
    const t = autoStart ? setTimeout(() => void begin(modeRef.current), 0) : null;
    return () => {
      if (t) clearTimeout(t);
      stopClock();
      stopListening();
      if (hold.current) clearTimeout(hold.current);
      voice.current?.stop();
      voice.current = null;
    };
    // Mount only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (view === 'setup') {
    return (
      <div className="om-setup te-setup">
        <div className="te-intro">Interval ear training</div>
        <div className="te-modes" role="group" aria-label="Mode">
          <button className={clsx('te-mode', mode === 'name' && 'is-on')} onClick={() => { modeRef.current = 'name'; setMode('name'); }}>
            <SpeakerIcon size={18} /> Hear and name
          </button>
          <button className={clsx('te-mode', mode === 'sing' && 'is-on')} onClick={() => { modeRef.current = 'sing'; setMode('sing'); }}>
            <MicIcon size={18} /> Sing it back
          </button>
        </div>
        {mode === 'sing' && (
          <p className="te-note" data-testid="sing-note">
            {singable
              ? engineOn
                ? 'Sing mode checks that you went the right way (up or down) to the right note. The perfect octave has to be the exact octave; for the 5th and 4th any octave of the note counts.'
                : 'Sing mode checks the note name only, not the octave and not whether you went up or down. The perfect octave is hear-and-name only.'
              : 'None of these intervals can be sung back (the octave repeats the first note\u2019s name), so this plays as hear and name.'}
          </p>
        )}
        <LessonLink lesson={lesson ?? defaultLesson('interval-ear')} />
        <StartButton seconds={duration} onStart={() => void begin(mode)} />
      </div>
    );
  }

  if (view === 'results' && run) {
    return (
      <RecallResults
        run={run}
        lesson={lesson ?? earLesson(missedInterval)}
        missed={missed}
        autoAdvance={autoAdvance}
        advanceLeft={advanceLeft}
        nextLabel={nextLabel}
        onNext={onNext}
        onClose={onClose}
        onAgain={onAgain}
        onSkip={onSkip}
        onRestart={() => setView('setup')}
      />
    );
  }

  if (mode === 'sing' && status === 'error') {
    return (
      <MicGate
        error={error}
        onRetry={() => void begin('sing')}
        onTimer={() => void begin('name')}
        timerLabel="Hear and name instead"
        timerIcon={<TapFretIcon size={18} />}
      />
    );
  }
  if (mode === 'sing' && (status === 'idle' || status === 'requesting') && !question) {
    return (
      <div className="mic-gate">
        <MicIcon size={40} color="var(--accent-primary)" />
        <p>Allow microphone access to begin…</p>
      </div>
    );
  }
  if (!question) return null;

  const def = INTERVALS[question.interval];
  const wrong = verdict === 'wrong';
  return (
    <div className="te-stage" data-testid="ear-stage">
      <div className="om-timer te-clock">
        <HourglassIcon size={22} /> {timeLeft}
      </div>
      {mode === 'name' ? (
        <div className={clsx('te-prompt', verdict && `is-${verdict}`)} data-testid="te-prompt" data-item={question.id}>
          {DIRECTION_WORD[question.direction]}
        </div>
      ) : (
        <div className={clsx('te-prompt', verdict && `is-${verdict}`)} data-testid="te-prompt" data-item={question.id}>
          {def.label} {question.direction}
          <span className="te-from">from {noteLabel(question.rootMidi)}</span>
        </div>
      )}
      {mode === 'name' ? (
        <div className="te-tray is-intervals" role="group" aria-label="Interval">
          {choices.map((c) => (
            <button
              key={c.id}
              type="button"
              data-value={c.id}
              className={clsx(
                'te-key',
                verdict === 'right' && picked === c.id && 'is-right',
                wrong && c.id === question.interval && 'is-answer',
                wrong && picked === c.id && 'is-wrong',
              )}
              onClick={() => {
                if (busy.current) return;
                setPicked(c.id);
                settle(c.id === question.interval);
              }}
            >
              {c.label}
            </button>
          ))}
        </div>
      ) : (
        <div className="te-listen" aria-live="polite" data-testid="te-listen" data-state={muted ? 'playing' : 'listening'}>
          <SignalMeter quality={quality} />
          <span className="te-listen-state">{muted ? 'Playing the first note…' : 'Listening, sing the note'}</span>
          {!muted && pitch && !pitch.provisional && !pitch.fading && <span className="te-heard">{heardName(pitch.hz)}</span>}
        </div>
      )}
      <div className="te-actions">
        <button
          type="button"
          className="te-aux"
          onClick={() => {
            const q = questionRef.current;
            if (!q) return;
            const seconds = sound(voice, q, mode === 'sing' ? 'root' : 'both');
            // The microphone would hear the speaker: go deaf until it is over.
            if (mode === 'sing') mutedUntil.current = nowMs() + (seconds ?? 0) * 1000 + SETTLE_MS;
          }}
        >
          <PlayIcon size={16} /> Hear again
        </button>
        {mode === 'sing' && (
          <button
            type="button"
            className="te-aux"
            onClick={() => {
              // Asking to be shown is a miss: the answer was not produced.
              if (!busy.current) settle(false);
            }}
          >
            Show me
          </button>
        )}
      </div>
    </div>
  );
}

function heardName(hz: number): string {
  const midi = Math.round(69 + 12 * Math.log2(hz / 440));
  return midiToName(midi).name;
}
