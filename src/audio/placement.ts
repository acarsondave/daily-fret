// Counts placements for Chord Perfect: place the shape, strum it, lift clear, place it again.
// A placement is counted from the strum, not from the chord appearing, because a strummed chord
// rings on through the lift. The strum counts only once the frames after it resolve to the drill's
// shape. That confirming chord must be:
//   1. as loud as the detector needs to arm a strum
//   2. a fair fraction of the attack that armed it, which a muting hand can't pass
// MIN_PLACEMENT_MS then removes most of the swells inside a ringing chord, which arrive in the
// half second after a placement.
// Two other tests were tried and dropped, because tests/placements.test.mjs shows they can't tell
// a real rep from a false one: waiting for the sound to fall away between reps, and asking for a
// steeper rise than the detector does.

import type { LevelEvent } from './detector';
import { MIN_STRUM_RMS, STRUM_RMS_RATIO } from './detector';

// Frames matching the target that must follow a strum before it is credited.
// One frame is ~23ms, and the chromagram needs ~186ms after a strum to produce
// its first reading, so two frames puts a confirmed placement ~230ms behind the
// strum that earned it: fast enough to feel immediate, slow enough that a single
// stray frame cannot spend a strum.
const CONFIRM_FRAMES = 2;
// How long a strum stays creditable. A strum whose chord never resolves inside
// this window is dropped and counts nothing, which is the behaviour wanted when
// the player fluffs the shape: no count is better than a wrong one.
const CONFIRM_WINDOW_MS = 600;
// The shortest time between counted placements. Measured on 292 gaps from 13 recorded sessions:
//   250-549 ms   34 gaps, swells inside a ringing chord
//   550-1099 ms  20 gaps, the trough between the two
//   1100 ms up   238 gaps, real reps, median 1672 ms
// 600 sits inside the trough. The count drops by 10% on Em, 14% on Dm, 21% on C and not at all on
// Am, the one shape with no long open ring.
const MIN_PLACEMENT_MS = 600;
// How much of the strum's own attack the chord confirming it has to still carry.
// Measured on the 2026-08-10 export: mutes confirm at 3-11% of their attack,
// genuine placements at 41% and up, most of them above 90% or louder than the
// attack frame itself (a strum spreads across the strings and peaks after the
// frame that caught its leading edge). 0.3 sits in the empty band between.
const STRUM_BODY_FRACTION = 0.3;

export interface PlacementOptions {
  confirmFrames?: number;
  confirmWindowMs?: number;
  minPlacementMs?: number;
  strumBodyFraction?: number;
}

/**
 * The placement machine for one Chord Perfect block.
 *
 * Fed every level event from the detector, in order, with the clock reading at
 * that frame. `frame` returns true on the frame a placement is counted, so the
 * caller can do exactly one thing per placement.
 */
export class PlacementCounter {
  private readonly confirmFrames: number;
  private readonly confirmWindowMs: number;
  private readonly minPlacementMs: number;
  private readonly strumBodyFraction: number;

  private target = '';
  private hold = 0; // consecutive frames matching the target
  private otherHold = 0; // consecutive frames matching some other chord
  private otherChord = '';
  private strumAt = -1; // when the uncredited strum landed, or -1 for none
  private strumRms = 0; // how hard that strum hit
  private lastPlacementAt = -Infinity;
  private placements = 0;

  constructor(options: PlacementOptions = {}) {
    this.confirmFrames = options.confirmFrames ?? CONFIRM_FRAMES;
    this.confirmWindowMs = options.confirmWindowMs ?? CONFIRM_WINDOW_MS;
    this.minPlacementMs = options.minPlacementMs ?? MIN_PLACEMENT_MS;
    this.strumBodyFraction = options.strumBodyFraction ?? STRUM_BODY_FRACTION;
  }

  /**
   * Point the counter at a shape and start its block from zero.
   *
   * Any strum already in flight is dropped: it was aimed at the previous shape,
   * and the chord still ringing from it must not be allowed to open the next
   * block with a placement the hand has not made.
   */
  begin(chord: string): void {
    this.target = chord;
    this.hold = 0;
    this.otherHold = 0;
    this.otherChord = '';
    this.strumAt = -1;
    this.strumRms = 0;
    this.lastPlacementAt = -Infinity;
    this.placements = 0;
  }

  /**
   * Point the counter at a different shape without ending the run.
   *
   * For a rotation, where the target changes every time the player lands one and
   * the count is of the whole loop rather than of one shape. Any strum in flight
   * is dropped for the same reason `begin` drops it: it was aimed at the shape
   * that has just been answered.
   */
  retarget(chord: string): void {
    this.target = chord;
    this.hold = 0;
    this.otherHold = 0;
    this.otherChord = '';
    this.strumAt = -1;
    this.strumRms = 0;
  }

  get count(): number {
    return this.placements;
  }

  /** Whether the shape is being held right now. Drives the diagram, not the score. */
  get held(): boolean {
    return this.hold >= this.confirmFrames;
  }

  frame(ev: LevelEvent, nowMs: number): boolean {
    if (ev.strum) {
      // A new strum supersedes any older one still waiting: whatever sounds from
      // here belongs to this one.
      this.strumAt = nowMs;
      this.strumRms = ev.strumRms;
      this.hold = 0;
      this.otherHold = 0;
      this.otherChord = '';
    }

    if (ev.chord === null) {
      this.hold = 0;
      this.otherHold = 0;
      return false;
    }

    if (ev.chord !== this.target) {
      // A strum belongs to the first shape that settles after it. Once the
      // frames have plainly resolved to something else, that strum was a strum
      // of something else, and no later drift back onto the target may spend it.
      this.hold = 0;
      this.otherHold = ev.chord === this.otherChord ? this.otherHold + 1 : 1;
      this.otherChord = ev.chord;
      if (this.otherHold >= this.confirmFrames) this.strumAt = -1;
      return false;
    }

    this.hold += 1;
    this.otherHold = 0;

    if (this.strumAt < 0) return false;
    if (nowMs - this.strumAt > this.confirmWindowMs) {
      this.strumAt = -1;
      return false;
    }
    if (this.hold < this.confirmFrames) return false;
    // Too soon after the last placement to be a second one. The strum is spent,
    // not deferred: holding it back would only let it count once the floor
    // passed, which is the double count arriving late.
    if (nowMs - this.lastPlacementAt < this.minPlacementMs) {
      this.strumAt = -1;
      return false;
    }
    // The chord has to be a sound in its own right, by the same bar the detector
    // used to decide the strum was one.
    if (ev.rms <= Math.max(ev.noiseFloor * STRUM_RMS_RATIO, MIN_STRUM_RMS)) return false;
    // ...and it has to belong to the strum that armed it rather than to whatever
    // was already ringing when a mute landed on top of it. Not spent on failure:
    // the same strum's chord can still swell into range a frame or two later.
    if (this.strumRms > 0 && ev.rms < this.strumBodyFraction * this.strumRms) return false;

    this.strumAt = -1;
    this.lastPlacementAt = nowMs;
    this.placements += 1;
    return true;
  }
}
