// Getting a clip out, in Chromium and WebKit.
//
// A download that starts is not a copy that plays, so every saved file here is
// opened again with ffprobe and compared byte for byte with what was stored.
//
//   npx vite preview --port 4173 --strictPort   (a build, for the offline part)
//   node tests/browser/saveCopy.mjs [outputDir]
//
// Needs ffmpeg and ffprobe. LONG_SECONDS sets the long clip, 1500 by default.
// What it cannot reach: the real iOS share sheet. The iPhone half replaces
// navigator.share and checks what the app hands it, and that it is still inside
// the tap.

import { chromium, webkit, devices } from 'playwright';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createReadStream, existsSync, mkdirSync, mkdtempSync, rmSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { connect, createServer as createRelay } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const OUT = process.argv[2] ?? 'tests/browser/.shots/save-copy';
const BASE = process.env.PREVIEW_URL ?? 'http://localhost:4173/';
const LONG = Number(process.env.LONG_SECONDS ?? 1500);
mkdirSync(OUT, { recursive: true });

let failures = 0;
const check = (label, ok, detail) => {
  if (!ok) failures++;
  console.log(`  ${ok ? 'ok  ' : 'FAIL'}  ${label}${detail ? ` · ${detail}` : ''}`);
};

// --- clips to save -----------------------------------------------------------
const make = (name, seconds) => {
  const path = join(OUT, name);
  if (!existsSync(path)) {
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'testsrc2=s=640x360:r=24',
      '-f', 'lavfi', '-i', 'sine=440', '-t', String(seconds), '-c:v', 'libx264', '-preset', 'ultrafast',
      '-b:v', '1200k', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-movflags', '+faststart', path]);
  }
  return path;
};
const clips = { short: make('short.mp4', 6), long: make('long.mp4', LONG) };
const media = createServer((req, res) => {
  const path = clips[req.url.slice(1)];
  res.writeHead(200, { 'access-control-allow-origin': '*', 'content-length': statSync(path).size });
  createReadStream(path).pipe(res);
}).listen(0);
await new Promise((r) => media.once('listening', r));
const MEDIA = `http://localhost:${media.address().port}/`;

const sha = (path) => new Promise((resolve, reject) => {
  const hash = createHash('sha256');
  createReadStream(path).on('data', (d) => hash.update(d)).on('end', () => resolve(hash.digest('hex'))).on('error', reject);
});
const probe = (path) => JSON.parse(execFileSync('ffprobe',
  ['-v', 'error', '-count_packets', '-show_entries', 'stream=codec_type,nb_read_packets:format=duration', '-of', 'json', path]));
const packets = (info, type) => Number(info.streams.find((s) => s.codec_type === type)?.nb_read_packets ?? 0);

// --- the app, seeded ---------------------------------------------------------
const account = {
  activeRoutineId: 'r1',
  routines: [{ id: 'r1', name: 'Module 4 Daily', description: '', isDefault: true,
    tasks: [{ id: 't1', title: 'Spider walk', duration: '1 mins', blocks: [{ id: 'b1', label: 'Spider walk', durationSec: 60 }] }] }],
  dailyLogs: {}, strumPatterns: [], songLinks: [], userSongs: [], updatedAt: 1, capoFret: 0,
};
const settings = (over) => ({ enabled: true, cadence: 'weekly', quality: 'standard', filmDay: new Date().getDay(),
  filmNoticeOn: null, filmSkipOn: null, keepSessions: 8, cameraId: null, ...over });
const row = (key, over = {}) => ({
  id: key, sessionId: key, kind: 'session', date: '2026-08-13', taskId: 't1', routineId: 'r1', label: 'Spider walk',
  startedAt: new Date(2026, 7, 13, 18, 5).getTime(), durationMs: 6000, bytes: 1_000_000,
  mimeType: 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', quality: 'standard', width: 640, height: 360,
  hasAudio: true, starred: true, endedBy: 'complete', location: { backend: 'indexeddb', key }, ...over,
});

const watch = (page) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
  return errors;
};

/**
 * The same build through a connection the test can cut. Refusing requests in the
 * browser is not enough: WebKit's offline worker makes its own, and gets answers.
 */
async function cuttable() {
  const sockets = new Set();
  const { hostname, port } = new URL(BASE);
  const relay = createRelay((from) => {
    const to = connect(Number(port), hostname);
    for (const s of [from, to]) {
      sockets.add(s);
      s.on('error', () => {});
      s.on('close', () => { from.destroy(); to.destroy(); });
    }
    from.pipe(to).pipe(from);
  });
  await new Promise((r) => relay.listen(0, 'localhost', r));
  return {
    url: `http://localhost:${relay.address().port}/`,
    cut: () => { relay.close(); for (const s of sockets) s.destroy(); },
  };
}

