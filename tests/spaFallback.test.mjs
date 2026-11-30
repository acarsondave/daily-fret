// Cloudflare Pages turns a root 404.html into real 404s for missing paths; the
// service worker must not precache it. (vite preview itself always falls back
// to index.html, so the 404 behaviour is a Pages property, checked after deploy:
// curl -I https://routines.minirecc.com/assets/missing.js -> 404.)
import { existsSync, readFileSync } from 'node:fs';

let failures = 0;
const check = (l, ok, d) => { if (!ok) failures++; console.log(`  ${ok ? 'ok  ' : 'FAIL'}  ${l}${d ? ' — ' + d : ''}`); };
const url = (p) => new URL(p, import.meta.url);

console.log('\nSPA fallback\n');
check('public/404.html exists', existsSync(url('../public/404.html')));
check('404.html is static (no scripts)', !/<script/i.test(readFileSync(url('../public/404.html'), 'utf8')));
check('vite config keeps 404.html out of the precache', /globIgnores:\s*\['404\.html'\]/.test(readFileSync(url('../vite.config.ts'), 'utf8')));
if (existsSync(url('../dist/index.html'))) {
  check('built dist contains 404.html', existsSync(url('../dist/404.html')));
  const sw = readFileSync(url('../dist/sw.js'), 'utf8');
  check('the built worker does not precache 404.html', !sw.includes('404.html'));
  check('navigations still fall back to index.html', sw.includes('NavigationRoute') || sw.includes('createHandlerBoundToURL'));
} else {
  console.log('  skip  dist checks (no build)');
}
console.log(failures ? `\n${failures} FAILED\n` : '\nall passed\n');
process.exit(failures ? 1 : 0);
