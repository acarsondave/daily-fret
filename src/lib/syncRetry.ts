// Timed retry for a cloud reconcile that failed while the browser says it is
// online (a timeout on a bad connection fires no `online` event, so without
// this nothing would try again until the tab was re-shown).
export const RETRY_DELAYS_MS = [15_000, 30_000, 60_000];

/** Delay before retry number `attempt` (0-based): 15 s, 30 s, then 60 s forever. */
export const retryDelayMs = (attempt: number): number =>
  RETRY_DELAYS_MS[Math.min(Math.max(0, attempt), RETRY_DELAYS_MS.length - 1)];