/** Seeded once and by hand, so a reload shows what the app itself kept. */
async function start(ctx, { recordings = [], over = {}, store, base = BASE } = {}) {
  const page = await ctx.newPage();
  const errors = watch(page);
  await page.goto(base, { waitUntil: 'domcontentloaded' });
  await page.evaluate(([acc, rec]) => {
    localStorage.setItem('daily-fret-storage', JSON.stringify({ state: { currentAccountId: 'anonymous', accounts: { anonymous: acc } }, version: 0 }));
    localStorage.setItem('daily-fret-recordings', JSON.stringify(rec));
  }, [account, { state: { settings: settings(over), recordings, lastPrune: null }, version: 0 }]);
  if (store) {
    await page.evaluate(async ([url, key]) => {
      const blob = await (await fetch(url)).blob();
      await new Promise((resolve, reject) => {
        const open = indexedDB.open('daily-fret-recordings', 1);
        open.onupgradeneeded = () => open.result.createObjectStore('clips');
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const tx = open.result.transaction('clips', 'readwrite');
          tx.objectStore('clips').put(blob, key);
          tx.oncomplete = () => { open.result.close(); resolve(); };
          tx.onerror = () => reject(tx.error);
        };
      });
    }, [MEDIA + store, store]);
  }
  // A reload that lands while WebKit is still fetching the offline worker is
  // reported as a page error, so let the worker settle first.
  await page.evaluate(() => Promise.race([
    navigator.serviceWorker?.ready, new Promise((r) => setTimeout(r, 15000)),
  ]).then(() => {}));
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.task-container', { timeout: 25000 });
  return { page, errors };
}

const openClip = async (page) => {
  await page.locator('.progress-launch', { hasText: /Footage/ }).click();
  await page.locator('.take').first().click();
  await page.waitForSelector('.stage-act', { timeout: 15000 });
};
const saveButton = (page) => page.getByRole('button', { name: 'Save a copy', exact: true });

async function saved(page, name) {
  const [download] = await Promise.all([page.waitForEvent('download', { timeout: 120000 }), saveButton(page).click()]);
  const path = join(OUT, name);
  await download.saveAs(path);
  return { path, name: download.suggestedFilename() };
}

// --- filmed through the app, saved, opened -----------------------------------
{
  console.log('\nChromium: a clip filmed by the app\n');
  const browser = await chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, permissions: ['microphone', 'camera'], acceptDownloads: true });
  const { page, errors } = await start(ctx);
  await page.locator('.task-row', { hasText: 'Spider walk' }).locator('.task-go').click();
  await page.locator('.film-notice-btn.is-primary').click({ timeout: 20000 });
  await page.waitForTimeout(8000);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(2500);
  await openClip(page);
  await page.screenshot({ path: join(OUT, 'desktop.png') });
  // A line that only joins the page along with its words is easily never read out.
  check('a screen reader is already listening for the outcome', await page.locator('.stage-wrap').getByRole('status').count() > 0);
  const file = await saved(page, 'filmed.webm');
  const info = probe(file.path);
  check('the saved file opens with picture and sound', packets(info, 'video') > 30 && packets(info, 'audio') > 30,
    `${packets(info, 'video')} video, ${packets(info, 'audio')} audio packets`);
  check('it is named for the day and the drill', /^Daily Fret \d{4}-\d\d-\d\d \d\d\.\d\d Spider walk\.webm$/.test(file.name), file.name);
  check('the page says where it went', (await page.locator('.stage-saved').textContent()).includes(file.name));
  await page.screenshot({ path: join(OUT, 'desktop-saved.png') });

  console.log('\nChromium: offline, from a cold open\n');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.waitForTimeout(4000);
  await ctx.setOffline(true);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.task-container', { timeout: 25000 });
  await openClip(page);
  const again = await saved(page, 'offline.webm');
  check('offline saves the same bytes', (await sha(again.path)) === (await sha(file.path)));
  check('no page errors', errors.length === 0, errors.join(' | '));
  await browser.close();
}

