// The pieces the two question drills (note circle, interval ear) share: the
// lesson link, the results card and the countdown. Kept beside the drills rather
// than generalised further: they differ in everything that is not these.

import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRightIcon, PlayIcon } from '../icons';
import { CoachAdvance } from './CoachAdvance';
import type { Task } from '../../types';
import './theoryEar.css';

/** What a finished run hands its host. */
export interface RecallRun {
  /** Where the percentage is filed (src/lib/drillKeys.ts). */
  key: string;
  /** Right first time, 0-100. */
  percent: number;
  right: number;
  asked: number;
  /** Median response over first-try answers, ms, or null when nothing was asked. */
  medianMs: number | null;
  /** First-try answers, for the schedule. */
  updates: Array<{ id: string; correct: boolean; slow: boolean }>;
}

export function LessonLink({ lesson }: { lesson?: Task['lesson'] }) {
  if (!lesson) return null;
  return (
    <a className="te-lesson" href={lesson.url} target="_blank" rel="noreferrer">
      Watch lesson: {lesson.title}
    </a>
  );
}

export interface ResultsProps {
  run: RecallRun;
  lesson?: Task['lesson'];
  /** Items missed, as the prompts the player saw. */
  missed: string[];
  autoAdvance: boolean;
  advanceLeft: number;
  nextLabel: string;
  onNext?: () => void;
  onClose?: () => void;
  onAgain?: () => void;
  onSkip?: () => void;
  onRestart: () => void;
}

export function RecallResults(p: ResultsProps) {
  const reduce = useReducedMotion();
  const seconds = p.run.medianMs === null ? null : (p.run.medianMs / 1000).toFixed(1);
  return (
    <motion.div
      className="om-results te-results"
      initial={reduce ? false : { opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <div className={`te-score${p.run.asked > 0 && p.run.percent === 100 ? ' is-perfect' : ''}`} data-testid="te-score">
        <span className="te-score-value">{p.run.percent}</span>
        <span className="te-score-unit">%</span>
      </div>
      <p className="te-tally">
        {p.run.right} of {p.run.asked} right first time
        {seconds !== null && <span className="te-median"> · {seconds}s each</span>}
      </p>
      {p.run.asked === 0 && <p className="om-context">Nothing answered</p>}
      {p.missed.length > 0 && (
        <ul className="te-missed" aria-label="Missed">
          {p.missed.map((m) => (
            <li key={m}>{m}</li>
          ))}
        </ul>
      )}
      <LessonLink lesson={p.lesson} />
      {p.autoAdvance ? (
        <CoachAdvance
          nextLabel={p.nextLabel}
          advanceLeft={p.advanceLeft}
          onAgain={p.onAgain}
          onSkip={p.onSkip}
        />
      ) : (
        <div className="om-actions">
          <button className="practice-btn ghost" onClick={() => p.onClose?.()}>
            {p.onNext ? 'End session' : 'Done'}
          </button>
          <button className="practice-btn primary" onClick={p.onNext ?? p.onRestart} autoFocus>
            {p.onNext ? 'Next drill' : 'Again'} <ArrowRightIcon size={18} />
          </button>
        </div>
      )}
    </motion.div>
  );
}

export function StartButton({ seconds, onStart }: { seconds: number; onStart: () => void }) {
  return (
    <button className="practice-btn primary" onClick={onStart}>
      <PlayIcon size={20} /> Start {seconds}s
    </button>
  );
}
