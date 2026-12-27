// The guitar notes of the ear drill, played through the app's one output context.
// Recorded rather than synthesised: a phone speaker drops the low end of a plain pluck (scripts/build-ear-notes.py).

import { hzOf } from '../ear/notes';
import type { Sound } from '../ear/stages';
import { getOutputContext, resumeOutputAudio } from './outputContext';
import { karplusStrong } from './pluck';

const FILES = import.meta.glob<string>('./ear-notes/*.mp3', { eager: true, query: '?url', import: 'default' });
const urlOf = (midi: number) => FILES[`./ear-notes/${midi}.mp3`];
const FADE_SEC = 0.03, LEAD_SEC = 0.05;

const buffers = new Map<number, AudioBuffer>();
let loading: Promise<void> | null = null;

/** Gets every note ready, so none of them comes late. A note that can't be fetched is synthesised when it is needed. */
export function loadEarNotes(): Promise<void> {
  const ctx = getOutputContext();
  if (!ctx) return Promise.resolve();
  loading ??= Promise.all(Object.keys(FILES).map(async (path) => {
    const midi = Number(/(\d+)\.mp3$/.exec(path)![1]);
    if (buffers.has(midi)) return;
    try {
      const res = await fetch(urlOf(midi));
      if (res.ok) buffers.set(midi, await ctx.decodeAudioData(await res.arrayBuffer()));
    } catch {
      // Offline before the note was ever saved, or a decoder that refuses it.
    }
  })).then(() => { if (buffers.size < Object.keys(FILES).length) loading = null; });
  return loading;
}

function bufferOf(ctx: BaseAudioContext, midi: number): AudioBuffer {
  let buffer = buffers.get(midi);
  if (!buffer) {
    const pluck = karplusStrong(hzOf(midi), ctx.sampleRate, 1.6, midi).map((v) => v * 0.4);
    buffer = ctx.createBuffer(1, pluck.length, ctx.sampleRate);
    buffer.getChannelData(0).set(pluck);
  }
  return buffer;
}

/** Puts the notes on `ctx` from `t0`. Returns how to fade them out early. */
export function scheduleEarNotes(ctx: BaseAudioContext, notes: readonly Sound[], t0: number): () => void {
  const voices = notes.map((n) => {
    const src = ctx.createBufferSource(), gain = ctx.createGain();
    src.buffer = bufferOf(ctx, n.midi);
    const start = t0 + n.at, end = start + n.sec;
    gain.gain.setValueAtTime(1, start);
    gain.gain.setValueAtTime(1, Math.max(start, end - FADE_SEC));
    gain.gain.linearRampToValueAtTime(0, end);
    src.connect(gain).connect(ctx.destination);
    src.start(start);
    src.stop(end + 0.01);
    src.onended = () => gain.disconnect();
    return { src, gain };
  });
  return () => {
    const now = ctx.currentTime;
    for (const { src, gain } of voices) {
      gain.gain.cancelScheduledValues(now);
      gain.gain.setTargetAtTime(0, now, FADE_SEC / 3);
      try { src.stop(now + FADE_SEC * 2); } catch { /* It is over already. */ }
    }
  };
}

/** Plays them now. `sec` is when the last one has left the speaker. */
export function playEarNotes(notes: readonly Sound[]): { sec: number; stop: () => void } {
  const ctx = getOutputContext();
  const length = Math.max(0, ...notes.map((n) => n.at + n.sec));
  if (!ctx) return { sec: length, stop: () => {} };
  if (ctx.state !== 'running') resumeOutputAudio(true);
  const stop = scheduleEarNotes(ctx, notes, ctx.currentTime + LEAD_SEC);
  return { sec: length + LEAD_SEC + (ctx.outputLatency || 0), stop };
}
