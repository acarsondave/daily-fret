// Detection diagnostics recorder. Every mic capture automatically records a
// session: per-frame gate outcomes from the detector, onsets, emitted chords,
// and drill-level marks. Sessions persist to localStorage and can be exported
// as one JSON file from Account Settings (or window.dailyFretDiag.download()).
//
// Purpose: when detection misbehaves ("it wasn't counting today"), the export
// shows exactly which gate ate each frame instead of guessing from symptoms.

// Frame outcome codes. Kept numeric so a long session stays compact.
export const DIAG_CODE = {
  SILENT: 0, // below the active RMS gate (stored as aggregated spans)
  WINDOW_FILLING: 1, // chromagram window not filled yet (right after onset reset)
  LOW_SALIENCE: 2, // chroma too flat to be a chord (noise/percussive)
  NO_MATCH: 3, // no template cleared the score threshold
  AMBIGUOUS: 4, // restricted mode: margin to runner-up too small (in-flight)
  VOTE_PENDING: 5, // stability vote not yet won
  HOLD: 6, // stable chord equals the last emitted one (no change)
  BLOCKED_UNARMED: 7, // chord CHANGE ready but the arming gate blocked it
  EMIT: 8, // chord change emitted (this is what drills count)
  // The strum-timing path (src/audio/timing.ts). It shares this table rather
  // than starting one of its own so an export has a single legend to read, and
  // it records events instead of per-frame outcomes because it has no per-frame
  // gates: it is two attack detectors on two bands, and what matters is what
  // each one heard and when.
  CLICK_HEARD: 9, // a metronome click arrived in the high band
  STRUM_TIMED: 10, // a strum arrived, and was matched to a beat
  STRUM_NO_GRID: 11, // a strum arrived before any beat grid existed
  GRID_LOST: 12, // the clicks stopped describing the metronome's tempo
} as const;

export type DiagCode = (typeof DIAG_CODE)[keyof typeof DIAG_CODE];

const CODE_LEGEND: Record<DiagCode, string> = {
  [DIAG_CODE.SILENT]: 'silent (below RMS gate)',
  [DIAG_CODE.WINDOW_FILLING]: 'window filling after onset reset',
  [DIAG_CODE.LOW_SALIENCE]: 'rejected: low tonal salience',
  [DIAG_CODE.NO_MATCH]: 'rejected: no template match',
  [DIAG_CODE.AMBIGUOUS]: 'rejected: ambiguous (restricted margin)',
  [DIAG_CODE.VOTE_PENDING]: 'stability vote pending',
  [DIAG_CODE.HOLD]: 'stable, same chord as last emit',
  [DIAG_CODE.BLOCKED_UNARMED]: 'change BLOCKED by arming gate',
  [DIAG_CODE.EMIT]: 'chord change emitted',
  [DIAG_CODE.CLICK_HEARD]: 'metronome click heard in the room',
  [DIAG_CODE.STRUM_TIMED]: 'strum timed against a beat',
  [DIAG_CODE.STRUM_NO_GRID]: 'strum heard with no beat grid yet',
  [DIAG_CODE.GRID_LOST]: 'beat grid lost (click no longer audible)',
};

// One frame = [tMs, code, rms, noiseFloor, salience, margin, chordIdx].
// chordIdx indexes the session's chord name table; -1 = none.
type FrameTuple = [number, number, number, number, number, number, number];

