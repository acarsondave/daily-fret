// Spaced repetition for the drills that ask a question rather than time a motion.
//
// A strum is trained by doing it every day. A fact (what is a tone above E, what
// does a perfect fifth sound like) is trained by being asked again just before it
// would be forgotten, and not before. Each item a drill can ask has one small
// record here, SM-2 with the long tail cut off: an interval that grows by an
// ease factor, reset by a miss.
//
// Everything is pure: time and randomness come in as arguments, so the whole of
// it is testable without a clock.

export const MINUTE = 60_000;
export const HOUR = 60 * MINUTE;
export const DAY = 24 * HOUR;

/** One remembered item. */
export interface RecallItem {
  /** Consecutive correct answers. A miss sets it back to zero. */
  streak: number;
  /** Growth of the interval per correct answer. 1.3 to 2.8, as in SM-2. */
  ease: number;
  /** Milliseconds until the next ask, as of `last`. */
  interval: number;
  /** When the item is next due, epoch ms. */
  due: number;
  /** When it was last answered, epoch ms. Also the merge tiebreak. */
  last: number;
  /** Answers ever given, and how many were wrong. */
  seen: number;
  lapses: number;
}

export type RecallState = Record<string, RecallItem>;

export const EASE_START = 2.2;
export const EASE_MIN = 1.3;
export const EASE_MAX = 2.8;
/** The first correct answer waits a little under a day, so tomorrow's routine meets it. */
export const FIRST_INTERVAL = 20 * HOUR;
export const SECOND_INTERVAL = 3 * DAY;
/** A missed item is back in ten minutes, not tomorrow. */
export const LAPSE_INTERVAL = 10 * MINUTE;
export const MAX_INTERVAL = 180 * DAY;

export interface Answer {
  correct: boolean;
  /** True when the answer was right but slower than the item's own threshold. */
  slow?: boolean;
}

export const freshItem = (): RecallItem => ({
  streak: 0,
  ease: EASE_START,
  interval: 0,
  due: 0,
  last: 0,
  seen: 0,
  lapses: 0,
});

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

const finite = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n);

/**
 * An item read from somewhere that cannot be trusted (the cloud copy, an
 * imported file). Every field has to be a finite number, or the item is dropped
 * rather than letting a NaN into the schedule, where it would poison every
 * comparison and never come due. Out-of-range numbers are clamped.
 */
export function sanitizeItem(raw: unknown): RecallItem | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const { streak, ease, interval, due, last, seen, lapses } = r;
  if (![streak, ease, interval, due, last, seen, lapses].every(finite)) return null;
  const nums = { streak, ease, interval, due, last, seen, lapses } as Record<string, number>;
  return {
    streak: Math.max(0, Math.floor(nums.streak)),
    ease: clamp(nums.ease, EASE_MIN, EASE_MAX),
    interval: clamp(nums.interval, 0, MAX_INTERVAL),
    due: Math.max(0, nums.due),
    last: Math.max(0, nums.last),
    seen: Math.max(0, Math.floor(nums.seen)),
    lapses: Math.max(0, Math.floor(nums.lapses)),
  };
}

/** The record after one answer. Never mutates its input. */
export function applyAnswer(prev: RecallItem | undefined, answer: Answer, now: number): RecallItem {
  const item = sanitizeItem(prev) ?? freshItem();
  if (!answer.correct) {
    return {
      streak: 0,
      ease: clamp(item.ease - 0.2, EASE_MIN, EASE_MAX),
      interval: LAPSE_INTERVAL,
      due: now + LAPSE_INTERVAL,
      last: now,
      seen: item.seen + 1,
      lapses: item.lapses + 1,
    };
  }
  // A right answer before the item was due (the picker tops a batch up with
  // learned items) shows it is remembered now, not that the longer gap would
  // also have held. It earns no streak and no growth: the interval is never
  // pushed past what has actually elapsed, and the due date is not moved.
  if (item.seen > 0 && item.last > 0 && now < item.due) {
    const elapsed = Math.max(0, now - item.last);
    return {
      ...item,
      interval: Math.min(MAX_INTERVAL, Math.max(item.interval, elapsed)),
      last: now,
      seen: item.seen + 1,
    };
  }
  const streak = item.streak + 1;
  // A right answer that took too long is known but not yet automatic: it still
  // moves forward, more slowly, and the ease drops so it comes back sooner.
  const ease = clamp(item.ease + (answer.slow ? -0.1 : 0.05), EASE_MIN, EASE_MAX);
  let interval: number;
  if (streak === 1) interval = FIRST_INTERVAL;
  else if (streak === 2) interval = SECOND_INTERVAL;
  else interval = Math.round(item.interval * ease);
  if (answer.slow) interval = Math.max(FIRST_INTERVAL, Math.round(interval * 0.6));
  interval = Math.min(interval, MAX_INTERVAL);
  return {
    streak,
    ease,
    interval,
    due: now + interval,
    last: now,
    seen: item.seen + 1,
    lapses: item.lapses,
  };
}

