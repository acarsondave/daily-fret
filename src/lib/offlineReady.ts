import { useEffect, useState } from 'react';
import { requestDurableStorage } from './durability';

// Whether this device holds everything the app can show or play.
//
// The service worker precaches the shell and the whole coach voice pack, so the
// answer is: THIS build's worker is the active one (nothing installing, nothing
// waiting to replace it), and every clip the pack manifest names is in the
// precache. A deploy that adds clips shows "downloading" again until the new
// worker has finished installing; a finished download that is only waiting for
// the player to tap Update is "pending-update", not ready.

export type OfflineState = 'unsupported' | 'downloading' | 'ready' | 'pending-update' | 'failed';

export interface RegistrationFacts {
  active: boolean;
  installing: boolean;
  waiting: boolean;
}

/** After this long without finishing, the download is reported as failed. */
export const GIVE_UP_MS = 120_000;
/** With no worker registered at all, say so sooner. */
export const NO_WORKER_GIVE_UP_MS = 20_000;

/** Pure decision, so it can be tested without a browser. */
export function offlineStateFor(
  reg: RegistrationFacts | null,
  packCached: boolean,
  elapsedMs: number,
): OfflineState {
  if (reg?.active && !reg.installing && !reg.waiting && packCached) return 'ready';
  if (reg?.waiting && reg.active && !reg.installing) return 'pending-update';
  const limit = reg ? GIVE_UP_MS : NO_WORKER_GIVE_UP_MS;
  return elapsedMs >= limit ? 'failed' : 'downloading';
}

/** 1 s, 2 s, 4 s, 8 s, then every 10 s. */
export const pollDelayMs = (attempt: number): number => Math.min(10_000, 1000 * 2 ** attempt);

const base = (): string => import.meta.env.BASE_URL ?? '/';

// Only the precache counts: a clip left in some other cache is not what the
// worker will serve for this build.
async function inPrecache(url: string): Promise<boolean> {
  try {
    const names = (await caches.keys()).filter((n) => n.includes('precache'));
    for (const name of names) {
      const cache = await caches.open(name);
      if (await cache.match(url, { ignoreSearch: true })) return true;
    }
    return false;
  } catch {
    return false;
  }
}

/** Every clip the manifest names is present in the precache. */
export async function packIsCached(): Promise<boolean> {
  try {
    const res = await fetch(`${base()}coach/manifest.json`);
    if (!res.ok) return false;
    const raw = await res.json();
    const counts: Record<string, number> = raw?.counts ?? {};
    const names: string[] = raw?.names ?? [];
    const urls = names.map((slug) => `${base()}coach/name-${slug}.mp3`);
    for (const [event, n] of Object.entries(counts)) {
      for (let i = 1; i <= n; i++) urls.push(`${base()}coach/${event}-${String(i).padStart(2, '0')}.mp3`);
    }
    const found = await Promise.all(urls.map(inPrecache));
    return found.every(Boolean);
  } catch {
    return false;
  }
}

let persistAsked = false;

export function useOfflineReady(): OfflineState {
  const [state, setState] = useState<OfflineState>(
    typeof navigator !== 'undefined' && 'serviceWorker' in navigator ? 'downloading' : 'unsupported',
  );
  // Bumped by the `online` event to restart a download that was given up on.
  const [run, setRun] = useState(0);

  useEffect(() => {
    // Ask the browser to keep the saved app and history, once (Settings opening
    // is a real gesture, so Firefox's prompt is fine here).
    if (!persistAsked) {
      persistAsked = true;
      void requestDurableStorage();
    }
    const onOnline = () => setRun((n) => n + 1); // back online: look again, and retry a failed download
    window.addEventListener('online', onOnline);
    return () => window.removeEventListener('online', onOnline);
  }, []);

  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;
    let alive = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const startedAt = Date.now();
    let attempt = 0;

    const check = async () => {
      let facts: RegistrationFacts | null = null;
      try {
        const reg = await navigator.serviceWorker.getRegistration();
        if (reg) facts = { active: !!reg.active, installing: !!reg.installing, waiting: !!reg.waiting };
      } catch {
        facts = null;
      }
      const cached = facts?.active && !facts.installing && !facts.waiting ? await packIsCached() : false;
      if (!alive) return;
      const next = offlineStateFor(facts, cached, Date.now() - startedAt);
      setState(next);
      // Poll only while still waiting on the download; ready, failed and a
      // pending update are all terminal until something changes.
      if (next === 'downloading') timer = setTimeout(() => void check(), pollDelayMs(attempt++));
    };
    void check();

    return () => {
      alive = false;
      if (timer) clearTimeout(timer);
    };
  }, [run]);

  return state;
}
