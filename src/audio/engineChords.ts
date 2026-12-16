// Closed-set chord detection driven by the ear-engine ChordVerifier (vendored, src/vendor/ear-engine/chords).
//
// A drop-in for ChordDetector (same constructor options, same processFrame/setOffset/setRestrict, same
// ChordEvent / LevelEvent shapes) so the drills, the placement counter and passive refinement do not change shape.
// What it adds is a TARGET: the verifier answers "is the player producing THIS chord", so a drill tells it which
// chord it is waiting for (setTarget) and the pool (restrictTo) supplies the rivals.
//
// With a target set, the verifier decides:
//   accept  -> onChord({chord: target}); level frames carry chord = target until the next strike. A STRIKE accept only
//              counts once the built-in detector has flagged a strum at that moment (see "phantom strikes" below)
//   reject  -> level frames carry ENGINE_OTHER ('some other chord': never the target, never a real name)
//   partial -> not accepted yet (chord null). Only exists with per-string voicings (the StringVeto: reason 'wrong-string'), i.e.
//              when the drill passes `shapes`; then it also raises onHint (which string looks wrong), once per strum
//   unclear -> not heard yet (chord null). NEVER becomes ENGINE_OTHER, so it can never count against the player
// With no target (a drill that takes whichever chord opens), the original detector's chord events pass through.
//
// The original ChordDetector keeps running underneath: it owns the level meter, the noise floor, the chroma that passive
// calibration feeds on, and the STRUM flag (with its attack rise and level) that the placement counter's double-count
// protections were tuned on. The verifier's own strike detector fires on swells inside a ringing chord (a lift that
// leaves open strings sounding made Chord Perfect read 14 for 12 in the browser suite), so only the chord decision
// comes from the engine; a placement still needs a strum the built-in detector agrees is one.
//
// Phantom strikes: the verifier's strike detector also fires on swells inside a ringing chord (a lift that leaves open strings
// sounding). Those must not become chord changes in One-Minute Changes (a restrum-with-lift read as the other chord), so a
// strike accept is parked until a built-in strum lands within STRIKE_SLACK_SEC of its onset and dropped PARK_SEC after the
// onset if none does. A 'sustain' accept (a chord ringing with no strike seen) is not gated.
//
// Shapes (quality drills): Chord Perfect and Chord Rotation pass the fret shapes they DISPLAY (capo-aware through the offset), so the
// verifier checks that exact voicing and can veto a strum with a wrong or unwanted string. One-Minute Changes (a speed drill) passes
// none: any voicing of the chord counts and the veto is off (it costs ~5 points of accept on fast, sloppy changes and a change
// that is a little off is still a change). The pool's rivals are always any-voicing.
//
// Verifier pool: the target's rivals are the drill's chords PLUS the standard open chords (A Am C D Dm E Em F G), capo-transposed.
// With only the drill's two chords, any third chord (Em played in an Am/C drill) is forced into one of the two. The built-in
// detector keeps the drill's own restrictTo.
//
// Passive calibration: the engine's chord label and confidence never reach it. Level frames carry the engine's label for the
// counters, but `margin` (what calibration gates on) is the built-in detector's, and only where it agrees with the target.
//
// Capo: the same offset as ChordDetector. The sounding chord is the shape transposed up by the capo fret, so the
// targets are built with that transposition (targetFromName's `capo`).

import { ChordVerifier, type VerifyEvent, type StrumVerdict } from '../vendor/ear-engine/chords/verify';
import { targetFromName, voicingFromFrets, type ChordTarget } from '../vendor/ear-engine/chords/voicings';
import { ChordDetector, FRAME_SIZE, type ChordEvent, type DetectorOptions, type LevelEvent, type StringHint } from './detector';
import { diag } from './diagnostics';

/** The level-event chord label for "a strum landed and it was not the target". Not a chord name. */
export const ENGINE_OTHER = '?';

export type EngineVerdict = StrumVerdict & { target: string };

/** Fret shapes by chord name, low E first, -1 = muted (the drill's displayed shapes; see data/chordShapes). */
export type Shapes = Readonly<Record<string, readonly number[]>>;

export interface EngineChordOptions extends DetectorOptions {
  /** The chord the drill is waiting for. Null/absent = the original detector's chord events pass through. */
  target?: string | null;
  /** Every verdict, for diagnostics. Not required for counting. */
  onVerdict?: (v: EngineVerdict) => void;
  /** Displayed fret shapes to verify exactly (quality drills). Absent/null = any voicing, string veto off. */
  shapes?: Shapes | null;
  /** Held-back strums of one chord (same reason, no clean accept between) before the next is accepted with a "Got it" hint. Default STUCK_AFTER (3). */
  stuckAfter?: number;
  /**
   * A drill whose opening chord is whichever of these the player plays first (One-Minute Changes: its pair; Chord Rotation: its ring).
   * The verifier listens for ALL of them from the first strum instead of waiting for the built-in detector to name one, and the
   * first fresh engine STRIKE accept of any of them is the opening (see setOpening). Ignored when `target` is given.
   */
  opening?: readonly string[] | null;
}

