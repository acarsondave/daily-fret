// The JustinGuitar lesson each question drill leans on, as the link its intro
// shows. Resolved through the curriculum so a slug the site retires fails loudly
// in the tests rather than leaving a dead link.

import { getLesson, lessonUrl } from '../data/curriculum';
import type { DrillKind, Task } from '../types';

const LESSON_SLUG: Partial<Record<DrillKind, string>> = {
  'note-circle': 'understanding-music-notes-b1-504',
  'interval-ear': 'the-perfect-5th-interval-et-101',
};

/** The default lesson for a kind of drill, or undefined where it has none. */
export function defaultLesson(kind: DrillKind): Task['lesson'] {
  const slug = LESSON_SLUG[kind];
  const lesson = slug ? getLesson(slug) : null;
  return lesson ? { title: lesson.title, url: lessonUrl(lesson) } : undefined;
}
