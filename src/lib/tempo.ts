import { meterOf, type MeterId } from '../audio/meter';
import type { DailyLog } from '../types';
import { MIN_BPM, MAX_BPM } from '../audio/metronome';
import { baseKey, keyWindow, perMinute } from './drillWindow';

// Turns a drill's own history into today's click tempo: stay on what was played, go up a little
// when climbing, ease off after a bad session or a long gap.
//   - Every branch but climbing asks for no more than the best run in the window it reads.
//   - Climbing asks for up to five per cent more than the last run, and only after a session that beat the ones before it.
//   - Below 2.5 changes a minute the metronome can't go slow enough, so the click runs faster than the target and the reason says so.
// bpm = changesPerMinute * beatsPerChange, so 30 changes at four beats each is 120 BPM.

export type TempoTrend = 'new' | 'first' | 'progress' | 'steady' | 'regress' | 'rust';

export interface TempoPlan {
  bpm: number;
  // Beats between chord changes. The metronome accents this cycle, so the
  // accent always lands exactly where the player is meant to change.
  beatsPerChange: number;
  // The time signature the click plays this in. A changes drill is always 4/4:
  // its cycle is the change, not a bar of a song. A block can ask for 3/4 or
  // 6/8, and then the cycle is one bar of it and the BPM is the meter's own
  // pulse (eighth notes in 6/8).
  meter: MeterId;
  // The pace this tempo is asking for, or null for a plain timed block where
  // there is no change rate to hit. Always `bpm / beatsPerChange`, so the number
  // shown and the number clicked cannot drift apart; fractional only at the
  // bottom of the band, where the click cannot express a whole slower one.
  targetChangesPerMin: number | null;
  trend: TempoTrend;
  // One short line explaining the number, shown under the BPM. A prescribed
  // tempo the player cannot interrogate is just an arbitrary number.
  reason: string;
}

// Default click for blocks with no change rate of their own (technique,
// strumming, riffs). Slow enough to play something cleanly the first time.
export const DEFAULT_PRACTICE_BPM = 80;

// Where a click is genuinely useful to play to. Outside this band it is either
// too sparse to lock onto or too dense to hear over the guitar, so the plan
// changes how many beats a chord is held for instead of leaving the band.
const CLICK_MIN = 60;
const CLICK_MAX = 132;
// Longest hold first, because more beats per change give more time to place the shape. Sixteen is
// last, used only when nothing shorter reaches the band: forty BPM over eight beats is five
// changes a minute, and slower targets need it. At an equal fit it gives no more time and ticks
// twice as much.
const BEAT_OPTIONS = [8, 4, 2, 16];

// How recent history maps onto today's target.
// Climbing, so ask for a little more. This is the one factor that can put the
// target above every run in the history, and it is capped at five per cent of a
// baseline that already sits under the latest run, so what it asks for is always
// within a few changes of the session just played.
const PROGRESS_FACTOR = 1.05;
const STEADY_FACTOR = 1.0;
const REGRESS_FACTOR = 0.88; // last session dipped, rebuild it clean
const RUST_FACTOR = 0.85; // long gap, warm back up
const FIRST_FACTOR = 0.9; // only one data point, sit under it

// A session this far below the recent baseline is a real dip, not noise.
const REGRESS_RATIO = 0.85;
// ...and this far above is real improvement rather than a good-day wobble.
const PROGRESS_RATIO = 1.02;
// How long before a drill's history counts as cold. Exported because the
// readiness model in lib/readiness.ts has to expire a held result on exactly
// the same schedule: the click easing off for rust while a mark still called
// the skill current would be the app contradicting itself on one screen.
export const RUST_DAYS = 14;
// How many prior sessions form the baseline the latest one is judged against.
const BASELINE_WINDOW = 3;
// The latest session carries more weight than the ones before it, but not all
// of it, so a single fluke day can't yank the prescription around.
const LATEST_WEIGHT = 0.6;

