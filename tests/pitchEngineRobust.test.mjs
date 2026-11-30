// Engine adapter robustness: any sample rate, a failed start that must not leak the mic, and the second-note window.
import { EnginePitchDetector, createPitchSource, trackerSizing } from '../src/audio/enginePitch.ts';
import { agreedSecondNote } from '../src/audio/secondNote.ts';
import { readFileSync, writeFileSync, rmSync } from 'node:fs';
import { midiToHz } from '../src/audio/tuning.ts';

let bad = 0;
const check = (label, ok, detail) => { if (!ok) { bad++; console.log(`  FAIL  ${label}${detail ? ' — ' + detail : ''}`); } else console.log(`  ok    ${label}${detail ? ' — ' + detail : ''}`); };

console.log('\n1. Any sample rate\n');
function pluck(f, sr, secs) {
  const n = Math.round(sr * secs), s = new Float32Array(n);
  for (let i = 0; i < n; i++) { const t = i / sr; let v = 0; for (let h = 1; h <= 6; h++) v += Math.sin(2 * Math.PI * f * h * t) / h; s[i] = 0.4 * v; }
  return s;
}
for (const sr of [8000, 22050, 44100, 48000, 88200, 96000]) {
  let det = null, err = null;
  try { det = createPitchSource(sr, true); } catch (e) { err = e; }
  check(`${sr} Hz: a source is built`, !err && det);
  if (!det) continue;
  check(`${sr} Hz: it is the engine, not the fallback`, det.kind === 'engine');
  const sz = trackerSizing(sr);
  check(`${sr} Hz: frame ${sz.frameSize} is a power of two and window is 20-100 ms`, (sz.frameSize & (sz.frameSize - 1)) === 0 && sz.frameSize / sr > 0.02 && sz.frameSize / sr < 0.1);
  // A2 (110 Hz) is below Nyquist-limited reach at 8 kHz? no: 8 kHz handles it fine
  const f0 = midiToHz(45);
  const sig = pluck(f0, sr, 1.5);
  let hz = [];
  for (let i = 0; i + 1024 <= sig.length; i += 1024) for (const r of det.push(sig.subarray(i, i + 1024))) if (r.hz !== null && r.clarity > 0.75) hz.push(r.hz);
  const mid = hz.sort((a, b) => a - b)[hz.length >> 1];
  check(`${sr} Hz: tracks A2`, hz.length > 5 && Math.abs(1200 * Math.log2(mid / f0)) < 20, mid ? mid.toFixed(2) : 'no readings');
}
{
  // a rate the tracker refuses outright: the engine constructor throws, the factory falls back and never throws
  let direct = false;
  try { new EnginePitchDetector(100); } catch { direct = true; }
  let src = null, fErr = null;
  try { src = createPitchSource(100, true); } catch (e) { fErr = e; }
  check('the engine constructor refuses 100 Hz', direct);
  check('the factory falls back to the in-house detector instead of throwing', !fErr && src?.kind === 'legacy', fErr ? fErr.message : src?.kind);
}

console.log('\n2. A failed start tears the mic down (micStream onReady inside the try)\n');
{
  let tracksStopped = 0, ctxClosed = 0;
  const track = { stop() { tracksStopped++; }, kind: 'audio' };
  const stream = { getTracks: () => [track], getAudioTracks: () => [track] };
  Object.defineProperty(globalThis, 'navigator', { value: { mediaDevices: { getUserMedia: async () => stream }, userAgent: 'node' }, configurable: true });
  globalThis.window = globalThis;
  globalThis.document = { addEventListener() {}, removeEventListener() {}, hidden: false };
  globalThis.AudioContext = class {
    constructor() { this.sampleRate = 96000; this.state = 'running'; this.audioWorklet = { addModule: async () => {} }; this.destination = {}; }
    async close() { ctxClosed++; }
    async resume() {}
    addEventListener() {}
    removeEventListener() {}
    createMediaStreamSource() { return { connect() {}, disconnect() {} }; }
    createGain() { return { gain: {}, connect() {}, disconnect() {} }; }
  };
  globalThis.AudioWorkletNode = class { constructor() { this.port = {}; } connect() {} disconnect() {} };
  // micStream.ts reads Vite's import.meta.env, which Node does not have: test a copy with that one constant fixed.
  const copy = new URL('../src/audio/micStreamUnderTest.ts', import.meta.url);
  writeFileSync(copy, readFileSync(new URL('../src/audio/micStream.ts', import.meta.url), 'utf8').replace('import.meta.env.BASE_URL', "'/'"));
  let MicStream;
  try { ({ MicStream } = await import(copy.href)); } finally { rmSync(copy); }
  const mic = new MicStream();
  let thrown = null;
  try { await mic.start({ onReady: () => { throw new Error('detector refused the rate'); }, onFrame() {} }); } catch (e) { thrown = e; }
  check('start rejects when onReady throws', thrown !== null);
  check('the mic track was stopped', tracksStopped === 1, `tracks stopped ${tracksStopped}`);
  check('the AudioContext was closed', ctxClosed === 1, `contexts closed ${ctxClosed}`);
}

