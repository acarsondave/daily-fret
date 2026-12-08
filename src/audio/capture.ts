// Chord-detection capture. Attaches a ChordDetector to a MicStream and owns the
// diagnostic session around it. The audio graph itself lives in micStream.ts,
// which the tuner shares.

import { ChordDetector, DETECTOR_CONSTANTS, type DetectorHandlers } from './detector';
import { EngineChordDetector, type Shapes } from './engineChords';
import { engineChordsOn } from '../lib/engineChords';
import { MicStream, type MicRouteState } from './micStream';
import type { LearnedTemplates } from './chords';
import { diag } from './diagnostics';

export interface CaptureHandlers extends DetectorHandlers {
  offset?: number;
  restrictTo?: string[];
  /** The chord the drill is waiting for; lets the engine verify it. Absent = no preference. */
  target?: string | null;
  /**
   * Fret shapes (low E first, -1 muted) the drill DISPLAYS, by chord name. With one, the engine checks that exact voicing and
   * names a wrong or unwanted string; a chord with no entry (or no map at all) is accepted in any voicing. Speed drills pass none.
   */
  shapes?: Shapes | null;
  /** Held-back strums of one chord before the engine lets it through (see STUCK_AFTER). Chord Rotation meets a chord once per lap and passes STUCK_AFTER_ROTATION. */
  stuckAfter?: number;
  /** Chords the drill takes whichever of first as its opening (One-Minute Changes: its pair; Chord Rotation: its ring). See EngineChordDetector.setOpening. */
  opening?: readonly string[] | null;
  templates?: LearnedTemplates; // per-chord learned overrides from calibration
  deviceId?: string; // specific mic to capture from; omitted = system default
  /**
   * Fired whenever the input route changes, and once as soon as the graph is up.
   *
   * The tuner has always taken this; the drills never did, which is why a
   * microphone revoked or unplugged mid-drill went unnoticed. The frames simply
   * stopped, no error was raised, and the drill went on scoring zero behind a
   * screen that said it was listening.
   */
  onRouteChange?: (state: MicRouteState) => void;
}

export class ChordCapture {
  private readonly mic = new MicStream();
  private detector: ChordDetector | EngineChordDetector | null = null;

  get running(): boolean {
    return this.mic.running;
  }

  async start(handlers: CaptureHandlers): Promise<void> {
    try {
      await this.startGraph(handlers);
    } catch (err) {
      // MicStream has already torn the graph down, but the diagnostic session
      // opened in onReady would otherwise stay open forever and swallow the
      // next real session's log.
      if (this.detector) diag.end();
      this.detector = null;
      throw err;
    }
  }

  private async startGraph(handlers: CaptureHandlers): Promise<void> {
    await this.mic.start({
      deviceId: handlers.deviceId,
      onRouteChange: handlers.onRouteChange,
      onReady: ({ sampleRate, input }) => {
        // Every capture records a diagnostic session (gate outcomes, onsets,
        // emits) so "detection was off today" is answerable from an export
        // instead of memory. See src/audio/diagnostics.ts.
        diag.start({
          label: 'mic session',
          sampleRate,
          restrictTo: handlers.restrictTo ?? null,
          constants: DETECTOR_CONSTANTS,
          input,
        });
        void diag.noteDeviceCount();
        // Record whether this session ran on learned templates, so an export can
        // be read as "calibrated vs built-in" when comparing detection quality.
        const learnedChords = handlers.templates ? Object.keys(handlers.templates) : [];
        diag.mark(
          learnedChords.length
            ? `calibrated: ${learnedChords.join(', ')}`
            : 'calibration: built-in templates',
        );

        const engine = engineChordsOn();
        diag.mark(engine ? 'chord path: ear-engine verifier' : 'chord path: built-in detector');
        const detectorOptions = {
          sampleRate,
          offset: handlers.offset ?? 0,
          restrictTo: handlers.restrictTo,
          templates: handlers.templates,
          onChord: handlers.onChord,
          onOnset: handlers.onOnset,
          onLevel: handlers.onLevel,
          onHint: handlers.onHint,
          onStall: handlers.onStall,
        };
        this.detector = engine
          ? new EngineChordDetector({ ...detectorOptions, target: handlers.target, shapes: handlers.shapes, stuckAfter: handlers.stuckAfter, opening: handlers.opening })
          : new ChordDetector(detectorOptions);
      },
      onFrame: (frame) => this.detector?.processFrame(frame),
    });
  }

  /** A drill starts on this running capture: forget the previous drill's per-drill state (both detectors). */
  beginDrill(): void {
    this.detector?.beginDrill();
  }

  /** Per-drill stuck threshold (undefined = default). A no-op on the built-in detector, which has no stuck rule. */
  setStuckAfter(n: number | undefined): void {
    if (this.detector instanceof EngineChordDetector) this.detector.setStuckAfter(n);
  }

  setOffset(offset: number): void {
    this.detector?.setOffset(offset);
  }

  setRestrict(chords: string[] | null): void {
    this.detector?.setRestrict(chords);
  }

  /** The shapes the drill displays (null: any voicing). Set before setTarget. A no-op on the built-in detector. */
  setShapes(shapes: Shapes | null): void {
    if (this.detector instanceof EngineChordDetector) this.detector.setShapes(shapes);
  }

  /** Tell the engine which chord the drill now waits for (null: none). A no-op on the built-in detector. */
  setTarget(chord: string | null): void {
    if (this.detector instanceof EngineChordDetector) this.detector.setTarget(chord);
  }

  /** The opening set of a drill with no target yet (see EngineChordDetector.setOpening). A no-op on the built-in detector. */
  setOpening(chords: readonly string[] | null): void {
    if (this.detector instanceof EngineChordDetector) this.detector.setOpening(chords);
  }

  async stop(): Promise<void> {
    if (this.detector instanceof EngineChordDetector) this.detector.dispose();
    if (this.detector) diag.end();
    this.detector = null;
    await this.mic.stop();
  }
}
