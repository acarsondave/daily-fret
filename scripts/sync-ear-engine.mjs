// Vendors the browser-safe core of ear-engine (github.com/acarsondave/ear-engine) into
// src/vendor/ear-engine at a pinned tag/sha, and records what was taken in VENDOR.json.
//
//   node scripts/sync-ear-engine.mjs <tag-or-sha>          # clone the public repo, copy, record
//   node scripts/sync-ear-engine.mjs <tag-or-sha> --check  # fail if src/vendor differs from that ref
//   EAR_ENGINE_DIR=/path/to/checkout node scripts/sync-ear-engine.mjs <ref>   # use a local checkout instead of cloning
//
// Why vendored and not an npm/git dependency: see docs/ear-engine.md.
// The copy is the engine's own TypeScript, unmodified except that relative imports lose their ".js"
// suffix (Daily Fret's test runner resolves extensionless specifiers, like the rest of src/).
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync, existsSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'src/vendor/ear-engine');
const REPO = 'https://github.com/acarsondave/ear-engine.git';
const PKG = 'packages/ear-engine/src';
const ref = process.argv[2];
const check = process.argv.includes('--check');
if (!ref) { console.error('usage: sync-ear-engine.mjs <tag-or-sha> [--check]'); process.exit(2); }

let dir = process.env.EAR_ENGINE_DIR;
let tmp = null;
if (!dir) {
  tmp = mkdtempSync(join(tmpdir(), 'ear-engine-'));
  execFileSync('git', ['clone', '--quiet', REPO, tmp], { stdio: 'inherit' });
  dir = tmp;
}
const git = (...a) => execFileSync('git', ['-C', dir, ...a], { encoding: 'utf8' });
const sha = git('rev-parse', `${ref}^{commit}`).trim();
const show = (p) => git('show', `${sha}:${PKG}/${p}`);

// Closure of files reachable from index.ts: everything the core entry exports, nothing else (no node.ts, cli.ts).
const files = new Map();
const queue = ['index.ts'];
while (queue.length) {
  const f = queue.pop();
  if (files.has(f)) continue;
  const src = show(f);
  files.set(f, src);
  for (const m of src.matchAll(/from '(\.[^']+?)\.js'/g)) queue.push(posix.normalize(posix.join(posix.dirname(f), m[1])) + '.ts');
}
const rewrite = (s) => s.replace(/(from '\.[^']*?)\.js'/g, "$1'");
const header = `// VENDORED from github.com/acarsondave/ear-engine @ ${sha.slice(0, 12)} (${ref}). Do not edit: run scripts/sync-ear-engine.mjs.\n`;
const out = new Map([...files].map(([f, s]) => [f, header + rewrite(s)]));
const vendor = { repo: 'github.com/acarsondave/ear-engine', ref, sha, license: 'Apache-2.0', files: [...files.keys()].sort() };
out.set('VENDOR.json', JSON.stringify(vendor, null, 2) + '\n');

let drift = [];
if (check) {
  for (const [f, s] of out) {
    const p = join(OUT, f);
    if (!existsSync(p) || readFileSync(p, 'utf8') !== s) drift.push(f);
  }
  const have = existsSync(OUT) ? readdirSyncDeep(OUT) : [];
  for (const f of have) if (!out.has(f)) drift.push(f + ' (extra)');
  console.log(drift.length ? 'DRIFT: ' + drift.join(', ') : `ok: src/vendor/ear-engine matches ${sha.slice(0, 12)} (${out.size} files)`);
} else {
  rmSync(OUT, { recursive: true, force: true });
  for (const [f, s] of out) { mkdirSync(dirname(join(OUT, f)), { recursive: true }); writeFileSync(join(OUT, f), s); }
  console.log(`vendored ${out.size} files from ${sha.slice(0, 12)} (${ref})`);
}
if (tmp) rmSync(tmp, { recursive: true, force: true });
process.exit(drift.length ? 1 : 0);

function readdirSyncDeep(d, base = '') {
  return readdirSync(join(d, base), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? readdirSyncDeep(d, posix.join(base, e.name)) : [posix.join(base, e.name)]));
}
