# Engine m5 in Daily Fret (branch work/engine-m5, not pushed)

Vendored ear-engine tag chords-3-candidate (= m5 acf9559) via sync-ear-engine.mjs (EAR_ENGINE_DIR local).
- Quality drills (Chord Perfect, Chord Rotation) pass the DISPLAYED shapes (displayedShapes, capo via offset)
  -> StringVeto active. Wrong-string => no accept + onHint -> one line "Almost · mute the low E string"
  (named only if suspect conf >= 0.9 else "Almost · check your strings"). src/lib/stringHint.ts, hooks/useStringHint.ts.
- One-Minute Changes passes no shapes -> any voicing, stringVeto:false.
- Fast-change patch: un-park strike accepts when chord != last accepted. Its D<->G lift 0.6 s loss (19->14)
  was the drills' 130 ms MIN_CHANGE gate swallowing a late sustain accept landing beside the next accept;
  fixed by MIN_EMIT_GAP_SEC queue in the adapter (emit later instead of dropping).
- Tests: tests/engineShapes.test.mjs. Harness copy: ~/.hermes/cache/scratch/df-m5 (DF_ROOT=<worktree> ./run.sh exp1|exp2|exp3.mjs).
Open: low-string faults still weak (G + open A passes), 3f/2f G grips indistinguishable, false vetoes on correct play unmeasured
on real guitar, strumTiming/chordPerfect(flag 0)/xp timing tests flake under VPS load (strumTiming also on main).