/** Apply a whole run's answers in order. Returns the same object when there are none. */
export function applyAnswers(
  state: RecallState | undefined,
  answers: ReadonlyArray<{ id: string } & Answer>,
  now: number,
): RecallState {
  if (!answers.length) return state ?? {};
  const next: RecallState = { ...state };
  for (const a of answers) next[a.id] = applyAnswer(next[a.id], a, now);
  return next;
}

const ITEM_KEYS = ['streak', 'ease', 'interval', 'due', 'last', 'seen', 'lapses'] as const;

/** The state with any malformed item dropped; the same object when all are sound. */
export function cleanState(state: RecallState | undefined): RecallState {
  if (!state || typeof state !== 'object' || Array.isArray(state)) return {};
  let out: RecallState | null = null;
  for (const [id, raw] of Object.entries(state)) {
    const ok = sanitizeItem(raw);
    if (ok && ITEM_KEYS.every((k) => ok[k] === (raw as RecallItem)[k])) continue;
    out ??= { ...state };
    if (ok) out[id] = ok;
    else delete out[id];
  }
  return out ?? state;
}

/**
 * Two devices each answer their own questions, so neither copy is a superset.
 * Per item, the one answered last wins; nothing is ever dropped.
 */
export function mergeRecall(rawLocal: RecallState | undefined, remote: RecallState | undefined): RecallState {
  const local = cleanState(rawLocal);
  if (!remote || typeof remote !== 'object' || Array.isArray(remote)) return local;
  let merged: RecallState | null = null;
  for (const [id, raw] of Object.entries(remote)) {
    const item = sanitizeItem(raw);
    if (!item) continue;
    const mine = (merged ?? local)?.[id];
    if (!mine || item.last > mine.last) {
      merged ??= { ...local };
      merged[id] = item;
    }
  }
  // The same object when the remote added nothing, so callers can tell.
  return merged ?? local;
}

export const isDue = (item: RecallItem | undefined, now: number): boolean =>
  !!item && item.seen > 0 && item.due <= now;

export const isNew = (item: RecallItem | undefined): boolean => !item || item.seen === 0;

/** Lower is weaker. Lapses and a low ease both pull an item up the list. */
export const weakness = (item: RecallItem): number => item.ease - item.lapses * 0.15 + item.streak * 0.05;