/** A verdict about a strike this far from the built-in strum flag still belongs to that strum (the flag and the verdict trail the strike by different amounts). */
const STRIKE_SLACK_SEC = 0.25;
/** A strike accept with no built-in strum (or chord event) by this long after its onset is a phantom (a swell in a ringing chord) and is dropped. */
const PARK_SEC = 0.35;
/** Verdicts for strikes that began this much before the last retarget are dropped (strikes are reported ~0.12 s late; matches ear-engine). */
const RETARGET_GRACE_SEC = 0.15;
/** The built-in flag can sit a little before a verifier onset (the onset walks back to the attack) and up to PARK_SEC after it (seen 0.26 s late on fast changes). */
const strumFits = (strumAt: number, onset: number): boolean => strumAt >= onset - STRIKE_SLACK_SEC && strumAt <= onset + PARK_SEC;
/**
 * Two chord events closer than this are one change to the drills (they drop a flip under 130 ms: One-Minute Changes and Chord Rotation
 * MIN_CHANGE_MS). A change whose own accept came late (a sustain accept for the previous chord) can land right on the next one's;
 * the later event is held back until the gap has passed instead of being swallowed, which cost one count per such pair.
 */
const MIN_EMIT_GAP_SEC = 0.14;
/** A verdict this recent counts as the engine hearing the microphone (LevelEvent.engineHeard). */
const ENGINE_HEARD_SEC = 3;
/** The same chord held back this many times in a row (no clean accept between), for the same reason, is accepted from then on (with the hint kept). */
export const STUCK_AFTER = 3;
export const STUCK_AFTER_ROTATION = 2;
/**
 * A wrong-string suspect that is a note of the PREVIOUS accepted chord still ringing (an open string it left sounding, or a fretted note one
 * fret from this chord's) is not a fault of the new strum when the new strike follows the old one this closely: a fluent changer's old
 * chord has not died yet. 1.3 s covers a rotation at 0.75-1.0 s per chord; slower plays get the full check.
 */
export const RING_OVER_SEC = 1.3;
/** Strums flagged by the built-in detector with no engine verdict for this long = a stalled drill (7 Dec: 75 onsets, 0 verdicts). */
export const STALL_SEC = 3;
/** A drill logs at most this many watchdog marks (a stalled drill must not flood the export). */
const MAX_STALL_MARKS = 5;
/** Two verdicts whose strikes are closer than this are the same strum. */
/** A rejected strike owns the ring a sustain re-check judges only if no newer built-in strum came more than this after it. */
const REJECT_OWNS_RING_SEC = 0.22;
/** A built-in strum this long after the credited strike's onset is a new strum, not the credited strum being detected late (~0.2 s). */
const NEW_STRUM_AFTER_CREDIT_SEC = 0.3;
const SAME_STRUM_SEC = 0.4;
/** The opening of a drill that takes whichever chord of a set the player plays first: one verifier per chord, retired by the first credit. */
type Opening = { chords: string[]; extra: { chord: string; base: number; v: ChordVerifier }[] };
type Hold = { e: Extract<VerifyEvent, { type: 'verdict' }>; wrongString: boolean; ringOver?: boolean };
/** Standard open chords: always in the verifier's pool as rivals, so an off-pool chord is not forced onto the drill's pair. */
export const STANDARD_CHORDS = ['A', 'Am', 'C', 'D', 'Dm', 'E', 'Em', 'F', 'G'];

/** Pool target for a chord symbol: any voicing, the fifth optional (the configuration the LOPO numbers were measured in). */
export function engineTarget(name: string, capo: number): ChordTarget {
  const t = targetFromName(name, { capo, anyVoicing: true });
  return t.pcs.length > 2 ? { ...t, optionalPcs: [t.pcs[2]!] } : t;
}

/** Pool target with the displayed voicing, for the chord the drill waits for. The fifth is not optional here: the shape names every string. */
export function shapeTarget(name: string, capo: number, frets: readonly number[]): ChordTarget {
  return targetFromName(name, { capo, frets, alternates: true });
}

/** String names for hints, 6 = low E ... 1 = high e (what a player calls them). */
export const STRING_NAMES: Readonly<Record<number, string>> = { 6: 'low E', 5: 'A', 4: 'D', 3: 'G', 2: 'B', 1: 'high e' };

export class EngineChordDetector {
  private readonly legacy: ChordDetector;
  private readonly sampleRate: number;
  private handlers: EngineChordOptions;
  private offset: number;
  private restrictTo: string[] | null;
  private targetName: string | null;
  private pool: ChordTarget[] = [];
  private verifier: ChordVerifier | null = null;
  /**
   * Set while a drill is waiting for its opening chord (see setOpening). The primary verifier aims at chords[0], the others at
   * the rest of the set; whichever the player plays first and the engine accepts on a STRIKE is the opening. The drill's own
   * setTarget() (it has the opening and moves on) clears it.
   */
  private opening: Opening | null = null;
  private disposed = false;
  private shapes: Shapes | null;
  private stuckAfter: number;
  private shapesKey: string;
  private pendingHold: Hold | null = null; // a held-back strike waiting for the built-in detector to confirm there was a strum
  private readonly stuck = new Map<string, { n: number; onset: number }>(); // consecutive held-back strums per chord + reason (see holdBack)

