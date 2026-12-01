> NEXT, after m5 lands: owner brief at /root/.hermes/state/keeper/daily-fret/OWNER-BRIEF-2026-12-01-repos-readme-seo.md (repo cleanup, READMEs, SEO, footer link). Read it before you report back to the owner.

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

## Compute note (owner, 1 Dec 21:35 CET)
VPS is loaded (Moneque work, almost done). Owner OK'd using his Mac meanwhile for heavy test/flake/experiment runs:
ssh -i /root/.ssh/id_ed25519_jupiter_mac acarson@100.92.211.121  (8 cores, idle, macOS 15.8.3)
Node v26.12.1 (same as VPS) at ~/tools/node/bin (export PATH=~/tools/node/bin:$PATH). No node on default PATH.
Copy the worktree over with rsync; run in ~/work/. Optional only: never block or poll waiting on the Mac; results still need VPS-side confirmation before shipping. Don't open apps or windows on his screen.
