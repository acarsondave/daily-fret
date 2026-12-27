// Vendors the browser-safe core of ear-engine (github.com/acarsondave/ear-engine) into
// src/vendor/ear-engine at a pinned tag/sha, and records what was taken in VENDOR.json.
//
//   node scripts/sync-ear-engine.mjs <tag-or-sha>          # clone the public repo, copy, record
//   node scripts/sync-ear-engine.mjs <tag-or-sha> --check  # fail if src/vendor differs (by content, at that ref's resolved sha)
//   EAR_ENGINE_DIR=/path/to/checkout node scripts/sync-ear-engine.mjs <ref>   # use a local checkout instead of cloning
//
// Why vendored and not an npm/git dependency: see docs/LISTENING.md.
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

// Closure of files reachable from the modules Daily Fret imports (the browser pieces only, incl. the chord verifier: no index.ts, so no
// transcribe/ model code, no wav/resample, no node.ts, no cli.ts). Add an entry here when src/ starts using another module.
const ENTRIES = ['pitch/tracker.ts', 'pitch/held.ts', 'checks.ts', 'chords/verify.ts'];
const files = new Map();
const queue = [...ENTRIES];
while (queue.length) {
  const f = queue.pop();
  if (files.has(f)) continue;
  let src;
  try {
    src = show(f);
  } catch (error) {
    if (!check) throw error;
    console.log(`DRIFT: ${f} is not in ${sha.slice(0, 12)}`);
    process.exit(1);
  }
  files.set(f, src);
  for (const m of src.matchAll(/from '(\.[^']+?)\.js'/g)) queue.push(posix.normalize(posix.join(posix.dirname(f), m[1])) + '.ts');
}
const rewrite = (s) => s.replace(/(from '\.[^']*?)\.js'/g, "$1'");
// The header carries the resolved sha only, never the ref name, so --check compares content and not how the pin was spelled.
const header = `// VENDORED from github.com/acarsondave/ear-engine @ ${sha.slice(0, 12)}. Do not edit: run scripts/sync-ear-engine.mjs.\n`;
const out = new Map([...files].map(([f, s]) => [f, header + rewrite(s)]));
// Apache-2.0 requires LICENSE and NOTICE to travel with the copy (NOTICE credits Spotify Basic Pitch).
for (const f of ['LICENSE', 'NOTICE']) out.set(f, git('show', `${sha}:${f}`));
const vendor = { repo: 'github.com/acarsondave/ear-engine', ref, sha, license: 'Apache-2.0', files: [...files.keys()].sort() };
const vendorJson = (v) => JSON.stringify(v, null, 2) + '\n';
out.set('VENDOR.json', vendorJson(vendor));

let drift = [];
if (check) {
  for (const [f, s] of out) {
    const p = join(OUT, f);
    if (!existsSync(p)) { drift.push(f + ' (missing)'); continue; }
    let have = readFileSync(p, 'utf8');
    let want = s;
    if (f === 'VENDOR.json') {
      // the resolved sha is the identity; the ref is only how it was named when pinned
      const strip = (t) => { try { const o = JSON.parse(t); delete o.ref; return vendorJson(o); } catch { return t; } };
      have = strip(have); want = strip(want);
    }
    if (have !== want) drift.push(f);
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