  private held: string | null = null; // chord label carried on level frames
  private streamSec = 0;
  private lastEmitAt = -Infinity; // stream s of the last onChord we raised
  private queuedChord: { chord: string; confidence: number } | null = null; // an accept held back by MIN_EMIT_GAP_SEC
  private heldOnset = -Infinity; // strike onset (stream s) of the verdict that set `held`
  private lastAccepted: string | null = null; // the chord of the last accept; survives setTarget
  private lastAcceptOnset = -Infinity; // strike onset (stream s) of that accept
  private parked: Extract<VerifyEvent, { type: 'verdict' }> | null = null; // strike accept waiting for a built-in strum
  private retargetAt = -Infinity;
  /**
   * Adapter stream time (s) at which the current verifier was built. The verifier keeps its own clock from 0, so every
   * verdict time is shifted by this before it meets the adapter's clock (streamSec, retargetAt, lastStrumAt). Without it, a
   * verifier rebuilt mid-session (a coached session's next drill changes the chords) reports times far behind the adapter's
   * and every verdict was dropped as "older than the retarget": the 1 Dec 2026 coached session counted 0 after its first drill.
   */
  private verifierBase = 0;
  /** The chord the drill last asked for, kept even while it is not (yet) in the pool, so a later setRestrict can honour it. */
  private wantedTarget: string | null = null;
  private legacyChordName: string | null = null; // newest chord label the built-in detector emitted, and when (stream s)
  private legacyChordAt = -Infinity;
  // Watchdog: strums the built-in detector flagged that no engine verdict answered (see STALL_SEC).
  private unansweredSince: number | null = null;
  // The built-in detector's last frames (stream s, chord, salience, margin, rms), so each verdict row can say what it read at that strike.
  private readonly biRing: { t: number; chord: string | null; salience: number; margin: number; rms: number }[] = [];
  private lastStrikeVerdictOnset = -Infinity; // stream s of the newest strike the engine gave any verdict on
  private stalled = false;
  private stallMarks = 0;
  /** Strike accepts dropped as phantoms (diagnostics / tests). */
  phantomDrops = 0;
  // Onset (stream s) of the newest strike the engine REJECTED for the current target, until another strike verdict or a retarget
  // replaces it: the ring after that strike is the rejected chord's ring (see deliver).
  private strikeRejectOnset = -Infinity;
  private lastVerdictAt = -Infinity; // stream seconds of the newest verdict of any kind (kept or dropped): proof the engine is hearing strums
  private lastStrumAt = -Infinity; // stream seconds of the newest strum the built-in detector flagged
  private readonly level: LevelEvent = {
    rms: 0, noiseFloor: 0, salience: 0, chroma: null, chord: null, margin: 0, strum: false, strumRms: 0, strumRise: 0,
  };

  constructor(opts: EngineChordOptions) {
    this.sampleRate = opts.sampleRate;
    this.handlers = { ...opts };
    this.offset = opts.offset ?? 0;
    this.restrictTo = opts.restrictTo && opts.restrictTo.length ? opts.restrictTo : null;
    this.targetName = opts.target ?? null;
    this.wantedTarget = this.targetName;
    // Chord Rotation meets each chord about once per lap, so counting three on one chord would take most of a session: it passes
    // STUCK_AFTER_ROTATION. Every other drill takes the default; nothing is inferred from the constructor's shape.
    this.stuckAfter = opts.stuckAfter ?? STUCK_AFTER;
    this.shapes = opts.shapes ?? null;
    this.shapesKey = JSON.stringify(this.shapes);
    this.legacy = new ChordDetector({
      ...opts,
      onChord: (e) => this.legacyChord(e),
      onLevel: (l) => this.compose(l),
    });
    this.rebuild();
    diag.drillStart({ target: this.targetName, pool: this.restrictTo, opening: null });
    if (this.targetName === null && opts.opening?.length) this.setOpening(opts.opening);
  }

  /** Engine decides only with a target that is in the pool and a verifier that built. */
  private get engineActive(): boolean {
    return this.verifier !== null && this.targetName !== null;
  }

  private rebuild(): void {
    this.verifier = null;
    this.pool = [];
    this.resetDrillState();
    if (!this.restrictTo) return;
    try {
      const names = [...new Set([...this.restrictTo, ...STANDARD_CHORDS])];
      this.pool = names.map((n) => engineTarget(n, this.offset));
    } catch (err) {
      // A chord the engine cannot spell: leave the original detector in charge rather than guess.
      diag.mark(`engine chords: cannot build pool (${err instanceof Error ? err.message : 'unknown'}), using built-in detector`);
      this.pool = [];
      return;
    }
    // The drill may name its chord before it names the pool (or the other way round): honour the newest request either way.
    this.targetName = this.wantedTarget && this.restrictTo.includes(this.wantedTarget) ? this.wantedTarget : null;
    this.verifierBase = this.streamSec;
    this.verifier = this.makeVerifier(this.targetFor(this.targetName));
  }

  private makeVerifier(target: ChordTarget | undefined): ChordVerifier {
    return new ChordVerifier({
      sampleRate: this.sampleRate,
      target,
      pool: this.pool,
      // Without displayed shapes there is no voicing for the veto to check; say so rather than lean on the target shape.
      ...(this.shapes ? {} : { stringVeto: false as const }),
    });
  }

  /**
   * Everything that describes ONE drill and must not leak into the next (review 2026-12-02, P1: an accept from the previous
   * drill let the phantom gate's "a change from the last accept" bypass count the next drill's first re-strums of one chord as
   * changes). rebuild() and beginDrill() both go through here. Per-stream state stays: streamSec, verifierBase, lastEmitAt,
   * lastStrumAt, phantomDrops, level, the handlers and the legacy detector's audio buffers.
   */
  private resetDrillState(): void {
    this.stuck.clear(); // held-back counts per chord + reason
    this.lastAccepted = null;
    this.lastAcceptOnset = -Infinity;
    this.retargetAt = this.streamSec; // evidence from before this point belongs to the previous drill
    this.opening = null; // the previous drill's wait for its opening chord (its extra verifiers go with it)
    this.unansweredSince = null;
    this.lastStrikeVerdictOnset = -Infinity;
    this.strikeRejectOnset = -Infinity;
    this.stalled = false;
    this.stallMarks = 0;
    this.resetHold(); // pendingHold, queuedChord, held, heldOnset, parked, legacyChordName/At
  }