console.log('\n3. Second-note guard is live from the first firm reading\n');
{
  const W = 13, SHARE = 0.6, MIN = 6;
  const sec = [];
  let firstFlag = null, legacyFirst = null;
  for (let k = 1; k <= W; k++) {
    sec.push(4); // every reading flags a second string at 4x (low E + high E)
    if (firstFlag === null && agreedSecondNote(sec, SHARE, W, MIN) === 4) firstFlag = k;
    if (legacyFirst === null && sec.length >= Math.ceil(SHARE * W) ) legacyFirst = k;
  }
  check('engine window (13): flagged exactly at the first firm reading (6), not 8', firstFlag === MIN, `first flag at reading ${firstFlag}; the old rule needed ${legacyFirst}`);
  const sec5 = [];
  let f5 = null;
  for (let k = 1; k <= 5; k++) { sec5.push(3); if (f5 === null && agreedSecondNote(sec5, SHARE, 5, 3) === 3) f5 = k; }
  check('legacy window (5): flagged at or before its first firm reading (3)', f5 !== null && f5 <= 3, `first flag at reading ${f5}`);
  check('a single stray flag is still not evidence', agreedSecondNote([null, null, 4, null, null, null], SHARE, 13) === null && agreedSecondNote([4], SHARE, 13) === null);
  check('flags split across multiples do not agree', agreedSecondNote([2, 3, 4, 2, 3, 4], SHARE, 13) === null);
  check('a full window still needs 8 of 13', agreedSecondNote([4, 4, 4, 4, 4, 4, 4, null, null, null, null, null, null], SHARE, 13) === null && agreedSecondNote([4, 4, 4, 4, 4, 4, 4, 4, null, null, null, null, null], SHARE, 13) === 4);
}

{
  // the real thing: low E and high E plucked together, through both detectors, with the hook's window arithmetic
  const SM = { legacy: { window: 232, minSamples: 139 }, engine: { window: 140, minSamples: 70 } };
  for (const engine of [true, false]) for (const sr of [44100, 48000]) {
    const a = pluck(82.41, sr, 1.5), b = pluck(329.63, sr, 1.5);
    const sig = new Float32Array(sr * 2);
    sig.set(a.map((v, i) => v + b[i]), Math.floor(sr * 0.2));
    const src = createPitchSource(sr, engine);
    const W = engine ? Math.max(3, Math.round(SM.engine.window / src.hopMs)) : 5;
    const MS = engine ? Math.max(2, Math.round(SM.engine.minSamples / src.hopMs)) : 3;
    const hist = [], sec = [];
    let firstFirm = null, firstFlag = null;
    for (let i = 0; i + 1024 <= sig.length; i += 1024) for (const f of src.push(sig.subarray(i, i + 1024))) {
      if (f.hz === null || f.clarity < 0.75) continue;
      hist.push(f.hz); sec.push(f.secondNoteAt);
      while (hist.length > W) hist.shift();
      while (sec.length > W) sec.shift();
      if (hist.length >= MS && firstFirm === null) firstFirm = hist.length;
      if (firstFlag === null && agreedSecondNote(sec, 0.6, W, MS) !== null) firstFlag = hist.length;
    }
    check(`${engine ? 'engine' : 'legacy'} ${sr}: low E + high E flagged by the first firm reading`, firstFlag !== null && firstFlag <= firstFirm, `flag at ${firstFlag}, firm at ${firstFirm}`);
  }
  const hook = readFileSync(new URL('../src/hooks/usePitchDetector.ts', import.meta.url), 'utf8');
  check('the hook stops the mic in its start() catch', /catch \(err\) \{[\s\S]{0,400}mic\.stop\(\)/.test(hook));
}

console.log('\n4. Second-note spectrum is not recomputed per reading\n');
{
  const sr = 48000;
  const det = new EnginePitchDetector(sr);
  let ffts = 0;
  const orig = det.computeSpectrum.bind(det);
  det.computeSpectrum = () => { ffts++; orig(); };
  const sig = pluck(82.41, sr, 3);
  let readings = 0;
  for (let i = 0; i + 1024 <= sig.length; i += 1024) readings += det.push(sig.subarray(i, i + 1024)).length;
  const seconds = sig.length / sr;
  check('at most ~22 spectra per second of audio', ffts / seconds <= 23, `${(ffts / seconds).toFixed(1)}/s for ${(readings / seconds).toFixed(0)} readings/s`);
}

console.log(bad ? `\n${bad} FAILED\n` : '\nall passed\n');
process.exit(bad ? 1 : 0);
