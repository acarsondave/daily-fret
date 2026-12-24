// The tuner, in both engines, under every way it can fail to hear.
//
// This suite exists because of one bug report: "that tuner section is not even
// working, just stuck at listening and doesn't really even open". Two separate
// code paths produced that sentence, and neither raised an error anywhere:
//
//   1. The tuner's chunk stalled. The Suspense fallback said "Listening…" over
//      the whole screen, forever, with no close button.
//   2. The overlay shell's stylesheet only ever arrived with the drill
//      components, so a tuner opened before any drill had `position: static`
//      and laid itself out below the fold. Everything was in the DOM and
//      nothing was on screen, which is exactly "doesn't really even open".
//   3. WebKit refused to start the AudioContext (it is created after
//      `await getUserMedia`, by which point the click has expired) and left the
//      resume() promise pending rather than rejecting it, so start() never
//      returned. The tuner opened and sat there reading "listening".
//
// Every check below is one of those, or one of the states next to them.
//
//   node tests/browser/tuner.mjs [outputDir]
//
// Against the shared dev server by default; set PREVIEW_URL for a build.

import { chromium, webkit } from 'playwright';
import { mkdirSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { writeFixtures } from './tone.mjs';

const OUT = process.argv[2] ?? 'tests/browser/.shots';
mkdirSync(OUT, { recursive: true });
const BASE = process.env.PREVIEW_URL ?? 'http://localhost:5199/';

let failures = 0;
const check = (label, ok, detail) => {
  if (!ok) failures += 1;
  console.log(`  ${ok ? 'ok  ' : 'FAIL'}  ${label}${detail ? ` — ${detail}` : ''}`);
};

const account = {
  activeRoutineId: 'r1',
  currentLesson: 'b1-403',
  routines: [{
    id: 'r1', name: 'Module 4 Daily', description: '', isDefault: true,
    tasks: [
      { id: 't1', title: 'Chord Perfect', duration: '10 mins', drill: { kind: 'chord-trainer', durationSec: 90, chords: ['Am', 'Em'] } },
      { id: 't2', title: 'Spider walk', duration: '5 mins' },
    ],
  }],
  dailyLogs: {}, strumPatterns: [], songLinks: [], updatedAt: 1,
};
const seed = { currentAccountId: 'anonymous', accounts: { anonymous: account } };

// --- the conditions a microphone can be in --------------------------------

const MIC = {
  // Refused outright. Safari never re-prompts after this, so the surface has to
  // carry the way back itself.
  denied: () => {
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: {
        getUserMedia: () => Promise.reject(new DOMException('Denied', 'NotAllowedError')),
      },
    });
  },
  // Nothing plugged in.
  missing: () => {
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: {
        getUserMedia: () => Promise.reject(new DOMException('None', 'NotFoundError')),
      },
    });
  },
  // Held by another app or tab, which on a Mac is the commonest of all.
  busy: () => {
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: {
        getUserMedia: () => Promise.reject(new DOMException('Busy', 'NotReadableError')),
      },
    });
  },
  // No capture API at all: what a page served over plain http actually sees.
  absent: () => {
    Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: undefined });
  },
  // The regression that matters most. Permission is granted and the graph
  // builds, but the route will not start and resume() never settles. Anything
  // that awaits it hangs; the surface must say so instead. This is WebKit's
  // documented behaviour for a denied resume, reproduced in both engines.
  refusedRoute: () => {
    const Ctor = window.AudioContext;
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: {
        // A real audio track with no device behind it, so the graph builds in
        // headless engines that have no microphone to offer.
        // The context is kept on window: left unreferenced, WebKit collects it
        // and ends the track, and the tuner rightly says the microphone closed.
        // A real microphone does not end because a page dropped a reference.
        getUserMedia: async () => {
          window.__fakeMicContext = new Ctor();
          const stream = window.__fakeMicContext.createMediaStreamDestination().stream;
          // Recorded so the case can tell the stand-in failing from the app.
          stream.getAudioTracks()[0]?.addEventListener('ended', () => { window.__fakeMicEnded = true; });
          return stream;
        },
      },
    });
    Object.defineProperty(Ctor.prototype, 'state', { configurable: true, get: () => 'suspended' });
    Ctor.prototype.resume = () => new Promise(() => {});
  },
};