  /**
   * A drill starts on this capture (also when nothing it names changed, so no rebuild follows: a coached "Again" or a repeated
   * segment). Forgets the previous drill's state and drops its checks still in flight; the stream and the verifier's audio
   * buffers carry on. Call before the setters.
   */
  beginDrill(): void {
    this.legacy.beginDrill();
    this.resetDrillState();
    diag.drillStart({ target: this.targetName, pool: this.restrictTo, opening: null });
    const v = this.verifier;
    if (v) {
      // ChordVerifier.setTarget(same) is a no-op, so cycle it: that cancels the strikes the old drill left in flight.
      v.setTarget(null);
      v.setTarget(this.targetFor(this.targetName) ?? null);
    }
  }

  /** Held-back strums of one chord before the stuck rule lets it through; undefined = the default. A drill's own setting, so a reuse start must re-apply it. */
  setStuckAfter(n: number | undefined): void {
    this.stuckAfter = n ?? STUCK_AFTER;
  }

  /** The verifier's target for a chord: the displayed shape when the drill gave one, else the pool's any-voicing target. */
  private targetFor(name: string | null): ChordTarget | undefined {
    if (!name) return undefined;
    const frets = this.shapes?.[name];
    return frets ? shapeTarget(name, this.offset, frets) : this.pool.find((t) => t.name === name);
  }

  /** Displayed shapes of the drill (null: any voicing, veto off). Call before setTarget; rebuilds the verifier only when they changed. */
  setShapes(shapes: Shapes | null): void {
    const key = JSON.stringify(shapes ?? null);
    if (key === this.shapesKey) return;
    this.shapes = shapes;
    this.shapesKey = key;
    diag.mark(`shapes: ${shapes ? Object.entries(shapes).map(([n, f]) => `${n}=${f.map((x) => (x < 0 ? 'x' : x)).join(f.some((x) => x > 9) ? '-' : '')}`).join(' ') : 'none'}`);
    this.rebuild();
  }

  private resetHold(): void {
    this.pendingHold = null;
    this.queuedChord = null;
    this.held = null;
    this.heldOnset = -Infinity;
    this.parked = null;
    this.legacyChordName = null;
    this.legacyChordAt = -Infinity;
  }

  setOffset(offset: number): void {
    this.legacy.setOffset(offset);
    if (offset === this.offset) return;
    diag.mark(`capo/offset ${this.offset} -> ${offset}`);
    this.offset = offset;
    this.rebuild();
  }

  setRestrict(chords: string[] | null): void {
    this.legacy.setRestrict(chords);
    const next = chords && chords.length ? chords : null;
    const same = next && this.restrictTo && next.length === this.restrictTo.length && next.every((c, i) => c === this.restrictTo![i]);
    this.restrictTo = next;
    if (!same) this.rebuild();
  }

  /**
   * The drill takes whichever of `chords` the player plays first as its opening (One-Minute Changes: its pair; Chord Rotation: its ring).
   * Call after setRestrict/setShapes/setTarget(null) of the same start. Why: until now such a drill had no target and only aimed the
   * verifier after the BUILT-IN detector named a chord; on an input where that detector reads LOW_SALIENCE on every frame (7 Dec 2026,
   * 44.1 kHz and ~5x hotter) it never did, the verifier never listened, and the drill got 0 verdicts over 75 onsets.
   *
   * Now the verifier listens for every chord of the set from the first strum (the primary verifier aims at chords[0], one more per
   * remaining chord; they exist only until the opening is credited, so the extra cost is one drill-opening's worth of listening).
   * The opening is the first engine STRIKE accept of any of them, still gated on a built-in strum flag (a swell in a ringing chord is
   * not a strum). A SUSTAIN accept never opens the drill: that is a chord still ringing from the previous drill or across Again.
   * The built-in detector's own chord events do not open it either (its ring-restricted matcher snaps off-set chords onto the set).
   * The drill's own setTarget() ends the opening.
   */
  setOpening(chords: readonly string[] | null): void {
    this.opening = null;
    const names = (chords ?? []).filter((c, i, a) => a.indexOf(c) === i && !!this.restrictTo?.includes(c) && this.pool.some((t) => t.name === c));
    if (!names.length || !this.verifier) {
      diag.drillTarget({ target: this.targetName, opening: null });
      return;
    }
    this.aim(names[0]!);
    this.opening = {
      chords: names,
      extra: names.slice(1).map((chord) => ({ chord, base: this.streamSec, v: this.makeVerifier(this.targetFor(chord)) })),
    };
    diag.drillTarget({ target: names[0]!, opening: names });
  }

  /** The drill moved on (or has no preference: null). Anything in flight was aimed at the old chord and is dropped. */
  setTarget(name: string | null): void {
    this.opening = null;
    this.aim(name);
    diag.drillTarget({ target: this.targetName, opening: null });
  }

  private aim(name: string | null): void {
    this.strikeRejectOnset = -Infinity;
    this.wantedTarget = name;
    this.targetName = name && this.restrictTo?.includes(name) && this.pool.some((t) => t.name === name) ? name : null;
    this.verifier?.setTarget(this.targetFor(this.targetName) ?? null);
    this.retargetAt = this.streamSec;
    this.resetHold();
  }