// One engine verdict = [tMs, target, verdict, reason, confidence, latencyMs, source, suspects, missing, escape, dropped].
//   verdict  accept | partial | reject | unclear (what the verifier said, before the adapter's own rules)
//   source   strike | sustain
//   suspects ["<guitar string 1=high E..6=low E or ?>:<kind>"], e.g. "5:extra", "3:wrong-note"
//   missing  MIDI notes of strings the verifier found missing
//   escape   0, or why the adapter turned a held-back strum into an accept: 'stuck' (stuck-learner rule) | 'ringover'
//   dropped  0 when the adapter acted on it, else why it did not: 'other-target' | 'pre-retarget' | 'phantom'
export type VerdictTuple = [number, string, string, string, number, number, string, string[], number[], number | string, number | string];
export interface VerdictInput {
  target: string;
  verdict: string;
  reason: string;
  confidence: number;
  latencySec: number;
  source: string;
  suspects?: Array<{ string: number; kind: string }>;
  missing?: number[];
  escape?: 'stuck' | 'ringover';
  dropped?: 'other-target' | 'pre-retarget' | 'phantom';
}

export interface DiagSession {
  id: string;
  startedAt: string;
  endedAt?: string;
  label: string;
  sampleRate: number;
  restrictTo: string[] | null;
  constants: Record<string, number>;
  chordTable: string[];
  frameFields: string[];
  frames: FrameTuple[];
  // [tMs, "silence span"] durations of aggregated below-gate stretches
  silences: Array<[number, number]>;
  onsets: Array<{ t: number; rms: number; armed: boolean }>;
  // [tMs, code, offsetMs]. Only the timing drill writes these; offsetMs is the
  // signed distance to the nearest beat, and 0 where the code has no offset.
  timings: Array<[number, number, number]>;
  emits: Array<{ t: number; chord: string; confidence: number }>;
  marks: Array<{ t: number; label: string }>;
  truncated: boolean;
  // Added with the verdict records; absent on sessions stored before. Readers must treat them as optional.
  /** App build that recorded the session (version+git sha+build time, see vite.config.ts). */
  build?: string;
  verdictFields?: string[];
  verdicts?: VerdictTuple[];
  verdictsTruncated?: boolean;
}

// Sessions live in IndexedDB, not localStorage. localStorage is synchronous,
// capped near 5MB per origin in Safari, and serialised across every tab on the
// origin, so parking megabytes of frame telemetry there stalled the main thread
// on every drill end and on every page load. IndexedDB is async and has room.
const DB_NAME = 'daily-fret-diag';
const DB_VERSION = 1;
const STORE = 'sessions';
// The old localStorage home. Cleared on load: it is stale telemetry, and
// reclaiming those megabytes is the point of the move.
const LEGACY_STORAGE_KEY = 'df-diag-v1';

const MAX_STORED_SESSIONS = 4;
// ~7.5 minutes of audio at ~43 frames/sec. The mic is now only open during the
// drills that listen, so this covers a whole coached session's listening time
// rather than just its tail — at 12k the buffer wrapped mid-session and every
// early drill was gone by export, which is exactly what you want to read.
// Beyond this it wraps and keeps the most recent; marks/emits/onsets are small
// and always kept in full.
const MAX_FRAMES = 20_000;

// Verdicts are far sparser than frames (one per strum, ~2 per drill rep), so this is hours of practice, but it bounds storage anyway.
// Wraps and keeps the most recent, like frames.
const MAX_VERDICTS = 4_000;

const VERDICT_FIELDS = ['tMs', 'target', 'verdict', 'reason', 'confidence', 'latencyMs', 'source', 'suspects', 'missing', 'escape', 'dropped'];

// Injected by vite (vite.config.ts); undefined under Node (the tests) and any non-vite tooling.
declare const __APP_BUILD__: string | undefined;
const APP_BUILD: string = typeof __APP_BUILD__ === 'string' ? __APP_BUILD__ : 'dev';

const FRAME_FIELDS = ['tMs', 'code', 'rms', 'noiseFloor', 'salience', 'margin', 'chordIdx'];

function round4(v: number): number {
  return Math.round(v * 10_000) / 10_000;
}

class DiagRecorder {
  private session: DiagSession | null = null;
  private startPerf = 0;
  private chordIdx = new Map<string, number>();
  // Circular frame buffer, unrolled into session.frames on end.
  private ring: FrameTuple[] = [];
  private ringHead = 0;
  private wrapped = false;
  private verdictRing: VerdictTuple[] = [];
  private verdictHead = 0;
  private verdictsWrapped = false;
  private silenceStart = -1;
  private silenceLastT = 0;

