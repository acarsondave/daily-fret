import type { Shapes } from './engineChords';

/** The part of a running capture (ChordCapture, or the detector under it) that a next drill re-aims. */
export interface Retargetable {
  beginDrill(): void;
  setStuckAfter(n: number | undefined): void;
  setOffset(offset: number): void;
  setRestrict(chords: string[] | null): void;
  setShapes(shapes: Shapes | null): void;
  setTarget(chord: string | null): void;
}

export type DrillOptions = { restrictTo?: string[]; target?: string | null; offset?: number; shapes?: Shapes | null; stuckAfter?: number };

/**
 * Point a capture that is already running at the next drill. The mic (and with it the constructor options) is only opened
 * once, so every option a drill can carry is applied here; a field missed on this path never reaches the detector until the
 * mic restarts. Constructor-only and deliberately NOT applied: sampleRate and deviceId (the mic's), the event handlers (the
 * hook forwards them through a ref) and `templates` (the player's calibration, not a drill's; a change needs a new capture).
 *
 * beginDrill() goes first and runs on EVERY start: it clears the previous drill's state even when nothing below changed
 * (a coached "Again" or a repeated segment reuses the same pair, capo and shapes, so no setter rebuilds). The offset (capo)
 * comes next: it rebuilds the verifier, and the restrict/shapes/target that follow then describe the new build. An unchanged
 * offset is a no-op in the engine.
 */
export function applyDrillOptions(capture: Retargetable, options?: DrillOptions): void {
  capture.beginDrill();
  capture.setStuckAfter(options?.stuckAfter);
  capture.setOffset(options?.offset ?? 0);
  capture.setRestrict(options?.restrictTo ?? null);
  capture.setShapes(options?.shapes ?? null);
  capture.setTarget(options?.target ?? null);
}
