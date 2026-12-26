// Everything that touches the Firebase SDK. This module is ONLY ever reached
// through a dynamic import (see ./auth), which is what keeps ~250kB of Auth and
// Firestore out of the entry chunk of an app that works fully signed out.
import type { User } from "firebase/auth";
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
} from "firebase/auth";
import { auth, db } from "./firebase";
import {
  doc, getDoc, setDoc, onSnapshot, collection, addDoc, getDocs, query, orderBy, limit,
} from "firebase/firestore";
import { useStore, type UserData } from "../store";
import { useAuthStore, rememberSession } from "./authStore";
import type { Routine } from "../types";
import { retryDelayMs } from "./syncRetry";
import { followArpelyDays } from "./arpelySync";
import { keepArpelyDaysSignedOut } from "../store/arpelyDays";

export const signIn = (email: string, password: string) =>
  signInWithEmailAndPassword(auth, email, password);

export const signUp = (email: string, password: string) =>
  createUserWithEmailAndPassword(auth, email, password);

export const signOutUser = () => signOut(auth);

export interface ArchivedRoutine {
  id: string;
  routineId: string;
  name: string;
  reason: "edited" | "deleted";
  archivedAt: number;
  snapshot: Routine;
}

/**
 * Read the routine backlog, newest first.
 *
 * Every edit and delete has been snapshotted here since the feature shipped and
 * nothing has ever read it back, which made it a write-only archive: all of the
 * storage cost and none of the point.
 */
export const listArchivedRoutines = async (limitTo = 40): Promise<ArchivedRoutine[]> => {
  const user = auth.currentUser;
  if (!user) return [];
  const snap = await getDocs(
    query(
      collection(db, "users", user.uid, "routineArchive"),
      orderBy("archivedAt", "desc"),
      limit(limitTo),
    ),
  );
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ArchivedRoutine, "id">) }));
};

// Shape one routine-backlog entry: the routine as it was before this change,
// plus why and when it was captured.
const snapshotDoc = (routineJson: string, reason: "edited" | "deleted") => {
  const routine = JSON.parse(routineJson) as Routine;
  return {
    routineId: routine.id,
    name: routine.name,
    reason,
    archivedAt: Date.now(),
    snapshot: routine,
  };
};

let firestoreUnsubscribe: (() => void) | null = null;
let storeUnsubscribe: (() => void) | null = null;
let detachFlush: (() => void) | null = null;
let arpelyUnsubscribe: (() => void) | null = null;

// How long the first cloud read may take. Firestore's own offline error arrives
// after about ten seconds; a person standing on a train platform should not wait
// for it. A read that is late is treated as a read that failed.
const CLOUD_READ_TIMEOUT_MS = 6000;

const withTimeout = <T,>(work: Promise<T>, ms: number): Promise<T> =>
  new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('cloud read timed out')), ms);
    work.then(
      (v) => { clearTimeout(timer); resolve(v); },
      (e) => { clearTimeout(timer); reject(e); },
    );
  });

// The reconcile below is the only thing that attaches the uploader and the live
// listener, so a reconcile that failed for want of a connection has to be run
// again when one comes back, or the session would go on saving locally only
// until the next reload. The same handler is simply invoked again, so the merge
// rules (last-write-wins, merge: true uploads) are exactly the ones a normal
// start uses.
let retryDetach: (() => void) | null = null;
let retryAttempt = 0;

// Bumped on every auth change. A reconcile that is still awaiting the cloud when
// the user signs out (or another one starts) must not attach listeners or an
// uploader afterwards: it checks this after each await and walks away.
let generation = 0;

