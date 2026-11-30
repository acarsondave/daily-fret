// A plucked-string tone for the ear drills: Karplus-Strong, a burst of noise
// circulating through a delay line the length of one period with a gentle
// low-pass in the loop. Deterministic for a given seed so the tests can measure
// it, and played through the app's one output context.

import { getOutputContext, resumeOutputAudio } from './outputContext';

/** A small seeded generator, so a synthesised note is the same note every time. */
function lcg(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

/**
 * `seconds` of one plucked string at `hz`.
 *
 * The delay line holds sampleRate/hz samples; rounding that to a whole number
 * would put every note up to half a sample flat, which is audible at the top of
 * the guitar, so the loop interpolates fractionally.
 */
export function karplusStrong(hz: number, sampleRate: number, seconds: number, seed = 1): Float32Array {
  if (!(hz > 0) || !(sampleRate > 0)) throw new Error('a pluck needs a positive frequency and sample rate');
  const total = Math.max(1, Math.round(seconds * sampleRate));
  const y = new Float32Array(total);
  // Loop delay = N (the line) + 0.5 (the two-point average) + d (the allpass).
  const period = sampleRate / hz;
  const n = Math.max(2, Math.floor(period - 0.5));
  const d = Math.min(0.99, Math.max(0.01, period - 0.5 - n));
  const a = (1 - d) / (1 + d);
  const rng = lcg(seed);
  const start = Math.min(total, n + 1);
  for (let i = 0; i < start; i++) y[i] = rng() * 2 - 1;
  const decay = 0.997;
  let apX = 0;
  let apY = 0;
  for (let i = start; i < total; i++) {
    const lp = 0.5 * decay * (y[i - n] + y[i - n - 1]);
    const ap = a * lp + apX - a * apY;
    apX = lp;
    apY = ap;
    y[i] = ap;
  }
  // A short fade-in takes the click off the noise burst.
  const fade = Math.min(total, Math.round(sampleRate * 0.003));
  for (let i = 0; i < fade; i++) y[i] *= i / fade;
  return y;
}

export interface PluckNote {
  hz: number;
  /** Seconds after the call. */
  at: number;
  seconds?: number;
  gain?: number;
}

/**
 * Sound notes through the app's output context. Returns how long the whole
 * phrase lasts in seconds, or null when no audio output exists.
 */
export function playPlucks(notes: readonly PluckNote[]): number | null {
  const ctx = getOutputContext();
  if (!ctx) return null;
  if (ctx.state !== 'running') resumeOutputAudio(true);
  const t0 = ctx.currentTime + 0.05;
  let end = 0;
  for (const n of notes) {
    const seconds = n.seconds ?? 1.6;
    const buffer = ctx.createBuffer(1, Math.round(seconds * ctx.sampleRate), ctx.sampleRate);
    buffer.copyToChannel(karplusStrong(n.hz, ctx.sampleRate, seconds, Math.round(n.hz * 100)) as Float32Array<ArrayBuffer>, 0);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const gain = ctx.createGain();
    gain.gain.value = n.gain ?? 0.5;
    src.connect(gain).connect(ctx.destination);
    src.start(t0 + n.at);
    end = Math.max(end, n.at + seconds);
  }
  return end;
}
