import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRightIcon, HourglassIcon, MicIcon, PlayIcon, SwapIcon, TrophyIcon } from '../icons';
import { MicGate, TimerRunEnded, UncountedNotice } from './MicGate';
import type { TimedOutcome } from '../../store/completion';
import { useChordDetector, type ChordDetectorApi } from '../../hooks/useChordDetector';
import { useLearnedTemplates } from '../../hooks/useLearnedTemplates';
import { useCapoOffset } from '../../hooks/useCapo';
import { PersonalBestSparkle } from './PersonalBestSparkle';
import { ProgressRing, RingFace } from './ProgressRing';
import { liveRingScale, ringScale } from '../../lib/ringScale';
import { Sparkline } from './Sparkline';
import { SignalMeter } from './SignalMeter';
import { CoachAdvance, WITHHELD_ADVANCE_SECONDS } from './CoachAdvance';
import { ChordDiagram } from './ChordDiagram';
import { useMicLoss, useSignalMeter } from './signalQuality';
import { useUnheardShare } from './runSignal';
import { useDrillLogs } from '../../store';
import { pairKey } from '../../lib/pairs';
import { sfx } from '../../audio/sfx';
import { diag } from '../../audio/diagnostics';
import type { DrillConfig } from '../../types';

const CHORDS = ['A', 'C', 'D', 'E', 'G', 'Am', 'Dm', 'Em', 'F'];
const AUTO_ADVANCE_SECONDS = 5;

type View = 'setup' | 'playing' | 'results';

interface Props {
  config?: DrillConfig;
  /**
   * `unheardShare` is how much of the run the microphone read weak, unreadable
   * or lost, 0..1. The caller needs it to tell a bad run apart from a run it
   * could not hear; see lib/unheardRun.ts.
   */
  onResult?: (cpm: number, from: string, to: string, unheardShare: number) => void;
  onClose?: () => void;
  autoStart?: boolean; // skip the setup screen and begin immediately (coached)
  onNext?: () => void; // when set, the results "Next" advances a sequence
  autoAdvance?: boolean; // results auto-continue after a short countdown (no button)
  nextLabel?: string; // what the auto-advance is moving toward, e.g. "Rest"
  // Steering, in a coached session only. Again re-runs this segment; Skip leaves
  // it out of the record entirely. Absent when the drill is opened on its own,
  // where the results screen already has its own two buttons.
  onAgain?: () => void;
  onSkip?: () => void;
  /**
   * This run was not written to the day's record, because the count fell far
   * below what this pair is recently worth and the microphone was unreadable for
   * a meaningful part of it. The caller decides that; the drill only has to stop
   * drawing the number as if it were a result.
   */
  withheld?: boolean;
  defaultPair?: { from: string; to: string }; // reopen on the last pair played
  onSessionStart?: (from: string, to: string) => void; // remember the pair
  detector?: ChordDetectorApi; // shared mic (Coached) so it isn't restarted per drill
  chordPool?: string[]; // the chords this task practises switching between
  // A run the microphone could not hear, timed instead. Kept separate from
  // onResult because it carries elapsed time and no measurement.
  onTimedRun?: (outcome: TimedOutcome) => void;
}

