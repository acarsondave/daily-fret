// The pitch detector backed by ear-engine's PitchTracker (MPM), shaped like the in-house PitchDetector
// so the hook and every drill above it are unchanged.
//
// What the engine does not have is the "second string ringing" test (two strings an octave or a twelfth apart
// are one periodic signal), so that still comes from ./secondNote on a 4-period block of the same audio.

import { PitchTracker, TRACKER_PRESETS } from '../vendor/ear-engine/pitch/tracker';
import { FFT } from './fft';
import { findSecondNote } from './secondNote';
import { PitchDetector, type PitchFrame } from './pitch';
import { earEngineOn } from '../lib/earEngine';

const MIN_FREQ = 55;
const MAX_FREQ = 1400;

/**
 * Tracker frame/hop for a sample rate. The tracker needs frameSize >= ~1.5 periods of the lowest pitch plus the lag
 * range (vendor tracker.ts), which 2048 satisfies only up to ~48 kHz; at 88.2/96 kHz it throws. So the frame scales
 * with the rate (same ~43 ms window at any rate), rounded up to a power of two and never below what minHz needs.
 */
export function trackerSizing(sampleRate: number): { frameSize: number; hop: number } {
  const tauMax = Math.ceil(sampleRate / MIN_FREQ) + 1;
  const needed = Math.max(tauMax + 64, Math.ceil(tauMax * 1.5), 256);
  const wanted = Math.round((2048 * sampleRate) / 48000);
  let frameSize = 256;
  while (frameSize < Math.max(needed, wanted)) frameSize <<= 1;
  return { frameSize, hop: frameSize / 4 };
}

/** How much audio may pass before the second-note spectrum is recomputed, ms. */
const SPECTRUM_EVERY_MS = 46;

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
  /** The spectrum is shared by every reading until this much audio has passed (see SPECTRUM_EVERY_MS). */
  private readonly spectrumEvery: number;
  private sinceSpectrum = Infinity;

  constructor(sampleRate: number) {
    this.sampleRate = sampleRate;
    this.tracker = new PitchTracker({ sampleRate, ...TRACKER_PRESETS.guitar, ...trackerSizing(sampleRate), minHz: MIN_FREQ, maxHz: MAX_FREQ, octaveGuard: false });
    this.hopMs = this.tracker.hopMs;
    this.spectrumEvery = Math.round((SPECTRUM_EVERY_MS / 1000) * sampleRate);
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
    this.sinceSpectrum += frame.length;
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
    this.sinceSpectrum = Infinity;
  }

  private secondNote(hz: number): number | null {
    const N = this.ring.length;
    if (this.ringFilled < N) return null;
    // An 8192-point FFT per reading, at 80+ readings a second, was most of the engine's CPU. The block moves by
    // ~12 ms per reading, so one spectrum per ~46 ms of audio serves every reading in between.
    if (this.sinceSpectrum >= this.spectrumEvery) {
      this.sinceSpectrum = 0;
      this.computeSpectrum();
    }
    return findSecondNote(this.power, this.sampleRate, this.fftSize, hz);
  }

  private computeSpectrum(): void {
    const N = this.ring.length;
    let sum = 0;
    for (let i = 0; i < N; i++) sum += this.ring[i];
    const mean = sum / N;
    for (let i = 0; i < N; i++) this.re[i] = this.ring[(this.ringHead + i) % N] - mean;
    this.re.fill(0, N);
    this.im.fill(0);
    this.fft.transform(this.re, this.im);
    for (let k = 0; k < this.power.length; k++) this.power[k] = this.re[k] * this.re[k] + this.im[k] * this.im[k];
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
  if (engine) {
    try {
      return new EnginePitchDetector(sampleRate);
    } catch {
      // an unforeseen rate the tracker refuses: the in-house detector still works, and a dead mic does not
    }
  }
  return new LegacySource(sampleRate);
}
