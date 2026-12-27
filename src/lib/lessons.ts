// The JustinGuitar lesson each question drill leans on, as the link its intro
// shows. These URLs were checked by hand in a logged-in session (the site
// refuses bots, so they cannot be verified in CI); keep them as plain data.

import type { DrillKind, Task } from '../types';

type Lesson = NonNullable<Task['lesson']>;

const PMT_NOTES: Lesson = {
  title: 'Notes, Sharps & Flats & Octaves',
  url: 'https://www.justinguitar.com/modules/notes-sharps-flats-octaves',
};
const EAR_GRADE_1: Lesson = {
  title: 'Ear Training Grade 1',
  url: 'https://www.justinguitar.com/modules/ear-training-grade-1',
};
const PERFECT_5TH: Lesson = {
  title: 'The Perfect 5th Interval',
  url: 'https://www.justinguitar.com/guitar-lessons/the-perfect-5th-interval-et-101',
};

const ET = 'https://www.justinguitar.com/guitar-lessons/';
/** The lesson behind one part of the ear path: an interval, a kind of part, or `real-test`. */
export function earLessonFor(part: string): Lesson {
  const lessons: Record<string, Lesson> = {
    note: { title: 'Learning To Sing', url: `${ET}learning-to-sing-for-ear-training-et-003` },
    tune: { title: 'Play What You Hear', url: `${ET}play-what-you-hear-exercise-et-002` },
    tell: { title: 'How To Test Your Ears', url: `${ET}how-to-test-your-ears-et-104` },
    P5: PERFECT_5TH,
    P4: { title: 'The Perfect 4th Interval', url: `${ET}the-perfect-4th-interval-et-102` },
    P8: { title: 'The Perfect Octave Interval', url: `${ET}the-perfect-octave-interval-et-103` },
    'real-test': { title: 'Grade 1 Ear Training Test', url: `${ET}grade-1-ear-training-test-et-105` },
  };
  return lessons[part] ?? EAR_GRADE_1;
}

/** The default lesson for a kind of drill, or undefined where it has none. */
export function defaultLesson(kind: DrillKind): Task['lesson'] {
  if (kind === 'note-circle') return PMT_NOTES;
  if (kind === 'interval-ear') return EAR_GRADE_1;
  return undefined;
}
