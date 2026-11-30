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

/** The lesson for the interval a player missed. Only the 5th has its own lesson page; the rest go to the module. */
export function earLesson(interval?: string): Lesson {
  return interval === 'P5' ? PERFECT_5TH : EAR_GRADE_1;
}

/** The default lesson for a kind of drill, or undefined where it has none. */
export function defaultLesson(kind: DrillKind): Task['lesson'] {
  if (kind === 'note-circle') return PMT_NOTES;
  if (kind === 'interval-ear') return EAR_GRADE_1;
  return undefined;
}
