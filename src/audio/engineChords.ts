// Closed-set chord detection driven by the ear-engine ChordVerifier (vendored, src/vendor/ear-engine/chords).
//
// A drop-in for ChordDetector (same constructor options, same processFrame/setOffset/setRestrict, same
// ChordEvent / LevelEvent shapes) so the drills, the placement counter and passive refinement do not change shape.
// What it adds is a TARGET: the verifier answers "is the player producing THIS chord", so a drill tells it which
// chord it is waiting for (setTarget) and the pool (restrictTo) supplies the rivals.
//
// With a target set, the verifier decides:
//   accept  -> onChord({chord: target}); level frames carry chord = target until the next strike
//   reject  -> level frames carry ENGINE_OTHER ('some other chord': never the target, never a real name)
//   partial -> not accepted yet (chord null). Only exists with per-string voicings; the pool uses any-voicing targets,
//              so it is recorded for diagnostics and never drawn
//   unclear -> not heard yet (chord null). NEVER becomes ENGINE_OTHER, so it can never count against the player
// With no target (a drill that takes whichever chord opens), the original detector's chord events pass through.
//
// The original ChordDetector keeps running underneath: it owns the level meter, the noise floor and the chroma
// that passive calibration feeds on. Only the chord decision and the strum flag come from the engine.
//
// Capo: the same offset as ChordDetector. The sounding chord is the shape transposed up by the capo fret, so the
// targets are built with that transposition (targetFromName's `capo`).

import { ChordVerifier, type VerifyEvent, type StrumVerdict } from '../vendor/ear-engine/chords/verify';
import { targetFromName, type ChordTarget } from '../vendor/ear-engine/chords/voicings';
import { ChordDetector, FRAME_SIZE, type ChordEvent, type DetectorOptions, type LevelEvent } from './detector';
import { diag } from './diagnostics';

/** The level-event chord label for "a strum landed and it was not the target". Not a chord name. */
export const ENGINE_OTHER = '?';

export type EngineVerdict = StrumVerdict & { target: string };

export interface EngineChordOptions extends DetectorOptions {
  /** The chord the drill is waiting for. Null/absent = the original detector's chord events pass through. */
  target?: string | null;
  /** Every verdict, for diagnostics or a hint. Not required for counting. */
  onVerdict?: (v: EngineVerdict) => void;
}

// Frames of RMS remembered so a strum event (which arrives ~0.12-0.28 s after the strike) can report how hard it hit.
const RECENT_FRAMES = 16;
/**
 * A 'sustain' accept (a chord ringing with no strike seen) is held this long, in stream seconds, before it counts.
 * The verifier's sustain check runs on a timer and can land a few milliseconds before a strike that it has not yet
 * detected (strike events trail the strike by ~0.12 s), judging a window that is mostly the previous sound. Waiting
 * lets that strike arrive and cancel it. Strike-sourced verdicts are not delayed.
 */
const SUSTAIN_HOLD_SEC = 0.2;
/** A strike this close before a sustain verdict's window end belongs to the window; it cancels the verdict. */
const SUSTAIN_CANCEL_SEC = 0.06;

