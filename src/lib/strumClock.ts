/**
 * Where a bar line of the click the player hears falls on the beat grid the
 * microphone fitted.
 *
 * The analyser counts seconds of captured audio and the metronome counts beats
 * on the output clock. Neither knows the other's zero, and a click is the one
 * event both of them see, so the drill ties the two clocks together through the
 * last click it heard. Getting this wrong rotates a dealt pattern by a whole
 * beat, and a rotated pattern scores a perfect take as a total miss.
 *
 * Pure, and kept out of the component, so the mapping can be driven by a
 * synthesised take with known latencies (tests/strumProbe.test.mjs).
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
   * Every frame the analyser finished, with performance.now() as it did.
   *
   * A frame reaches the page an input latency and a delivery after its last
   * sample was captured, and a stalled main thread only ever makes that longer.
   * So the smallest offset of the recent frames is the best statement of how
   * the two clocks sit, and it does not depend on a click having been
   * detected: a click is reported CLICK_HOLD_MS after it arrives, which on a
   * quick tempo is a large part of a beat.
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