  /** Feed exactly one mono block of samples (FRAME_SIZE, like ChordDetector). */
  processFrame(frame: Float32Array): void {
    if (this.disposed || frame.length !== FRAME_SIZE) return;
    this.streamSec += frame.length / this.sampleRate;
    if (this.queuedChord && this.streamSec - this.lastEmitAt >= MIN_EMIT_GAP_SEC) this.emit(this.queuedChord);

    if (this.verifier) {
      const events = this.verifier.push(frame);
      for (let i = 0; i < events.length; i++) this.onEvent(events[i]!, this.verifierBase);
      const op = this.opening;
      if (op) {
        for (const x of op.extra) {
          const xe = x.v.push(frame);
          for (let i = 0; i < xe.length && this.opening === op; i++) this.onEvent(xe[i]!, x.base);
        }
      }
      const pk = this.parked;
      if (pk && this.streamSec > pk.onsetTime + PARK_SEC) {
        this.parked = null;
        this.recordVerdict(pk, undefined, 'phantom');
        this.phantomDrops++;
      }
      const ph = this.pendingHold;
      if (ph && this.streamSec > ph.e.onsetTime + PARK_SEC) this.pendingHold = null;
      this.checkStall();
    }
    this.legacy.processFrame(frame);
  }

  /**
   * Watchdog. Strums the built-in detector flagged with no engine verdict for STALL_SEC: the engine is not answering (a target it
   * cannot hear, an input it cannot read, a verifier aimed at nothing). Say so ("Listening…"), mark the export, and fall back to
   * engine-led targeting: a drill with no target is given its whole chord set as an opening; one with a target has the verifier
   * re-aimed from scratch (its in-flight checks cancelled). Re-arms on the next unanswered strum, so a drill that stays dead keeps trying every STALL_SEC of strumming (and a silent one does not).
   */
  private checkStall(): void {
    const since = this.unansweredSince;
    if (since === null || this.streamSec - since < STALL_SEC) return;
    // Re-arm on the NEXT unanswered strum (compose), not on the clock: a stray flag followed by silence must not keep rebuilding verifiers.
    this.unansweredSince = null;
    if (this.stallMarks < MAX_STALL_MARKS) {
      this.stallMarks++;
      diag.mark(`no-verdict watchdog: strums for ${(this.streamSec - since).toFixed(1)} s with no engine verdict (target ${this.targetName ?? 'none'}${this.opening ? `, opening ${this.opening.chords.join('/')}` : ''}, built-in last read ${this.legacyChordName ?? 'nothing'})`);
    }
    diag.drillStall();
    if (!this.stalled) {
      this.stalled = true;
      this.handlers.onStall?.(true);
    }
    if (this.targetName === null && this.restrictTo) this.setOpening(this.restrictTo);
    else if (this.opening) this.setOpening(this.opening.chords);
    else if (this.verifier) {
      this.verifier.setTarget(null);
      this.verifier.setTarget(this.targetFor(this.targetName) ?? null);
    }
  }

  private onEvent(raw: VerifyEvent, b: number): void {
    if (raw.type === 'strum') return; // the built-in detector owns the strum flag
    const e = b === 0 ? raw : { ...raw, onsetTime: raw.onsetTime + b, time: raw.time + b, changeAt: raw.changeAt === null ? null : raw.changeAt + b };
    // A verdict aimed at a chord the drill has already moved on from says nothing about the one it waits for now, and neither
    // does a strike that began before the switch (the verifier cancels those too; this keeps the adapter safe on its own).
    if (e.target !== this.targetName) {
      // Waiting for the opening: a verdict for another chord of the set is a real answer, not a stale one.
      if (this.opening?.chords.includes(e.target)) return this.deliverOpening(e);
      return this.recordVerdict(e, undefined, 'other-target');
    }
    if (e.onsetTime < this.retargetAt - RETARGET_GRACE_SEC) return this.recordVerdict(e, undefined, 'pre-retarget');
    this.deliver(e);
  }

  private recordVerdict(e: Extract<VerifyEvent, { type: 'verdict' }>, escape?: 'stuck' | 'ringover', dropped?: 'other-target' | 'pre-retarget' | 'phantom' | 'opening-sustain' | 'sustain-after-reject'): void {
    if (e.source === 'strike') {
      // The engine answered a strike (any verdict, even a dropped or unclear one): it is hearing the drill.
      this.lastStrikeVerdictOnset = Math.max(this.lastStrikeVerdictOnset, e.onsetTime);
      this.unansweredSince = null;
      if (this.stalled) {
        this.stalled = false;
        this.handlers.onStall?.(false);
      }
    }
    // Only a real strike the engine could read counts as proof of a working mic: sustain re-checks fire on steady fan/hum noise.
    if (e.source === 'strike' && e.verdict !== 'unclear' && dropped !== 'phantom') this.lastVerdictAt = this.streamSec;
    const builtIn = e.source === 'strike' ? this.builtInAround(e.onsetTime) : null;
    // A reject while the built-in detector still reads the chord the drill just credited: the player is still on it (an extra strum).
    const repeat = e.verdict === 'accept' || !builtIn || this.lastAccepted === null ? 0 : builtIn.chord === this.lastAccepted ? 1 : builtIn.chord === null ? 2 : 0;
    diag.verdict({ target: e.target, verdict: e.verdict, reason: e.reason, confidence: e.confidence, latencySec: e.latencySec, source: e.source, suspects: e.suspectStrings, missing: e.missing, escape, dropped, repeat, builtIn });
  }

