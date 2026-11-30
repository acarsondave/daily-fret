// public/sw-extra.js, run against a stub service-worker scope: the old runtime
// caches are deleted on activate, and Range requests for audio are answered from
// the cache as 206 (what Safari needs), while everything else is left alone.

import { readFileSync } from 'node:fs';

let failures = 0;
const check = (l, ok, d) => { if (!ok) failures++; console.log(`  ${ok ? 'ok  ' : 'FAIL'}  ${l}${d ? ' — ' + d : ''}`); };

const listeners = {};
const deleted = [];
const bytes = Uint8Array.from({ length: 1000 }, (_, i) => i % 251);
const cached = new Response(bytes, { headers: { 'Content-Type': 'audio/mpeg' } });
const scope = {
  registration: { scope: 'https://x.test/' },
  location: { origin: 'https://x.test' },
  addEventListener: (t, fn) => { listeners[t] = fn; },
};
const stale = new Response(new Uint8Array(1000).fill(7), { headers: { 'Content-Type': 'audio/mpeg' } });
const precache = { match: async (url) => (url === '/coach/done-01.mp3' ? cached.clone() : undefined) };
const other = { match: async () => stale.clone() }; // an old build's cache must never be consulted
const cachesStub = {
  delete: async (n) => { deleted.push(n); return true; },
  keys: async () => ['coach-old', 'workbox-precache-v2-https://x.test/'],
  open: async (n) => (n.startsWith('workbox-precache') ? precache : other),
  match: async () => stale.clone(),
};
new Function('self', 'caches', readFileSync(new URL('../public/sw-extra.js', import.meta.url), 'utf8'))(scope, cachesStub);

console.log('\nActivate\n');
{
  let waited;
  listeners.activate({ waitUntil: (p) => { waited = p; } });
  await waited;
  check('the old runtime caches are deleted', deleted.sort().join() === 'coach-manifest,coach-voice', deleted.join());
}

const fetchEvent = (url, headers = {}, method = 'GET') => {
  let answer;
  const request = new Request(url, { method, headers });
  listeners.fetch({ request, respondWith: (p) => { answer = p; } });
  return answer;
};

console.log('\nRange requests\n');
{
  const r = await fetchEvent('https://x.test/coach/done-01.mp3', { Range: 'bytes=10-19' });
  const body = new Uint8Array(await r.arrayBuffer());
  check('a range is a 206 with the exact slice', r.status === 206 && body.length === 10 && body[0] === 10 && r.headers.get('content-range') === 'bytes 10-19/1000');
  const open = await fetchEvent('https://x.test/coach/done-01.mp3', { Range: 'bytes=990-' });
  check('an open-ended range runs to the end', (await open.arrayBuffer()).byteLength === 10);
  const suffix = await fetchEvent('https://x.test/coach/done-01.mp3', { Range: 'bytes=-5' });
  check('a suffix range is the last bytes', (await suffix.arrayBuffer()).byteLength === 5);
  const bad = await fetchEvent('https://x.test/coach/done-01.mp3', { Range: 'bytes=5000-' });
  check('an unsatisfiable range is a 416', bad.status === 416);
  const multi = fetchEvent('https://x.test/coach/done-01.mp3', { Range: 'bytes=0-1,5-9' });
  check('multiple ranges are ignored (full 200 from Workbox), not 416', multi === undefined);
  const inverted = fetchEvent('https://x.test/coach/done-01.mp3', { Range: 'bytes=9-2' });
  check('an end before the start is ignored, not 416', inverted === undefined);
  const fromPrecache = await fetchEvent('https://x.test/coach/done-01.mp3', { Range: 'bytes=0-0' });
  check('answers from the precache entry, not another cache', (new Uint8Array(await fromPrecache.arrayBuffer()))[0] === 0);
  check('a request without Range is left to Workbox', fetchEvent('https://x.test/coach/done-01.mp3') === undefined);
  check('a non-audio request is left alone', fetchEvent('https://x.test/assets/a.js', { Range: 'bytes=0-1' }) === undefined);
  check('another origin is left alone', fetchEvent('https://other.test/coach/done-01.mp3', { Range: 'bytes=0-1' }) === undefined);
}

console.log(failures ? `\n${failures} FAILED\n` : '\nall passed\n');
process.exit(failures ? 1 : 0);
