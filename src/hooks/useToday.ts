import { useSyncExternalStore } from 'react';
import { getTodayString } from '../store';

// The calendar day, as something a screen can subscribe to. A phone keeps the installed app alive
// overnight, so a date read on render would still be yesterday's. It updates from a timer just
// past midnight and when the page comes back into view, because timers don't fire in a frozen tab.

let current = getTodayString();
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setTimeout> | null = null;

function check() {
  const next = getTodayString();
  if (next !== current) {
    current = next;
    listeners.forEach((l) => l());
  }
  arm();
}

function msToNextMidnight(): number {
  const now = new Date();
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 1);
  return Math.max(1000, next.getTime() - now.getTime());
}

function arm() {
  if (timer) clearTimeout(timer);
  timer = listeners.size ? setTimeout(check, msToNextMidnight()) : null;
}

const onWake = () => {
  if (document.visibilityState !== 'hidden') check();
};

function subscribe(listener: () => void): () => void {
  if (!listeners.size) {
    document.addEventListener('visibilitychange', onWake);
    window.addEventListener('focus', onWake);
    window.addEventListener('pageshow', onWake);
  }
  listeners.add(listener);
  // The day may have turned while nothing was listening.
  check();
  return () => {
    listeners.delete(listener);
    if (!listeners.size) {
      document.removeEventListener('visibilitychange', onWake);
      window.removeEventListener('focus', onWake);
      window.removeEventListener('pageshow', onWake);
      arm();
    }
  };
}

const snapshot = () => current;

/** Today's date (YYYY-MM-DD, local), re-rendering the caller when it changes. */
export function useToday(): string {
  return useSyncExternalStore(subscribe, snapshot, snapshot);
}
