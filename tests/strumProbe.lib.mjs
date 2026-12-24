// The strum-pattern drill against the metronome, end to end, on synthesised
// takes whose answers are known. The machinery behind tests/strumProbe.test.mjs.
//
// Every stage between the speaker and the score is driven with the shipping
// code: the metronome's own click voices and its heard-phase arithmetic, the
// TimingAnalyser, fitBeatGrid, the drill's clock (DrillClock and
// onsetsBeforeDeal, src/lib/strumClock.ts) and matchPattern. What is synthesised
// is only what a browser and a room add, and each of those is a parameter:
//
//   - output latency, either reported by the browser or, as on WebKit which
//     only has baseLatency, reported as a few milliseconds
//   - input latency, never reported
//   - frame delivery: a 1024-sample worklet frame reaches the page 1-4 ms after
//     its last sample was captured, with an occasional 20-80 ms main-thread stall
//   - the output context's clock, read in render-quantum steps
//   - sample rate; input level, nominal or +14 dB into a soft clip
//   - strummed chords that ring until each string is struck again, strings
//     spread 10-30 ms, up strums quieter and on the top four strings only
//   - a player on time, leaning, or jittering
//
// Levels are set from the author's own sessions (see LEVELS below), and every
// random number comes from a seeded generator, so a run is reproducible.

import { parsePattern, matchPattern, summarisePattern } from '../src/lib/strumPattern.ts';
import { TimingAnalyser, TIMING_FRAME_SIZE } from '../src/audio/timing.ts';
import { renderClick, VOICES, accentFor, heardPhase } from '../src/audio/metronome.ts';
import { fitBeatGrid } from '../src/lib/strumTiming.ts';
import { DrillClock, onsetsBeforeDeal } from '../src/lib/strumClock.ts';

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const gauss = (r) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
export const mean = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : NaN);
export const sd = (xs) => {
  if (xs.length < 2) return 0;
  const m = mean(xs);
  return Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / (xs.length - 1));
};

// --- the take --------------------------------------------------------------

// G major, low string first.
const CHORD_HZ = [98.0, 123.47, 146.83, 196.0, 246.94, 392.0];
export const BEATS_PER_BAR = 4;
export const LEAD_S = 0.4;
export const PASSES = 4;
// Bars of click before the player starts. The deal opens on the first bar line
// after the grid is fitted and the player has started.
export const STRUM_FROM_BAR = 1;
export const BARS = 9;

/**
 * Input levels, from the author's sessions.
 *
 * Nominal is the 6 Dec input (48 kHz device): chord-drill frames ran at an rms
 * median of 0.018-0.025. Hot is the 7 Dec input (44.1 kHz device), about five
 * times that, rms median 0.10: +14 dB. The soft clip is a tanh, so +14 dB only
 * flattens the very top of a downstroke, matching 7 Dec's 6 frames at full
 * scale in 17 053.
 *
 * The click's level at the microphone is the one figure the sessions only give
 * indirectly. On 7 Dec (hot) the drill heard 148 of 181 clicks, and the 33 it
 * missed were 30 on two alternate beats of the bar, the quietest voice: the
 * click there sat at the detector's floor. CLICK_GAIN is set so the probe
 * reproduces that at +14 dB on the code the sessions ran, and is then the same
 * click at nominal level.
 */
export const LEVELS = { strumAmp: 0.034, clickGain: 0.072, hotDb: 14 };

/** One string plucked at `start`, ringing until `stop` (sample indices). */
function pluck(out, rate, start, stop, hz, amp, string, r) {
  const tauBase = 1.6 * Math.pow(0.88, string);
  const comps = [];
  for (let k = 1; k <= 6; k++) {
    const f = hz * k;
    if (f > rate / 2 - 500) break;
    const a = amp / Math.pow(k, 1.2);
    const tau = tauBase / Math.pow(k, 0.6);
    comps.push({ f, a, tau });
    // Real strings beat: two polarisations a hair apart, which puts a slow
    // ripple on a ringing chord's level.
    if (k <= 2) comps.push({ f: f + 0.8 + 2 * r(), a: a * 0.5, tau: tau * 0.8 });
  }
  const end = Math.min(out.length, stop);
  const fade = Math.round(0.006 * rate);
  for (const c of comps) {
    const w = (2 * Math.PI * c.f) / rate;
    const cw = Math.cos(w);
    const sw = Math.sin(w);
    const ph = r() * 6.283;
    let re = Math.cos(ph);
    let im = Math.sin(ph);
    const decay = Math.exp(-1 / (c.tau * rate));
    let level = c.a;
    for (let i = start; i < end + fade && i < out.length; i++) {
      const g = i < end ? 1 : 1 - (i - end) / fade;
      out[i] += level * g * im;
      const nre = re * cw - im * sw;
      im = re * sw + im * cw;
      re = nre;
      level *= decay;
      if (level < 1e-6) break;
    }
  }
  // The pick itself: a few milliseconds of broadband scrape.
  const n = Math.round(0.004 * rate);
  for (let i = 0; i < n && start + i < out.length; i++) {
    out[start + i] += amp * 0.25 * (r() * 2 - 1) * (1 - i / n);
  }
}

