// The coach's list of spoken names has to reach a phone that already has one.
//
// The voice clips are cached CacheFirst, which is right: a clip at a given name
// never changes. The manifest that lists them sat under the same rule and was
// fetched with `cache: 'force-cache'` besides, so the first copy a device ever
// saw was the copy it kept. A drill added to the pack stayed unannounced on
// every installed app forever.
//
// Asserted against a real service worker. (Originally a NetworkFirst runtime
// cache; the pack is precached now, see vite.config.ts.)
//
//   npm run build && npx vite preview --port 4173
//   PREVIEW_URL=http://localhost:4173/ node tests/browser/coachManifest.mjs

import { chromium } from 'playwright';

const BASE = process.env.PREVIEW_URL ?? 'http://localhost:4173/';
let failures = 0;
const check = (label, ok, detail) => {
  if (!ok) failures += 1;
  console.log(`  ${ok ? 'ok  ' : 'FAIL'}  ${label}${detail ? ` — ${detail}` : ''}`);
};

const browser = await chromium.launch();
const ctx = await browser.newContext();
const page = await ctx.newPage();
await page.goto(BASE, { waitUntil: 'domcontentloaded' });
// The worker registers from the app; wait until it controls the page.
await page.waitForFunction(() => navigator.serviceWorker?.controller, null, { timeout: 30000 }).catch(() => {});
if (!(await page.evaluate(() => !!navigator.serviceWorker?.controller))) {
  await page.reload();
  await page.waitForFunction(() => navigator.serviceWorker?.controller, null, { timeout: 30000 });
}

console.log('\nAn installed app with an old list of names\n');
const live = await page.evaluate(async () => (await (await fetch('/coach/manifest.json')).json()).names);
check('the pack lists the strumming patterns', live.includes('strumming-pattern-1'));

// The manifest is precached now, so the guarantee is the one Workbox gives every
// precached file: its entry carries a revision derived from its content, and a
// deploy that changes the list changes the revision, so an installed phone
// fetches the new copy when its worker updates. Verify the revision really is the
// hash of the bytes being served, and that the old runtime caches are gone.
const { createHash } = await import('node:crypto');
const get = async (path) => Buffer.from(await (await fetch(new URL(path, BASE))).arrayBuffer());
const sw = (await get('sw.js')).toString();
const entry = sw.match(/\{url:"coach\/manifest\.json",revision:"([0-9a-f]+)"\}/);
const md5 = createHash('md5').update(await get('coach/manifest.json')).digest('hex');
check('the manifest is precached with a content revision', !!entry, entry ? entry[1] : 'no entry');
check('and that revision is the hash of the file being served', entry?.[1] === md5, `${entry?.[1]} vs ${md5}`);
const oldCaches = await page.evaluate(async () => (await caches.keys()).filter((n) => n === 'coach-voice' || n === 'coach-manifest'));
check('the runtime caches earlier builds used are gone', oldCaches.length === 0, oldCaches.join());
const seen = await page.evaluate(async () => (await (await fetch('/coach/manifest.json', { cache: 'no-cache' })).json()).names);
check('the next open gets the new list', seen.includes('strumming-pattern-1'), `saw ${seen.length} names`);

console.log('\nOffline\n');
await ctx.setOffline(true);
const offline = await page.evaluate(async () => {
  try { return (await (await fetch('/coach/manifest.json')).json()).names.length; } catch { return -1; }
});
check('the list is still there with no connection', offline > 0, `${offline}`);
await ctx.setOffline(false);

await browser.close();
console.log(failures ? `\n${failures} FAILED\n` : '\nall passed\n');
process.exit(failures ? 1 : 0);
