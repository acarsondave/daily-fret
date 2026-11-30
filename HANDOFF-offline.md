# HANDOFF: true offline (branch work/true-offline, not pushed)

## What it does
Precaches the whole app + coach voice pack (vite.config.ts; ~6 MB, 161 entries);
voice/YouTube/Firestore fail fast; sync retries after reconnect. Offline suite:
tests/browser/offlineAudio.mjs (in `npm run test:offline`).

## Review round 1 fixes
- P1 data loss: placeholder accounts for an unseen uid are flagged
  `unresolvedAccounts` (store, persisted, never uploaded). Cloud wins until a
  cloud read completes (`applyCloudSnapshot`); DailyPath shows the skeleton /
  "Offline — your practice loads when you reconnect"; QuickSetup hidden.
  firebaseSync has a `generation` guard (sign-out mid-reconcile attaches nothing).
- Pill: `syncFailed` -> "Not synced" (online) / "Offline"; retry 15/30/60 s.
- public/404.html (Pages then 404s missing paths; excluded from precache).
  vite preview still SPA-falls-back, so check live: missing /assets/x.js -> 404.
- Coached intro: `expired` flag + announceDrill false if interrupted.
- CLIP_START_OFFLINE_MS 1800; no HTTP-cache warming when a SW is supported.
- sw-extra.js: multi/inverted Range ignored (full 200); reads only the
  workbox-precache cache.
- offlineReady: pure `offlineStateFor`, backoff poll, gives up -> "Offline
  download failed — reopen online"; pending update != ready; persist() once;
  iPhone Add to Home Screen note.
- youtube.ts: no second iframe_api tag; online-aware message, Try again, auto
  retry on `online`.

## Tests added
unresolvedAccount, offlineReady, youtubeLoader, spaFallback (unit); swExtra,
coachVoiceStall extended; offline.mjs placeholder-skeleton browser case.

## Not covered
Chromium only; no WebKit, no `npm run health`, no real Firestore/Pages run.
YouTube/Vimeo, JustinGuitar links and live sync cannot work offline.
