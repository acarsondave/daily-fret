// The vendored ear-engine copy: licence travels with it, only the browser pieces are in it, --check is by content at the resolved sha.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

let bad = 0;
const check = (label, ok, detail) => { if (!ok) { bad++; console.log(`  FAIL  ${label}${detail ? ' — ' + detail : ''}`); } else console.log(`  ok    ${label}${detail ? ' — ' + detail : ''}`); };
const V = new URL('../src/vendor/ear-engine/', import.meta.url);
const vendor = JSON.parse(readFileSync(new URL('VENDOR.json', V), 'utf8'));

check('LICENSE is vendored and is Apache 2.0', existsSync(new URL('LICENSE', V)) && /Apache License/.test(readFileSync(new URL('LICENSE', V), 'utf8')));
check('NOTICE is vendored', existsSync(new URL('NOTICE', V)) && readFileSync(new URL('NOTICE', V), 'utf8').length > 20);
check('VENDOR.json lists LICENSE-bearing browser pieces only (no transcribe/, wav, resample, index)', !vendor.files.some((f) => /^transcribe\/|^audio\/|^index\.ts$/.test(f)) && vendor.files.includes('pitch/tracker.ts') && vendor.files.includes('checks.ts'));
check('no transcribe/ directory on disk', !existsSync(new URL('transcribe', V)) && !readdirSync(V).includes('index.ts'));
const lock = readFileSync(new URL('../src/audio/enginePitch.ts', import.meta.url), 'utf8') + readFileSync(new URL('../src/audio/earListener.ts', import.meta.url), 'utf8');
check('src imports vendor modules directly, never the index (it would drag the whole engine into the eager chunk)', !/vendor\/ear-engine'/.test(lock));

const dir = process.env.EAR_ENGINE_DIR ?? fileURLToPath(new URL('../../ear-engine', import.meta.url));
if (existsSync(dir + '/.git')) {
  const run = (ref) => spawnSync(process.execPath, ['scripts/sync-ear-engine.mjs', ref, '--check'], { env: { ...process.env, EAR_ENGINE_DIR: dir }, cwd: new URL('..', import.meta.url).pathname, encoding: 'utf8' });
  const byTag = run(vendor.ref);
  check('--check passes at the pinned ref', byTag.status === 0, byTag.stdout.trim());
  const bySha = run(vendor.sha);
  check('--check passes when the same commit is named by sha instead of tag (compares the resolved sha)', bySha.status === 0, bySha.stdout.trim());
  const other = run(vendor.sha + '~1'); // the previous engine commit: chords exist there too, but the bytes differ
  check('--check fails against a different commit', other.status === 1 && /DRIFT/.test(other.stdout), other.stdout.trim().slice(0, 80));
} else console.log('  skip  no local ear-engine checkout at ' + dir);

console.log(bad ? `\n${bad} FAILED\n` : '\nall passed\n');
process.exit(bad ? 1 : 0);
