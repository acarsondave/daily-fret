// The pitch detector backed by ear-engine's PitchTracker (MPM), shaped like the in-house PitchDetector
// so the hook and every drill above it are unchanged.
//
// What the engine does not have is the "second string ringing" test (two strings an octave or a twelfth apart
// are one periodic signal), so that still comes from ./secondNote on a 4-period block of the same audio.

import { PitchTracker, TRACKER_PRESETS } from '../vendor/ear-engine';
import { FFT } from './fft';
import { findSecondNote } from './secondNote';
import { PitchDetector, type PitchFrame } from './pitch';
import { earEngineOn } from '../lib/earEngine';

const MIN_FREQ = 55;
const MAX_FREQ = 1400;

export interface PitchSource {
  readonly sampleRate: number;
  /** Time between readings, ms: the hook sizes its smoothing window in time, not in readings. */
  readonly hopMs: number;
  /** 'engine' or 'legacy', for the hook's smoothing constants and for diagnostics. */
  readonly kind: 'engine' | 'legacy';
  /** Zero or more readings completed by this chunk, oldest first. */
  push(frame: Float32Array): PitchFrame[];
  reset(): void;
}

export class EnginePitchDetector implements PitchSource {
  readonly kind = 'engine' as const;
  readonly sampleRate: number;
  readonly hopMs: number;
  private readonly tracker: PitchTracker;
  private readonly ring: Float32Array;
  private ringHead = 0;
  private ringFilled = 0;
  private readonly fft: FFT;
  private readonly fftSize: number;
  private readonly re: Float32Array;
  private readonly im: Float32Array;
  private readonly power: Float32Array;

  constructor(sampleRate: number) {
    this.sampleRate = sampleRate;
    this.tracker = new PitchTracker({ sampleRate, ...TRACKER_PRESETS.guitar, minHz: MIN_FREQ, maxHz: MAX_FREQ, octaveGuard: false });
    this.hopMs = this.tracker.hopMs;
    // the same four-periods-of-the-lowest-note block the in-house detector looks at, for the second-note test only
    let block = 1;
    while (block < 4 * Math.ceil(sampleRate / MIN_FREQ)) block <<= 1;
    this.ring = new Float32Array(block);
    this.fftSize = block * 2;
    this.fft = new FFT(this.fftSize);
    this.re = new Float32Array(this.fftSize);
    this.im = new Float32Array(this.fftSize);
    this.power = new Float32Array(this.fftSize / 2);
  }

  push(frame: Float32Array): PitchFrame[] {
    const N = this.ring.length;
    for (let i = 0; i < frame.length; i++) {
      this.ring[this.ringHead] = frame[i];
      this.ringHead = (this.ringHead + 1) % N;
    }
    this.ringFilled = Math.min(N, this.ringFilled + frame.length);
    const out: PitchFrame[] = [];
    this.tracker.push(frame, (f) => {
      // the tracker reuses `f`, so the fields are copied
      const hz = f.hz;
      out.push({
        rms: f.rms,
        hz,
        clarity: hz === null ? 0 : f.confidence,
        secondNoteAt: hz !== null ? this.secondNote(hz) : null,
      });
    });
    return out;
  }

  reset(): void {
    this.tracker.reset();
    this.ring.fill(0);
    this.ringHead = 0;
    this.ringFilled = 0;
  }

  private secondNote(hz: number): number | null {
    const N = this.ring.length;
    if (this.ringFilled < N) return null;
    let sum = 0;
    for (let i = 0; i < N; i++) sum += this.ring[i];
    const mean = sum / N;
    for (let i = 0; i < N; i++) this.re[i] = this.ring[(this.ringHead + i) % N] - mean;
    this.re.fill(0, N);
    this.im.fill(0);
    this.fft.transform(this.re, this.im);
    for (let k = 0; k < this.power.length; k++) this.power[k] = this.re[k] * this.re[k] + this.im[k] * this.im[k];
    return findSecondNote(this.power, this.sampleRate, this.fftSize, hz);
  }
}

/** Legacy path with the PitchSource shape. */
class LegacySource implements PitchSource {
  readonly kind = 'legacy' as const;
  readonly hopMs: number;
  private readonly inner: PitchDetector;
  readonly sampleRate: number;
  constructor(sampleRate: number) {
    this.sampleRate = sampleRate;
    this.inner = new PitchDetector(sampleRate);
    let block = 1;
    while (block < 4 * Math.ceil(sampleRate / MIN_FREQ)) block <<= 1;
    this.hopMs = ((block / 2) / sampleRate) * 1000;
  }
  push(frame: Float32Array): PitchFrame[] {
    const r = this.inner.push(frame);
    return r ? [r] : [];
  }
  reset() { this.inner.reset(); }
}

export function createPitchSource(sampleRate: number, engine = earEngineOn()): PitchSource {
  return engine ? new EnginePitchDetector(sampleRate) : new LegacySource(sampleRate);
}
