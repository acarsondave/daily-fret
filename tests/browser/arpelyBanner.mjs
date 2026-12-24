// The Arpely banner, with its switch turned on for the test only.
//
//   node tests/browser/arpelyBanner.mjs [outputDir]      BROWSER=webkit for Safari's engine
//
// Runs its own dev server, so the switch in src/lib/arpely.ts is flipped in
// memory and never on disk, and so a signed-in reader can be put in the auth
// store without an account existing anywhere.

import { mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'vite';
import { launch, contextOptions, ENGINE, isWebKit } from './engine.mjs';

const OUT = process.argv[2] ?? 'tests/browser/.shots/arpely';
mkdirSync(OUT, { recursive: true });
const PORT = Number(process.env.PORT ?? 5207);
const BASE = `http://localhost:${PORT}/`;
const server = await createServer({
  cacheDir: join(tmpdir(), 'df-vite-arpely'),
  logLevel: 'error',
  server: { port: PORT, strictPort: true, hmr: false, watch: null, fs: { strict: false } },
  plugins: [{
    name: 'arpely-on',
    enforce: 'pre',
    transform: (code, id) => (id.endsWith('/src/lib/arpely.ts') ? code.replace(/(ARPELY_LAUNCHED[^=]*= )false/, '$1true') : null),
  }],
});
await server.listen();

let failures = 0;
const check = (label, ok, detail) => {
  if (!ok) failures++;
  console.log(`  ${ok ? 'ok  ' : 'FAIL'}  ${label}${detail !== undefined && detail !== '' ? ` · ${detail}` : ''}`);
};

const day = (back) => { const d = new Date(Date.now() - back * 864e5); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-'); };
const practised = {
  activeRoutineId: 'r1',
  routines: [{ id: 'r1', name: 'Module 4 Daily', description: '', isDefault: true, tasks: [
    { id: 't1', title: 'Spider walk', duration: '1 mins', blocks: [{ id: 'b1', label: 'Spider walk', durationSec: 60 }] },
    { id: 't2', title: 'Chord changes', duration: '5 mins' }, { id: 't3', title: 'Strumming', duration: '5 mins' }] }],
  dailyLogs: { [day(3)]: { date: day(3), routineId: 'r1', completedTaskIds: ['t1'] } },
  strumPatterns: [], songLinks: [], userSongs: [], updatedAt: 1, capoFret: 0,
};
const clip = { id: 'c', sessionId: 'c', kind: 'session', date: day(3), taskId: 't1', routineId: 'r1', label: 'Spider walk', startedAt: Date.now() - 3 * 864e5,
  durationMs: 6000, bytes: 1e6, mimeType: 'video/mp4', quality: 'standard', width: 640, height: 360, hasAudio: true, starred: true, endedBy: 'complete', location: { backend: 'indexeddb', key: 'c' } };

const browser = await launch();
async function open({ viewport = { width: 390, height: 844 }, account = practised, known = null, clips = [], signedIn = false, wait = true, ...options } = {}) {
  const ctx = await browser.newContext({ ...contextOptions(viewport), serviceWorkers: 'block', ...options });
  await ctx.route('https://arpely.com/**', (r) => r.fulfill({ contentType: 'text/html', body: '<title>arpely</title>' }));
  await ctx.addInitScript(([acc, rec, other]) => {
    if (acc && !localStorage.getItem('daily-fret-storage')) localStorage.setItem('daily-fret-storage', JSON.stringify({ state: { currentAccountId: 'anonymous', accounts: { anonymous: acc, ...(other ? { 'made-up': other } : {}) } }, version: 0 }));
    if (rec.length) localStorage.setItem('daily-fret-recordings', JSON.stringify({ state: { recordings: rec, settings: { enabled: false, cadence: 'weekly', quality: 'standard', filmDay: 1, filmNoticeOn: null, filmSkipOn: null, keepSessions: 8, cameraId: null }, lastPrune: null }, version: 0 }));
  }, [account, clips, known]);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
  await page.goto(BASE, { waitUntil: 'domcontentloaded' });
  await page.locator('.task-row').first().waitFor({ timeout: 60000 });
  if (signedIn) await signIn(page);
  if (wait) { await card(page).waitFor({ timeout: 10000 }); await page.waitForTimeout(1500); }
  return { ctx, page, errors };
}
const signIn = (page) => page.evaluate(async () => {
  const { useAuthStore } = await import('/src/lib/authStore.ts');
  useAuthStore.setState({ user: { uid: 'made-up', email: 'player@example.com' }, syncing: false });
});
const card = (page) => page.getByRole('region', { name: 'Meet Arpely, version 2 of Daily Fret' });
const stay = (page) => page.getByRole('button', { name: 'Stay on Daily Fret', exact: true });
const shown = async (page) => (await card(page).count()) > 0;
const shot = (page, name) => page.screenshot({ path: join(OUT, `${ENGINE}-${name}.png`) });

try {
  console.log(`\n${ENGINE}: every size\n`);
  for (const [name, width, height] of [['small-phone', 320, 568], ['phone', 390, 844], ['phone-sideways', 844, 390], ['tablet', 820, 1180], ['desktop', 1440, 900]]) {
    const { ctx, page, errors } = await open({ viewport: { width, height } });
    const box = await card(page).boundingBox();
    check(`${name}: whole card on screen`, box.x >= 0 && box.y >= 0 && box.x + box.width <= width && box.y + box.height <= height, `${Math.round(box.width)}x${Math.round(box.height)}, ${Math.round((100 * box.width * box.height) / (width * height))}% of the screen`);
    check(`${name}: nothing cut off or scrolling inside`, await card(page).evaluate((e) => e.scrollHeight <= e.clientHeight + 1 && e.scrollWidth <= e.clientWidth + 1));
    check(`${name}: no sideways scroll`, await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    const sizes = await page.locator('.arpely-acts > *').evaluateAll((els) => els.map((e) => [Math.round(e.getBoundingClientRect().width), Math.round(e.getBoundingClientRect().height)]));
    check(`${name}: both answers 44px tall`, sizes.every(([, h]) => h >= 44), JSON.stringify(sizes));
    check(`${name}: no page errors`, errors.length === 0, errors.join(' | '));
    await shot(page, name);
    await ctx.close();
  }

  console.log(`\n${ENGINE}: true for whoever is reading\n`);
  for (const [name, options, want, not] of [
    ['signed-in', { signedIn: true }, /same email/, /Create an account|Recordings/],
    ['signed-in-with-clips', { signedIn: true, clips: [clip] }, /same email.*Recordings stay here/s, /Create an account/],
    ['signed-out', {}, /Create an account here first.*notes come with you/s, /same email|Recordings/],
    ['signed-out-with-clips', { clips: [clip] }, /Create an account.*Recordings stay here/s, /same email/],
    ['signed-out-known-account', { known: practised }, /Sign in with your Daily Fret email/, /Create an account/],
    ['first-visit', { account: null }, /New here\?/, /Create an account|same email|Recordings/],
  ]) {
    const { ctx, page } = await open(options);
    const text = await card(page).innerText();
    check(name, want.test(text) && !not.test(text), text.split('\n').filter(Boolean)[2]);
    await shot(page, name);
    await ctx.close();
  }

  console.log(`\n${ENGINE}: keyboard and names\n`);
  {
    const { ctx, page } = await open({ viewport: { width: 1440, height: 900 } });
    check('focus is not taken', await page.evaluate(() => document.activeElement === document.body));
    const link = page.getByRole('link', { name: 'Go to Arpely', exact: true });
    check('the way over is a link', (await link.getAttribute('href')) === 'https://arpely.com');
    if (!isWebKit) {
      const order = [];
      for (let i = 0; i < 12 && order.length < 3; i++) {
        await page.keyboard.press('Tab');
        const at = await page.evaluate(() => (document.activeElement.closest('.arpely') ? document.activeElement.textContent.trim() : null));
        if (at) order.push(at);
      }
      check('Tab walks all three in order', order.join(' > ') === 'Create an account > Stay on Daily Fret > Go to Arpely', order.join(' > '));
    }
    await stay(page).focus();
    await shot(page, 'focus');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(400);
    check('Enter on Stay closes it', !(await shown(page)));
    check('and leaves the keyboard on the list', await page.evaluate(() => document.activeElement !== document.body), await page.evaluate(() => document.activeElement.className));
    await page.reload({ waitUntil: 'domcontentloaded' });
    await card(page).waitFor({ timeout: 10000 });
    check('it is back the next time the app is opened', true);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(400);
    check('Escape is Stay', !(await shown(page)));
    await ctx.close();
  }
  {
    const { ctx, page } = await open();
    await page.getByRole('link', { name: 'Go to Arpely' }).click();
    await page.waitForURL(/arpely\.com/);
    check('Go to Arpely goes there', true, page.url());
    await ctx.close();
  }

  console.log(`\n${ENGINE}: it never gets in the way of practice\n`);
  {
    const { ctx, page } = await open({ wait: false });
    await page.locator('.task-row', { hasText: 'Spider walk' }).locator('.task-go').click();
    await page.waitForTimeout(2500);
    check('starting before it appears means it does not appear', !(await shown(page)));
    await shot(page, 'practice-started-first');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(2000);
    check('nor when the drill is closed', !(await shown(page)));
    await ctx.close();
  }
  {
    const { ctx, page } = await open();
    // Timed in the page from the press itself, so a busy machine is not a failure.
    const gone = await page.evaluate(() => new Promise((done) => {
      const button = [...document.querySelectorAll('.task-row')].find((r) => /Spider walk/.test(r.textContent)).querySelector('.task-go');
      const t = performance.now();
      button.click();
      let leaving = null;
      (function look() {
        const el = document.querySelector('.arpely');
        if (el && leaving === null && getComputedStyle(el).opacity < 1) leaving = Math.round(performance.now() - t);
        if (!el || performance.now() - t > 8000) done({ gone: !el, leaving, after: Math.round(performance.now() - t) }); else requestAnimationFrame(look);
      })();
    }));
    check('starting while it is up puts it away', gone.gone, JSON.stringify(gone));
    check('and the drill is what is on screen', await page.locator('.practice-overlay').first().waitFor({ timeout: 10000 }).then(() => true, () => false));
    await page.keyboard.press('Escape');
    await page.waitForTimeout(2000);
    check('for the rest of this opening', !(await shown(page)));
    await ctx.close();
  }
  // A real press at the middle of each button, after bringing it into view the
  // way a player would. Something lying on top fails it.
  for (const [width, height] of [[320, 568], [375, 667], [393, 659], [390, 844], [844, 390], [932, 430], [820, 1180], [1024, 768], [1280, 720], [1440, 900], [1920, 1080]]) {
    for (const [who, account] of [['new', null], ['practised', practised]]) {
      const { ctx, page } = await open({ account, viewport: { width, height } });
      const result = await page.evaluate(() => {
        const free = (e) => { const r = e.getBoundingClientRect(); const y = [r.top + 3, r.top + r.height / 2, r.bottom - 3]; return y.every((at) => e.contains(document.elementFromPoint(r.left + r.width / 2, at))); };
        const start = [...document.querySelectorAll('button')].find((b) => /Start the session/.test(b.textContent));
        const atRest = start ? free(start) : null;
        const buttons = [...document.querySelectorAll('.task-go')];
        const blocked = buttons.filter((b) => { b.scrollIntoView({ block: 'nearest' }); return !free(b); }).length;
        start?.scrollIntoView({ block: 'nearest' });
        return { rows: buttons.length, blocked, atRest, start: start ? free(start) : null };
      });
      // Painted over the card, not only pressable over it: the wordmark is both
      // see-through and out of the way of a press, and still ruins the words.
      const over = await page.evaluate(() => {
        const at = document.querySelector('.arpely').getBoundingClientRect();
        const crosses = (r) => r.width > 0 && r.left < at.right && r.right > at.left && r.top < at.bottom && r.bottom > at.top;
        const marks = [...document.querySelectorAll('.app-footer .footer-mark, .app-footer .footer-link')].filter((e) => crosses(e.getBoundingClientRect()));
        const card = document.querySelector('.arpely');
        const hits = new Set(marks.map((e) => e.className));
        for (let x = at.left + 14; x < at.right - 14; x += 8) for (let y = at.top + 14; y < at.bottom - 14; y += 8) {
          const e = document.elementFromPoint(x, y);
          if (e && !card.contains(e)) hits.add(e.getAttribute('class') ?? e.tagName);
        }
        return [...hits];
      });
      check(`${width}x${height} ${who}: nothing is drawn over the card`, over.length === 0, over.join(' '));
      check(`${width}x${height} ${who}: Start and every task can be pressed`, result.rows > 0 && result.blocked === 0 && result.start !== false, JSON.stringify(result));
      if (who === 'practised') await shot(page, `room-${width}x${height}`);
      await ctx.close();
    }
  }

  // Answering the card partway down the list leaves the reader where they were.
  for (const [width, height] of [[320, 568], [390, 844], [844, 390], [820, 1180], [1280, 720]]) {
    const { ctx, page } = await open({ account: null, viewport: { width, height } });
    const place = () => page.evaluate(() => Math.round(document.querySelectorAll('.task-row')[5].getBoundingClientRect().top));
    await page.evaluate(() => document.querySelectorAll('.task-row')[5].scrollIntoView({ block: 'start' }));
    await page.waitForTimeout(200);
    const before = await place();
    await card(page).getByRole('button', { name: 'Stay on Daily Fret' }).click();
    await page.waitForTimeout(1000);
    const after = await place();
    check(`${width}x${height}: Stay keeps the reader's place`, Math.abs(after - before) <= 2 && !(await shown(page)), `${before} -> ${after}`);
    // At the very end of the page the room is left until they scroll away, then goes.
    await page.evaluate(() => { for (const e of document.querySelectorAll('.task-list-scrollable, .center-content')) e.scrollTop = 0; });
    await page.waitForTimeout(300);
    check(`${width}x${height}: and the page then takes its room back`, await page.evaluate(() => !document.querySelector('.center-content').style.getPropertyValue('--arpely-height')));
    await ctx.close();
  }

  // And so does starting a task from down there and closing it again.
  {
    const { ctx, page } = await open({ account: null });
    const place = () => page.evaluate(() => Math.round(document.querySelectorAll('.task-row')[5].getBoundingClientRect().top));
    await page.evaluate(() => document.querySelectorAll('.task-row')[5].scrollIntoView({ block: 'start' }));
    await page.waitForTimeout(200);
    const before = await place();
    await page.locator('.task-row').nth(5).locator('.task-go').click();
    const overlay = page.locator('.practice-overlay').first();
    await overlay.waitFor({ timeout: 10000 });
    await page.waitForTimeout(800);
    await page.keyboard.press('Escape');
    const closed = await overlay.waitFor({ state: 'detached', timeout: 5000 }).then(() => true, () => false);
    await page.waitForTimeout(600);
    const after = await place();
    check('a task started and closed keeps the place too', closed && Math.abs(after - before) <= 2, `closed ${closed}, ${before} -> ${after}`);
    await ctx.close();
  }

  // The second half of a double press lands on nothing: not on Start, which
  // slides up on a laptop, and not on the task that was behind the card on a phone.
  for (const [width, height] of [[1440, 900], [1366, 768], [820, 1180], [414, 896], [390, 844], [375, 667]]) for (const gap of [120, 250, 350]) {
    const { ctx, page } = await open({ viewport: { width, height } });
    const at = await card(page).getByRole('button', { name: 'Stay on Daily Fret' }).boundingBox();
    const [x, y] = [at.x + at.width * 0.75, at.y + at.height / 2];
    await page.mouse.click(x, y);
    await page.waitForTimeout(gap);
    await page.mouse.click(x, y);
    await page.waitForTimeout(900);
    check(`${width}x${height}: a double press on Stay ${gap}ms apart starts nothing`, (await page.locator('.practice-overlay').count()) === 0 && !(await shown(page)));
    if (gap === 350) {
      await page.locator('.task-row').first().click();
      check(`${width}x${height}: and the next press works`, await page.locator('.practice-overlay').first().waitFor({ timeout: 10000 }).then(() => true, () => false));
    }
    await ctx.close();
  }

  // Twice the text: the card stops short of the header, and the answers show.
  for (const [width, height] of [[320, 568], [390, 844], [844, 390], [1280, 720]]) {
    const { ctx, page } = await open({ viewport: { width, height } });
    await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
    await page.waitForTimeout(600);
    const big = await page.evaluate(() => {
      const free = (e) => { const r = e.getBoundingClientRect(); return e.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)); };
      const reach = (e) => { e.scrollIntoView({ block: 'nearest' }); if (free(e)) return true; e.scrollIntoView({ block: 'start' }); return free(e); };
      const top = document.querySelector('.arpely').getBoundingClientRect().top;
      const header = Math.max(...[...document.querySelectorAll('.header-date, .header-actions button')].map((e) => e.getBoundingClientRect().bottom));
      const answers = [...document.querySelectorAll('.arpely-acts > *')].every(free);
      const blocked = [...document.querySelectorAll('.task-go')].filter((e) => !reach(e)).length;
      return { gap: Math.round(top - header), answers, blocked, start: reach(document.querySelector('.ledger-start')) };
    });
    check(`${width}x${height}: at twice the text the header, answers, tasks and Start are all clear`, big.gap >= 0 && big.answers && big.blocked === 0 && big.start, JSON.stringify(big));
    await shot(page, `text200-${width}x${height}`);
    await ctx.close();
  }

  // The starter list: twelve tasks, long enough to run under the card.
  for (const [name, viewport] of [['phone', { width: 390, height: 844 }], ['tablet', { width: 820, height: 1180 }], ['desktop', { width: 1440, height: 900 }]]) {
    const { ctx, page } = await open({ account: null, viewport });
    // The list scrolls on a desktop, the whole page on anything narrower.
    await page.evaluate(() => { for (const e of document.querySelectorAll('.task-list-scrollable, .center-content')) e.scrollTop = e.scrollHeight; });
    await page.waitForTimeout(400);
    // The header is see-through, so whatever scrolls must stop short of it.
    const behind = await page.evaluate(() => {
      const scroller = document.querySelector('.center-content');
      if (scroller.scrollTop === 0) return 0;
      const controls = [...document.querySelectorAll('.app-header *')].map((e) => e.getBoundingClientRect().bottom);
      return Math.max(0, Math.round(Math.max(...controls) - scroller.getBoundingClientRect().top));
    });
    check(`${name}: nothing scrolls behind the header`, behind === 0, `${behind}px`);
    const last = await page.locator('.task-row').last().boundingBox();
    const at = await card(page).boundingBox();
    check(`${name}: the last task scrolls clear of it`, last.y + last.height <= at.y || last.x + last.width <= at.x, `row ends ${Math.round(last.y + last.height)}, card starts ${Math.round(at.y)}`);
    await shot(page, `scrolled-${name}`);
    await ctx.close();
  }

  console.log(`\n${ENGINE}: beside the other things that open\n`);
  {
    const account = { ...practised, currentLesson: 'b1-501', reminder: { time: '00:00', days: [0, 1, 2, 3, 4, 5, 6], notify: false } };
    for (const [name, viewport] of [['phone', { width: 390, height: 844 }], ['desktop', { width: 1440, height: 900 }]]) {
      const { ctx, page } = await open({ account, viewport });
      const notices = page.locator('.nudge, .mu');
      check(`${name}: the nudge and the routine update wait their turn`, (await notices.count()) === 0);
      await stay(page).click();
      await page.locator('.nudge').waitFor({ timeout: 5000 });
      await page.waitForTimeout(500);
      check(`${name}: and are there once it is answered`, (await notices.count()) === 2, `${await notices.count()} of 2`);
      await shot(page, `after-answer-${name}`);
      await ctx.close();
    }
  }
  {
    const soon = new Date(Date.now() + 90_000);
    const time = `${String(soon.getHours()).padStart(2, '0')}:${String(soon.getMinutes()).padStart(2, '0')}`;
    const ctx = await browser.newContext({ ...contextOptions({ width: 1440, height: 900 }), serviceWorkers: 'block' });
    await ctx.addInitScript(([acc]) => {
      window.sent = [];
      window.Notification = class { static permission = 'granted'; constructor(title) { window.sent.push(title); } };
      localStorage.setItem('daily-fret-storage', JSON.stringify({ state: { currentAccountId: 'anonymous', accounts: { anonymous: acc } }, version: 0 }));
    }, [{ ...practised, reminder: { time, days: [0, 1, 2, 3, 4, 5, 6], notify: true } }]);
    const page = await ctx.newPage();
    await page.goto(BASE, { waitUntil: 'domcontentloaded' });
    await card(page).waitFor({ timeout: 60000 });
    const sent = await page.waitForFunction(() => window.sent.length > 0, null, { timeout: 100_000 }).then(() => true, () => false);
    check('a reminder still goes out while the card is unanswered', sent && (await shown(page)));
    await ctx.close();
  }
  {
    const { ctx, page } = await open();
    await page.locator('.quick-setup > button').first().click();
    await page.waitForTimeout(500);
    const onTop = await page.locator('.quick-setup-panel').evaluate((e) => { const r = e.getBoundingClientRect(); return e.contains(document.elementFromPoint(r.x + r.width / 2, r.bottom - 12)); });
    check('Quick setup opens above it', onTop);
    await shot(page, 'beside-quick-setup');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(400);
    await page.locator('.quick-setup-panel').waitFor({ state: 'detached', timeout: 5000 }).catch(() => {});
    const left = [await page.locator('.quick-setup-panel').count(), await shown(page)];
    check('Escape closes only Quick setup', left[0] === 0 && left[1], `panels left ${left[0]}, card up ${left[1]}`);
    await page.getByRole('button', { name: 'Create an account', exact: true }).click();
    await page.getByRole('button', { name: 'Sign in or create an account', exact: true }).waitFor({ timeout: 20000 });
    check('Create an account opens the account page', (await page.getByRole('tab', { name: /Account/ }).getAttribute('aria-selected')) === 'true');
    await shot(page, 'create-account');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(500);
    check('Escape closes only Settings', (await page.getByRole('dialog').count()) === 0 && (await shown(page)));
    await signIn(page);
    check('and the wording follows once they have one', /same email/.test(await card(page).innerText()));
    await ctx.close();
  }

  console.log(`\n${ENGINE}: offline, coming back, reduced motion, large text\n`);
  {
    const { ctx, page } = await open({ wait: false });
    await page.evaluate(() => { Object.defineProperty(navigator, 'onLine', { configurable: true, value: false }); dispatchEvent(new Event('offline')); });
    await page.waitForTimeout(2000);
    check('offline it stays away: the link could not open', !(await shown(page)));
    await ctx.close();
  }
  {
    const { ctx, page } = await open();
    await stay(page).click();
    const away = (minutes) => page.evaluate((ms) => {
      const real = Date.now;
      const see = (state) => { Object.defineProperty(document, 'visibilityState', { configurable: true, value: state }); document.dispatchEvent(new Event('visibilitychange')); };
      see('hidden'); Date.now = () => real() + ms; see('visible'); Date.now = real;
    }, minutes * 60000);
    await away(5);
    await page.waitForTimeout(1500);
    check('back after five minutes: quiet', !(await shown(page)));
    await away(31);
    await page.waitForTimeout(1500);
    check('back after half an hour: that is opening it again', await shown(page));
    await ctx.close();
  }
  {
    const { ctx, page } = await open({ reducedMotion: 'reduce', wait: false });
    await card(page).waitFor();
    const moved = await card(page).evaluate((e) => new Promise((done) => { const seen = new Set(); const t = performance.now(); (function f() { seen.add(getComputedStyle(e).transform); if (performance.now() - t < 350) requestAnimationFrame(f); else done([...seen]); })(); }));
    check('reduced motion fades without moving', moved.every((t) => t === 'none' || t === 'matrix(1, 0, 0, 1, 0, 0)'), moved.join(' '));
    await ctx.close();
  }
  {
    const { ctx, page } = await open();
    await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
    await page.waitForTimeout(300);
    const box = await card(page).boundingBox();
    check('text at twice the size still fits the screen', box.y >= 0 && box.x >= 0 && box.x + box.width <= 390, `${Math.round(box.width)}x${Math.round(box.height)}`);
    await stay(page).scrollIntoViewIfNeeded();
    check('and Stay can be reached', await stay(page).isVisible());
    await shot(page, 'large-text');
    await ctx.close();
  }
} finally {
  await browser.close();
  await server.close();
}
console.log(failures ? `\n${failures} failed\n` : '\nall passed\n');
process.exit(failures ? 1 : 0);