  /** What the built-in detector read around a strike: the most salient frame within 0.25 s after it (null: nothing in the window). */
  private builtInAround(onset: number): { chord: string | null; salience: number; margin: number; rms: number } | null {
    let best: (typeof this.biRing)[number] | null = null;
    for (const f of this.biRing) {
      if (f.t < onset - STRIKE_SLACK_SEC || f.t > onset + 0.25) continue;
      if (!best || f.salience > best.salience) best = f;
    }
    return best ? { chord: best.chord, salience: best.salience, margin: best.margin, rms: best.rms } : null;
  }

  /**
   * A verdict from one of the opening's verifiers that is not aimed at the primary target. The only thing that can come of it is the
   * opening itself (a strike accept, gated on a built-in strum like every strike accept); a reject only says "not this chord of the set".
   */
  private deliverOpening(e: Extract<VerifyEvent, { type: 'verdict' }>): void {
    if (e.onsetTime < this.retargetAt - RETARGET_GRACE_SEC) return this.recordVerdict(e, undefined, 'pre-retarget');
    if (e.verdict === 'accept' && e.source === 'sustain') return this.recordVerdict(e, undefined, 'opening-sustain');
    this.handlers.onVerdict?.(e);
    this.recordVerdict(e);
    if (e.verdict !== 'accept') return;
    if (!this.builtInAgrees(e)) {
      this.parked = e;
      return;
    }
    this.accept(e);
  }

  private deliver(e: Extract<VerifyEvent, { type: 'verdict' }>): void {
    // A chord already ringing when the drill starts (the previous drill's last chord, across a coached Again) is not an opening.
    if (this.opening && e.verdict === 'accept' && e.source === 'sustain') return this.recordVerdict(e, undefined, 'opening-sustain');
    // A sustain re-check judges the ring of the LAST strike, so it must not overturn the engine's own reject of that strike: a Dm
    // strum aimed at D is rejected, then its decayed ring loses the high-E F first and D (F# on that string) passes the vendored
    // clear-margin accept with one of its four strings "absent" (poolCleanAbsent 0.3). 7 Dec 2026 D/Dm double credits: D x3 reject,
    // D sustain accept, Dm strike accept 28-73 ms later. The reject only counts while it is the newest strum
    // heard: a strike rejected for the previous chord's ring, followed by a real new strum the strike path missed, is still judged by its ring.
    // A newer strike verdict (any kind) or a retarget ends the rule.
    if (e.verdict === 'accept' && e.source === 'sustain') {
      if (this.strikeRejectOnset >= this.lastStrumAt - REJECT_OWNS_RING_SEC) return this.recordVerdict(e, undefined, 'sustain-after-reject');
      // The same for the chord just credited: the drill has moved to the other chord of the pair, but no new strum has been heard since
      // the credited strike, so a sustain accept of the new target is the credited chord's own ring (Dm credited, then D "sustains").
      if (this.lastAccepted !== null && this.lastAccepted !== e.target && this.lastStrumAt - this.lastAcceptOnset < NEW_STRUM_AFTER_CREDIT_SEC) return this.recordVerdict(e, undefined, 'sustain-after-reject');
    }
    if (e.source === 'strike') this.strikeRejectOnset = e.verdict === 'reject' ? e.onsetTime : -Infinity;
    this.handlers.onVerdict?.(e);
    this.recordVerdict(e);
    const current = e.source === 'sustain' || e.onsetTime >= this.lastStrumAt - STRIKE_SLACK_SEC;
    if (e.verdict === 'accept') {
      if (e.source === 'strike' && !this.builtInAgrees(e) && !(this.lastAccepted !== null && this.lastAccepted !== e.target)) {
        // No built-in strum or chord change at this strike (yet): one may still arrive (the flag and its chord lag the strike);
        // otherwise it is a phantom.
        this.parked = e;
        return;
      }
      this.accept(e);
    } else if (current) {
      const wrongString = e.verdict === 'partial' && e.reason === 'wrong-string';
      if (wrongString && e.source === 'strike' && this.ringingOver(e)) {
        this.deliver({ ...e, verdict: 'accept', reason: 'ok' });
        return;
      }
      this.heldOnset = e.onsetTime;
      // reject is the only verdict that means "that was something else"; partial and unclear are "not yet".
      this.held = e.verdict === 'reject' ? ENGINE_OTHER : null;
      // After the held label is set: a held-back strum the stuck rule accepts overrides it. A 'reject' never takes the ring-over path: the
      // ring-restricted built-in detector maps an off-ring chord (A for Am, Dm for D) onto the nearest ring chord, so its agreement proves nothing.
      if (e.source === 'strike' && !wrongString && e.verdict !== 'reject' && e.reason !== 'too-quiet' && e.reason !== 'too-short' && this.followsClosely(e)) {
        // Voicing mode counts the previous chord's still-ringing notes against the new one. Inside the ring-over window the built-in
        // detector's agreement (it reads pitch classes, so it is not fooled) is enough.
        this.holdBack({ e, wrongString, ringOver: true });
      } else if (e.source === 'strike' && (wrongString || this.legacyAgreesTarget(e))) this.holdBack({ e, wrongString });
    }
  }

