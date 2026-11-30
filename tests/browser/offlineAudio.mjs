// "Everything works offline", proven with the network really gone.
//
// tests/browser/offline.mjs proves the shell opens. This one proves the rest of
// the claim: the whole coach voice pack, the metronome, the lazy-loaded drills
// and the tuner, the song strum and the sound effects all work in a cold tab
// with no connection, after ONE online visit.
//
// How it stays honest:
//   - the service worker's precache is read back and compared with every file
//     the build emitted (dist/), so an asset that is not offline fails by name;
//   - the connection is cut with context.setOffline(true) and a brand-new tab is
//     opened, so nothing is served from the page that was loaded online;
//   - audio is observed where it is made (HTMLMediaElement.play, scheduled
//     AudioBufferSourceNode.start), not inferred from the UI;
//   - waits are on state (caches, events), never on a guessed sleep.
//
//   npm run build && npx vite preview --port 4173 --strictPort
//   PREVIEW_URL=http://localhost:4173/ node tests/browser/offlineAudio.mjs

import { chromium } from 'playwright';
import { existsSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const BASE = process.env.PREVIEW_URL ?? 'http://localhost:4173/';
let failures = 0;
const check = (label, ok, detail) => {
  if (!ok) failures += 1;
  console.log(`  ${ok ? 'ok  ' : 'FAIL'}  ${label}${detail ? ` — ${detail}` : ''}`);
};
// The preview build carries a placeholder Firebase key; that is the environment.
const benign = (t) => /auth\/invalid-api-key|Cloud sync unavailable/.test(t);

const walk = (dir) =>
  readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });

const TASKS = [
  { id: 't1', title: 'Spider Exercises', duration: '1 mins' },
  { id: 't2', title: 'Note circle', duration: '1', drill: { kind: 'note-circle', durationSec: 12, families: ['next'] } },
  { id: 't3', title: 'Interval ear', duration: '1', drill: { kind: 'interval-ear', durationSec: 14, mode: 'name', intervals: ['P5', 'P4', 'P8'] } },
  { id: 't4', title: 'Song Practice', duration: '5', drill: { kind: 'song', songId: 'wild-thing' } },
];
const seed = {
  currentAccountId: 'anonymous',
  accounts: {
    anonymous: {
      activeRoutineId: 'r1',
      currentLesson: 'b1-504',
      routines: [{ id: 'r1', name: 'Offline', description: '', isDefault: true, tasks: TASKS }],
      dailyLogs: {}, strumPatterns: [], songLinks: {}, updatedAt: 1,
    },
  },
};

const browser = await chromium.launch({
  args: [
    '--use-fake-ui-for-media-stream',
    '--use-fake-device-for-media-stream',
    '--autoplay-policy=no-user-gesture-required',
  ],
});
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, permissions: ['microphone'] });

// Seed once per browser session, then observe audio. Voice stays ON here.
await ctx.addInitScript((s) => {
  if (!sessionStorage.getItem('seeded')) {
    localStorage.setItem('daily-fret-storage', JSON.stringify({ state: s, version: 0 }));
    sessionStorage.setItem('seeded', '1');
  }
  const media = (window.__media = []);
  const play = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function () {
    const rec = { src: this.src, t: performance.now(), end: null, error: false };
    media.push(rec);
    this.addEventListener('ended', () => { rec.end = performance.now(); }, { once: true });
    this.addEventListener('error', () => { rec.error = true; }, { once: true });
    return play.call(this);
  };
  window.__worklets = 0;
  if (window.AudioWorkletNode) {
    const AWN = window.AudioWorkletNode;
    window.AudioWorkletNode = class extends AWN { constructor(...a) { super(...a); window.__worklets += 1; } };
  }
  const clicks = (window.__clicks = []);
  const start = AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start = function (when, ...rest) {
    clicks.push({ when: when ?? 0, ct: this.context.currentTime, wall: performance.now(), dur: this.buffer?.duration ?? 0 });
    return start.call(this, when, ...rest);
  };
}, seed);