  get active(): boolean {
    return this.session !== null;
  }

  private now(): number {
    return Math.round(performance.now() - this.startPerf);
  }

  private chordToIdx(chord: string | null): number {
    if (!this.session || chord === null) return -1;
    const existing = this.chordIdx.get(chord);
    if (existing !== undefined) return existing;
    const idx = this.session.chordTable.length;
    this.session.chordTable.push(chord);
    this.chordIdx.set(chord, idx);
    return idx;
  }

  start(meta: { label: string; sampleRate: number; restrictTo: string[] | null; constants: Record<string, number> }): void {
    if (this.session) this.end();
    this.startPerf = performance.now();
    this.chordIdx = new Map();
    this.ring = [];
    this.ringHead = 0;
    this.wrapped = false;
    this.verdictRing = [];
    this.verdictHead = 0;
    this.verdictsWrapped = false;
    this.silenceStart = -1;
    this.session = {
      id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
      startedAt: new Date().toISOString(),
      label: meta.label,
      sampleRate: meta.sampleRate,
      restrictTo: meta.restrictTo,
      constants: meta.constants,
      chordTable: [],
      frameFields: FRAME_FIELDS,
      frames: [],
      silences: [],
      onsets: [],
      timings: [],
      emits: [],
      marks: [],
      truncated: false,
      build: APP_BUILD,
      verdictFields: VERDICT_FIELDS,
      verdicts: [],
      verdictsTruncated: false,
    };
  }

  end(): void {
    const s = this.session;
    if (!s) return;
    this.closeSilence();
    s.frames = this.wrapped
      ? [...this.ring.slice(this.ringHead), ...this.ring.slice(0, this.ringHead)]
      : this.ring;
    s.truncated = this.wrapped;
    s.verdicts = this.orderedVerdicts();
    s.verdictsTruncated = this.verdictsWrapped;
    s.endedAt = new Date().toISOString();
    this.session = null;
    this.ring = [];
    this.verdictRing = [];
    // The write itself is async now, but the structured clone still runs here,
    // so hand it to an idle moment rather than the drill's hand-off.
    const persist = () => void persistSession(s);
    if (typeof requestIdleCallback === 'function') {
      requestIdleCallback(persist, { timeout: 2000 });
    } else {
      setTimeout(persist, 0);
    }
  }

  private orderedVerdicts(): VerdictTuple[] {
    return this.verdictsWrapped
      ? [...this.verdictRing.slice(this.verdictHead), ...this.verdictRing.slice(0, this.verdictHead)]
      : this.verdictRing;
  }

  /** The running session as it would be saved now (verdicts only; frames stay in the ring). For tests and the console. */
  peek(): DiagSession | null {
    return this.session ? { ...this.session, verdicts: this.orderedVerdicts(), verdictsTruncated: this.verdictsWrapped } : null;
  }

  mark(label: string): void {
    this.session?.marks.push({ t: this.now(), label });
  }

  onset(rms: number, armed: boolean): void {
    this.session?.onsets.push({ t: this.now(), rms: round4(rms), armed });
  }

  /**
   * One event from the strum-timing path.
   *
   * Kept as its own list rather than folded into `frames`, because a frame tuple
   * is a statement about chroma and salience and this path produces neither.
   * Writing zeros into those columns would make an export read as though the
   * chord detector had run and found nothing, which is a different and much
   * more alarming thing than what actually happened.
   */
  timing(code: DiagCode, offsetMs: number): void {
    this.session?.timings.push([this.now(), code, Math.round(offsetMs * 10) / 10]);
  }

  emit(chord: string, confidence: number): void {
    this.session?.emits.push({ t: this.now(), chord, confidence: round4(confidence) });
  }