  /**
   * A strum the engine did not accept although it is (or may be) the target: a 'wrong-string' partial, or a partial/reject while the
   * built-in detector reads the target. Waits for the built-in detector to confirm there was a strum, then either hints ("Almost · ...")
   * or, once the same chord has been held back for the same reason STUCK_AFTER times with no accept between, ACCEPTS it and keeps the
   * hint on screen ("Got it · ..."): a player who cannot clear a ringing string must not be stuck forever. The accept stays on for that
   * chord and reason until the chord is accepted cleanly (or the drill is rebuilt).
   */
  private holdBack(h: Hold): void {
    // A ringing chord tone is the engine's own finding (target strummed + a named extra string): the built-in detector, which reads pitch
    // classes and so cannot see the extra string, is not asked to agree (it often does not flag these strums at all).
    if (h.wrongString && this.onlyChordToneExtras(h.e)) this.confirmHold(h);
    else if (this.builtInAgrees(h.e) && (h.wrongString || this.legacyAgreesTarget(h.e))) this.confirmHold(h);
    else this.pendingHold = h;
  }

  private confirmHold(h: Hold): void {
    this.pendingHold = null;
    const e = h.e;
    if (h.ringOver) {
      this.recordVerdict({ ...e, verdict: 'accept', reason: 'ok' }, 'ringover');
      this.accept({ ...e, verdict: 'accept', reason: 'ok' }, true);
      return;
    }
    const sig = h.wrongString ? 'wrong-string' : 'silent';
    // Forgiven: a ringing chord tone (wrong-string, every suspect an extra string that is a tone of the target), or a partial/unclear strum the built-in
    // detector reads as the target (shapes mode: the engine saw the target plus something unnamed). Never a 'reject' (wrong-chord): letting those through
    // counted wrong chords the built-in detector mislabels (exp1 false transitions 8 -> 200, exp2 wrong chord 0 -> 53).
    const forgivable = h.wrongString ? this.onlyChordToneExtras(e) : !!this.shapes && e.verdict !== 'reject';
    const key = `${e.target}|${sig}`;
    const st = this.stuck.get(key) ?? { n: 0, onset: -Infinity };
    if (h.wrongString && !forgivable) this.stuck.delete(`${e.target}|silent`); // a named fault that is not a ringing chord tone: nothing is forgiven on this chord
    if (!forgivable) st.n = 0; // a wrong fret / wrong chord is never let through: only a ringing chord tone is
    else if (e.onsetTime - st.onset > SAME_STRUM_SEC) st.n++; // a second verdict for the same strike is not another strum
    st.onset = e.onsetTime;
    this.stuck.set(key, st);
    const hint = this.hintFor(e);
    if (forgivable && st.n >= this.stuckAfter) {
      hint.accepted = true;
      this.recordVerdict({ ...e, verdict: 'accept', reason: 'ok' }, 'stuck');
      this.accept({ ...e, verdict: 'accept', reason: 'ok' }, true);
      this.handlers.onHint?.(hint);
    } else if (h.wrongString) {
      this.handlers.onHint?.(hint);
    }
  }

  private hintFor(e: Extract<VerifyEvent, { type: 'verdict' }>): StringHint {
    const suspects = (e.suspectStrings ?? [])
      .filter((s) => s.string >= 0)
      .map((s) => ({ string: 6 - s.string, kind: s.kind, confidence: s.confidence }));
    return { chord: e.target, suspects };
  }

  /** A strike that follows a different accepted chord within RING_OVER_SEC, so that chord may still be sounding. */
  private followsClosely(e: Extract<VerifyEvent, { type: 'verdict' }>): boolean {
    const prev = this.lastAccepted;
    return !!prev && prev !== e.target && !!this.shapes?.[prev] && e.onsetTime > this.lastAcceptOnset && e.onsetTime - this.lastAcceptOnset <= RING_OVER_SEC;
  }

  private ringingOver(e: Extract<VerifyEvent, { type: 'verdict' }>): boolean {
    const prev = this.lastAccepted;
    if (!prev || prev === e.target || !this.shapes?.[prev] || e.onsetTime - this.lastAcceptOnset > RING_OVER_SEC || e.onsetTime <= this.lastAcceptOnset) return false;
    let ringing: number[];
    try { ringing = voicingFromFrets(this.shapes[prev]!, this.offset); } catch { return false; }
    const sus = e.suspectStrings ?? [];
    if (!sus.length) return false;
    // A wrong-note suspect counts as the old chord ringing only on an OPEN string of the old shape: a fretted note dies the moment the
    // finger moves, so the same note on a string the player fretted wrong (a lifted finger, one fret off) is a fault of the new strum.
    const prevShape = this.shapes[prev]!;
    return sus.every((s) => (s.kind === 'extra'
      ? ringing.includes(s.midi)
      : s.kind === 'wrong-note' && s.altMidi !== undefined && ringing.includes(s.altMidi) && prevShape[s.string] === 0));
  }

  /**
   * Every suspect is an extra string sounding a tone of the target chord (the open low string of an inversion: C over the open low E,
   * Am over low E, D over the open A). That is the one fault the stuck rule forgives; a wrong fret or a wrong chord is not.
   */
  private onlyChordToneExtras(e: Extract<VerifyEvent, { type: 'verdict' }>): boolean {
    const t = this.pool.find((p) => p.name === e.target);
    const sus = e.suspectStrings ?? [];
    if (!t || !sus.length) return false;
    return sus.every((s) => s.kind === 'extra' && s.midi !== undefined && t.pcs.includes(((s.midi % 12) + 12) % 12));
  }

  /** The built-in detector's own chord event for the target sits at this strike (the strum flag alone only says something was strummed). */
  private legacyAgreesTarget(e: Extract<VerifyEvent, { type: 'verdict' }>): boolean {
    return this.legacyChordName === e.target && this.legacyChordAt >= e.onsetTime - STRIKE_SLACK_SEC && this.legacyChordAt <= e.onsetTime + PARK_SEC;
  }