function clampBpm(bpm: number): number {
  return Math.min(MAX_BPM, Math.max(MIN_BPM, bpm));
}

// Musicians set tempo in round numbers; 2 BPM steps are fine enough to express
// a 5% progression without the readout looking like a sensor value.
function quantize(bpm: number): number {
  return Math.round(bpm / 2) * 2;
}

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

function daysBetween(from: string, to: string): number {
  const a = Date.parse(`${from}T00:00:00Z`);
  const b = Date.parse(`${to}T00:00:00Z`);
  if (Number.isNaN(a) || Number.isNaN(b)) return 0;
  return Math.round((b - a) / 86_400_000);
}

interface Click {
  bpm: number;
  beatsPerChange: number;
  /**
   * The rate this click actually works out to, which is not always the rate it
   * was handed. Below about two and a half changes a minute even a four-bar hold
   * needs a click under the metronome's floor, and the clamp then delivers
   * something faster than was asked for. Carrying it out of here is what lets
   * the plan report the pace the player will hear rather than the one it wanted.
   */
  changesPerMin: number;
}

// Pick the hold length that puts the click inside the useful band. A slow
// player holds a chord for two bars at a walking click rather than following an
// unusably slow one; a fast player changes every two beats rather than chasing
// a 240 BPM click.
function fitClick(changesPerMin: number): Click {
  let bestBpm = changesPerMin * 4;
  let bestBeats = 4;
  let bestDistance = Infinity;
  for (const beats of BEAT_OPTIONS) {
    const raw = changesPerMin * beats;
    const distance = raw < CLICK_MIN ? CLICK_MIN - raw : raw > CLICK_MAX ? raw - CLICK_MAX : 0;
    if (distance < bestDistance) {
      bestDistance = distance;
      bestBpm = raw;
      bestBeats = beats;
    }
  }
  const bpm = quantize(clampBpm(bestBpm));
  return { bpm, beatsPerChange: bestBeats, changesPerMin: bpm / bestBeats };
}

function holdLabel(beatsPerChange: number): string {
  if (beatsPerChange >= 16) return 'one chord every four bars';
  if (beatsPerChange >= 8) return 'one chord every two bars';
  if (beatsPerChange <= 2) return 'change every two beats';
  return 'one chord per bar';
}

// A pace as a player would say it. Whole numbers stay whole; the floor is 2.5
// and printing it as 3 would be the readout disagreeing with the click.
function paceLabel(changesPerMin: number): string {
  return Number.isInteger(changesPerMin) ? String(changesPerMin) : changesPerMin.toFixed(1);
}

export interface HistoryPoint {
  date: string;
  value: number;
}

/**
 * A drill's results in date order, as per-minute rates. `durationSec` applies only to runs whose
 * key doesn't say its window, from before lib/drillWindow.ts. Runs of several lengths are one
 * history, and two can share a date.
 */
export function drillSeries(
  dailyLogs: Record<string, DailyLog>,
  key: string,
  durationSec: number,
): HistoryPoint[] {
  if (!Number.isFinite(durationSec) || durationSec <= 0) {
    throw new Error(`A drill cannot have been measured over ${durationSec} seconds.`);
  }
  const points: HistoryPoint[] = [];
  for (const log of Object.values(dailyLogs ?? {})) {
    for (const [stored, value] of Object.entries(log.drillResults ?? {})) {
      if (typeof value !== 'number' || value <= 0) continue;
      if (baseKey(stored) !== key) continue;
      const window = keyWindow(stored) ?? durationSec;
      points.push({ date: log.date, value: perMinute(value, window) });
    }
  }
  return points.sort((a, b) => a.date.localeCompare(b.date));
}

