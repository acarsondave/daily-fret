// Retrying the YouTube API after a timeout must not stack a second script tag.
let failures = 0;
const check = (l, ok, d) => { if (!ok) failures++; console.log(`  ${ok ? 'ok  ' : 'FAIL'}  ${l}${d ? ' — ' + d : ''}`); };

const tags = [];
globalThis.window = globalThis;
Object.defineProperty(globalThis, 'navigator', { value: { onLine: true }, configurable: true });
globalThis.document = {
  head: { appendChild: (t) => tags.push(t) },
  createElement: () => ({ remove() { const i = tags.indexOf(this); if (i >= 0) tags.splice(i, 1); } }),
  querySelector: (sel) => tags.find((t) => sel.includes(t.src)) ?? null,
};
const { loadYouTubeApi, setYouTubeLoadTimeout } = await import('../src/lib/youtube.ts');
setYouTubeLoadTimeout(50);

console.log('\nYouTube API loader\n');
const first = await loadYouTubeApi().then(() => 'ok', (e) => e.message);
check('a script that never answers times out', first === 'timeout', first);
const second = loadYouTubeApi().then(() => 'ok', (e) => e.message);
check('the retry does not append a second script', tags.length === 1, `${tags.length} tags`);
globalThis.YT = { Player: class {}, PlayerState: {} };
window.onYouTubeIframeAPIReady();
check('the late first script still resolves the retry', (await second) === 'ok');

console.log(failures ? `\n${failures} FAILED\n` : '\nall passed\n');
process.exit(failures ? 1 : 0);