  /** The built-in detector saw this strike: a strum flag near its onset, or its own chord event for the target (it can emit one with no flag). */
  private builtInAgrees(e: Extract<VerifyEvent, { type: 'verdict' }>): boolean {
    if (strumFits(this.lastStrumAt, e.onsetTime)) return true;
    return this.legacyChordName === e.target && this.legacyChordAt >= e.onsetTime - STRIKE_SLACK_SEC && this.legacyChordAt <= e.onsetTime + PARK_SEC;
  }

  private accept(e: Extract<VerifyEvent, { type: 'verdict' }>, forgiven = false): void {
    // A clean accept clears the chord's held-back count; an accept granted by the stuck rule keeps it (the escape stays on).
    if (!forgiven) for (const k of [...this.stuck.keys()]) if (k.startsWith(e.target + '|')) this.stuck.delete(k);
    this.held = e.target;
    this.lastAccepted = e.target;
    this.lastAcceptOnset = e.onsetTime;
    this.heldOnset = e.onsetTime;
    this.emit({ chord: e.target, confidence: e.confidence });
    // The engine credited a third string it measured out of tune toward the parallel chord (vendored third tie-break): say which string to tune.
    const dt = (e.detuned ?? []).filter((d) => d.string >= 0);
    if (dt.length) this.handlers.onHint?.({ chord: e.target, suspects: dt.map((d) => ({ string: 6 - d.string, kind: 'detuned' as const, confidence: 1 })), accepted: true });
  }

  private emit(ev: ChordEvent): void {
    if (this.streamSec - this.lastEmitAt < MIN_EMIT_GAP_SEC) {
      this.queuedChord = ev;
      return;
    }
    this.lastEmitAt = this.streamSec;
    this.queuedChord = null;
    this.handlers.onChord?.(ev);
  }

  private legacyChord(e: ChordEvent): void {
    if (!this.engineActive) {
      this.handlers.onChord?.(e);
      return;
    }
    this.legacyChordName = e.chord;
    this.legacyChordAt = this.streamSec;
    const ph = this.pendingHold;
    if (ph && this.builtInAgrees(ph.e) && (ph.wrongString || this.legacyAgreesTarget(ph.e))) this.confirmHold(ph);
    const pk = this.parked;
    if (pk && this.builtInAgrees(pk)) {
      this.parked = null;
      this.accept(pk);
    }
  }

  private compose(l: LevelEvent): void {
    const out = this.handlers.onLevel;
    l.engineHeard = this.streamSec - this.lastVerdictAt <= ENGINE_HEARD_SEC;
    if (l.strum) diag.drillStrum();
    this.biRing.push({ t: this.streamSec, chord: l.chord, salience: l.salience, margin: l.margin, rms: l.rms });
    if (this.biRing.length > 40) this.biRing.shift();
    if (l.strum && this.verifier && this.unansweredSince === null && !strumFits(this.streamSec, this.lastStrikeVerdictOnset)) this.unansweredSince = this.streamSec;
    if (!this.engineActive) {
      out?.(l);
      return;
    }
    // The strum bookkeeping runs even with no level listener: strike accepts are gated on it (a drill that only listens for chords).
    if (l.strum) {
      // A fresh strum is a fresh question: whatever was held belongs to the one before. A verdict that arrived ahead of the
      // flag (its strike began within the slack of this strum) is this strum's own answer and stays.
      this.lastStrumAt = this.streamSec;
      const ph = this.pendingHold;
      if (ph) {
        this.pendingHold = null;
        if (strumFits(this.streamSec, ph.e.onsetTime) && (ph.wrongString || this.legacyAgreesTarget(ph.e))) this.confirmHold(ph);
        else if (!ph.wrongString && strumFits(this.streamSec, ph.e.onsetTime)) this.pendingHold = ph; // wait for the built-in chord event
      }
      if (this.heldOnset < this.streamSec - STRIKE_SLACK_SEC) {
        this.held = null;
        this.heldOnset = -Infinity;
      }
      const pk = this.parked;
      if (pk) {
        this.parked = null;
        if (strumFits(this.streamSec, pk.onsetTime)) this.accept(pk);
        else this.phantomDrops++;
      }
    }
    if (!out) return;
    const lv = this.level;
    lv.rms = l.rms;
    lv.noiseFloor = l.noiseFloor;
    lv.salience = l.salience;
    lv.chroma = l.chroma;
    // '?' (a strum that was another chord) only where the built-in detector, restricted to the drill's chords, also matched
    // something. Rivals outside the drill's pair are in the verifier's pool to keep them from being forced onto the pair, but
    // they must not read as a matched chord: the signal meter calls "strong signal, nothing matching" an unreadable microphone.
    lv.chord = l.chroma === null ? null : this.held === ENGINE_OTHER && l.chord === null ? null : this.held;
    // Passive calibration gates on margin: only the built-in detector's own agreement with the target counts, never the engine's.
    lv.margin = lv.chord !== null && lv.chord === this.targetName && l.chord === this.targetName ? l.margin : 0;
    lv.strum = l.strum;
    lv.strumRms = l.strumRms;
    lv.strumRise = l.strumRise;
    lv.engineHeard = l.engineHeard;
    out(lv);
  }

  /** Drop every reference so a late frame or verdict cannot reach a drill that has gone. */
  dispose(): void {
    this.disposed = true;
    this.verifier = null;
    this.pool = [];
    this.resetHold();
    this.handlers = { sampleRate: this.sampleRate };
  }
}