export const startAuthListener = () => {
  const handleUser = async (user: User | null): Promise<void> => {
    retryDetach?.();
    const gen = ++generation;
    const stale = () => gen !== generation;
    useAuthStore.getState().setUser(user);
    if (!user) {
      retryAttempt = 0;
      useAuthStore.getState().setSyncFailed(false);
    }
    // Record whether this browser has a session, so the next visit can say from
    // its first frame that a cloud reconcile is coming (see ./authStore).
    rememberSession(!!user);

    // Clean up previous listeners
    if (firestoreUnsubscribe) {
      firestoreUnsubscribe();
      firestoreUnsubscribe = null;
    }
    if (storeUnsubscribe) {
      storeUnsubscribe();
      storeUnsubscribe = null;
    }
    if (detachFlush) {
      detachFlush();
      detachFlush = null;
    }
    arpelyUnsubscribe?.();
    arpelyUnsubscribe = null;

    try {
    if (user) {
      // Interactive sign-in does not start with `syncing` set; say so here so
      // the list waits for the cloud read instead of offering a writable copy.
      // An account that is only an unresolved placeholder is NOT known locally:
      // whatever was typed into it must never outrank the saved cloud copy.
      const knownLocally =
        !!useStore.getState().accounts[user.uid] && !useStore.getState().unresolvedAccounts[user.uid];
      useAuthStore.getState().setSyncing(true);
      useStore.getState().switchAccount(user.uid);

      const userRef = doc(db, "users", user.uid);

      // Initial reconcile. `syncFromRemote` is last-write-wins: it will KEEP the
      // locally-rehydrated copy when it is newer than the cloud read, so checks
      // made just before a refresh (before the debounced upload landed) survive.
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        throw new Error('offline: cloud reconcile deferred');
      }
      const docSnap = await withTimeout(getDoc(userRef), CLOUD_READ_TIMEOUT_MS);
      if (stale()) return;
      if (docSnap.exists()) {
        const cloudData = docSnap.data() as Partial<UserData>;
        // An unresolved placeholder is discarded inside, so it never wins
        // last-write-wins against the saved account; also marks it resolved.
        useStore.getState().applyCloudSnapshot(user.uid, cloudData);

        // If our local copy won the merge (it was newer), push it up so the
        // cloud catches up to what the user actually has.
        const reconciled = useStore.getState().accounts[user.uid];
        if (reconciled && reconciled.updatedAt > (cloudData.updatedAt ?? 0)) {
          // merge:true, and `reconciled` already carries the unioned recall, so
          // nothing another device wrote can be deleted by this upload.
          await setDoc(userRef, reconciled, { merge: true });
          if (stale()) return;
        }
      } else {
        // No cloud doc yet. Seed it from whichever local copy is freshest —
        // the just-created uid account or the guest's anonymous data.
        const uidData = useStore.getState().accounts[user.uid];
        const anonData = useStore.getState().accounts['anonymous'];
        const seed =
          anonData && (!knownLocally || (anonData.updatedAt ?? 0) > (uidData?.updatedAt ?? 0))
            ? anonData
            : uidData;
        if (seed) {
          useStore.getState().syncFromRemote(user.uid, JSON.parse(JSON.stringify(seed)));
          await setDoc(userRef, useStore.getState().accounts[user.uid]);
          if (stale()) return;
        }
        useStore.getState().markResolved(user.uid);
      }
      if (stale()) return;
      retryAttempt = 0;
      useAuthStore.getState().setSyncFailed(false);

      // Keep the local anonymous mirror aligned so logging out preserves data.
      useStore.getState().syncFromRemote('anonymous', useStore.getState().accounts[user.uid]);

      arpelyUnsubscribe = followArpelyDays(user.uid);

      let isSyncing = false;
      let uploadTimeout: ReturnType<typeof setTimeout> | null = null;

      // Backlog: the JSON of each routine we've already captured, so edits/deletes
      // archive the *prior* version once (not on every sync). The live doc always
      // holds the current version, so archive + live = full history.
      const archiveBaseline = new Map<string, string>();
      const seedArchiveBaseline = (routines: Routine[] | undefined) => {
        archiveBaseline.clear();
        for (const r of routines ?? []) archiveBaseline.set(r.id, JSON.stringify(r));
      };
      seedArchiveBaseline(useStore.getState().accounts[user.uid]?.routines);

      const archiveCol = collection(db, "users", user.uid, "routineArchive");
      const archiveRoutineChanges = (routines: Routine[]) => {
        const writes: Promise<unknown>[] = [];
        const present = new Set<string>();
        for (const r of routines) {
          present.add(r.id);
          const json = JSON.stringify(r);
          const prev = archiveBaseline.get(r.id);
          if (prev === undefined) {
            archiveBaseline.set(r.id, json); // new routine, nothing prior to keep
            continue;
          }
          if (prev !== json) {
            writes.push(addDoc(archiveCol, snapshotDoc(prev, "edited")));
            archiveBaseline.set(r.id, json);
          }
        }
        for (const id of [...archiveBaseline.keys()]) {
          if (!present.has(id)) {
            writes.push(addDoc(archiveCol, snapshotDoc(archiveBaseline.get(id)!, "deleted")));
            archiveBaseline.delete(id);
          }
        }
        if (writes.length) {
          Promise.all(writes).catch((err) => console.error("Routine archive error", err));
        }
      };

      const pushNow = () => {
        if (uploadTimeout) {
          clearTimeout(uploadTimeout);
          uploadTimeout = null;
        }
        const data = useStore.getState().accounts[user.uid];
        if (!data) return;
        archiveRoutineChanges(data.routines);
        setDoc(userRef, data, { merge: true }).catch((err) => {
          console.error("Firestore sync error", err);
        });
      };

      // Listen for remote changes (e.g. another device). LWW in the store keeps
      // this from clobbering newer local edits, and the pending-writes guard
      // ignores our own echoes.
      firestoreUnsubscribe = onSnapshot(userRef, (snapshot) => {
        if (snapshot.exists() && !snapshot.metadata.hasPendingWrites) {
          isSyncing = true;
          const remoteData = snapshot.data() as Partial<UserData>;
          useStore.getState().syncFromRemote(user.uid, remoteData);
          useStore.getState().syncFromRemote('anonymous', remoteData);
          // A remote change is the new baseline — don't re-archive another
          // device's edits as if they were local ones.
          seedArchiveBaseline(useStore.getState().accounts[user.uid]?.routines);
          setTimeout(() => { isSyncing = false; }, 50);
        }
      });

      // Sync local changes up to Firestore (debounced).
      storeUnsubscribe = useStore.subscribe((state, prevState) => {
        if (isSyncing) return;
        const currentData = state.accounts[user.uid];
        const prevData = prevState.accounts[user.uid];
        if (currentData && currentData !== prevData) {
          if (uploadTimeout) clearTimeout(uploadTimeout);
          uploadTimeout = setTimeout(pushNow, 1500);
        }
      });

      // Flush any pending upload when the tab is hidden or closing, so a refresh
      // or navigation doesn't drop the debounced write. (LWW also recovers it on
      // next load, but flushing keeps the cloud promptly up to date.)
      const onHide = () => {
        if (document.visibilityState === 'hidden') pushNow();
      };
      const onPageHide = () => pushNow();
      document.addEventListener('visibilitychange', onHide);
      window.addEventListener('pagehide', onPageHide);
      detachFlush = () => {
        document.removeEventListener('visibilitychange', onHide);
        window.removeEventListener('pagehide', onPageHide);
      };

    } else {
      const state = useStore.getState();
      const currentId = state.currentAccountId;
      if (currentId !== 'anonymous' && state.accounts[currentId] && !state.unresolvedAccounts[currentId]) {
        // The signed-out copy keeps whichever practice is newer. Only this account's brings its Arpely days along.
        const taken = (state.accounts.anonymous?.updatedAt ?? 0) <= (state.accounts[currentId].updatedAt ?? 0);
        state.syncFromRemote('anonymous', state.accounts[currentId]);
        if (taken) keepArpelyDaysSignedOut(currentId);
      }
      useStore.getState().switchAccount('anonymous');
    }
    } catch (err) {
      if (stale()) return;
      // The screen is already painted from the local copy, so a failure here
      // costs the reconcile, not the session. Say so rather than leaving the
      // header claiming a sync is still on its way.
      const offline = typeof navigator !== 'undefined' && navigator.onLine === false;
      (offline ? console.warn : console.error)('Auth/sync initialization failed; continuing locally', err);
      if (user) {
        useAuthStore.getState().setSyncFailed(true);
        let timer: ReturnType<typeof setTimeout> | undefined;
        const retry = () => {
          retryDetach?.();
          if (auth.currentUser?.uid === user.uid) void handleUser(user);
        };
        // Online but failed (timeout): nothing fires an event, so retry on a
        // 15/30/60 s backoff. Offline waits for the `online` event instead.
        if (navigator.onLine !== false) {
          timer = setTimeout(() => { retryAttempt += 1; retry(); }, retryDelayMs(retryAttempt));
        }
        const onVisible = () => {
          if (document.visibilityState === 'visible' && navigator.onLine !== false) retry();
        };
        window.addEventListener('online', retry);
        document.addEventListener('visibilitychange', onVisible);
        retryDetach = () => {
          if (timer) clearTimeout(timer);
          window.removeEventListener('online', retry);
          document.removeEventListener('visibilitychange', onVisible);
          retryDetach = null;
        };
      }
    } finally {
      if (!stale()) useAuthStore.getState().setSyncing(false);
    }
  };
  onAuthStateChanged(auth, handleUser);
};
