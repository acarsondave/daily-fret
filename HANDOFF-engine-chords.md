# HANDOFF: engine chords (work/engine-chords, not pushed)
State: adapter + ear-engine chords-2 vendored; review defects P1-P3 fixed with regression tests
(`tests/engineChordsReview.test.mjs`, fail on the old adapter). Details: docs/engine-chords.md.

Before merge:
- ear-engine tag chords-2 is pushed (origin main + tag); `node scripts/sync-ear-engine.mjs chords-2 --check` needs no EAR_ENGINE_DIR.
- Pushing main auto-deploys: needs the owner's go-ahead.
- Flag: src/lib/engineChords.ts default ON; localStorage df.engineChords=0 to roll back.

Known: Am/C drill with Em played still 8/20 false changes (built-in 20). CPU ~30-35 ms/s engine vs ~15 legacy (48 kHz, loaded VPS).
Rejected: OR-fusion with the built-in (comping false-accept 0.042 vs 0.015 limit).