async function open(launcher, { mic, viewport, route } = {}) {
  const browser = await launcher.launch(
    launcher === chromium
      ? { args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] }
      : {},
  );
  const ctx = await browser.newContext({
    viewport: viewport ?? { width: 1366, height: 680 },
    permissions: launcher === chromium ? ['microphone'] : undefined,
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 200)));
  page.on('pageerror', (e) => errors.push('PAGEERROR ' + String(e).slice(0, 200)));
  await page.addInitScript(
    (s) => localStorage.setItem('daily-fret-storage', JSON.stringify({ state: s, version: 0 })),
    seed,
  );
  if (mic) await page.addInitScript(MIC[mic]);

  // The dev server is shared and can be mid-restart; one retry rather than a
  // flaky suite.
  try {
    await page.goto(BASE, { waitUntil: 'domcontentloaded', timeout: 25000 });
  } catch {
    await page.waitForTimeout(2500);
    await page.goto(BASE, { waitUntil: 'domcontentloaded', timeout: 25000 });
  }
  await page.waitForSelector('.task-container', { timeout: 25000 });
  await page.waitForTimeout(800);
  // Registered after the page is up: Playwright dispatches route handlers in
  // order, so a handler that never settles would hold the navigation itself.
  if (route) await page.route('**/Tuner*', route);
  await page.locator('.progress-launch', { hasText: /^Tune$/ }).click({ force: true });
  return { browser, page, errors };
}

