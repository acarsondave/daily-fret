# HANDOFF: true offline (branch work/true-offline, not pushed)

## Root causes (reproduced with tests/browser/offlineAudio.mjs on unchanged main)
- `coach/**` was globIgnored: offline cold start had 0/100 clips + no manifest
  unless each had been heard online before (precache 2.14 MiB).
- Coached intro awaited voice (up to 10 s/clip, manifest failure cached for the
  session), so drill + metronome start could stall/skew. Raw metronome scheduling
  itself was fine (first click ~80 ms, gaps exact).
- YouTube API loader never rejected; Firestore first read waited ~10 s; no
  retry of the reconcile after reconnect.

## Fixes
- vite.config.ts: precache mp3/json/wasm/etc incl. whole coach pack (revisions
  => changed clips re-fetched, cleanupOutdatedCaches); runtime caches removed.
- public/sw-extra.js: Range 206 for cached audio (Safari), deletes old coach-* caches.
- coachVoice: clip start watchdog (0.8 s offline/4 s), manifest timeout 3 s/0.5 s
  offline, failure backoff 15 s. CoachedSession: 12 s intro budget.
- youtube.ts/YouTubePlayer/SongRecordStage: fail fast, "Needs internet" message.
- firebaseSync: 6 s read timeout, offline short-circuit, retry on `online`/visible
  (merge rules unchanged). App.tsx pill shows "Offline".
- Settings > Practice: "Offline ready ✓" / "Downloading for offline…".
- Tests: tests/browser/offlineAudio.mjs (in test:offline), tests/coachVoiceStall,
  tests/swExtra; coachManifest.mjs updated to the precache-revision model.

## Gate (all exit 0)
npm test 72 suites pass (incl. new 2); tsc -b --force clean; lint clean; build OK,
precache 161 entries / 5998.60 KiB (was 58 / 2187 KiB). Browser vs preview:
offline, offlineAudio (3 runs), smoke, onboarding, tuner, theoryEar, coached,
quickPaths, coachManifest, settings, songChartMode pass. Chromium only; I did
not run WebKit / full `npm run health`.

## Cannot be offline
YouTube/Vimeo embeds (record mode; chart mode works), JustinGuitar links,
live Firestore sync (local saves; syncs on reconnect).
## Note
First visit downloads ~6 MB; Settings line shows progress state.