export const PLAYERS = [
  { name: 'on time', lean: 0, jitter: 0 },
  { name: 'jitter 15', lean: 0, jitter: 15 },
  { name: 'lean -20', lean: -20, jitter: 0 },
  { name: 'lean +20', lean: 20, jitter: 0 },
  { name: 'lean -40', lean: -40, jitter: 0 },
  { name: 'lean +40', lean: 40, jitter: 0 },
];

export function renderTake({ rate, bpm, source, player, hot, seed, levels = LEVELS }) {
  const pattern = parsePattern(source);
  const r = rng(seed);
  const P = 60 / bpm;
  const beats = BARS * BEATS_PER_BAR;
  const total = Math.ceil((LEAD_S + beats * P + 1.5) * rate);
  const dry = new Float32Array(total);

  // Every stroke first, so each string knows when it is struck next.
  const strokes = [];
  const slotS = P / pattern.slotsPerBeat;
  const barsPerPass = pattern.slots.length / (pattern.slotsPerBeat * BEATS_PER_BAR);
  for (let bar = STRUM_FROM_BAR; bar < BARS - 1; bar += barsPerPass) {
    pattern.slots.forEach((stroke, slot) => {
      if (stroke !== 'D' && stroke !== 'U') return;
      const ideal = LEAD_S + bar * BEATS_PER_BAR * P + slot * slotS;
      const offsetMs = player.lean + player.jitter * gauss(r);
      strokes.push({
        dir: stroke,
        bar,
        slot,
        ideal,
        at: ideal + offsetMs / 1000,
        offsetMs,
        spreadMs: 10 + 20 * r(),
        amp: (stroke === 'D' ? 1 : 0.55) * (0.9 + 0.2 * r()),
      });
    });
  }
  const hits = [];
  for (const s of strokes) {
    const order = s.dir === 'D' ? [0, 1, 2, 3, 4, 5] : [5, 4, 3, 2];
    const spread = s.dir === 'D' ? s.spreadMs : s.spreadMs * 0.6;
    order.forEach((string, i) => {
      const t = s.at + ((i / (order.length - 1)) * spread) / 1000;
      hits.push({ string, start: Math.round(t * rate), amp: (levels.strumAmp * s.amp) / Math.sqrt(order.length) });
    });
  }
  hits.sort((a, b) => a.start - b.start);
  for (let i = 0; i < hits.length; i++) {
    const h = hits[i];
    const next = hits.slice(i + 1).find((x) => x.string === h.string);
    pluck(dry, rate, h.start, next ? next.start : total, CHORD_HZ[h.string], h.amp, h.string, r);
  }

  const clicks = [];
  for (let b = 0; b < beats; b += 1) {
    const at = LEAD_S + b * P;
    const voice = accentFor(b, BEATS_PER_BAR);
    clicks.push({ at, voice });
    const s = renderClick(VOICES[voice], rate, r);
    const start = Math.round(at * rate);
    for (let i = 0; i < s.length && start + i < total; i += 1) dry[start + i] += levels.clickGain * s[i];
  }
  for (let i = 0; i < total; i += 1) dry[i] += 0.0004 * (r() * 2 - 1);
  if (hot) {
    const g = Math.pow(10, levels.hotDb / 20);
    for (let i = 0; i < total; i += 1) dry[i] = Math.tanh(g * dry[i]);
  }
  return { audio: dry, pattern, strokes, clicks, P, rate };
}

/** rms per analyser frame while the player is strumming: median and the share at full scale. */
export function levelOf(take) {
  const n = TIMING_FRAME_SIZE;
  const from = Math.floor((take.strokes[0].at * take.rate) / n);
  const to = Math.floor((take.strokes[take.strokes.length - 1].at * take.rate) / n);
  const rms = [];
  let clipped = 0;
  for (let f = from; f < to; f++) {
    let s = 0;
    let peak = 0;
    for (let i = f * n; i < (f + 1) * n; i++) {
      s += take.audio[i] ** 2;
      peak = Math.max(peak, Math.abs(take.audio[i]));
    }
    rms.push(Math.sqrt(s / n));
    if (peak >= 0.99) clipped += 1;
  }
  rms.sort((a, b) => a - b);
  return { median: rms[rms.length >> 1], clipped, frames: rms.length };
}