  /** One engine verdict (see VerdictTuple), including ones the adapter dropped (dropped says why). */
  verdict(v: VerdictInput): void {
    if (!this.session) return;
    const tuple: VerdictTuple = [
      this.now(),
      v.target,
      v.verdict,
      v.reason,
      Math.round(v.confidence * 100) / 100,
      Math.round(v.latencySec * 1000),
      v.source,
      (v.suspects ?? []).map((x) => `${x.string >= 0 ? 6 - x.string : '?'}:${x.kind}`),
      v.missing ?? [],
      v.escape ?? 0,
      v.dropped ?? 0,
    ];
    if (this.verdictRing.length < MAX_VERDICTS) {
      this.verdictRing.push(tuple);
    } else {
      this.verdictRing[this.verdictHead] = tuple;
      this.verdictHead = (this.verdictHead + 1) % MAX_VERDICTS;
      this.verdictsWrapped = true;
    }
  }

  // Consecutive silent frames collapse into one span so quiet stretches (rests,
  // announcements) cost two numbers instead of thousands of tuples.
  silentFrame(): void {
    if (!this.session) return;
    const t = this.now();
    if (this.silenceStart < 0) this.silenceStart = t;
    this.silenceLastT = t;
  }

  private closeSilence(): void {
    if (!this.session || this.silenceStart < 0) return;
    this.session.silences.push([this.silenceStart, this.silenceLastT - this.silenceStart]);
    this.silenceStart = -1;
  }

  frame(code: DiagCode, rms: number, noiseFloor: number, salience: number, margin: number, chord: string | null): void {
    if (!this.session) return;
    this.closeSilence();
    const tuple: FrameTuple = [
      this.now(),
      code,
      round4(rms),
      round4(noiseFloor),
      round4(salience),
      round4(margin),
      this.chordToIdx(chord),
    ];
    if (this.ring.length < MAX_FRAMES) {
      this.ring.push(tuple);
    } else {
      this.ring[this.ringHead] = tuple;
      this.ringHead = (this.ringHead + 1) % MAX_FRAMES;
      this.wrapped = true;
    }
  }
}

export const diag = new DiagRecorder();

// Reclaim the old localStorage payload as soon as this module loads. Existing
// installs are carrying multiple megabytes there, and every synchronous touch
// of it blocks the main thread of every tab on the origin.
try {
  localStorage.removeItem(LEGACY_STORAGE_KEY);
} catch {
  // Storage disabled (private mode); nothing to reclaim.
}

let dbPromise: Promise<IDBDatabase | null> | null = null;

// Resolves to null rather than rejecting whenever IndexedDB is unavailable or
// blocked. Diagnostics are an aid: they must never break a practice session.
function openDb(): Promise<IDBDatabase | null> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve) => {
    let req: IDBOpenDBRequest;
    try {
      req = indexedDB.open(DB_NAME, DB_VERSION);
    } catch {
      resolve(null);
      return;
    }
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE, { keyPath: 'id' }).createIndex('startedAt', 'startedAt');
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => resolve(null);
    req.onblocked = () => resolve(null);
  });
  return dbPromise;
}

function request<T>(make: (store: IDBObjectStore) => IDBRequest<T>, mode: IDBTransactionMode, fallback: T): Promise<T> {
  return openDb().then(
    (db) =>
      new Promise<T>((resolve) => {
        if (!db) return resolve(fallback);
        let req: IDBRequest<T>;
        try {
          req = make(db.transaction(STORE, mode).objectStore(STORE));
        } catch {
          return resolve(fallback);
        }
        req.onsuccess = () => resolve(req.result ?? fallback);
        req.onerror = () => resolve(fallback);
      }),
  );
}

// Oldest first, matching the order the old array-in-localStorage kept.
function loadStored(): Promise<DiagSession[]> {
  return request<DiagSession[]>((store) => store.index('startedAt').getAll(), 'readonly', []);
}

