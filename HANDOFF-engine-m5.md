> NEXT, after m5 lands: owner brief at /root/.hermes/state/keeper/daily-fret/OWNER-BRIEF-2026-12-01-repos-readme-seo.md (repo cleanup, READMEs, SEO, footer link). Read it before you report back to the owner.

# Engine m6 in Daily Fret (branch work/engine-m5, NOT pushed/merged)

Vendored ear-engine chords-3 (= m6 6e8d454, pushed) via sync-ear-engine.mjs; `sync-ear-engine.mjs chords-3 --check` OK.
- Drills pass the DISPLAYED shapes (displayedShapes, capo via offset): string veto on. Wrong string -> no accept + "Almost · ..." hint.
- m6 fixes: tuning search (+-30 c all chords); alt grips (ALTERNATE_SHAPES: G 320003 3x0003 320033 3x0033, C x32010 332010, D xx0232 200232,
  A x02220 002220, Am x02210 002210); stuck rule (src/audio/engineChords.ts holdBack/confirmHold: 3 held-back strums of a ringing chord tone,
  2 in Rotation -> accepted, hint "Got it · next time mute the low E string"; wrong fret / wrong chord never); Rotation ring-over (RING_OVER_SEC 1.3 s);
  always-mounted sr-only role=status live region (ChordTrainer, ChordRotation).
- One-Minute Changes passes no shapes -> any voicing, veto off (stuck rule inactive).
- Tests: tests/engineShapes.test.mjs (run via `npm test`; plain node fails on extensionless imports). Harnesses: ~/.hermes/cache/scratch/{m5review,df-m5}.
Open: one-fret errors on high e / two lowest strings are weak (wrong-fret pass 14.9%, exp3); inversion with open E under D/Dm is (correctly) not forgiven; quick-corpus accept -0.9 pt vs m5; strumTiming/chordPerfect flag-0/xp timing flake under load.
