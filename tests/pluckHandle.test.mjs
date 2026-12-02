// A replay must not stack copies of the phrase: playPlucks returns a handle whose stop() fades the phrase out (~30 ms) and every
// node is disconnected once its note ends or is stopped. Interval ear's "Hear again" stops the previous phrase before sounding.

import { readFileSync } from 'node:fs';

let failures = 0;
const check = (l, ok, d) => { if (!ok) failures++; console.log(`  ${ok ? 'ok  ' : 'FAIL'}  ${l}${!ok && d ? ' — ' + d : ''}`); };

const sources = [];
const gains = [];
class FakeParam {
  constructor() { this.value = 0; this.events = []; }
  cancelScheduledValues(t) { this.events.push(['cancel', t]); }
  setValueAtTime(v, t) { this.events.push(['set', v, t]); }
  linearRampToValueAtTime(v, t) { this.events.push(['ramp', v, t]); }
}
class FakeNode {
  constructor() { this.connected = false; this.to = null; }
  connect(n) { this.connected = true; this.to = n; return n; }
  disconnect() { this.connected = false; }
}
class FakeAudioContext {
  constructor() { this.state = 'running'; this.sampleRate = 8000; this.currentTime = 10; this.destination = new FakeNode(); }
  addEventListener() {}
  resume() { return Promise.resolve(); }
  createBuffer(_c, n) { return { copyToChannel() {}, length: n }; }
  createBufferSource() {
    const n = new FakeNode();
    n.startAt = null; n.stopAt = null; n.onended = null;
    n.start = (t) => { n.startAt = t; };
    n.stop = (t) => { n.stopAt = t; };
    sources.push(n);
    return n;
  }
  createGain() { const n = new FakeNode(); n.gain = new FakeParam(); n.gain.value = 0.5; gains.push(n); return n; }
}
globalThis.window = globalThis;
globalThis.document = { addEventListener() {}, removeEventListener() {} };
globalThis.AudioContext = FakeAudioContext;

const { playPlucks, PLUCK_FADE_SEC } = await import('../src/audio/pluck.ts');
const { getOutputContext } = await import('../src/audio/outputContext.ts');
const out = getOutputContext();

console.log('\nThe handle\n');
{
  const h = playPlucks([{ hz: 220, at: 0 }, { hz: 330, at: 0.9 }]);
  check('returns a handle with the phrase length', h && h.seconds === 0.9 + 1.6 && typeof h.stop === 'function');
  check('two notes, two sources, all connected', sources.length === 2 && sources.every((s) => s.connected));

  out.currentTime = 10.2; // the first note is sounding, the second is still ahead (starts at 10.95)
  h.stop();
  const [a, b] = sources;
  const ga = gains[0].gain;
  check('a sounding note ramps to 0 over ~30 ms', ga.events.some((e) => e[0] === 'ramp' && e[1] === 0 && Math.abs(e[2] - (10.2 + PLUCK_FADE_SEC)) < 1e-9), JSON.stringify(ga.events));
  check('and is stopped just after the fade', a.stopAt > 10.2 + PLUCK_FADE_SEC && a.stopAt < 10.2 + 0.06);
  check('a note that has not started is cancelled and released at once', b.stopAt === 0 && !b.connected && !gains[1].connected);
  check('the sounding note releases its nodes when it ends, not before', a.connected);
  a.onended();
  check('onended disconnects source and gain', !a.connected && !gains[0].connected);
  let threw = false;
  try { h.stop(); a.onended(); } catch { threw = true; }
  check('stop() twice, and onended after stop, are harmless', !threw);
}

console.log('\nA phrase that plays out leaves nothing behind\n');
{
  sources.length = 0; gains.length = 0;
  playPlucks([{ hz: 440, at: 0 }]);
  sources[0].onended();
  check('natural end disconnects', !sources[0].connected && !gains[0].connected);
}

console.log('\nThe drill uses it\n');
{
  const src = readFileSync(new URL('../src/components/practice/IntervalEar.tsx', import.meta.url), 'utf8');
  check('every sound() call goes through the drill\'s voice ref', !/[^.\w]sound\((q|\))/.test(src) && (src.match(/sound\(voice,/g) ?? []).length === 3);
  check('the previous phrase is stopped before a new one starts', /voice\.current\?\.stop\(\);\s*voice\.current = null;\s*const \[root/.test(src));
  check('finishing and unmounting stop the phrase', (src.match(/voice\.current\?\.stop\(\)/g) ?? []).length >= 3);
}

process.exit(failures ? 1 : 0);