const text = (page, sel) => page.locator(sel).first().innerText().catch(() => null);
const sideways = (page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

// WebKit needs GTK and GStreamer on Linux. A host without them (a headless
// server) still runs the Chromium half, and says plainly that the other half
// did not run rather than crashing on the launch or passing in silence.
const engines = [['chromium', chromium]];
try {
  await (await webkit.launch()).close();
  engines.push(['webkit', webkit]);
} catch (err) {
  console.log(`\n  SKIP  webkit could not launch on this host: ${String(err.message).split('\n')[0]}`);
}

for (const [name, launcher] of engines) {
  // --- it opens, and never says it is listening while it is not ------------
  {
    console.log(`\n${name}: the tuner opens\n`);
    const { browser, page, errors } = await open(launcher, { mic: 'denied' });
    await page.waitForSelector('.tuner-overlay, .tuner-blocked', { timeout: 10000 });
    // Not `isVisible()`: that passed throughout the bug. The overlay was in the
    // DOM and laid out below the fold, so the only honest check is where it is.
    const box = await page.evaluate(() => {
      const el = document.querySelector('.tuner-overlay');
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { position: getComputedStyle(el).position, top: r.top, left: r.left, w: r.width, h: r.height };
    });
    check('the overlay covers the viewport', Boolean(box) && box.position === 'fixed'
      && box.top === 0 && box.left === 0
      && box.w >= 1360 && box.h >= 670, JSON.stringify(box));
    check('the loading gate is gone', (await page.locator('.tuner-gate').count()) === 0);
    const body = await page.locator('.tuner-overlay').innerText();
    check('nothing on it claims to be listening', !/listening/i.test(body), body.replace(/\n/g, ' ').slice(0, 120));
    check('no console errors', errors.length === 0, errors.join(' | '));
    await browser.close();
  }

  // --- a refused audio route is stated, not spun on ------------------------
  {
    console.log(`\n${name}: the browser will not start audio\n`);
    let { browser, page, errors } = await open(launcher, { mic: 'refusedRoute' });
    await page.waitForSelector('.tuner-overlay', { timeout: 10000 });
    // Headless WebKit on Linux sometimes ends the stand-in microphone's track
    // under load (its audio backend has no device behind it). The tuner then
    // says the microphone closed, which is the right answer to a track that
    // ended, and not this case. Seen, it is said and the case runs once more;
    // a second ended track fails as usual.
    await page.waitForTimeout(1000);
    if (await page.evaluate(() => window.__fakeMicEnded === true)) {
      console.log('  note  the stand-in microphone track ended (test harness); running the case again');
      await browser.close();
      ({ browser, page, errors } = await open(launcher, { mic: 'refusedRoute' }));
      await page.waitForSelector('.tuner-overlay', { timeout: 10000 });
    }
    // A hang is "Asking" that never ends, so give the start-up a bounded while
    // to finish rather than reading the screen once at a fixed moment. One
    // fixed 1.5s read failed WebKit on a busy host that reached "Audio is
    // paused" a little later, and would pass a hang that began at 1.6s.
    await page
      .waitForFunction(
        () => !/asking for the microphone/i.test(document.querySelector('.tuner-call')?.textContent ?? ''),
        null,
        { timeout: 8000 },
      )
      .catch(() => {});
    const guidance = (await text(page, '.tuner-call')) ?? '';
    check('it does not hang on opening the microphone', !/asking for the microphone/i.test(guidance), guidance);
    check('it says audio is paused', /audio is paused/i.test(guidance), guidance);
    check('and offers the one thing that fixes it',
      (await page.locator('.tuner-action', { hasText: 'Let the tuner hear' }).count()) === 1);
    check('the instrument is shown as not hearing',
      (await page.locator('.headstock.is-deaf').count()) === 1);
    check('no console errors', errors.length === 0, errors.join(' | '));
    await browser.close();
  }

  // --- each refusal names itself and its own way out ----------------------
  for (const [mic, expected] of [
    ['denied', /blocked for this site/i],
    ['missing', /no microphone found/i],
    ['busy', /something else is using the microphone/i],
    ['absent', /secure connection|cannot record audio/i],
  ]) {
    console.log(`\n${name}: microphone ${mic}\n`);
    const { browser, page, errors } = await open(launcher, { mic });
    await page.waitForSelector('.tuner-blocked', { timeout: 10000 });
    const title = (await text(page, '.tuner-blocked-title')) ?? '';
    check('it names the problem', expected.test(title), title);
    const body = (await text(page, '.tuner-blocked-body')) ?? '';
    check('and names a recovery', body.length > 20, body.slice(0, 90));
    check('no raw engine error text', !/undefined is not an object|Cannot read propert/i.test(body), body);
    check('no console errors', errors.length === 0, errors.join(' | '));
    await browser.close();
  }

  // --- a chunk that never arrives is bounded ------------------------------
  {
    console.log(`\n${name}: the tuner's code stalls\n`);
    const { browser, page, errors } = await open(launcher, {
      mic: 'denied',
      route: () => new Promise(() => {}),
    });
    await page.waitForSelector('.tuner-gate', { timeout: 10000 });
    check('there is a way out from the first frame',
      (await page.locator('.tuner-gate-close').count()) === 1);
    const label = (await text(page, '.app-loader-label')) ?? '';
    check('the wait does not claim to be listening', !/listening/i.test(label), label);
    await page.waitForTimeout(6000);
    check('the wait is bounded', (await page.locator('.tuner-gate-panel').count()) === 1);
    check('and the whole app has not been replaced',
      (await page.locator('.error-fallback').count()) === 0);
    check('Escape leaves', await page.keyboard.press('Escape')
      .then(() => page.waitForTimeout(300))
      .then(async () => (await page.locator('.tuner-gate').count()) === 0));
    check('no console errors', errors.length === 0, errors.join(' | '));
    await browser.close();
  }

  // --- a chunk that is refused says so, and keeps the app -----------------
  {
    console.log(`\n${name}: the tuner's code is refused\n`);
    const { browser, page } = await open(launcher, {
      mic: 'denied',
      route: (r) => r.abort('failed'),
    });
    await page.waitForSelector('.tuner-gate-panel', { timeout: 15000 });
    const title = (await text(page, '.tuner-gate-title')) ?? '';
    check('it says the tuner did not load', /did not load/i.test(title), title);
    check('the rest of the app survives', (await page.locator('.error-fallback').count()) === 0);
    check('the day is still behind it', (await page.locator('.task-container').count()) === 1);
    await browser.close();
  }
}

// --- guided tuning, driven by real audio -----------------------------------
//
// Chromium only: feeding a file in as the microphone is a Chromium flag. What is
// under test here is the sequencing and the hysteresis, which are engine
// independent; the engine-specific risks (the audio route, the chunk) are
// covered in both above.

const WAVS = writeFixtures(mkdtempSync(join(tmpdir(), 'daily-fret-tuner-')));

async function openWithAudio(wav, { viewport = { width: 1366, height: 680 }, cents = false } = {}) {
  const browser = await chromium.launch({
    args: [
      '--use-fake-ui-for-media-stream',
      '--use-fake-device-for-media-stream',
      '--autoplay-policy=no-user-gesture-required',
      `--use-file-for-fake-audio-capture=${WAVS}/${wav}`,
    ],
  });
  const ctx = await browser.newContext({ viewport, permissions: ['microphone'] });
  const page = await ctx.newPage();
  await page.addInitScript(
    (s) => localStorage.setItem('daily-fret-storage', JSON.stringify({ state: s, version: 0 })),
    seed,
  );
  // Cents are off by default and are a stored preference, so the advanced
  // readout is tested the way a player would actually have turned it on.
  if (cents) await page.addInitScript(() => localStorage.setItem('daily-fret-tuner-cents', 'on'));
  await page.goto(BASE, { waitUntil: 'domcontentloaded', timeout: 25000 });
  await page.waitForSelector('.task-container', { timeout: 25000 });
  await page.waitForTimeout(700);
  await page.locator('.progress-launch', { hasText: /^Tune$/ }).click({ force: true });
  await page.waitForSelector('.headstock', { timeout: 15000 });
  return { browser, page };
}

const targetString = (page) =>
  page.locator('.headstock-peg.is-target').first().getAttribute('aria-label')
    .then((l) => (l ? /string (\d)/.exec(l)?.[1] ?? null : null))
    .catch(() => null);
const settledCount = (page) => page.locator('.headstock-machine.is-settled').count();
const toCents = (shown) => Number(String(shown).replace('\u2212', '-').replace(' cents', ''));

{
  console.log('\nguided: it leads before anything is played\n');
  const { browser, page } = await openWithAudio('silence.wav');
  await page.waitForTimeout(1600);
  check('it points at the thickest string first', (await targetString(page)) === '6');
  // The instruction is the drawing. The peg the tuner is waiting for breathes
  // on the instrument, which is where the hand already is, and the screen says
  // nothing at all: a sentence naming the string would only read the peg out.
  check('the peg it is waiting for is marked on the instrument', await page.evaluate(() => {
    const aim = document.querySelector('.headstock-machine.is-target .headstock-aim');
    return aim !== null && parseFloat(getComputedStyle(aim).opacity) > 0.4;
  }));
  check('and it leads without a word', (await text(page, '.tuner-call')) === '',
    await text(page, '.tuner-call'));
  // Nothing is sounding, so there is nothing to draw a distance from. An arc on
  // a silent instrument would be a measurement the tuner has not made.
  check('no distance is drawn while nothing is played', await page.evaluate(() =>
    [...document.querySelectorAll('.headstock-dial')].every(
      (d) => parseFloat(getComputedStyle(d).opacity) < 0.05)));
  check('no number is on the screen by default',
    !/\d/.test((await page.locator('.tuner-readout').innerText()).replace(/\s/g, '')),
    await page.locator('.tuner-readout').innerText());
  await browser.close();
}

{
  console.log('\nguided: settling one hands on to the next\n');
  const { browser, page } = await openWithAudio('advance.wav');
  await page.waitForFunction(() => document.querySelectorAll('.headstock-machine.is-settled').length >= 1,
    null, { timeout: 20000 });
  check('the low E goes green', (await settledCount(page)) >= 1);
  check('and the tuner moves to the A on its own', (await targetString(page)) === '5', await targetString(page));
  await page.waitForFunction(() => document.querySelectorAll('.headstock-machine.is-settled').length >= 2,
    null, { timeout: 20000 });
  check('the A goes green too', (await settledCount(page)) >= 2);
  check('and it moves on again', (await targetString(page)) === '4', await targetString(page));
  await browser.close();
}

{
  console.log('\nguided: a green string is not undone by a wobble\n');
  // Cents on, because the hysteresis band is stated in cents and this is the
  // one check that has to read the exact number the tuner is acting on.
  const { browser, page } = await openWithAudio('hysteresis.wav', { cents: true });
  await page.waitForFunction(() => document.querySelectorAll('.headstock-machine.is-settled').length === 1,
    null, { timeout: 20000 });
  check('it settles', (await settledCount(page)) === 1);

  // 8 cents flat: inside the hysteresis band, so the tick must hold.
  await page.waitForFunction(
    () => /^\u2212\d+ cents/.test(document.querySelector('.tuner-cents')?.textContent ?? ''),
    null, { timeout: 20000 });
  const wobble = Number((await text(page, '.tuner-cents')).replace('\u2212', '-').replace(' cents', ''));
  check('a small drift is reported honestly', wobble <= -4 && wobble >= -12, String(wobble));
  check('and stays inside the hysteresis band', wobble > -12, String(wobble));
  check('and does not pull the tick', (await settledCount(page)) === 1);

  // 30 cents flat: past the threshold, held, so it must.
  await page.waitForFunction(() => document.querySelectorAll('.headstock-machine.is-settled').length === 0,
    null, { timeout: 25000 });
  check('a real drift does pull it', (await settledCount(page)) === 0);
  // Back to the first string in the sequence that is not done. In this fixture
  // only the A was ever settled, so that is the low E; in a real session where
  // the sequence had run, the string that just drifted is the one it lands on
  // (which the all-six case below proves).
  check('and it goes back to leading', (await targetString(page)) === '6', await targetString(page));
  await browser.close();
}

{
  console.log('\nguided: finishing is a resting point, not an exit\n');
  const { browser, page } = await openWithAudio('allsix-then-drift.wav');
  await page.waitForFunction(() => document.querySelectorAll('.headstock-machine.is-settled').length === 6,
    null, { timeout: 40000 });
  check('all six go green', (await settledCount(page)) === 6);
  // Six seated rings and one pass of light across the face. The screen does not
  // also write it down.
  check('the finish is on the instrument', (await page.locator('.tuner-overlay.is-done').count()) === 1);
  check('and nothing is written under it', (await text(page, '.tuner-call')) === '',
    await text(page, '.tuner-call'));
  await page.waitForFunction(() => document.querySelectorAll('.headstock-machine.is-settled').length === 5,
    null, { timeout: 25000 });
  check('a string going out afterwards is noticed', (await settledCount(page)) === 5);
  check('the finished state clears', (await page.locator('.tuner-overlay.is-done').count()) === 0);
  check('and it points at the string that moved', (await targetString(page)) === '4', await targetString(page));
  await browser.close();
}

{
  console.log('\nthe screen says what to do, not what the number is\n');
  const { browser, page } = await openWithAudio('flat.wav');
  await page.waitForFunction(
    () => /Tighten|Loosen|in tune/.test(document.querySelector('.tuner-call')?.textContent ?? ''),
    null, { timeout: 20000 });
  const call = await text(page, '.tuner-call');
  // The A string, 38 cents flat. Which string and how far are drawn on the peg;
  // the one word left is the one thing the drawing cannot claim, because which
  // way a machine head turns depends on hardware the app cannot see.
  check('one word, and it is the verb', /^Tighten$/.test(call), call);
  check('no jargon in it', !/flat|sharp|cent|hz/i.test(call), call);
  const readout = await page.locator('.tuner-readout').innerText();
  check('and no number anywhere near it', !/\d/.test(readout.replace(/\s/g, '')), readout);
  // The dial fades in with the first reading, so it is sampled after that has
  // finished rather than in the middle of it.
  await page.waitForTimeout(600);
  // How far, and which side of true pitch, on the peg being sounded: the arc
  // runs anticlockwise from the top of the post for a string that is flat, and
  // its length is the error.
  const arcs = await page.evaluate(() => {
    const dash = (sel) => {
      const el = document.querySelector(sel);
      return el ? parseFloat(el.getAttribute('stroke-dasharray')) : null;
    };
    const machine = document.querySelector('.headstock-machine.is-active');
    return {
      live: machine ? parseFloat(getComputedStyle(machine.querySelector('.headstock-dial')).opacity) : 0,
      flat: dash('.headstock-machine.is-active .headstock-turn.is-flat'),
      sharp: dash('.headstock-machine.is-active .headstock-turn.is-sharp'),
    };
  });
  check('the distance is drawn on the peg being played', arcs.live > 0.9, JSON.stringify(arcs));
  check('and it is drawn on the loose side, not the tight one',
    arcs.flat > 0 && arcs.sharp === 0, JSON.stringify(arcs));
  // 38 cents of the 50 the dial spans, through the same compression curve the
  // pitch bar used, so the arc is most of the way out without being pinned.
  check('as far out as the string is', arcs.flat > 55 && arcs.flat < 95, JSON.stringify(arcs));
  await browser.close();
}

{
  console.log('\ncents are kept for the player who asks for them\n');
  const { browser, page } = await openWithAudio('flat.wav', { cents: true });
  await page.waitForFunction(
    () => /cents/.test(document.querySelector('.tuner-cents')?.textContent ?? ''),
    null, { timeout: 20000 });
  // The first number on screen is the note arriving, not the note held, and on
  // a busy machine it lands a few cents short (−34 against −38 across runs of
  // one fixture). What a player reads is where it settles, so take the middle
  // of two seconds of readings.
  const readings = [];
  for (let i = 0; i < 10; i += 1) {
    await page.waitForTimeout(200);
    const shown = await text(page, '.tuner-cents');
    if (shown && /cents/.test(shown)) readings.push(shown);
  }
  const middle = (xs) => [...xs].sort((a, b) => toCents(a) - toCents(b))[Math.floor(xs.length / 2)];
  const value = readings.length ? middle(readings) : (await text(page, '.tuner-cents')) ?? '';
  check('signed the universal way', value.startsWith('\u2212'), value);
  // Within a couple of cents of the tone in the file. The remaining offset is
  // the fake-capture path resampling 44.1k to the context rate, not the
  // estimator: an exactly-in-tune fixture reads 0.
  const read = toCents(value);
  check('and reads what a player would expect', read <= -35 && read >= -41, value);
  check('the cue is still the headline', /^Tighten$/.test(await text(page, '.tuner-call')),
    await text(page, '.tuner-call'));
  check('and the number is smaller than it', await page.evaluate(() => {
    const px = (sel) => parseFloat(getComputedStyle(document.querySelector(sel)).fontSize);
    return px('.tuner-cents') < px('.tuner-call');
  }));
  await browser.close();
}

// --- the reported defect ---------------------------------------------------
//
// "It did it when I played the high E string and marked the low E string as
// good." The two E strings are exactly two octaves apart, so both ringing at
// once is one periodic signal whose period is the low E's. The estimator reports
// 82.4 Hz at clarity 1.0 and is right about the period; it is the musical
// question it cannot answer. Attributing that reading to the low E, and then
// holding it in tolerance long enough to call it done, is what the author saw.

{
  console.log('\nthe high E must never tick the low E\n');
  const { browser, page } = await openWithAudio('two-octaves.wav');
  // Long enough for the old code to have settled twice over: the low E read
  // inside tolerance from about 400 ms and the settle hold is 700 ms.
  await page.waitForTimeout(9000);
  check('no string is called in tune while two are ringing', (await settledCount(page)) === 0,
    `${await settledCount(page)} settled`);
  check('the low E peg specifically is not green',
    (await page.locator('.headstock-machine.is-settled').count()) === 0);
  const call = await text(page, '.tuner-call');
  check('it says what is actually wrong', /one string at a time/i.test(call), call);
  // Which string to play alone is the breathing peg's job, not the sentence's.
  check('and the instrument still names the way out', (await targetString(page)) === '6',
    await targetString(page));
  check('no distance is claimed for a crowded reading', await page.evaluate(() =>
    [...document.querySelectorAll('.headstock-dial')].every(
      (d) => parseFloat(getComputedStyle(d).opacity) < 0.05)));
  check('nothing claims to be in tune', !/in tune/i.test(await page.locator('.tuner-readout').innerText()));
  await browser.close();
}

{
  console.log('\nplaying fast never marks a string the player has left\n');
  const { browser, page } = await openWithAudio('fast-change.wav');
  // Six strings in 2.4 s, each struck over the last. Nothing is held in
  // tolerance for the 700 ms a tick costs, so nothing may be ticked.
  await page.waitForTimeout(6000);
  check('nothing goes green on a run of fast plucks', (await settledCount(page)) === 0,
    `${await settledCount(page)} settled`);
  check('and the screen never claimed one was in tune',
    !/in tune/i.test(await text(page, '.tuner-call')), await text(page, '.tuner-call'));
  await browser.close();
}

// --- the shape of it, on both screens the author practises on ---------------
for (const [label, viewport] of [
  ['390x844', { width: 390, height: 844 }],
  ['430x932', { width: 430, height: 932 }],
  ['1366x680', { width: 1366, height: 680 }],
]) {
  console.log(`\nchromium: the instrument at ${label}\n`);
  const { browser, page, errors } = await open(chromium, { mic: 'denied', viewport });
  await page.waitForSelector('.tuner-blocked', { timeout: 10000 });
  check('a refusal fits the screen', (await sideways(page)) <= 0);
  await page.screenshot({ path: `${OUT}/tuner-denied-${label}.png` });
  await browser.close();

  const live = await open(chromium, { viewport });
  await live.page.waitForSelector('.headstock', { timeout: 10000 });
  await live.page.waitForTimeout(900);
  check('six pegs are reachable', (await live.page.locator('.headstock-peg').count()) === 6);
  check('the instrument fits the screen', (await sideways(live.page)) <= 0);
  await live.page.screenshot({ path: `${OUT}/tuner-live-${label}.png` });
  check('no console errors', errors.length === 0, errors.join(' | '));
  await live.browser.close();
}

console.log(failures ? `\n${failures} FAILED\n` : '\nALL PASS\n');
process.exit(failures ? 1 : 0);
