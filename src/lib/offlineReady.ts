import { useEffect, useState } from 'react';

// Whether this device holds everything the app can show or play.
//
// The service worker precaches the shell and the whole coach voice pack, so the
// answer is: a worker is active, nothing is installing, and every clip the pack
// manifest names is in a cache. A deploy that adds clips shows "downloading"
// again until the new worker has finished installing, because until then the
// old precache is what is on the device.

export type OfflineState = 'unsupported' | 'downloading' | 'ready';

const base = (): string => import.meta.env.BASE_URL ?? '/';

async function inCache(url: string): Promise<boolean> {
  try {
    return !!(await caches.match(url, { ignoreSearch: true }));
  } catch {
    return false;
  }
}

/** Every clip the manifest names is present in a cache. */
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
    const found = await Promise.all(urls.map(inCache));
    return found.every(Boolean);
  } catch {
    return false;
  }
}

export function useOfflineReady(): OfflineState {
  const [state, setState] = useState<OfflineState>(
    typeof navigator !== 'undefined' && 'serviceWorker' in navigator ? 'downloading' : 'unsupported',
  );

  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;
    let alive = true;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const check = async () => {
      const reg = await navigator.serviceWorker.getRegistration();
      const settled = !!reg?.active && !reg.installing;
      const ready = settled && (await packIsCached());
      if (!alive) return;
      setState(ready ? 'ready' : 'downloading');
      // While the worker is still installing, look again shortly; once it is
      // done there is nothing more to wait for.
      if (!ready) timer = setTimeout(() => void check(), 2000);
    };
    void check();

    return () => {
      alive = false;
      if (timer) clearTimeout(timer);
    };
  }, []);

  return state;
}