// --- both engines, the same clips --------------------------------------------
for (const [name, engine] of [['Chromium', chromium], ['WebKit', webkit]]) {
  // A profile on disk, because WebKit's private ones refuse a Blob in IndexedDB.
  const profiles = [];
  const context = async (options) => {
    const dir = mkdtempSync(join(tmpdir(), 'df-save-'));
    profiles.push(dir);
    return engine.launchPersistentContext(dir, { acceptDownloads: true, ...options });
  };
  const desk = () => context({ viewport: { width: 1366, height: 768 } });

  for (const kind of ['short', 'long']) {
    console.log(`\n${name}: the ${kind} clip\n`);
    const ctx = await desk();
    const line = await cuttable();
    const { page, errors } = await start(ctx, { recordings: [row(kind)], store: kind, base: line.url });
    await openClip(page);
    const at = Date.now();
    const file = await saved(page, `${name}-${kind}.mp4`);
    check('every byte arrives', (await sha(file.path)) === (await sha(clips[kind])),
      `${Math.round(statSync(file.path).size / 1e6)} MB in ${((Date.now() - at) / 1000).toFixed(1)}s`);
    check('and it opens to its full length', Math.abs(Number(probe(file.path).format.duration) - (kind === 'long' ? LONG : 6)) < 1);
    check('the button is ready to go again', await saveButton(page).isEnabled());
    if (kind === 'short') {
      line.cut();
      check('nothing on the network answers', await page.evaluate(() => fetch('/?gone', { cache: 'no-store' }).then(() => false, () => true)));
      const off = await saved(page, `${name}-offline.mp4`);
      check('the connection dropping changes nothing', (await sha(off.path)) === (await sha(clips.short)));
    }
    check('no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
    line.cut();
  }

  console.log(`\n${name}: the file is gone\n`);
  {
    const ctx = await desk();
    const { page, errors } = await start(ctx, { recordings: [row('nothing-here')] });
    await openClip(page);
    await page.waitForSelector('.stage-acts');
    await page.waitForTimeout(500);
    check('nothing offers to save it', (await saveButton(page).count()) === 0);
    check('and the clip can still be deleted', await page.getByRole('button', { name: 'Delete', exact: true }).isVisible());
    await page.screenshot({ path: join(OUT, `${name}-missing.png`) });
    check('no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }

  console.log(`\n${name}: filming turned off afterwards\n`);
  {
    const ctx = await desk();
    const { page } = await start(ctx, { recordings: [row('short')], over: { enabled: false }, store: 'short' });
    await openClip(page);
    await page.waitForTimeout(500);
    check('the clips are still reachable and can be saved', await saveButton(page).isEnabled());
    await ctx.close();
  }

  // Chromium is told it is an iPhone too: the branch is the app's, not the engine's.
  console.log(`\n${name}: as an iPhone, with the share sheet replaced\n`);
  {
    const { defaultBrowserType: _, ...iphone } = devices['iPhone 15'];
    const ctx = await context(iphone);
    await ctx.addInitScript(() => {
      window.shared = [];
      window.shareFails = null;
      const define = (key, value) => Object.defineProperty(navigator, key, { configurable: true, value });
      define('canShare', (d) => !!d?.files?.length);
      define('share', async (d) => {
        const file = d.files[0];
        window.shared.push({ name: file.name, type: file.type, size: file.size, keys: Object.keys(d),
          inTap: navigator.userActivation ? navigator.userActivation.isActive : null });
        if (window.shareFails) throw new DOMException('no', window.shareFails);
      });
    });
    const { page, errors } = await start(ctx, { recordings: [row('short')], store: 'short' });
    let downloads = 0;
    page.on('download', () => downloads++);
    await openClip(page);
    await page.waitForTimeout(400);
    const boxes = await page.locator('.stage-act').evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; }));
    check('every button is at least 44px', boxes.every(([w, h]) => w >= 44 && h >= 44), JSON.stringify(boxes));
    check('nothing runs off the side', await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth));
    await page.screenshot({ path: join(OUT, `${name}-iphone.png`) });

    await saveButton(page).tap();
    await page.waitForTimeout(400);
    const [first] = await page.evaluate(() => window.shared);
    check('the sheet is handed the clip as a plain mp4', first?.type === 'video/mp4' && first.name.endsWith('Spider walk.mp4')
      && first.size === statSync(clips.short).size && first.keys.join() === 'files', JSON.stringify(first));
    check('inside the tap', first?.inTap !== false, String(first?.inTap));
    check('and no download as well', downloads === 0);

    await page.evaluate(() => { window.shareFails = 'AbortError'; });
    await saveButton(page).tap();
    await page.waitForTimeout(400);
    check('closing the sheet is not an error', (await page.locator('.stage-saved').textContent()) === '' && await saveButton(page).isEnabled());

    await page.evaluate(() => { window.shareFails = 'NotAllowedError'; });
    await saveButton(page).tap();
    await page.waitForTimeout(400);
    check('a sheet that will not open says so', /did not save/.test(await page.locator('.stage-saved').textContent()));
    await page.screenshot({ path: join(OUT, `${name}-iphone-failed.png`) });
    check('no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  for (const dir of profiles) rmSync(dir, { recursive: true, force: true });
}

media.close();
console.log(failures ? `\n${failures} failed\n` : '\nall passed\n');
process.exit(failures ? 1 : 0);