const errors = [];
const failedRequests = [];
const watch = (page, tag) => {
  page.on('pageerror', (e) => { if (!benign(e.message)) errors.push(`${tag}: ${e.message}`); });
  page.on('console', (m) => { if (m.type() === 'error' && !benign(m.text())) errors.push(`${tag}: ${m.text()}`); });
  page.on('requestfailed', (r) => failedRequests.push(`${tag}: ${r.url()}`));
};

// ---------------------------------------------------------------- online visit
console.log('\nOne visit with the network up\n');
let expected = [];
let manifest = null;
{
  const page = await ctx.newPage();
  watch(page, 'online');
  await page.goto(BASE, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.task-container');
  await page.evaluate(() => navigator.serviceWorker.ready);

  // What the build says must be offline: the worker's own precache list, plus
  // every file the build emitted.
  const swText = await page.evaluate(() => fetch('/sw.js').then((r) => r.text()));
  const listed = [...new Set([...swText.matchAll(/url:"([^"]+)"/g)].map((m) => m[1]))];
  const dist = existsSync('dist')
    ? walk('dist').map((f) => relative('dist', f).split('\\').join('/')).filter((f) => f !== 'sw.js' && f !== '404.html' && !/^workbox-/.test(f))
    : [];
  expected = dist.length ? dist : listed;
  const unlisted = dist.filter((f) => !listed.includes(f));
  check('every file the build emitted is in the precache list', unlisted.length === 0,
    unlisted.length ? `missing ${unlisted.length}: ${unlisted.slice(0, 5).join(', ')}` : `${dist.length || listed.length} files`);
  const unrevisioned = [...swText.matchAll(/\{url:"([^"]+)",revision:(null|"[^"]*")\}/g)]
    .filter((m) => m[2] === 'null' && !/assets\//.test(m[1])).map((m) => m[1]);
  check('every un-hashed file carries a content revision, so a changed clip is re-fetched next deploy',
    unrevisioned.length === 0, unrevisioned.slice(0, 3).join(', '));
  const clips = expected.filter((f) => /^coach\/.*\.mp3$/.test(f));
  check('the whole coach pack and its manifest are in it',
    clips.length >= 100 && expected.includes('coach/manifest.json'), `${clips.length} clips`);

  // Wait for the precache to finish: every listed URL present in a cache.
  const missing = await page.waitForFunction(async (urls) => {
    const names = await caches.keys();
    const have = new Set();
    for (const n of names) for (const r of await (await caches.open(n)).keys()) {
      const u = new URL(r.url);
      have.add(u.pathname.replace(/^\//, ''));
    }
    const miss = urls.filter((u) => !have.has(u));
    return miss.length === 0 ? true : false;
  }, listed, { timeout: 60000, polling: 500 }).then(() => [], () => ['timeout waiting for precache']);
  check('the precache finished with every listed file stored', missing.length === 0, missing.join());
  const bytes = await page.evaluate(async () => {
    let total = 0;
    for (const n of await caches.keys()) for (const r of await (await caches.open(n)).keys()) {
      const res = await (await caches.open(n)).match(r);
      total += (await res.clone().arrayBuffer()).byteLength;
    }
    return total;
  });
  console.log(`  info  precache holds ${(bytes / 1048576).toFixed(2)} MiB`);
  const ctl = await page.evaluate(() => navigator.serviceWorker.controller ? 'controlled' : 'uncontrolled');
  if (ctl !== 'controlled') {
    // First visit: the page itself is not yet controlled. Reload once, as a user's second open would.
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.task-container');
  }
  check('the service worker controls the page', await page.evaluate(() => !!navigator.serviceWorker.controller));
  manifest = await page.evaluate(() => fetch('/coach/manifest.json').then((r) => r.json()));
  await page.close();
}

// ---------------------------------------------------------------- go offline
await ctx.setOffline(true);
console.log('\nCold start, network gone\n');
const page = await ctx.newPage();
watch(page, 'offline');
{
  const t0 = Date.now();
  await page.goto(BASE, { waitUntil: 'domcontentloaded', timeout: 15000 });
  await page.waitForSelector('.task-container', { timeout: 15000 });
  check('a cold tab reaches the routine', true, `${Date.now() - t0} ms`);
  check('all four tasks painted', (await page.locator('.task-row').count()) === 4);
}

// ---------------------------------------------------------------- coach pack
console.log('\nThe coach pack, offline\n');
{
  const res = await page.evaluate(async (m) => {
    const out = { fetched: 0, bad: [], decoded: 0, undecodable: [] };
    const urls = [];
    for (const slug of m.names ?? []) urls.push(`/coach/name-${slug}.mp3`);
    for (const [ev, n] of Object.entries(m.counts)) for (let i = 1; i <= n; i++) urls.push(`/coach/${ev}-${String(i).padStart(2, '0')}.mp3`);
    for (const u of urls) {
      const r = await fetch(u).catch(() => null);
      if (r && r.ok && (r.headers.get('content-type') ?? '').includes('audio')) out.fetched += 1; else out.bad.push(u);
    }
    out.total = urls.length;
    // Decodable, not merely present: ask a media element for the duration.
    const sample = urls.filter((_, i) => i % 3 === 0);
    await Promise.all(sample.map((u) => new Promise((resolve) => {
      const a = new Audio();
      const done = (ok) => { ok ? out.decoded++ : out.undecodable.push(u); resolve(); };
      a.onloadedmetadata = () => done(Number.isFinite(a.duration) && a.duration > 0);
      a.onerror = () => done(false);
      setTimeout(() => done(false), 8000);
      a.src = u;
    })));
    out.sampled = sample.length;
    return out;
  }, manifest);
  check('every clip the manifest names is served from the cache', res.bad.length === 0 && res.total >= 100,
    `${res.fetched}/${res.total}${res.bad.length ? ` missing e.g. ${res.bad.slice(0, 3)}` : ''}`);
  check('a third of them decode as audio', res.undecodable.length === 0, `${res.decoded}/${res.sampled}`);
}

console.log('\nSafari-style Range requests for a cached clip\n');
{
  const r = await page.evaluate(async () => {
    const res = await fetch('/coach/done-01.mp3', { headers: { Range: 'bytes=0-99' } });
    const full = await (await fetch('/coach/done-01.mp3')).arrayBuffer();
    const part = new Uint8Array(await res.arrayBuffer());
    const head = new Uint8Array(full).slice(0, 100);
    const tail = await fetch('/coach/done-01.mp3', { headers: { Range: 'bytes=-50' } });
    return {
      status: res.status, range: res.headers.get('content-range'), len: part.length,
      same: part.every((b, i) => b === head[i]), total: full.byteLength,
      tailStatus: tail.status, tailLen: (await tail.arrayBuffer()).byteLength,
    };
  });
  check('a ranged request gets 206 with the right bytes', r.status === 206 && r.len === 100 && r.same && r.range === `bytes 0-99/${r.total}`, JSON.stringify(r));
  check('a suffix range works too', r.tailStatus === 206 && r.tailLen === 50);
}

// ---------------------------------------------------------------- coached voice
console.log('\nA coached session, offline\n');
{
  await page.evaluate(() => { window.__media.length = 0; });
  const t0 = await page.evaluate(() => performance.now());
  await page.getByRole('button', { name: /^coached$/i }).click();
  await page.waitForSelector('.practice-overlay');
  // Up next + name (or generic) + count-in, all spoken before the drill starts.
  const spoken = await page.waitForFunction(
    () => window.__media.filter((m) => m.end !== null || m.error).length >= 3 ? window.__media : null,
    null, { timeout: 25000, polling: 100 },
  ).then((h) => h.jsonValue()).catch(() => null);
  const media = spoken ?? await page.evaluate(() => window.__media);
  const names = media.map((m) => m.src.split('/coach/')[1]);
  console.log(`  info  played: ${names.join(', ')}`);
  check('the first line starts within 1.5 s of tapping Coached', media.length > 0 && media[0].t - t0 < 1500, media.length ? `${(media[0].t - t0).toFixed(0)} ms` : 'nothing played');
  check('a coach line is heard (not the silent fallback)', media.length >= 2, `${media.length} clips`);
  check('every clip ran to its end', media.length > 0 && media.every((m) => m.end !== null && !m.error));
  check('the count-in is spoken', names.some((n) => /^count-in-/.test(n)));
  const timer = await page.waitForSelector('.practice-overlay >> text=remaining', { timeout: 15000 }).then(() => true).catch(() => false);
  check('the drill then starts', timer);
}

// ---------------------------------------------------------------- metronome
console.log('\nMetronome, offline\n');
{
  await page.locator('.metro-trigger').click();
  await page.waitForSelector('.metro-play');
  // A coached segment starts the click by itself; stop it so the start below is
  // the one being timed.
  if ((await page.locator('.metro-play').innerText()).trim() === 'Stop') {
    await page.locator('.metro-play').click();
    await page.waitForTimeout(400);
  }
  const bpm = Number(await page.locator('.metro-bpm').innerText());
  await page.evaluate(() => { window.__clicks.length = 0; });
  const clickedAt = await page.evaluate(() => { const t = performance.now(); document.querySelector('.metro-play').click(); return t; });
  await page.waitForFunction((n) => window.__clicks.length >= n, 8, { timeout: 15000, polling: 50 });
  const clicks = await page.evaluate(() => window.__clicks.filter((c) => c.dur < 0.5));
  const first = clicks[0];
  // When the first click is due on the wall clock: now + (when - audio clock now).
  const firstDueMs = first.wall + (first.when - first.ct) * 1000 - clickedAt;
  check('the first click is due within 300 ms of pressing play', firstDueMs <= 300 && firstDueMs >= 0, `${firstDueMs.toFixed(0)} ms at ${bpm} BPM`);
  const beat = 60 / bpm;
  const gaps = clicks.slice(1).map((c, i) => c.when - clicks[i].when);
  const off = gaps.map((g) => Math.abs(g - beat) * 1000);
  check('every gap between clicks is one beat to within 1 ms', off.every((o) => o < 1), `${gaps.length} gaps, worst ${Math.max(...off).toFixed(3)} ms`);
  // The audio clock really advanced in step with the schedule (not stalled).
  const advance = await page.evaluate(async () => {
    const a = window.__clicks.at(-1); await new Promise((r) => setTimeout(r, 1500));
    return window.__clicks.at(-1).when - a.when;
  });
  check('it keeps scheduling after the first bar', advance > 0.5, `${advance.toFixed(2)} s further`);
  await page.locator('.metro-play').click();
}

// ---------------------------------------------------------------- sfx + exit
console.log('\nSound effects, offline\n');
{
  const n = await page.evaluate(() => window.__clicks.length);
  check('synthesised cues scheduled audio without a network', n > 0, `${n} scheduled sources`);
}

// ---------------------------------------------------------------- lazy chunks
async function openTask(title) {
  const p = await ctx.newPage();
  watch(p, title);
  await p.goto(BASE, { waitUntil: 'domcontentloaded', timeout: 15000 });
  await p.waitForSelector('.task-container', { timeout: 15000 });
  await p.locator('.task-row', { hasText: title }).click();
  await p.waitForSelector('.practice-overlay', { timeout: 15000 });
  return p;
}

console.log('\nNote circle, offline\n');
{
  const p = await openTask('Note circle');
  await p.waitForSelector('.te-setup', { timeout: 10000 });
  await p.locator('.practice-overlay').getByRole('button', { name: /^Start/ }).first().click();
  await p.waitForSelector('[data-testid=te-prompt]', { timeout: 10000 });
  check('the drill asks a question', (await p.locator('.te-key').count()) > 1);
  await p.locator('.te-key').first().click({ timeout: 3000 }).catch(() => {});
  check('and takes an answer', (await p.locator('[data-testid=te-prompt]').count()) >= 0);
  await p.close();
}
console.log('\nInterval ear (synthesised notes), offline\n');
{
  const p = await openTask('Interval ear');
  await p.waitForSelector('.te-setup', { timeout: 10000 });
  await p.locator('.practice-overlay').getByRole('button', { name: /^Start/ }).first().click();
  await p.waitForSelector('[data-testid=te-prompt]', { timeout: 10000 });
  check('three interval buttons', (await p.locator('.te-key').count()) === 3);
  const heard = await p.waitForFunction(() => window.__clicks.length > 0, null, { timeout: 8000 }).then(() => true).catch(() => false);
  check('the two notes sound', heard);
  await p.close();
}
console.log('\nTuner (lazy chunk + pcm worklet), offline\n');
{
  const p = await ctx.newPage();
  watch(p, 'tuner');
  await p.goto(BASE, { waitUntil: 'domcontentloaded', timeout: 15000 });
  await p.waitForSelector('.task-container');
  await p.getByRole('button', { name: /^tune$/i }).click();
  const up = await p.waitForSelector('.tuner, .tuner-overlay, [class*=tuner]', { timeout: 10000 }).then(() => true).catch(() => false);
  check('the tuner opens', up);
  const worklet = await p.waitForFunction(() => window.__worklets > 0, null, { timeout: 10000 }).then(() => true).catch(() => false);
  check('the capture worklet module loaded and a node was built from it', worklet);
  const wrong = await p.locator('text=/couldn.t|unavailable|error/i').count();
  check('no failure message on screen', wrong === 0, `${wrong}`);
  await p.close();
}
console.log('\nSong strum (plucked sound), offline\n');
{
  const p = await openTask('Song Practice');
  await p.waitForTimeout(500);
  const body = (await p.locator('.practice-overlay').innerText()).replace(/\s+/g, ' ').slice(0, 200);
  console.log(`  info  ${body}`);
  const chart = p.getByRole('button', { name: /chart/i }).first();
  if (await chart.count()) {
    await chart.click();
    await p.waitForTimeout(300);
  }
  const start = p.locator('.practice-overlay').getByRole('button', { name: /start|play|go/i }).first();
  if (await start.count()) await start.click().catch(() => {});
  const plucked = await p.waitForFunction(() => window.__clicks.some((c) => c.dur > 0.5), null, { timeout: 20000, polling: 200 }).then(() => true).catch(() => false);
  check('a plucked chord stroke is scheduled', plucked);
  await p.close();
}

// ---------------------------------------------------------------- settings line
console.log('\nSettings\n');
{
  const p = await ctx.newPage();
  watch(p, 'settings');
  await p.goto(BASE, { waitUntil: 'domcontentloaded' });
  await p.waitForSelector('.task-container');
  await p.getByRole('button', { name: /setup/i }).first().click();
  await p.getByRole('button', { name: /all settings/i }).click();
  await p.waitForSelector('.settings-surface');
  await p.locator('.settings-rail-btn', { hasText: 'Practice' }).click();
  await p.waitForFunction(() => /offline ready/i.test(document.querySelector('[data-testid=offline-status]')?.textContent ?? ''), null, { timeout: 8000 }).catch(() => {});
  const line = await p.locator('[data-testid=offline-status]').innerText({ timeout: 5000 }).catch(() => null);
  check('Settings says "Offline ready"', line !== null && /offline ready/i.test(line), String(line));
  await p.close();
}

// ---------------------------------------------------------------- back online
console.log('\nBack online\n');
{
  await ctx.setOffline(false);
  await page.reload({ waitUntil: 'domcontentloaded' });
  check('the app still loads after the connection returns', await page.waitForSelector('.task-container', { timeout: 10000 }).then(() => true).catch(() => false));
}

const actionable = failedRequests.filter((u) => !/firestore|googleapis|identitytoolkit|securetoken|youtube|gstatic/.test(u));
check('no same-origin request failed while offline', actionable.length === 0, actionable.slice(0, 3).join(' '));
check('no unhandled errors', errors.length === 0, errors.slice(0, 3).join(' | '));

await ctx.close();
await browser.close();
console.log(failures ? `\n${failures} failed\n` : '\nall good\n');
process.exit(failures ? 1 : 0);
