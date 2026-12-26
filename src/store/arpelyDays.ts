// The Arpely days this device has read, per account (lib/arpelyDays.ts). Kept apart from the main store, whose
// accounts are uploaded whole, so nothing here can reach the account document.

import { useMemo } from 'react';
import { create } from 'zustand';
import { getTodayString, useStore } from './index';
import { useToday } from '../hooks/useToday';
import { markTimes, withArpely, type ArpelyAccount, type ArpelyDays } from '../lib/arpelyDays';
import type { TaskSplits } from '../lib/taskSplit';
import type { DailyLog } from '../types';

const KEY = 'daily-fret-arpely-days';
type Accounts = Record<string, ArpelyAccount>;

function load(): Accounts {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Accounts;
    const whole = (a: ArpelyAccount) => a && a.days && Object.values(a.days).every((marks) => marks && typeof marks === 'object');
    return Object.fromEntries(Object.entries(saved).filter(([, a]) => whole(a)));
  } catch {
    // Blocked or damaged: the next cloud read fills it again.
    return {};
  }
}

export const useArpelyDays = create<Accounts>(() => load());

// Another tab wrote: take its copy, or this one's next write would undo it.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key === KEY) useArpelyDays.setState(load());
  });
}

const EMPTY: ArpelyAccount = { days: {}, readAllAt: 0 };
export const arpelyAccount = (accountId: string): ArpelyAccount => useArpelyDays.getState()[accountId] ?? EMPTY;

/** False once storage refused a write: what it holds is then older than this tab's copy. */
let kept = true;

function put(accountId: string, change: (held: ArpelyAccount) => ArpelyAccount): void {
  // Storage first: another tab may have written since this one last heard.
  const accounts = { ...useArpelyDays.getState(), ...(kept ? load() : {}) };
  useArpelyDays.setState({ ...accounts, [accountId]: change(accounts[accountId] ?? EMPTY) });
  try {
    localStorage.setItem(KEY, JSON.stringify(useArpelyDays.getState()));
    kept = true;
  } catch (err) {
    kept = false;
    // Only a copy: without it the next start waits for the cloud to show these days.
    console.warn('Arpely days could not be kept on this device', err);
  }
}

export function setArpelyDays(accountId: string, days: ArpelyDays, readAllAt = arpelyAccount(accountId).readAllAt): void {
  const held = arpelyAccount(accountId);
  if (readAllAt === held.readAllAt && JSON.stringify(days) === JSON.stringify(held.days)) return;
  put(accountId, (now) => ({ ...now, days, readAllAt }));
}

/** Signing out keeps the account's practice on this device, so the days that go with it replace the last account's. */
export function keepArpelyDaysSignedOut(accountId: string): void {
  const { [accountId]: held, anonymous } = useArpelyDays.getState();
  if (held || anonymous) put('anonymous', () => held ?? EMPTY);
}

/** Remember a tick cleared here, so Arpely's copy of it doesn't put it back. `ownAt`: when it was ticked here. */
export function clearArpelyTick(
  accountId: string,
  date: string,
  taskId: string,
  splits: TaskSplits | undefined,
  ownAt: number | undefined,
): void {
  if (!useArpelyDays.getState()[accountId]) return;
  put(accountId, (held) => {
    const ids = held.cleared?.date === date ? held.cleared.ids : {};
    const times = [...(ids[taskId] ?? []), ...markTimes(held.days[date], taskId, splits), ...(ownAt === undefined ? [] : [ownAt])];
    return { ...held, cleared: { date, ids: { ...ids, [taskId]: [...new Set(times)] } } };
  });
}

/** An account's logs with its Arpely days counted in. For reading only: never store the result. */
export const sharedLogsOf = (accountId: string): Record<string, DailyLog> =>
  withArpely(useStore.getState().accounts[accountId]?.dailyLogs ?? {}, arpelyAccount(accountId).days, getTodayString());

/** `logs` of the current account with its Arpely days counted in. For reading only: never store the result. */
export function useSharedLogs(logs: Record<string, DailyLog>): Record<string, DailyLog> {
  const accountId = useStore((s) => s.currentAccountId);
  const days = useArpelyDays((s) => s[accountId]?.days);
  const today = useToday();
  return useMemo(() => withArpely(logs, days, today), [logs, days, today]);
}