/** The analyser over the take, keeping the frame each report came out of. */
export function analyse(take) {
  const strums = [];
  const clicks = [];
  const frameEnds = [];
  let frame = 0;
  const a = new TimingAnalyser({
    sampleRate: take.rate,
    onStrum: (o) => strums.push({ at: o.at, frame }),
    onClick: (o) => clicks.push({ at: o.at, frame }),
    onLevel: (l) => frameEnds.push(l.at),
  });
  const frames = Math.floor(take.audio.length / TIMING_FRAME_SIZE);
  for (; frame < frames; frame += 1) {
    a.processFrame(take.audio.subarray(frame * TIMING_FRAME_SIZE, (frame + 1) * TIMING_FRAME_SIZE));
  }
  return { strums, clicks, frames, frameEnds };
}

// --- detection against ground truth ----------------------------------------

/** Strokes the analyser lost, strums it invented, and clicks it did not hear. */
export function detection(take, heard) {
  const used = new Set();
  const missed = { D: 0, U: 0 };
  for (const s of take.strokes) {
    let best = -1;
    let bestD = Infinity;
    heard.strums.forEach((h, i) => {
      if (used.has(i)) return;
      const d = h.at - s.at;
      if (d > -0.03 && d < 0.08 && Math.abs(d) < bestD) {
        bestD = Math.abs(d);
        best = i;
      }
    });
    if (best < 0) missed[s.dir] += 1;
    else used.add(best);
  }
  const first = take.strokes[0].at - 0.1;
  const extras = heard.strums.filter((h, i) => !used.has(i) && h.at > first).length;
  const clickHeard = (c) => heard.clicks.some((h) => Math.abs(h.at - c.at) < 0.02);
  const clicksMissed = take.clicks.filter((c) => !clickHeard(c)).length;
  const clicksFalse = heard.clicks.filter((h) => !take.clicks.some((c) => Math.abs(h.at - c.at) < 0.02)).length;
  return { missed, misses: missed.D + missed.U, extras, clicksMissed, clicksFalse };
}

// --- the drill, on two clocks ------------------------------------------------

export const LATENCIES = [];
for (const out of [10, 40, 150, 250]) {
  for (const reported of [true, false]) {
    for (const input of [10, 40]) LATENCIES.push({ out, reported, input });
  }
}
const TICK_MS = 40;
const SCHEDULE_AHEAD_S = 0.1;

/**
 * Replays the drill over one analysed take, as StrumPatterns does it: analyser
 * reports reach the page frame by frame, the run loop ticks every 40 ms and
 * opens a deal on the first bar line it sees once a grid is fitted, and the deal
 * is scored when it closes, against the grid as it stands then.
 */
