/**
 * Where a bar line of the click falls on the beat grid the microphone fitted. The analyser counts
 * captured seconds and the metronome counts beats on the output clock; the last click heard ties
 * the two together. An error here shifts a dealt pattern by a beat, and a perfect take scores as a
 * miss. Pure, so tests/strumProbe.test.mjs can drive it with known latencies.
 */

import type { BeatGrid } from './strumTiming';

/** The metronome's place, as `metronome.phase()` reports it. */
export interface BarPhase {
  /** Beats counted since the metronome started, of the click last heard. */
  position: number;
  /** Seconds since that click was heard. */
  sinceSeconds: number;
  secondsPerBeat: number;
}

/** One strum the analyser reported, on both clocks. */
export interface HeardOnset {
  /** Analyser time of the onset, in seconds. */
  at: number;
  /** performance.now() when the analyser reported it. */
  wall: number;
}

/** Frames the clock keeps to find the least-delayed one: about three seconds. */
const FRAMES_KEPT = 128;

export class DrillClock {
  /** wall - analyser*1000 for each recent frame, as it reached the page. */
  private offsets: number[] = [];

  /**
   * Every frame the analyser finished, with performance.now() at that moment. Input latency and a
   * busy main thread only ever make a frame later, so the smallest recent offset is the best
   * estimate of how the clocks sit. It doesn't need a detected click, which is reported
   * CLICK_HOLD_MS late.
   */
  frame(analyserSeconds: number, wall: number): void {
    this.offsets.push(wall - analyserSeconds * 1000);
    if (this.offsets.length > FRAMES_KEPT) this.offsets.shift();
  }

  get anchored(): boolean {
    return this.offsets.length > 0;
  }

  reset(): void {
    this.offsets = [];
  }

  /**
   * The grid beat the bar `startBar` of the metronome starts on, or null when
   * there is not yet anything to carry it across with.
   */
  barLineBeat(
    grid: BeatGrid | null,
    phase: BarPhase | null,
    startBar: number,
    beatsPerBar: number,
    wall: number,
  ): number | null {
    if (!grid || !phase || this.offsets.length === 0) return null;
    const agoSeconds =
      (phase.position - startBar * beatsPerBar) * phase.secondsPerBeat + phase.sinceSeconds;
    const wallAtBarLine = wall - agoSeconds * 1000;
    const analyserAtBarLine = (wallAtBarLine - Math.min(...this.offsets)) / 1000;
    return Math.round((analyserAtBarLine - grid.origin) / grid.period);
  }
}

/**
 * Strums already heard when a deal opens that belong to it.
 *
 * A deal opens on the drill's own tick, some time after the bar line it starts
 * on, so a strum on that bar line can be reported before the deal exists. Those
 * within half a slot of the bar line (the matcher's own reach) are handed over.
 */
export function onsetsBeforeDeal(
  heard: readonly HeardOnset[],
  grid: BeatGrid | null,
  originBeat: number | null,
  slotsPerBeat: number,
): number[] {
  if (!grid || originBeat === null) return [];
  const from = grid.origin + originBeat * grid.period - grid.period / slotsPerBeat / 2;
  return heard.filter((h) => h.at >= from).map((h) => h.at);
}
