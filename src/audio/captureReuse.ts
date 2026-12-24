import type { Shapes } from './engineChords';

/** The part of a running capture (ChordCapture, or the detector under it) that a next drill re-aims. */
export interface Retargetable {
  beginDrill(): void;
  setStuckAfter(n: number | undefined): void;
  setOffset(offset: number): void;
  setRestrict(chords: string[] | null): void;
  setShapes(shapes: Shapes | null): void;
  setTarget(chord: string | null): void;
  setOpening(chords: readonly string[] | null): void;
}

export type DrillOptions = { restrictTo?: string[]; target?: string | null; offset?: number; shapes?: Shapes | null; stuckAfter?: number; opening?: readonly string[] | null };

/**
 * Applies every per-drill option to a running capture. A field missed here does not reach the detector
 * until the mic restarts. Not applied on purpose: sampleRate and deviceId (the mic's), event handlers
 * (forwarded through a ref) and `templates` (the player's calibration; a change needs a new capture).
 * beginDrill() runs first, on every start, to clear the previous drill's state. setOffset (capo) comes
 * next because it rebuilds the verifier, so restrict, shapes and target describe the new build.
 */
export function applyDrillOptions(capture: Retargetable, options?: DrillOptions): void {
  capture.beginDrill();
  capture.setStuckAfter(options?.stuckAfter);
  capture.setOffset(options?.offset ?? 0);
  capture.setRestrict(options?.restrictTo ?? null);
  capture.setShapes(options?.shapes ?? null);
  capture.setTarget(options?.target ?? null);
  // Last: it aims the verifier at the opening set, which needs this drill's restrict/shapes/offset in place. A drill that asks for none is left unseeded.
  capture.setOpening(options?.target ? null : options?.opening ?? null);
}
