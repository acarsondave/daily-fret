// Reads the days the signed-in account practised in Arpely. Arpely keeps one document per day in
// `users/{uid}/records`, id `days:<date>`, value the day as JSON. This only reads them.
//
// The recent days are listened to. Older ones hardly ever change, so they are read whole only when their
// number differs from what this device holds (counting them costs one read) or a week has passed.

import {
  collection, documentId, getCountFromServer, getDocsFromServer, onSnapshot, query, where,
  type QuerySnapshot,
} from 'firebase/firestore';
import { db } from './firebase';
import { marksIn, type ArpelyDays } from './arpelyDays';
import { retryDelayMs } from './syncRetry';
import { arpelyAccount, setArpelyDays } from '../store/arpelyDays';

const RECENT_DAYS = 14;
const READ_ALL_MS = 7 * 86_400_000;
const PREFIX = 'days:';
/** Sorts just after every id that starts with the prefix. */
const END = 'days;';

function recentFrom(): string {
  const d = new Date();
  d.setDate(d.getDate() - RECENT_DAYS);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Follows the account's Arpely days until the returned function is called. */
export function followArpelyDays(uid: string): () => void {
  const from = recentFrom();
  const records = collection(db, 'users', uid, 'records');
  const between = (start: string, end: string) =>
    query(records, where(documentId(), '>=', start), where(documentId(), '<', end));
  const older = between(PREFIX, PREFIX + from);
  let stopped = false;
  let checking = false;
  let retry: ReturnType<typeof setTimeout> | undefined;

  const held = (keep: (date: string) => boolean): ArpelyDays =>
    Object.fromEntries(Object.entries(arpelyAccount(uid).days).filter(([date]) => keep(date)));
  const read = (snap: QuerySnapshot): ArpelyDays => {
    const before = arpelyAccount(uid).days;
    return Object.fromEntries(snap.docs.map((d) => {
      const date = d.id.slice(PREFIX.length);
      // Arpely skips a damaged record and keeps the day it had, so this does too.
      return [date, marksIn(date, d.data().value) ?? before[date] ?? {}];
    }));
  };

  const checkOlder = async () => {
    const [count, now] = [(await getCountFromServer(older)).data().count, Date.now()];
    const { readAllAt } = arpelyAccount(uid);
    const same = count === Object.keys(held((date) => date < from)).length;
    if (stopped || (same && Math.abs(now - readAllAt) < READ_ALL_MS)) return;
    const days = count === 0 ? {} : read(await getDocsFromServer(older));
    if (!stopped) setArpelyDays(uid, { ...days, ...held((date) => date >= from) }, now);
  };

  const tryOlder = (attempt = 0) => {
    checkOlder().catch((err) => {
      console.warn('Older Arpely days could not be read', err);
      if (!stopped) retry = setTimeout(() => tryOlder(attempt + 1), retryDelayMs(attempt));
    });
  };

  const off = onSnapshot(
    between(PREFIX + from, END),
    { includeMetadataChanges: true },
    (snap) => {
      // Offline, an empty cache answers first. That isn't a history with nothing in it.
      if (stopped || snap.metadata.fromCache) return;
      setArpelyDays(uid, { ...held((date) => date < from), ...read(snap) });
      if (checking) return;
      checking = true;
      tryOlder();
    },
    (err) => console.warn('Arpely days could not be read', err),
  );
  return () => {
    stopped = true;
    clearTimeout(retry);
    off();
  };
}
