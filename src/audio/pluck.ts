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

/** A phrase that is sounding (or about to). */
export interface PluckHandle {
  /** How long the whole phrase lasts, in seconds. */
  seconds: number;
  /** Fade the phrase out over ~30 ms and release its nodes. Safe to call twice, and after the phrase has ended. */
  stop(): void;
}

/** Fade-out applied by stop(), long enough to avoid a click and short enough to feel instant. */
export const PLUCK_FADE_SEC = 0.03;

/**
 * Sound notes through the app's output context. Returns a handle (how long the phrase lasts, and stop()), or null when no
 * audio output exists. Every node is disconnected when its note ends or is stopped, so nothing is left in the graph.
 */
export function playPlucks(notes: readonly PluckNote[]): PluckHandle | null {
  const ctx = getOutputContext();
  if (!ctx) return null;
  if (ctx.state !== 'running') resumeOutputAudio(true);
  const t0 = ctx.currentTime + 0.05;
  let end = 0;
  const voices: { src: AudioBufferSourceNode; gain: GainNode; startsAt: number; released: boolean }[] = [];
  const release = (v: (typeof voices)[number]) => {
    if (v.released) return;
    v.released = true;
    try {
      v.src.disconnect();
      v.gain.disconnect();
    } catch {
      // Already disconnected.
    }
  };
  for (const n of notes) {
    const seconds = n.seconds ?? 1.6;
    const buffer = ctx.createBuffer(1, Math.round(seconds * ctx.sampleRate), ctx.sampleRate);
    buffer.copyToChannel(karplusStrong(n.hz, ctx.sampleRate, seconds, Math.round(n.hz * 100)) as Float32Array<ArrayBuffer>, 0);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const gain = ctx.createGain();
    gain.gain.value = n.gain ?? 0.5;
    src.connect(gain).connect(ctx.destination);
    const voice = { src, gain, startsAt: t0 + n.at, released: false };
    voices.push(voice);
    src.onended = () => release(voice);
    src.start(voice.startsAt);
    end = Math.max(end, n.at + seconds);
  }
  return {
    seconds: end,
    stop() {
      const now = ctx.currentTime;
      for (const v of voices) {
        if (v.released) continue;
        try {
          if (now < v.startsAt) {
            // Not sounding yet: cancel it outright.
            v.src.stop(0);
            release(v);
            continue;
          }
          const g = v.gain.gain;
          g.cancelScheduledValues(now);
          g.setValueAtTime(g.value, now);
          g.linearRampToValueAtTime(0, now + PLUCK_FADE_SEC);
          v.src.stop(now + PLUCK_FADE_SEC + 0.005); // onended then releases the nodes
        } catch {
          release(v); // already stopped: nothing more will fire, so release here
        }
      }
    },
  };
}
