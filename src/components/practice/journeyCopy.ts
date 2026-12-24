// Every sentence the Journey can show, kept apart from the panel so tests/journey.test.mjs can
// check each one against the curriculum. "Held" and "Lapsed" mean the same here as on Numbers:
// three runs in a row at the bar and still fresh (lib/readiness.ts).

import type { SkillStanding } from '../../lib/progression';
import type { JourneyModule, ModuleContent } from './journeyCourse';

export const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

/**
 * The module's shape in one sentence, before any row is opened. It names whose count it is,
 * because the app's skills cover some modules thinly: module 9 has 11 lessons and one skill here.
 */
export function shapeOf(module: JourneyModule, content: ModuleContent): string {
  const lessons = plural(module.lessonCount, 'lesson');
  if (!content.mapped) return `This module: ${lessons}, none of them mapped to a drill here yet.`;
  const practice = content.practice.length;
  const once = content.taughtOnce.length;
  const of = `Of this module's ${lessons}, Daily Fret maps`;
  if (!practice) return `${of} ${once} taught but not drilled, and nothing to practise.`;
  if (!once) return `${of} ${practice} to practise.`;
  return `${of} ${practice} to practise and ${once} taught but not drilled.`;
}

/** The module's contents in the row, before anything is expanded. */
export function countLine(module: JourneyModule, content: ModuleContent): string {
  const lessons = plural(module.lessonCount, 'lesson');
  if (!content.mapped) return `${lessons} · no drills mapped yet`;
  if (content.measured === 0) {
    return content.practice.length
      ? `${lessons} · nothing here the app can score yet`
      : `${lessons} · nothing here to drill`;
  }
  return `${lessons} · ${content.atBar} of ${content.measured} held`;
}

const STATE_LABEL: Record<SkillStanding['state'], string> = {
  solid: 'Held',
  lapsed: 'Lapsed',
  working: 'Under way',
  ready: 'Ready',
  locked: 'Later',
};

/**
 * What the chip says.
 *
 * "Ready" on a skill the app has no analysis for is a promise it will never
 * keep: that skill cannot move off Ready however long the learner practises. The
 * taxonomy already knows the difference, so the chip reads it rather than
 * printing the progression state for every kind alike.
 */
export function stateLabel(standing: SkillStanding): string {
  if (standing.state === 'solid') return STATE_LABEL.solid;
  if (standing.skill.measure.kind === 'measurable') return 'Not measured yet';
  if (standing.skill.measure.kind === 'timed') return 'On the clock';
  return STATE_LABEL[standing.state];
}

/**
 * The one line under the name, or nothing. This panel has no "mark done" button and its chip
 * already says when a skill isn't measured, so those sentences from lib/progression.ts are left
 * out. A measured skill keeps its evidence.
 */
export function evidenceLine(standing: SkillStanding): string | null {
  const { skill, state, source, evidence, blockedBy } = standing;
  if (state === 'locked' && blockedBy.length) {
    return `After ${blockedBy.map((s) => s.title).join(' and ')}.`;
  }
  if (source === 'claimed') return evidence;
  return skill.measure.kind === 'measured' ? evidence : null;
}

/** What the chips in this module mean, said once rather than on every row. */
export function kindNote(content: ModuleContent): string | null {
  const kinds = new Set(content.practice.map((s) => s.skill.measure.kind));
  const parts: string[] = [];
  if (kinds.has('timed')) parts.push('On the clock: minutes are the measure, so there is no score.');
  if (kinds.has('measurable')) {
    parts.push('Not measured yet: real practice the app has no analysis for.');
  }
  return parts.length ? parts.join(' ') : null;
}

/**
 * Why nothing below is marked as behind you. The three cases need different sentences: a companion
 * series is inside the course but outside its numbered path, a lesson may belong to another
 * course, or its code may be unknown.
 */
export function outsideNote(where: 'companion' | 'other-course' | 'unknown'): string {
  if (where === 'companion') {
    return 'That is a companion series alongside the course rather than one of its numbered modules, so nothing below is marked as behind you.';
  }
  if (where === 'unknown') {
    return 'Daily Fret does not hold that lesson, so nothing below is marked as behind you. Open a module and say you are on it.';
  }
  return 'That lesson sits outside the beginner course, so nothing below is marked as behind you.';
}

/** How many lessons the course counts here but refuses to name. */
export function paidGap(module: JourneyModule): string | null {
  if (module.paidNotListed === 0) return null;
  const one = module.paidNotListed === 1;
  return `${plural(module.paidNotListed, 'more lesson')} in this module ${
    one ? 'is' : 'are'
  } paid, and the course does not name ${one ? 'it' : 'them'}.`;
}