// The whole coach, in one pure function: recent results in, today's tempo out.
export function planTempo(series: HistoryPoint[], today: string): TempoPlan {
  if (series.length === 0) {
    return {
      bpm: DEFAULT_PRACTICE_BPM,
      beatsPerChange: 4,
      targetChangesPerMin: null,
      trend: 'new',
      meter: '4/4',
      reason: 'No history for this yet. Steady 80 to find the groove.',
    };
  }

  const latest = series[series.length - 1];
  const gap = daysBetween(latest.date, today);

  let baseline: number;
  let factor: number;
  let trend: TempoTrend;

  if (gap > RUST_DAYS) {
    baseline = latest.value;
    factor = RUST_FACTOR;
    trend = 'rust';
  } else if (series.length === 1) {
    baseline = latest.value;
    factor = FIRST_FACTOR;
    trend = 'first';
  } else {
    const prior = median(
      series.slice(-1 - BASELINE_WINDOW, -1).map((p) => p.value),
    );
    baseline = LATEST_WEIGHT * latest.value + (1 - LATEST_WEIGHT) * prior;
    if (latest.value < prior * REGRESS_RATIO) {
      // Ease from the run that dipped, not from a baseline weighted toward the
      // good sessions before it. Three runs at 100 and one at 30 put that
      // baseline at 58, so the branch whose whole job is to back off was asking
      // for 51 from a player who had just managed 30, and went on asking for it
      // until the window rolled over. Easing has to mean easing.
      baseline = latest.value;
      factor = REGRESS_FACTOR;
      trend = 'regress';
    } else if (latest.value >= prior * PROGRESS_RATIO) {
      factor = PROGRESS_FACTOR;
      trend = 'progress';
    } else {
      factor = STEADY_FACTOR;
      trend = 'steady';
    }
  }

  const target = Math.max(1, Math.round(baseline * factor));
  const { bpm, beatsPerChange, changesPerMin } = fitClick(target);
  const hold = holdLabel(beatsPerChange);
  // What the click will keep, not what the branch above wanted, because the
  // click is the instruction. They differ only at the very bottom, where the
  // metronome's own floor cannot go slow enough.
  const pace = paceLabel(changesPerMin);
  const floored = changesPerMin > target;

  const reason =
    trend === 'rust'
      ? `${gap} days since your last go. Starting easy at ${pace}/min, ${hold}.`
      : trend === 'first'
        ? `Just under your first run, ${pace}/min, ${hold}. Clean before fast.`
        : trend === 'regress'
          ? `Last session dipped. Easing to ${pace}/min, ${hold}, to rebuild it clean.`
          : trend === 'progress'
            ? `You're climbing. This asks for ${pace}/min, ${hold}.`
            : `Holding your recent pace, ${pace}/min, ${hold}.`;

  return {
    bpm,
    beatsPerChange,
    targetChangesPerMin: changesPerMin,
    trend,
    meter: '4/4',
    // Said out loud rather than hidden, because this is the one case where the
    // click asks for more than the player has shown and the rule that forbids
    // that cannot be satisfied: the metronome will not run slower.
    reason: floored ? `${reason} The click will not go slower than ${pace}/min.` : reason,
  };
}

// A plain timed block: no change rate to derive from, so either the tempo the
// block prescribes or the standard practice click.
export function fixedTempo(bpm: number | undefined, note?: string, meterId: MeterId = '4/4'): TempoPlan {
  const value = quantize(clampBpm(bpm ?? DEFAULT_PRACTICE_BPM));
  const meter = meterOf(meterId);
  return {
    bpm: value,
    beatsPerChange: meter.beats,
    targetChangesPerMin: null,
    trend: 'new',
    meter: meter.id,
    reason: note ?? meterReason(meter.id, value),
  };
}

/** The one line under a fixed tempo, saying the meter and where its weight is. */
export function meterReason(meterId: MeterId, bpm: number): string {
  if (meterId === '6/8') return `Steady ${bpm} in 6/8. Strong on 1, lighter on 4.`;
  if (meterId === '3/4') return `Steady ${bpm} in 3/4. Accent on beat one.`;
  return `Steady ${bpm} in 4/4. Accent on beat one.`;
}