/** Pool target for a chord symbol: any voicing, the fifth optional (the configuration the LOPO numbers were measured in). */
export function engineTarget(name: string, capo: number): ChordTarget {
  const t = targetFromName(name, { capo, anyVoicing: true });
  return t.pcs.length > 2 ? { ...t, optionalPcs: [t.pcs[2]!] } : t;
}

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

  private held: string | null = null; // chord label carried on level frames
  private heldConfidence = 0;
  private strumPending = false;
  private streamSec = 0;
  private pendingSustain: Extract<VerifyEvent, { type: 'verdict' }> | null = null;
  private strumRms = 0;
  private lastStrumAt = -Infinity; // stream seconds of the newest strike seen
  private readonly recent = new Float32Array(RECENT_FRAMES);
  private recentHead = 0;
  private readonly level: LevelEvent = {
    rms: 0, noiseFloor: 0, salience: 0, chroma: null, chord: null, margin: 0, strum: false, strumRms: 0, strumRise: 0,
  };

  constructor(opts: EngineChordOptions) {
    this.sampleRate = opts.sampleRate;
    this.handlers = { ...opts };
    this.offset = opts.offset ?? 0;
    this.restrictTo = opts.restrictTo && opts.restrictTo.length ? opts.restrictTo : null;
    this.targetName = opts.target ?? null;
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
      this.pool = this.restrictTo.map((n) => engineTarget(n, this.offset));
    } catch (err) {
      // A chord the engine cannot spell: leave the original detector in charge rather than guess.
      diag.mark(`engine chords: cannot build pool (${err instanceof Error ? err.message : 'unknown'}), using built-in detector`);
      this.pool = [];
      return;
    }
    if (this.targetName && !this.pool.some((t) => t.name === this.targetName)) this.targetName = null;
    this.verifier = new ChordVerifier({
      sampleRate: this.sampleRate,
      target: this.pool.find((t) => t.name === this.targetName),
      pool: this.pool,
    });
    this.resetHold();
  }

  private resetHold(): void {
    this.held = null;
    this.heldConfidence = 0;
    this.strumPending = false;
    this.pendingSustain = null;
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
    this.targetName = name && this.pool.some((t) => t.name === name) ? name : null;
    this.verifier?.setTarget(this.pool.find((t) => t.name === this.targetName) ?? null);
    this.resetHold();
  }

  /** Feed exactly one mono block of samples (FRAME_SIZE, like ChordDetector). */
  processFrame(frame: Float32Array): void {
    if (this.disposed || frame.length !== FRAME_SIZE) return;
    let sumSq = 0;
    for (let i = 0; i < frame.length; i++) sumSq += frame[i]! * frame[i]!;
    this.recent[this.recentHead] = Math.sqrt(sumSq / frame.length);
    this.recentHead = (this.recentHead + 1) % RECENT_FRAMES;
    this.streamSec += frame.length / this.sampleRate;

    if (this.verifier) {
      const events = this.verifier.push(frame);
      for (let i = 0; i < events.length; i++) this.onEvent(events[i]!);
      const ps = this.pendingSustain;
      if (ps && this.streamSec >= ps.time + SUSTAIN_HOLD_SEC) {
        this.pendingSustain = null;
        this.deliver(ps);
      }
    }
    this.legacy.processFrame(frame);
  }

  private onEvent(e: VerifyEvent): void {
    if (e.type === 'strum') {
      this.lastStrumAt = e.time;
      if (this.pendingSustain && e.time >= this.pendingSustain.time - SUSTAIN_CANCEL_SEC) this.pendingSustain = null;
      this.strumPending = true;
      let peak = 0;
      for (let i = 0; i < RECENT_FRAMES; i++) if (this.recent[i]! > peak) peak = this.recent[i]!;
      this.strumRms = peak;
      // A fresh strike is a fresh question: whatever was held belongs to the one before.
      this.held = null;
      this.heldConfidence = 0;
      return;
    }
    // A verdict aimed at a chord the drill has already moved on from says nothing about the one it waits for now.
    if (e.target !== this.targetName) return;
    if (e.verdict === 'accept' && e.source === 'sustain') {
      this.pendingSustain = e;
      return;
    }
    this.deliver(e);
  }

  private deliver(e: Extract<VerifyEvent, { type: 'verdict' }>): void {
    if (e.target !== this.targetName) return;
    this.handlers.onVerdict?.(e);
    const current = e.source === 'sustain' || e.onsetTime >= this.lastStrumAt - 1e-6;
    if (e.verdict === 'accept') {
      if (current) {
        this.held = e.target;
        this.heldConfidence = e.confidence;
      }
      this.handlers.onChord?.({ chord: e.target, confidence: e.confidence });
    } else if (current) {
      this.heldConfidence = 0;
      // reject is the only verdict that means "that was something else"; partial and unclear are "not yet".
      this.held = e.verdict === 'reject' ? ENGINE_OTHER : null;
    }
  }

  private legacyChord(e: ChordEvent): void {
    if (!this.engineActive) this.handlers.onChord?.(e);
  }

  private compose(l: LevelEvent): void {
    const out = this.handlers.onLevel;
    if (!out) return;
    if (!this.engineActive) {
      out(l);
      return;
    }
    const lv = this.level;
    lv.rms = l.rms;
    lv.noiseFloor = l.noiseFloor;
    lv.salience = l.salience;
    lv.chroma = l.chroma;
    lv.chord = l.chroma === null ? null : this.held;
    lv.margin = lv.chord !== null && lv.chord === this.targetName ? this.heldConfidence : 0;
    lv.strum = this.strumPending;
    lv.strumRms = this.strumPending ? this.strumRms : 0;
    lv.strumRise = 0;
    this.strumPending = false;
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