export function OneMinuteChanges({
  config,
  onResult,
  onClose,
  autoStart = false,
  onNext,
  autoAdvance = false,
  nextLabel = 'Up next',
  onAgain,
  onSkip,
  withheld = false,
  defaultPair,
  onSessionStart,
  detector,
  chordPool,
  onTimedRun,
}: Props) {
  const own = useChordDetector();
  const templates = useLearnedTemplates();
  const capo = useCapoOffset();
  const sharedMic = !!detector;
  const { status, route, error, start, stop, setHandlers, setTarget, setOffset } = detector ?? own;
  // A capo changed in settings while the mic is open reaches the detector now, not at the next start().
  useEffect(() => { setOffset(capo); }, [capo, setOffset]);

  // Selectable chords for this drill — the task's comfortable set, falling back
  // to the full list. The initial pair prefers the remembered pair when it fits.
  const pool = chordPool && chordPool.length >= 2 ? chordPool : CHORDS;
  const duration = config?.durationSec ?? 60;
  const initFrom = config?.chordFrom ?? (defaultPair && pool.includes(defaultPair.from) ? defaultPair.from : pool[0]);
  const initTo =
    config?.chordTo ??
    (defaultPair && pool.includes(defaultPair.to) && defaultPair.to !== initFrom
      ? defaultPair.to
      : pool.find((c) => c !== initFrom) ?? pool[1]);
  const [from, setFrom] = useState(initFrom);
  const [to, setTo] = useState(initTo);

  // Per-pair history, sourced straight from the store so each pair keeps its own
  // benchmark and the setup badge reflects whatever pair is currently selected.
  const dailyLogs = useDrillLogs();
  const { pairBest, pairSeries } = useMemo(() => {
    const key = pairKey(from, to);
    const points = Object.values(dailyLogs)
      .filter((l) => typeof l.drillResults?.[key] === 'number')
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((l) => l.drillResults![key]);
    return {
      pairBest: points.reduce((m, v) => Math.max(m, v), 0),
      pairSeries: points,
    };
  }, [dailyLogs, from, to]);

  // In coached mode we skip the setup screen entirely; start on 'playing' so the
  // chord preselector never flashes for a frame before auto-start kicks in.
  const [view, setView] = useState<View>(autoStart ? 'playing' : 'setup');
  const [transitions, setTransitions] = useState(0);
  const [timeLeft, setTimeLeft] = useState(duration);
  // The chord we're cueing the player to switch to next. The lit name always
  // means "play this now", so the brand's light reinforces the shape-to-name link.
  const [nextCue, setNextCue] = useState(initFrom);
  const { quality: signal, push: pushSignal, reset: resetSignal } = useSignalMeter(route);
  // Remembers what the meter above only draws, for as long as this run lasts.
  const unheard = useUnheardShare(signal, view === 'playing');
  const [result, setResult] = useState<{
    value: number;
    prevBest: number;
    series: number[];
  } | null>(null);
  // Coached mode auto-continues from the results screen after a brief beat, so
  // the session flows hands-free instead of waiting on a "Next" tap.
  // Null until the hand-off's first tick, so the very first frame shows the full
  // length without an effect having to write it. The length is not known at
  // mount: a run that turns out to be unfilable holds the screen for longer, and
  // that verdict only arrives with the results.
  const [advanceTick, setAdvanceTick] = useState<number | null>(null);
  // Running blind: the clock runs and the cues change, nothing is counted. The
  // ref is what the audio-free timer callbacks read; the state is what draws.
  const [onTimer, setOnTimer] = useState(false);
  // The engine has heard strums for a few seconds without answering (see EngineChordDetector's watchdog): say we are still listening.
  const [listening, setListening] = useState(false);
  const onTimerRef = useRef(false);

  const lastChordRef = useRef('');
  const lastCountAtRef = useRef(0);
  const transitionsRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const countRef = useRef<HTMLDivElement>(null);
  // Best for the current pair captured at the moment a session starts, so the
  // results screen compares against the pre-session best (the store already
  // holds the new result by the time results render).
  const prevBestRef = useRef(0);

  // A human can't genuinely alternate two chords faster than this; anything
  // quicker is a detection wobble, not a real change, so we ignore it. ~130ms
  // still allows well over 200 changes/min.
  const MIN_CHANGE_MS = 130;

  const clearTimer = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = null;
  };

  const popCount = () => {
    const el = countRef.current;
    if (!el) return;
    el.classList.remove('pop');
    void el.offsetWidth;
    el.classList.add('pop');
  };

  const handleChord = (chord: string) => {
    const isTarget = chord === from || chord === to;
    if (!isTarget) return;
    if (lastChordRef.current !== '' && chord !== lastChordRef.current) {
      // Reject impossibly-fast flips between the two targets — those are
      // detection wobble during a transition, not real changes.
      const t = Date.now();
      if (t - lastCountAtRef.current >= MIN_CHANGE_MS) {
        transitionsRef.current += 1;
        setTransitions(transitionsRef.current);
        popCount();
        lastCountAtRef.current = t;
      }
    }
    lastChordRef.current = chord;
    // Now that this chord is under the fingers, cue the other one as next to play.
    const other = chord === from ? to : from;
    setNextCue(other);
    // The engine verifies the chord being waited for; the opening chord is whichever the player plays.
    setTarget(other);
  };

  /**
   * The microphone went away while the run was going.
   *
   * Ends it where it stands and files the seconds actually played, with no
   * number. The count is dropped: see useMicLoss for why a partial one cannot be
   * trusted. `reachedEnd` is false because the block did not reach its end, and
   * saying otherwise would put a full block in the day's record on the strength
   * of a run that stopped early.
   */
  const endOnMicLoss = () => {
    clearTimer();
    if (sharedMic) setHandlers({});
    else void stop();
    const played = Math.max(0, duration - timeLeft);
    diag.mark(`one-minute ${from}->${to}: microphone lost after ${played}s, filed as time played`);
    onTimerRef.current = true;
    setOnTimer(true);
    onTimedRun?.({ elapsedSeconds: played, reachedEnd: false, done: true });
    setView('results');
  };

  useMicLoss(signal, view === 'playing' && !onTimer, endOnMicLoss);

  const finish = () => {
    clearTimer();
    if (onTimerRef.current) {
      sfx.complete();
      // The clock reached the end, so the block earns its completion exactly as
      // any timed task does. It earns no number, because none was taken.
      onTimedRun?.({ elapsedSeconds: duration, reachedEnd: true, done: true });
      setView('results');
      return;
    }
    diag.mark(`one-minute finish ${from}->${to}: counted ${transitionsRef.current}`);
    // Shared mic stays live for the next segment, but detach our handlers so a
    // ringing chord during the results screen / rest can't drive this drill.
    if (sharedMic) setHandlers({});
    else void stop();
    const value = transitionsRef.current;
    const prev = prevBestRef.current;
    const celebrate = prev === 0 ? value > 0 : value > prev;
    if (celebrate) sfx.best();
    else sfx.complete();
    setResult({ value, prevBest: prev, series: [] });
    setView('results');
    // Read before the view changes, so the span the meter was holding when the
    // clock ran out is part of the answer.
    onResult?.(value, from, to, unheard.share());
  };

  const startSession = async (blind = false) => {
    sfx.go();
    onTimerRef.current = blind;
    setOnTimer(blind);
    transitionsRef.current = 0;
    lastChordRef.current = '';
    lastCountAtRef.current = 0;
    setTransitions(0);
    setTimeLeft(duration);
    setNextCue(from);
    resetSignal();
    unheard.reset();
    prevBestRef.current = pairBest;
    onSessionStart?.(from, to);
    setListening(false);
    setView('playing');

    // Restrict detection to just the two target chords — removes third-chord
    // misdetections and makes counting far more accurate. Wait for the mic to
    // actually be live before starting the clock so the permission prompt
    // doesn't eat into the timer (and we bail cleanly if it's denied).
    if (!blind) {
      const live = await start(
        {
          onChord: (ev) => handleChord(ev.chord),
          onLevel: (ev) => pushSignal(ev),
          onStall: setListening,
        },
        // `opening`: the verifier listens for either chord of the pair from the first strum. Waiting for the built-in detector to
        // name the first chord left the drill dead on an input it could not read (7 Dec 2026: 0 verdicts over 75 onsets).
        { restrictTo: [from, to], templates, offset: capo, opening: [from, to] },
      );
      if (!live) return; // denied / failed — the mic gate view takes over
      diag.mark(`one-minute start ${from}->${to} (${duration}s)`);
    }

    clearTimer();
    const deadline = Date.now() + duration * 1000;
    timerRef.current = setInterval(() => {
      const remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setTimeLeft(remaining);
      if (remaining <= 0) finish();
    }, 200);
  };

  useEffect(() => {
    // Defer the auto-start a tick so it runs after mount (keeps setState out of
    // the effect body and is safe across StrictMode's mount/cleanup/mount).
    const t = autoStart ? setTimeout(() => startSession(), 0) : null;
    return () => {
      if (t) clearTimeout(t);
      clearTimer();
      if (!sharedMic) void stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Hands-free advance: once results land in coached mode, count down and move
  // on automatically (the top-bar X is still there to bail). A run that was not
  // filed holds longer, because Again is the point of that screen.
  const advanceSeconds = withheld ? WITHHELD_ADVANCE_SECONDS : AUTO_ADVANCE_SECONDS;
  const advanceLeft = advanceTick ?? advanceSeconds;
  useEffect(() => {
    if (view !== 'results' || !autoAdvance || !onNext) return;
    const deadline = Date.now() + advanceSeconds * 1000;
    const id = setInterval(() => {
      const remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setAdvanceTick(remaining);
      if (remaining <= 0) {
        clearInterval(id);
        onNext();
      }
    }, 200);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, autoAdvance, advanceSeconds]);

  if (view === 'setup') {
    return (
      <div className="om-setup">
        {pairBest > 0 && (
          <div className="om-best-badge">
            <TrophyIcon size={16} />
            <span>Best {pairBest}</span>
            {pairSeries.length >= 2 && (
              <Sparkline values={pairSeries} className="om-best-spark" />
            )}
          </div>
        )}
        <div className="om-selects">
          <select
            className="om-select"
            aria-label="Change from"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
          >
            {pool.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <SwapIcon className="om-arrow" size={28} />
          <select
            className="om-select"
            aria-label="Change to"
            value={to}
            onChange={(e) => setTo(e.target.value)}
          >
            {pool.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
        <button
          className="practice-btn primary"
          onClick={() => void startSession()}
          disabled={from === to}
        >
          <PlayIcon size={20} /> Start {duration}s
        </button>
        {from === to && <p className="om-caption">Pick two different chords</p>}
      </div>
    );
  }

  const liveScale = liveRingScale(transitions, pairBest);
  const liveReadout = (
    <>
      <div ref={countRef} className="om-count">
        {transitions}
      </div>
      <div className="om-caption">transitions</div>
    </>
  );

  if (view === 'playing') {
    if (!onTimer && status === 'error') {
      return (
        <MicGate
          error={error}
          onRetry={() => void startSession()}
          onTimer={() => void startSession(true)}
        />
      );
    }
    if (!onTimer && status !== 'running') {
      return (
        <div className="mic-gate">
          <MicIcon size={40} color="var(--accent-primary)" />
          <p>Allow microphone access to begin…</p>
        </div>
      );
    }
    return (
      /* Two halves, because a drill screen has two jobs: what to play, and what
         it is measuring. Stacked on a phone and side by side on a propped
         laptop, where the old single column ran the clock and the microphone
         meter clean off the bottom of a 572-pixel window. */
      <div className="drill-stage">
        <div className="drill-cue">
          {/* Big, bold chord names with the one to play *next* lit up, so a lit
              name always reads as "play this now" (drives the change + retention). */}
          <div className="om-pair om-pair-live">
            <span className={nextCue === from ? 'om-side is-live' : 'om-side'}>
              <span className="om-side-name">{from}</span>
              <ChordDiagram chord={from} size={92} showFingers={false} className="om-side-shape" />
            </span>
            <SwapIcon size={22} className="om-pair-arrow" />
            <span className={nextCue === to ? 'om-side is-live' : 'om-side'}>
              <span className="om-side-name">{to}</span>
              <ChordDiagram chord={to} size={92} showFingers={false} className="om-side-shape" />
            </span>
          </div>
        </div>
        <div className="drill-read">
          {/* A counter frozen at zero is a measurement claim. On a timer there
              is no counter, and the screen says why rather than showing one. */}
          {onTimer ? (
            <UncountedNotice />
          ) : (
            /* The best for this pair, on the ring, while there is still time to
               do something about it. The dashed run from the count to the mark is
               what is left to beat it; past the mark it is gold and growing. */
            liveScale ? (
              <ProgressRing {...liveScale} phase="live" className="om-ring om-ring-live">
                {liveReadout}
              </ProgressRing>
            ) : (
              /* A first run on this pair. There is no best to aim at and no
                 ceiling, so there is nothing for an arc to be a fraction of and
                 the count stands on its own. See liveRingScale. */
              <RingFace className="om-ring-live">{liveReadout}</RingFace>
            )
          )}
          <div className="om-timer">
            <HourglassIcon size={26} /> {timeLeft}
          </div>
          {!onTimer && <SignalMeter quality={signal} />}
          {!onTimer && listening && <div className="ct-listening" role="status" data-testid="listening-hint">Listening…</div>}
        </div>
      </div>
    );
  }

  if (onTimer) {
    return (
      <TimerRunEnded
        autoAdvance={autoAdvance}
        advanceLeft={advanceLeft}
        nextLabel={nextLabel}
        onNext={onNext}
        onClose={onClose}
        onAgain={onAgain}
        onSkip={onSkip}
      />
    );
  }

  const value = result?.value ?? transitions;
  const prevBest = result?.prevBest ?? 0;

  const isFirst = prevBest === 0;
  const isNewBest = !isFirst && value > prevBest;
  // Nothing is celebrated on a run that is not going into the record. A best
  // that is not being kept is not a best.
  const celebrate = !withheld && (isNewBest || (isFirst && value > 0));
  // Which way the microphone failed, for the meter to say in its own words.
  const failure = withheld ? unheard.verdict() : null;

  return (
    <motion.div
      className="om-results"
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
    >
      {celebrate && <PersonalBestSparkle />}

      {/* A number that is not being kept is drawn as one: the arc goes dashed
          and off the accent, the way the ring already draws the part of a run
          that has not been played. What is under the fingers is the same count;
          what has changed is that the app is not willing to call it a result. */}
      <ProgressRing
        {...ringScale(value, prevBest)}
        className={withheld ? 'om-ring is-unfiled' : 'om-ring'}
      >
        <div className="om-ring-value">{value}</div>
        <div className="om-caption">{withheld ? 'not counted' : 'changes / min'}</div>
      </ProgressRing>

      {/* Why, in the meter's own vocabulary. A weak signal and a signal nothing
          matches ask opposite things of the player, and this is the reading the
          run was actually taken through. */}
      {failure && <SignalMeter quality={failure} />}

      {/* The one thing the ring cannot draw: a run of zero and a microphone that
          heard nothing look identical on it, and only one of them is the
          player's doing. */}
      {!withheld && value === 0 && <p className="om-context">No changes detected</p>}

      <div className="om-result-meta">
        <div className="om-pair">
          <span className="target">{from}</span>
          <SwapIcon size={14} />
          <span className="target">{to}</span>
        </div>
      </div>

      {autoAdvance ? (
        <CoachAdvance
          nextLabel={nextLabel}
          advanceLeft={advanceLeft}
          onAgain={onAgain}
          onSkip={onSkip}
        />
      ) : (
        <div className="om-actions">
          <button className="practice-btn ghost" onClick={() => onClose?.()}>
            {onNext ? 'End session' : 'Done'}
          </button>
          <button
            className="practice-btn primary"
            onClick={onNext ?? (() => setView('setup'))}
            autoFocus
          >
            {onNext ? 'Next drill' : 'Next'} <ArrowRightIcon size={18} />
          </button>
        </div>
      )}
    </motion.div>
  );
}