export function runDrill(take, heard, lat, seed) {
  const r = rng(seed);
  const P = take.P;
  const W_IN0 = 5000; // page ms when the analyser's sample 0 reached the microphone
  const wallOfCapture = (t) => W_IN0 + t * 1000;
  // The output context's zero, placed so that click k, queued for C0 + kP,
  // reaches the microphone a true output latency (plus 1 ms of air) later.
  const C0 = 0.3;
  const W_OUT0 = W_IN0 + (LEAD_S - C0 - lat.out / 1000) * 1000 - 1;
  const reportedOut = lat.reported ? lat.out / 1000 + (r() - 0.5) * 0.02 : 0.005;
  const quantum = seed % 2 ? 512 / 48000 : 128 / 48000;
  const currentTime = (wall) => Math.floor((wall - W_OUT0) / 1000 / quantum) * quantum;
  const phase = (wall) => {
    const now = currentTime(wall);
    const n = Math.max(0, Math.ceil((now + SCHEDULE_AHEAD_S - C0) / P));
    return heardPhase(C0 + n * P, reportedOut, now, P, n, BEATS_PER_BAR);
  };

  // Frame f reaches the page an input latency after its last sample, plus
  // delivery, and never before the frame ahead of it.
  const delivered = [];
  let last = 0;
  for (let f = 0; f < heard.frames; f += 1) {
    const end = ((f + 1) * TIMING_FRAME_SIZE) / take.rate;
    let d = wallOfCapture(end) + lat.input + 1 + 3 * r();
    if (r() < 0.04) d += 20 + 60 * r();
    last = Math.max(last, d);
    delivered.push(last);
  }

  const events = [];
  for (const c of heard.clicks) events.push({ wall: delivered[c.frame], kind: 'click', at: c.at });
  for (const s of heard.strums) events.push({ wall: delivered[s.frame], kind: 'strum', at: s.at });
  for (let f = 0; f < heard.frames; f += 1) events.push({ wall: delivered[f], kind: 'frame', at: heard.frameEnds[f] });
  const endWall = delivered[delivered.length - 1];
  for (let w = W_IN0 + 100; w < endWall; w += TICK_MS + 6 * r()) events.push({ wall: w, kind: 'tick' });
  // Reports inside a frame come out before that frame's level callback.
  const rank = { click: 0, strum: 0, frame: 1, tick: 2 };
  events.sort((a, b) => a.wall - b.wall || rank[a.kind] - rank[b.kind]);

  const barsPerPass = take.pattern.slots.length / (take.pattern.slotsPerBeat * BEATS_PER_BAR);
  const clock = new DrillClock();
  const clicks = [];
  const recent = [];
  let grid = null;
  let deal = null;
  let closed = null;
  for (const e of events) {
    if (closed) break;
    if (e.kind === 'frame') clock.frame(e.at, e.wall);
    else if (e.kind === 'click') {
      clicks.push(e.at);
      // Clocks that anchored on a click report (as the drill once did) take it here.
      clock.click?.(e.at, e.wall);
      grid = fitBeatGrid(clicks, P);
    } else if (e.kind === 'strum') {
      recent.push({ at: e.at, wall: e.wall });
      if (deal && deal.originBeat !== null) deal.onsets.push(e.at);
    } else {
      const ph = phase(e.wall);
      if (!ph || !grid || !clock.anchored) continue;
      const atBar = Math.floor(ph.position / BEATS_PER_BAR);
      const beatInBar = ph.position - atBar * BEATS_PER_BAR;
      if (!deal) {
        if (beatInBar === 0 && atBar >= STRUM_FROM_BAR + 1) {
          const originBeat = clock.barLineBeat(grid, ph, atBar, BEATS_PER_BAR, e.wall);
          deal = {
            bar: atBar,
            originBeat,
            onsets: onsetsBeforeDeal(recent, grid, originBeat, take.pattern.slotsPerBeat),
          };
        }
        continue;
      }
      if (atBar - deal.bar >= PASSES * barsPerPass) closed = { deal, grid };
    }
  }
  if (!closed) return { scored: false, clicksHeard: clicks.length };

  const { deal: d, grid: g } = closed;
  if (d.originBeat === null) return { scored: false, clicksHeard: clicks.length };
  // The grid beat the dealt bar truly starts on: where its click reached the mic.
  const trueOrigin = Math.round((LEAD_S + d.bar * BEATS_PER_BAR * P - g.origin) / g.period);
  const outcomes = matchPattern({ onsets: d.onsets, grid: g, pattern: take.pattern, originBeat: d.originBeat, passes: PASSES });
  const summary = summarisePattern(outcomes, take.pattern);
  const errors = { D: [], U: [] };
  for (const o of outcomes) {
    if (o.kind !== 'hit') continue;
    const bar = d.bar + o.pass * barsPerPass;
    const s = take.strokes.find((x) => x.bar === bar && x.slot === o.slot);
    if (s) errors[s.dir].push(o.offsetMs - s.offsetMs);
  }
  // What the analyser itself made of the dealt bars, so a lost strum can be told
  // apart from one the drill had and dropped.
  const from = LEAD_S + d.bar * BEATS_PER_BAR * P - 0.05;
  const to = from + 0.05 + PASSES * barsPerPass * BEATS_PER_BAR * P;
  const inWindow = take.strokes.filter((x) => x.ideal >= from && x.ideal < to);
  const near = (x) => heard.strums.filter((h) => h.at - x.at > -0.03 && h.at - x.at < 0.08);
  const first = inWindow.find((x) => x.bar === d.bar && x.slot === 0);
  // Strokes the analyser heard and the drill then did not credit.
  const dropped = inWindow.filter((x) => {
    if (near(x).length === 0) return false;
    const o = outcomes.find((y) => y.pass === Math.floor((x.bar - d.bar) / barsPerPass) && y.slot === x.slot);
    return !o || o.kind !== 'hit';
  }).length;
  const heardCount = inWindow.filter((x) => near(x).length > 0).length;
  return {
    scored: true,
    dropped,
    heardCount,
    heardFirst: !!first && near(first).length > 0,
    rotation: d.originBeat - trueOrigin,
    rotated: d.originBeat !== trueOrigin,
    score: summary.score,
    missed: outcomes.filter((o) => o.kind === 'missed').length,
    added: summary.added,
    missedFirst: outcomes.filter((o) => o.pass === 0 && o.slot === 0 && o.kind === 'missed').length,
    errors,
  };
}