function shuffled<T>(items: readonly T[], rng: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export interface PickOptions {
  now: number;
  rng?: () => number;
  /** How many to return at most. */
  limit: number;
  /** New items introduced per pick, so a fresh pool is not dumped all at once. */
  maxNew?: number;
  /** Ids to leave out, e.g. what this session already settled. */
  exclude?: ReadonlySet<string>;
}

/**
 * The next batch to ask: what is due first (most overdue first), then the
 * weakest of what is not due, then new items. If the pool has nothing left in a
 * stage, the next stage fills the room, so a small pool still fills a session.
 */
export function pickItems(pool: readonly string[], state: RecallState | undefined, opts: PickOptions): string[] {
  const { now, limit, rng = Math.random, maxNew = 4, exclude } = opts;
  const ids = pool.filter((id) => !exclude?.has(id));
  const due = ids
    .filter((id) => isDue(state?.[id], now))
    .sort((a, b) => (state![a].due - state![b].due));
  const learned = ids
    .filter((id) => !isNew(state?.[id]) && !isDue(state?.[id], now))
    .sort((a, b) => weakness(state![a]) - weakness(state![b]));
  const fresh = shuffled(ids.filter((id) => isNew(state?.[id])), rng);

  const out: string[] = [...due.slice(0, limit)];
  const room = () => limit - out.length;
  // Not-due items are reviewed weakest first, but only up to half the batch, so
  // a pool full of learned items never starves the new ones of a turn.
  out.push(...learned.slice(0, Math.min(room(), Math.max(1, Math.ceil(limit / 2)))));
  out.push(...fresh.slice(0, Math.min(maxNew, room())));
  // A small pool still fills the session: top up from whatever is left.
  if (room() > 0) out.push(...learned.filter((id) => !out.includes(id)).slice(0, room()));
  if (room() > 0) out.push(...fresh.filter((id) => !out.includes(id)).slice(0, room()));
  return out;
}

/** How many times a missed item may be put back in one session. */
export const MAX_REQUEUES = 2;
/** A missed item returns after this many other questions. */
export const REQUEUE_GAP = 3;

/**
 * One sitting. Holds the queue, puts a missed item back a few questions later,
 * and tops itself up from `pickItems` when it runs dry.
 */
export class RecallSession {
  private queue: string[] = [];
  private readonly requeues = new Map<string, number>();
  private readonly settled = new Set<string>();
  private readonly firstTry = new Map<string, boolean>();
  readonly log: Array<{ id: string; correct: boolean; slow: boolean; ms: number; first: boolean }> = [];

  private readonly pool: readonly string[];
  private readonly state: RecallState | undefined;
  private readonly now: number;
  private readonly rng: () => number;
  private readonly batch: number;

  constructor(
    pool: readonly string[],
    state: RecallState | undefined,
    now: number,
    rng: () => number = Math.random,
    batch = 10,
  ) {
    this.pool = pool;
    this.state = state;
    this.now = now;
    this.rng = rng;
    this.batch = batch;
    this.refill();
  }

  private refill() {
    // Anything answered right this sitting is out of the running until the pool
    // is exhausted, so a short pool cycles rather than asking one thing forever.
    let exclude: ReadonlySet<string> = this.settled;
    let picked = pickItems(this.pool, this.state, { now: this.now, rng: this.rng, limit: this.batch, exclude });
    if (!picked.length) {
      this.settled.clear();
      exclude = this.settled;
      picked = pickItems(this.pool, this.state, { now: this.now, rng: this.rng, limit: this.batch, exclude });
    }
    this.queue.push(...picked);
  }

  /** The item to ask now. Never empty while the pool is not. */
  current(): string | null {
    if (!this.queue.length) this.refill();
    return this.queue[0] ?? null;
  }

  /** Record an answer to `current()` and move on. */
  answer(correct: boolean, ms: number, slowMs: number): void {
    const id = this.current();
    if (id === null) return;
    this.queue.shift();
    const first = !this.firstTry.has(id);
    if (first) this.firstTry.set(id, correct);
    this.log.push({ id, correct, slow: correct && ms > slowMs, ms, first });
    if (correct) {
      this.settled.add(id);
      return;
    }
    const n = this.requeues.get(id) ?? 0;
    if (n < MAX_REQUEUES) {
      this.requeues.set(id, n + 1);
      this.queue.splice(Math.min(this.queue.length, REQUEUE_GAP), 0, id);
    }
  }

  /** Right first time, out of every distinct item asked. */
  get accuracy(): { right: number; asked: number; percent: number } {
    const asked = this.firstTry.size;
    const right = [...this.firstTry.values()].filter(Boolean).length;
    return { right, asked, percent: asked ? Math.round((right / asked) * 100) : 0 };
  }

  /** Median response in ms over first-try answers, or null. */
  get medianMs(): number | null {
    const times = this.log.filter((l) => l.first).map((l) => l.ms).sort((a, b) => a - b);
    if (!times.length) return null;
    const mid = times.length >> 1;
    return times.length % 2 ? times[mid] : Math.round((times[mid - 1] + times[mid]) / 2);
  }

  /** What to hand the store: first-try answers only, so a requeue cannot inflate the schedule. */
  get updates(): Array<{ id: string; correct: boolean; slow: boolean }> {
    return this.log.filter((l) => l.first).map(({ id, correct, slow }) => ({ id, correct, slow }));
  }
}
