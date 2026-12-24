// Asks the browser to keep this origin's data. By default it may be thrown away: WebKit deletes
// script-written storage after seven days of browser use without a tap on the site, and Chromium
// evicts old origins when the disk is full. A persisted origin is exempt.
// Chromium and WebKit answer without a prompt. Firefox shows one, so call this only from a user
// gesture. A refusal is reported, because "your practice is saved" has to be true.

export type Durability =
  /** Not asked yet. */
  | 'unknown'
  /** The browser has agreed to keep this until the user deletes it. */
  | 'persistent'
  /** The browser reserves the right to clear it. */
  | 'best-effort'
  /** No Storage API, so there is nothing to ask and nothing to promise. */
  | 'unsupported';

let state: Durability = 'unknown';
let asking: Promise<Durability> | null = null;
const listeners = new Set<(state: Durability) => void>();

export function storageDurability(): Durability {
  return state;
}

export function onDurabilityChange(fn: (state: Durability) => void): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

function settle(next: Durability): Durability {
  if (next === state) return state;
  state = next;
  for (const fn of listeners) fn(state);
  return state;
}

function supported(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    typeof navigator.storage?.persist === 'function' &&
    typeof navigator.storage?.persisted === 'function'
  );
}

/**
 * Read the current answer without asking for anything.
 *
 * Safe at startup: `persisted()` is a query, it never prompts, and it never
 * changes the browser's mind.
 */
export async function readDurability(): Promise<Durability> {
  if (!supported()) return settle('unsupported');
  try {
    return settle((await navigator.storage.persisted()) ? 'persistent' : 'best-effort');
  } catch {
    // A browser that will not answer is one that cannot promise anything.
    return settle('unsupported');
  }
}

/**
 * Asks the browser to keep this origin's data. Call it from a user gesture: Firefox shows a
 * prompt, and the others weigh engagement. It is cheap to repeat, and a browser that refused once
 * may agree on a later visit.
 */
export function requestDurableStorage(): Promise<Durability> {
  if (state === 'persistent' || state === 'unsupported') return Promise.resolve(state);
  // One request in flight at a time. Several drills finishing at once must not
  // turn into several persist() calls.
  asking ??= (async () => {
    if (!supported()) return settle('unsupported');
    try {
      if (await navigator.storage.persisted()) return settle('persistent');
      return settle((await navigator.storage.persist()) ? 'persistent' : 'best-effort');
    } catch {
      return settle('unsupported');
    } finally {
      asking = null;
    }
  })();
  return asking;
}
