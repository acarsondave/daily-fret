# ear-engine in Daily Fret

Pitch detection runs on [ear-engine](https://github.com/acarsondave/ear-engine) (Apache-2.0), pinned at tag `realtime-3`.

## How it is consumed: vendored, not a dependency
`src/vendor/ear-engine/` is the engine's own TypeScript (only the browser modules Daily Fret imports, `pitch/tracker` and `checks`, and their closure; no `index.ts`, no `transcribe/`), copied by
`node scripts/sync-ear-engine.mjs <tag-or-sha>`; `VENDOR.json` records the sha; `LICENSE` and `NOTICE` (Apache-2.0) are copied with it. `... --check` compares content at the ref's *resolved sha*, so a tag and its sha are the same pin. Import `../vendor/ear-engine/<module>` directly, never the index.
Why not a git dependency: the repo is an npm-workspaces monorepo whose package ships `dist/` built by `tsc`, and
npm does not build a git dependency or install a workspace sub-package from one; it would need a published or
committed build. Vendoring is reproducible, needs no registry, keeps Cloudflare Pages' build a plain `npm ci`, and
the sources are small (~1.8k lines). The engine was changed to erasable-syntax TS so DF's test runner can load it.
Cost: updates are an explicit sync + diff review. Lint ignores `src/vendor`.

## The flag
`src/lib/earEngine.ts`: `EAR_ENGINE_DEFAULT = true`; override per device with `localStorage['df.earEngine']` = `'1'|'0'`.
Off = the previous in-house YIN detector and the previous sing-back check, unchanged (rollback = set the constant false).

## What runs on the engine
- `src/audio/enginePitch.ts`: `PitchTracker` (MPM, frame/hop scaled with the sample rate: 2048/512 at 44.1/48 kHz, 4096/1024 at 88.2/96 kHz; octaveGuard off; falls back to the in-house detector if it still cannot be built) behind `usePitchDetector`, so Tuner, NoteFinder,
  IntervalEar and every other mic drill use it. The "second string ringing" test is kept (moved unchanged to `secondNote.ts`).
- Smoothing is now in time, not readings (engine hop 11.6 ms vs 46 ms), React publishes at most every 40 ms.
- Interval sing-back: `checkSungQuestion` (engine `checkSungInterval`, 50 c = `SING_CENTS`, same as the in-house check): 5th/4th accept any octave of the
  right note on the right side of the root; P8 needs the exact octave. P8 is singable again.

## Evidence
`tests/pitch.test.mjs` (legacy) and `tests/pitchEngine.test.mjs` (same file against the engine) both pass: all strings in all
tunings within 1 cent, detuned, adversarial, octave errors, two strings at once. With the engine's octave guard ON one assertion
failed (upper string of an octave pair read as the lower), so the adapter turns the guard off; MPM passes without it.
Engine numbers on real recordings: see ear-engine `packages/realtime-bench/results/realtime.json`.
Not done: NoteFinder/Tuner hold logic still uses DF's own checks on top of the engine's readings.

## Sing-back register
Sing items (`ear:<iv>:<dir>:<region>:sing`, separate recall items from hear-and-name) keep root AND target inside `DEFAULT_SING_RANGE`
(A2-E4, MIDI 45-64, a parameter of `earPool`/`earQuestion`); pairs that cannot fit are skipped. `earKey` ignores the engine flag
(it uses the in-house rule), so a task's history does not split when the flag flips. Second-note spectrum is computed once per ~46 ms
of audio, not per reading (engine adapter 30 -> 14 ms CPU per second of audio on the VPS).
