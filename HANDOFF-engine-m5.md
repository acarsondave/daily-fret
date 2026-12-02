> NEXT, after the engine is perfected: owner brief /root/.hermes/state/keeper/daily-fret/OWNER-BRIEF-2026-12-01-repos-readme-seo.md (repo cleanup, READMEs, SEO, footer link), then the UI rebuild. Read before reporting to the owner.

# Engine m7 in Daily Fret (branch work/engine-m5, NOT pushed/merged)

Vendors ear-engine chords-3 (6e8d454); `sync-ear-engine.mjs chords-3 --check` OK. No ear-engine change in m7.
- Drills pass DISPLAYED shapes (string veto on; wrong string -> no accept + "Almost" hint). One-Minute Changes: no shapes, veto + stuck rule off.
- m6: tuning search, ALTERNATE_SHAPES, stuck rule (3 held-back strums; 2 in Rotation), Rotation ring-over 1.3 s, sr-only live region. Detail: docs/engine-chords.md.
- m7 (commits 6500382, f20c346, a8a4cc5): ring-over never accepts a `reject` (P0, tests in engineShapes); ring-over wrong-note only on previous shape's open strings (P1); `stuckAfter` explicit from ChordRotation; live region re-announces repeated hints.
- Tests: `npm test` (plain node fails on extensionless imports). Harnesses: ~/.hermes/cache/scratch/{m6review,m7}.
Open (P2, measured and left): weak string 97-101 vs main 106, nylon sloppy 95 vs 98 (Em 1/6): accepting `unclear/ambiguous` fixes part but lifts confusable credit (Dmaj7 2->8/12). Inversion-with-open-bass shortfall untested here. Flake under load: strumTiming/chordPerfect.
