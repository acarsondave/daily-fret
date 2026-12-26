// Days practised in Arpely (arpely.com) by the same account, read beside this app's own days. They are never
// put into `dailyLogs`: Arpely reads those back as Daily Fret practice, so a copy there would come round again
// as new. Screens read the two together through `withArpely`, which writes nothing.

import type { DailyLog } from '../types';
import { isDay } from './practisedDays';
import { isTaskDone, type TaskSplits } from './taskSplit';

/** What one Arpely day holds: task id -> when it was marked (epoch ms). Empty for a day with only a note. */
export type ArpelyMarks = Record<string, number>;
export type ArpelyDays = Record<string, ArpelyMarks>;

/**
 * Ticks taken back here on `date`: task id -> the times of the marks that were cleared. Arpely may hold a
 * copy of one. Matched by exact time, so doing the task again shows whatever the other device's clock says.
 */
export interface ClearedTicks {
  date: string;
  ids: Record<string, number[]>;
}

export interface ArpelyAccount {
  days: ArpelyDays;
  /** When every day was last read, rather than the recent ones. */
  readAllAt: number;
  cleared?: ClearedTicks;
}

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

/** Arpely writes each play from Any drill as its own mark, `free-<drill>-<started>`; a drill counts once a day. */
const taskOf = (mark: string) => mark.replace(/^(free-[a-z]+)-\d+$/, '$1');

/** The marks in one of Arpely's day records, or null for one Arpely itself would refuse to read. */
export function marksIn(date: string, value: unknown): ArpelyMarks | null {
  let day: unknown;
  try {
    day = JSON.parse(String(value));
  } catch {
    return null;
  }
  if (!isDay(date) || !isObj(day) || day.date !== date || !isObj(day.marks)) return null;
  if (day.note !== undefined && typeof day.note !== 'string') return null;
  const marks: ArpelyMarks = {};
  for (const [id, mark] of Object.entries(day.marks)) {
    if (!isObj(mark) || typeof mark.at !== 'number' || !Number.isFinite(mark.at)) return null;
    const task = taskOf(id);
    marks[task] = Math.max(marks[task] ?? 0, mark.at);
  }
  return marks;
}

/**
 * The logs with what was done in Arpely counted in, up to `today`: a device with a wrong clock can file a day
 * that hasn't come. For reading only. Returns `logs` when there is nothing to add.
 */
export function withArpely(
  logs: Record<string, DailyLog>,
  days: ArpelyDays | undefined,
  today: string,
): Record<string, DailyLog> {
  let out = logs;
  for (const [date, marks] of Object.entries(days ?? {})) {
    if (date > today) continue;
    const own = logs[date];
    const done = new Set(own?.completedTaskIds ?? []);
    // Arpely splits a task with several strum patterns into `<id>:1`, `<id>:2`. Done here, they are one task.
    const add = Object.keys(marks).filter((id) => !done.has(id) && !done.has(id.replace(/:\d+$/, '')));
    if (!add.length) continue;
    if (out === logs) out = { ...logs };
    out[date] = { ...(own ?? { date, routineId: '' }), completedTaskIds: [...done, ...add] };
  }
  return out;
}

const doneBy = (ids: string[], taskId: string, splits: TaskSplits | undefined) =>
  isTaskDone({ date: '', routineId: '', completedTaskIds: ids }, taskId, splits);

/** Whether a task was done in Arpely today, unless that tick was cleared here. */
export function tickedInArpely(
  account: ArpelyAccount | undefined,
  today: string,
  taskId: string,
  splits: TaskSplits | undefined,
): boolean {
  const marks = account?.days[today];
  if (!marks) return false;
  const cleared = account.cleared?.date === today ? account.cleared.ids[taskId] ?? [] : [];
  return doneBy(Object.keys(marks).filter((id) => !cleared.includes(marks[id])), taskId, splits);
}

/** The times of the Arpely marks that tick a task, its own or the one it was split out of. */
export const markTimes = (marks: ArpelyMarks | undefined, taskId: string, splits: TaskSplits | undefined): number[] =>
  Object.entries(marks ?? {}).filter(([id]) => doneBy([id], taskId, splits)).map(([, at]) => at);
