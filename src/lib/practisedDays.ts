// What counts as a day practised, and the runs of them. A day with at least one task done counts; a heard
// run that never finished its task does not. Arpely counts the same way, so an account used in both apps
// shows one streak.

import type { DailyLog } from '../types';

const shift = (date: string, by: number): string => {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + by);
  return d.toISOString().slice(0, 10);
};

/** Whether a key names a day that exists: 2026-13-45 has the shape and is none. */
export function isDay(date: string): boolean {
  const d = new Date(`${date}T12:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === date;
}

export const practisedDays = (logs: Record<string, DailyLog>): Set<string> =>
  new Set(Object.keys(logs).filter((date) => logs[date]?.completedTaskIds?.length && isDay(date)));

/** Days in a row up to today. Today still being empty doesn't end a run that reached yesterday. */
export function daysRunning(practised: ReadonlySet<string>, today: string): number {
  let day = practised.has(today) ? today : shift(today, -1);
  let run = 0;
  for (; practised.has(day); day = shift(day, -1)) run += 1;
  return run;
}

/** The most days in a row there have been. */
export function longestRun(practised: ReadonlySet<string>): number {
  let best = 0;
  let run = 0;
  let previous = '';
  for (const day of [...practised].sort()) {
    run = previous && shift(previous, 1) === day ? run + 1 : 1;
    best = Math.max(best, run);
    previous = day;
  }
  return best;
}
