// The note-circle quiz: Practical Music Theory, "Notes, Sharps & Flats &
// Octaves", asked until it is automatic. One question at a time, answered by
// tapping a note. Which question comes next is the spaced-repetition layer's
// decision (src/lib/recall.ts), not a roll of the dice: what is due comes first,
// then what is weakest, then what has never been asked. A miss is shown, then
// asked again a few questions later.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import clsx from 'clsx';
import { HourglassIcon } from '../icons';
import { sfx } from '../../audio/sfx';
import { RecallSession, type RecallState } from '../../lib/recall';
import { circleKey } from '../../lib/drillKeys';
import {
  poolOf, questionFor, trayOptions, type TheoryQuestion,
} from '../../lib/theoryQuestions';
import { LessonLink, RecallResults, StartButton, type RecallRun } from './recallParts';
import { useAdvance } from '../../hooks/useAdvance';
import type { DrillConfig, Task } from '../../types';

type View = 'setup' | 'playing' | 'results';

// Read in handlers and timers only; behind a name so the purity lint can see that.
const nowMs = () => Date.now();

/** How long a right answer stays on screen, and a wrong one with its answer lit. */
const RIGHT_MS = 260;
const WRONG_MS = 1500;

interface Props {
  config?: DrillConfig;
  /** What the account remembers, snapshotted before this run moves it. */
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

export function NoteCircleDrill({
  config, recall, lesson, onResult, onClose, autoStart = false, onNext,
  autoAdvance = false, nextLabel = 'Up next', onAgain, onSkip, onSessionStart,
}: Props) {
  const duration = config?.durationSec ?? 60;
  const [view, setView] = useState<View>(autoStart ? 'playing' : 'setup');
  const [timeLeft, setTimeLeft] = useState(duration);
  const [question, setQuestion] = useState<TheoryQuestion | null>(null);
  const [tapped, setTapped] = useState<string[]>([]);
  const [verdict, setVerdict] = useState<'right' | 'wrong' | null>(null);
  const [run, setRun] = useState<RecallRun | null>(null);
  const [missed, setMissed] = useState<string[]>([]);
  const advanceLeft = useAdvance(view === 'results' && autoAdvance, onNext);

  const sessionRef = useRef<RecallSession | null>(null);
  const shownAt = useRef(0);
  const clock = useRef<ReturnType<typeof setInterval> | null>(null);
  const hold = useRef<ReturnType<typeof setTimeout> | null>(null);
  const done = useRef(false);
  const busy = useRef(false);
  const missedRef = useRef<string[]>([]);

  const stopClock = () => {
    if (clock.current) clearInterval(clock.current);
    clock.current = null;
  };

  const ask = useCallback(() => {
    const id = sessionRef.current?.current();
    if (!id) return;
    setQuestion(questionFor(id));
    setTapped([]);
    setVerdict(null);
    busy.current = false;
    shownAt.current = nowMs();
  }, []);

  const finish = useCallback(() => {
    if (done.current) return;
    done.current = true;
    stopClock();
    if (hold.current) clearTimeout(hold.current);
    const s = sessionRef.current;
    const acc = s?.accuracy ?? { right: 0, asked: 0, percent: 0 };
    const result: RecallRun = {
      key: circleKey(config?.families),
      percent: acc.percent,
      right: acc.right,
      asked: acc.asked,
      medianMs: s?.medianMs ?? null,
      updates: s?.updates ?? [],
    };
    if (result.percent === 100 && result.asked > 0) sfx.best();
    else sfx.complete();
    setMissed(missedRef.current);
    setRun(result);
    setView('results');
    onResult?.(result);
  }, [config?.families, onResult]);

  const start = useCallback(() => {
    sfx.go();
    done.current = false;
    missedRef.current = [];
    sessionRef.current = new RecallSession(poolOf(config?.families), recall, nowMs());
    setTimeLeft(duration);
    setView('playing');
    onSessionStart?.();
    ask();
    stopClock();
    const deadline = nowMs() + duration * 1000;
    clock.current = setInterval(() => {
      const remaining = Math.max(0, Math.ceil((deadline - nowMs()) / 1000));
      setTimeLeft(remaining);
      if (remaining <= 0) finish();
    }, 200);
  }, [ask, config?.families, duration, finish, onSessionStart, recall]);

  useEffect(() => {
    const t = autoStart ? setTimeout(start, 0) : null;
    return () => {
      if (t) clearTimeout(t);
      stopClock();
      if (hold.current) clearTimeout(hold.current);
    };
    // Mount only: a fresh start is the player's own tap.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const settle = (correct: boolean, ms: number, q: TheoryQuestion) => {
    sessionRef.current?.answer(correct, ms, q.slowMs);
    if (!correct && !missedRef.current.includes(label(q))) missedRef.current = [...missedRef.current, label(q)];
    setVerdict(correct ? 'right' : 'wrong');
    if (correct) sfx.tick();
    hold.current = setTimeout(ask, correct ? RIGHT_MS : WRONG_MS);
  };

  const tap = (value: string) => {
    if (!question || busy.current || view !== 'playing') return;
    if (question.sequence) {
      const at = tapped.length;
      if (value !== question.sequence[at]) {
        busy.current = true;
        settle(false, nowMs() - shownAt.current, question);
        return;
      }
      const next = [...tapped, value];
      setTapped(next);
      if (next.length === question.sequence.length) {
        busy.current = true;
        settle(true, nowMs() - shownAt.current, question);
      }
      return;
    }
    busy.current = true;
    setTapped([value]);
    settle(value === question.answer, nowMs() - shownAt.current, question);
  };

  const options = useMemo(() => (question ? trayOptions(question.tray) : []), [question]);

  if (view === 'setup') {
    return (
      <div className="om-setup te-setup">
        <div className="te-intro">Note circle</div>
        <LessonLink lesson={lesson} />
        <StartButton seconds={duration} onStart={start} />
      </div>
    );
  }

  if (view === 'results' && run) {
    return (
      <RecallResults
        run={run}
        lesson={lesson}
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

  if (!question) return null;
  const expected = question.sequence ? question.sequence[tapped.length] : question.answer;
  const wrong = verdict === 'wrong';
  return (
    <div className="te-stage" data-testid="circle-stage">
      <div className="om-timer te-clock">
        <HourglassIcon size={22} /> {timeLeft}
      </div>
      <div className={clsx('te-prompt', verdict && `is-${verdict}`)} data-testid="te-prompt" data-item={question.id}>
        {question.prompt}
      </div>
      {question.sequence && (
        <div className="te-sequence" aria-label="Notes so far">
          {question.sequence.map((n, i) => (
            <span key={`${n}-${i}`} className={clsx('te-seq-dot', i < tapped.length && 'is-done')}>
              {i < tapped.length ? n : ''}
            </span>
          ))}
        </div>
      )}
      <div className={clsx('te-tray', `is-${question.tray}`)} role="group" aria-label="Answers">
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            data-value={o.value}
            className={clsx(
              'te-key',
              verdict === 'right' && tapped.includes(o.value) && !question.sequence && 'is-right',
              wrong && o.value === expected && 'is-answer',
              wrong && !question.sequence && tapped[0] === o.value && 'is-wrong',
            )}
            onClick={() => tap(o.value)}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

const label = (q: TheoryQuestion): string =>
  q.sequence ? q.prompt : `${q.prompt}: ${optionLabel(q)}`;

function optionLabel(q: TheoryQuestion): string {
  return trayOptions(q.tray).find((o) => o.value === q.answer)?.label ?? q.answer;
}
