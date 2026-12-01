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
import { targetFromName, type ChordTarget } from '../vendor/ear-engine/chords/voicings';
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
/** Standard open chords: always in the verifier's pool as rivals, so an off-pool chord is not forced onto the drill's pair. */
export const STANDARD_CHORDS = ['A', 'Am', 'C', 'D', 'Dm', 'E', 'Em', 'F', 'G'];

/** Pool target for a chord symbol: any voicing, the fifth optional (the configuration the LOPO numbers were measured in). */
export function engineTarget(name: string, capo: number): ChordTarget {
  const t = targetFromName(name, { capo, anyVoicing: true });
  return t.pcs.length > 2 ? { ...t, optionalPcs: [t.pcs[2]!] } : t;
}

/** Pool target with the displayed voicing, for the chord the drill waits for. The fifth is not optional here: the shape names every string. */
export function shapeTarget(name: string, capo: number, frets: readonly number[]): ChordTarget {
  return targetFromName(name, { capo, frets });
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
  private disposed = false;
  private shapes: Shapes | null;
  private shapesKey: string;
  private pendingHint: { hint: StringHint; onset: number } | null = null;

  private held: string | null = null; // chord label carried on level frames
  private streamSec = 0;
  private lastEmitAt = -Infinity; // stream s of the last onChord we raised
  private queuedChord: { chord: string; confidence: number } | null = null; // an accept held back by MIN_EMIT_GAP_SEC
  private heldOnset = -Infinity; // strike onset (stream s) of the verdict that set `held`
  private lastAccepted: string | null = null; // the chord of the last accept; survives setTarget
  private parked: Extract<VerifyEvent, { type: 'verdict' }> | null = null; // strike accept waiting for a built-in strum
  private retargetAt = -Infinity;
  private legacyChordName: string | null = null; // newest chord label the built-in detector emitted, and when (stream s)
  private legacyChordAt = -Infinity;
  /** Strike accepts dropped as phantoms (diagnostics / tests). */
  phantomDrops = 0;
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
    this.shapes = opts.shapes ?? null;
    this.shapesKey = JSON.stringify(this.shapes);
    this.legacy = new ChordDetector({
      ...opts,
      onChord: (e) => this.legacyChord(e),
      onLevel: (l) => this.compose(l),
    });
    this.rebuild();
  }

  /** Engine decides only with a target that is in the pool and a verifier that built. */
  private get engineActive(): boolean {
    return this.verifier !== null && this.targetName !== null;
  }

  private rebuild(): void {
    this.verifier = null;
    this.pool = [];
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
    if (this.targetName && !this.restrictTo.includes(this.targetName)) this.targetName = null;
    this.verifier = new ChordVerifier({
      sampleRate: this.sampleRate,
      target: this.targetFor(this.targetName),
      pool: this.pool,
      // Without displayed shapes there is no voicing for the veto to check; say so rather than lean on the target shape.
      ...(this.shapes ? {} : { stringVeto: false as const }),
    });
    this.resetHold();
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
    this.rebuild();
  }

  private resetHold(): void {
    this.pendingHint = null;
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

  /** The drill moved on (or has no preference: null). Anything in flight was aimed at the old chord and is dropped. */
  setTarget(name: string | null): void {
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
      for (let i = 0; i < events.length; i++) this.onEvent(events[i]!);
      const pk = this.parked;
      if (pk && this.streamSec > pk.onsetTime + PARK_SEC) {
        this.parked = null;
        this.phantomDrops++;
      }
      const ph = this.pendingHint;
      if (ph && this.streamSec > ph.onset + PARK_SEC) this.pendingHint = null;
    }
    this.legacy.processFrame(frame);
  }

  private onEvent(e: VerifyEvent): void {
    if (e.type === 'strum') return; // the built-in detector owns the strum flag
    // A verdict aimed at a chord the drill has already moved on from says nothing about the one it waits for now, and neither
    // does a strike that began before the switch (the verifier cancels those too; this keeps the adapter safe on its own).
    if (e.target !== this.targetName || e.onsetTime < this.retargetAt - RETARGET_GRACE_SEC) return;
    this.deliver(e);
  }

  private deliver(e: Extract<VerifyEvent, { type: 'verdict' }>): void {
    this.handlers.onVerdict?.(e);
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
      if (e.verdict === 'partial' && e.reason === 'wrong-string') this.hint(e);
      this.heldOnset = e.onsetTime;
      // reject is the only verdict that means "that was something else"; partial and unclear are "not yet".
      this.held = e.verdict === 'reject' ? ENGINE_OTHER : null;
    }
  }

  /** An almost-right strum: tell the drill which string, once the built-in detector agrees a strum happened. */
  private hint(e: Extract<VerifyEvent, { type: 'verdict' }>): void {
    if (!this.handlers.onHint) return;
    const suspects = (e.suspectStrings ?? [])
      .filter((s) => s.string >= 0)
      .map((s) => ({ string: 6 - s.string, kind: s.kind, confidence: s.confidence }));
    const hint: StringHint = { chord: e.target, suspects };
    if (this.builtInAgrees(e)) this.handlers.onHint(hint);
    else this.pendingHint = { hint, onset: e.onsetTime };
  }

  /** The built-in detector saw this strike: a strum flag near its onset, or its own chord event for the target (it can emit one with no flag). */
  private builtInAgrees(e: Extract<VerifyEvent, { type: 'verdict' }>): boolean {
    if (strumFits(this.lastStrumAt, e.onsetTime)) return true;
    return this.legacyChordName === e.target && this.legacyChordAt >= e.onsetTime - STRIKE_SLACK_SEC && this.legacyChordAt <= e.onsetTime + PARK_SEC;
  }

  private accept(e: Extract<VerifyEvent, { type: 'verdict' }>): void {
    this.held = e.target;
    this.lastAccepted = e.target;
    this.heldOnset = e.onsetTime;
    this.emit({ chord: e.target, confidence: e.confidence });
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
    const pk = this.parked;
    if (pk && this.builtInAgrees(pk)) {
      this.parked = null;
      this.accept(pk);
    }
  }

  private compose(l: LevelEvent): void {
    const out = this.handlers.onLevel;
    if (!this.engineActive) {
      out?.(l);
      return;
    }
    // The strum bookkeeping runs even with no level listener: strike accepts are gated on it (a drill that only listens for chords).
    if (l.strum) {
      // A fresh strum is a fresh question: whatever was held belongs to the one before. A verdict that arrived ahead of the
      // flag (its strike began within the slack of this strum) is this strum's own answer and stays.
      this.lastStrumAt = this.streamSec;
      const ph = this.pendingHint;
      if (ph) {
        this.pendingHint = null;
        if (strumFits(this.streamSec, ph.onset)) this.handlers.onHint?.(ph.hint);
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
