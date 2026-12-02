import type { Shapes } from './engineChords';

/** The part of a running capture (ChordCapture, or the detector under it) that a next drill re-aims. */
export interface Retargetable {
  setOffset(offset: number): void;
  setRestrict(chords: string[] | null): void;
  setShapes(shapes: Shapes | null): void;
  setTarget(chord: string | null): void;
}

export type DrillOptions = { restrictTo?: string[]; target?: string | null; offset?: number; shapes?: Shapes | null };

/**
 * Point a capture that is already running at the next drill. Every per-drill option must be applied here, because the
 * mic (and with it the constructor options) is only opened once: a field missed on this path never reaches the detector
 * until the mic restarts. The offset (capo) goes first: it rebuilds the verifier, and the restrict/shapes/target that
 * follow then describe the new build. An unchanged offset is a no-op in the engine.
 */
export function applyDrillOptions(capture: Retargetable, options?: DrillOptions): void {
  capture.setOffset(options?.offset ?? 0);
  capture.setRestrict(options?.restrictTo ?? null);
  capture.setShapes(options?.shapes ?? null);
  capture.setTarget(options?.target ?? null);
}