async function persistSession(session: DiagSession): Promise<void> {
  // Sessions with no audio activity at all (mic opened then closed) are noise.
  if (
    session.frames.length === 0 &&
    session.emits.length === 0 &&
    session.silences.length === 0 &&
    session.timings.length === 0
  ) {
    return;
  }
  await request((store) => store.put(session) as IDBRequest<unknown>, 'readwrite', null);
  // Keep only the newest few. No quota-shedding retry loop: this store is not
  // fighting for a 5MB budget shared with the app's own persisted state.
  const stored = await loadStored();
  const stale = stored.slice(0, Math.max(0, stored.length - MAX_STORED_SESSIONS));
  for (const s of stale) {
    await request((store) => store.delete(s.id) as IDBRequest<unknown>, 'readwrite', null);
  }
}

export async function storedSessionSummaries(): Promise<Array<{ startedAt: string; label: string; frames: number; emits: number }>> {
  const sessions = await loadStored();
  return sessions.map((s) => ({
    startedAt: s.startedAt,
    label: s.label,
    frames: s.frames.length,
    emits: s.emits.length,
  }));
}

export async function clearDiagnostics(): Promise<void> {
  await request((store) => store.clear() as IDBRequest<unknown>, 'readwrite', null);
}

export async function downloadDiagnostics(): Promise<boolean> {
  const sessions = await loadStored();
  if (sessions.length === 0) return false;
  const payload = {
    exportedAt: new Date().toISOString(),
    codeLegend: CODE_LEGEND,
    frameFields: FRAME_FIELDS,
    verdictFields: VERDICT_FIELDS,
    verdictLegend: 'session.verdicts rows are [tMs, target, verdict, reason, confidence, latencyMs, source, suspects, missing, escape, dropped] on the same clock as frames. verdict = accept|partial|reject|unclear as the ear-engine verifier said it; suspects = \"<string 1=high E..6=low E>:<extra|wrong-note|...>\"; missing = MIDI notes of missing strings; escape = 0 or \"stuck\" (stuck-learner rule accepted a held-back strum) or \"ringover\"; dropped = 0 if the adapter acted on it, else \"other-target\" | \"pre-retarget\" (stale after a retarget) | \"phantom\" (strike accept with no strum). session.build = app build; marks note capo/offset and shape changes. Sessions recorded before this have no verdicts.',
    note: 'frames are [tMs, code, rms, noiseFloor, salience, margin, chordIdx]; chordIdx indexes chordTable; silences are [startMs, durationMs] spans below the RMS gate; timings are [tMs, code, offsetMs] from the strum-timing drill',
    sessions,
  };
  const blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-');
  a.href = url;
  a.download = `daily-fret-diagnostics-${stamp}.json`;
  a.click();
  // Safari can cancel a download whose object URL is revoked in the same tick,
  // and this blob is megabytes. Let the download claim it first.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);

  // An export is a clean cut: the saved file already holds these sessions, so
  // keeping them only bloats every later export. Delete exactly what we
  // exported, by id, so a drill that finished mid-export is not lost.
  for (const s of sessions) {
    await request((store) => store.delete(s.id) as IDBRequest<unknown>, 'readwrite', null);
  }
  return true;
}

// Console escape hatch so the data is reachable even if the UI path is broken.
declare global {
  interface Window {
    dailyFretDiag?: {
      download: () => Promise<boolean>;
      summaries: () => ReturnType<typeof storedSessionSummaries>;
      clear: () => Promise<void>;
    };
  }
}
// Guarded so the detection path can be imported outside a document — the audio
// tests drive the real detector under Node, and a console hook is the one part
// of this module that genuinely needs a window.
if (typeof window !== 'undefined') {
  window.dailyFretDiag = {
    download: downloadDiagnostics,
    summaries: storedSessionSummaries,
    clear: clearDiagnostics,
  };
}
