// VENDORED from github.com/acarsondave/ear-engine @ 4f3aa7df2cc2 (realtime-3). Do not edit: run scripts/sync-ear-engine.mjs.
export * from './events';
export * from './music';
export { YinPitchTracker, type YinOptions } from './pitch/yin';
export { NoteSegmenter, type SegmenterOptions } from './pitch/segmenter';
export { EnergyOnsetDetector, type OnsetOptions } from './pitch/onset';
export { PitchTracker, TRACKER_PRESETS, type PitchTrackerOptions, type PitchAlgorithm } from './pitch/tracker';
export { FFT } from './pitch/fft';
export { MonophonicStream, type MonophonicStreamOptions } from './pitch/stream';
export * from './checks';
export { decodeWav, toMono, encodeWav16, type DecodedAudio } from './audio/wav';
export { resample } from './audio/resample';
export {
  transcribe, runBasicPitch, notesToEvents, chromaFrames, silenceEvents, BASIC_PITCH_MODEL,
  type BasicPitchRuntime, type TranscribeOptions,
} from './transcribe/basic-pitch';
export {
  decodeNotes, modelFramesToTime, DEFAULT_DECODE_PARAMS, WINDOW_SAMPLES, FRAMES_PER_WINDOW,
  type DecodeParams, type ModelOutput, type RawNote,
} from './transcribe/decode';
