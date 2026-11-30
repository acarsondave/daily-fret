// A voice that cannot be heard must never hold the drill (and its metronome).
//
// The coached session awaits the coach's lines before it starts a drill. Before,
// a manifest or clip request that stalled (no signal, a lie-fi connection, a
// pack not downloaded yet) held that await for up to 10 s per clip, and a failed
// manifest was remembered for the whole session. Here the network is a fetch
// that never answers and an audio element that never loads, and the lines have
// to give up quickly and quietly.

import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

let failures = 0;
const check = (l, ok, d) => { if (!ok) failures++; console.log(`  ${ok ? 'ok  ' : 'FAIL'}  ${l}${d ? ' — ' + d : ''}`); };

// Node has no import.meta.env; Vite substitutes the base path at build time.
const src = readFileSync(new URL('../src/audio/coachVoice.ts', import.meta.url), 'utf8')
  .replace("import.meta.env.BASE_URL ?? '/'", "'/'");
const dir = mkdtempSync(join(tmpdir(), 'df-voice-'));
const load = async (tag) => {
  const file = join(dir, `coachVoice-${tag}.ts`);
  writeFileSync(file, src);
  return import(pathToFileURL(file).href);
};

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) };
let online = false;
Object.defineProperty(globalThis, 'navigator', { value: { get onLine() { return online; } }, configurable: true });

let manifestBody = null; // null: the request hangs until aborted
let fetches = 0;
globalThis.fetch = (url, opts = {}) => {
  fetches += 1;
  if (manifestBody) return Promise.resolve({ ok: true, json: async () => manifestBody });
  return new Promise((_, reject) => opts.signal?.addEventListener('abort', () => reject(new Error('aborted'))));
};
// An element whose media never loads: no metadata, no error, nothing.
globalThis.Audio = class {
  readyState = 0; duration = NaN; volume = 1; preload = '';
  pause() {} load() {} play() { return new Promise(() => {}); }
};

const timed = async (fn) => { const t = Date.now(); const r = await fn(); return [r, Date.now() - t]; };

console.log('\nOffline, nothing answers\n');
{
  const v = await load('offline');
  const [a, ms1] = await timed(() => v.speak('count-in'));
  check('a line gives up fast when the manifest cannot be read', a === false && ms1 < 1500, `${ms1} ms`);
  const [b, ms2] = await timed(() => v.speak('done'));
  check('the next line does not pay for it again', b === false && ms2 < 100, `${ms2} ms`);
  const [c, ms3] = await timed(() => v.announceDrill('Spider Exercises'));
  check('naming a drill is just as quick', c === false && ms3 < 100, `${ms3} ms`);
}

console.log('\nManifest present, clip never loads, offline\n');
{
  manifestBody = { counts: { 'count-in': 3, done: 3 }, names: [] };
  const v = await load('clip');
  const [r, ms] = await timed(() => v.speak('count-in'));
  check('a missing clip frees the queue within the start watchdog (1.8 s)', r === false && ms >= 1500 && ms < 2400, `${ms} ms`);
  const [r2, ms2] = await timed(() => v.speak('done'));
  check('and the line after it is not wedged behind it', r2 === false && ms2 < 2400, `${ms2} ms`);
}

console.log('\nOnline, but the manifest request hangs\n');
{
  manifestBody = null;
  online = true;
  const v = await load('lie');
  const [r, ms] = await timed(() => v.speak('count-in'));
  check('the wait is bounded at about 3 s', r === false && ms >= 2500 && ms < 4000, `${ms} ms`);
  const before = fetches;
  const [, ms2] = await timed(() => v.speak('done'));
  check('and is not repeated for the following line', ms2 < 100 && fetches === before, `${ms2} ms`);
}

console.log('\nInterrupted lead-in does not play the name\n');
{
  const played = [];
  const RealAudio = globalThis.Audio;
  globalThis.Audio = class {
    readyState = 0; duration = NaN; volume = 1; preload = ''; src = '';
    pause() {} load() {}
    play() {
      played.push(this.src);
      setTimeout(() => { this.readyState = 1; this.duration = 0.3; this.onloadedmetadata?.(); }, 5);
      this.timer = setTimeout(() => this.onended?.(), 300);
      return Promise.resolve();
    }
  };
  manifestBody = { counts: { 'name-lead': 1, 'up-next': 1 }, names: ['spider-exercises'] };
  const v = await load('interrupt');
  const run = v.announceDrill('Spider Exercises');
  await new Promise((r) => setTimeout(r, 80));
  v.stopVoice(); // what the session's intro budget does
  const r = await run;
  await new Promise((r2) => setTimeout(r2, 100));
  check('announceDrill reports false when the lead-in was interrupted', r === false);
  check('and the name clip was never started', !played.some((u) => u.includes('name-spider')), played.join());
  const ok = await v.announceDrill('Spider Exercises');
  check('uninterrupted, it still names the drill', ok === true && played.some((u) => u.includes('name-spider')), played.join());
  globalThis.Audio = RealAudio;
}

console.log('\nHTTP-cache warming vs the service worker\n');
{
  manifestBody = { counts: { 'count-in': 3 }, names: ['a'] };
  online = true;
  const warmed = async (tag) => {
    const v = await load(tag);
    await v.speak('count-in', true).catch(() => {}); // loads the manifest
    const before = fetches;
    v.preloadCoachVoice();
    await new Promise((r) => setTimeout(r, 50));
    return fetches - before;
  };
  navigator.serviceWorker = {}; // supported, still installing: no controller yet
  const withSw = await warmed('sw');
  delete navigator.serviceWorker;
  const noSw = await warmed('nosw');
  check('no per-clip warming when a service worker is supported', withSw <= 1, `${withSw} fetches`);
  check('without one the clips are still warmed', noSw > 3, `${noSw} fetches`);
}

console.log(failures ? `\n${failures} FAILED\n` : '\nall passed\n');
process.exit(failures ? 1 : 0);
