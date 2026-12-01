# HANDOFF: engine chords (branch work/engine-chords, not pushed)
- Vendor re-synced to ear-engine chords-1 (dfcd124); sync script ENTRIES gained `chords/verify.ts`.
- `src/audio/engineChords.ts` adapter; `ChordCapture.setTarget`, `useChordDetector.setTarget`; drills set targets.
- Flag `src/lib/engineChords.ts` (default ON; `localStorage df.engineChords` '0'/'1').
- OR-fusion with built-in detector rejected (comping FA 0.042 > 0.015). See docs/engine-chords.md.
- Tests: `node tests/run.mjs engineChords`; `npm run test:chords` runs the browser suite on both flag states.
- Before merge: push ear-engine tag chords-1 so `sync --check` works without EAR_ENGINE_DIR. Pushing main auto-deploys.
