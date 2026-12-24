// Which sessions to film. Filming every one is heavy and rarely watched, so the player names a day of
// the week: every session that day is filmed and no other. It depends only on the calendar, so there
// is no stored cursor and deleting a clip changes nothing.

import type { RecordingCadence, RecordingSettings } from './types';

/** Days of the week as `Date.getDay()` numbers them, Sunday first. */
export const FILM_DAYS = [
  { day: 0, name: 'Sunday', short: 'Sun' },
  { day: 1, name: 'Monday', short: 'Mon' },
  { day: 2, name: 'Tuesday', short: 'Tue' },
  { day: 3, name: 'Wednesday', short: 'Wed' },
  { day: 4, name: 'Thursday', short: 'Thu' },
  { day: 5, name: 'Friday', short: 'Fri' },
  { day: 6, name: 'Saturday', short: 'Sat' },
] as const;

/** Sunday, until the player says otherwise. */
export const DEFAULT_FILM_DAY = 0;

/** A stored day that is not a day of the week is not trusted to be one. */
export const readFilmDay = (value: unknown): number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 6
    ? value
    : DEFAULT_FILM_DAY;

/**
 * Whether an automatic session recording should start now.
 *
 * Technique checks never come through here. They are asked for by hand, and a
 * cadence that refused one would be refusing the most deliberate thing the
 * player does with the camera.
 */
export function shouldFilmSession(
  cadence: RecordingCadence,
  filmDay: number,
  nowMs: number,
): boolean {
  if (cadence === 'manual') return false;
  if (cadence === 'every-session') return true;
  // Every session on the day, however many that turns out to be. A day with two
  // sessions in it is a day with two takes, and the second one is usually the
  // better one; the old rule filmed the warm-up and stopped.
  return new Date(nowMs).getDay() === readFilmDay(filmDay);
}

/** Today, as the local YYYY-MM-DD the notice and the skip are filed under. */
export function filmingDayKey(nowMs: number): string {
  const d = new Date(nowMs);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/**
 * Whether the player still owes an answer to the filming notice.
 *
 * True only on a day that would film, with the camera on, and only until it has
 * been answered once. A day that is not a filming day never asks, and neither
 * does a second session on a day already answered.
 */
export function filmNoticeDue(
  settings: Pick<RecordingSettings, 'enabled' | 'cadence' | 'filmDay' | 'filmNoticeOn'>,
  today: string,
): boolean {
  if (!settings.enabled) return false;
  if (!shouldFilmSession(settings.cadence, settings.filmDay, dayStart(today))) return false;
  return settings.filmNoticeOn !== today;
}

/** Midday on a YYYY-MM-DD, which is the safe hour to ask what day it is. */
function dayStart(today: string): number {
  const [y, m, d] = today.split('-').map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1, 12).getTime();
}

/**
 * When the next automatic recording becomes due, or null if one is due now.
 *
 * Read by settings so the pane can say where the player stands rather than
 * leaving them to work it out from a rule.
 */
export function nextFilmingDue(
  cadence: RecordingCadence,
  filmDay: number,
  nowMs: number,
): number | null {
  if (cadence !== 'weekly') return null;
  if (shouldFilmSession(cadence, filmDay, nowMs)) return null;

  // Midnight at the start of the next such day, local time. Built by stepping a
  // local Date rather than by adding milliseconds, so a week containing a
  // daylight-saving change still lands on the right morning.
  const due = new Date(nowMs);
  due.setHours(0, 0, 0, 0);
  do {
    due.setDate(due.getDate() + 1);
  } while (due.getDay() !== readFilmDay(filmDay));
  return due.getTime();
}
