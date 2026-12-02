# Engine chords (ear-engine ChordVerifier in the Coached chord drills)

Branch `work/engine-chords`. Vendor: ear-engine m8 `34cef36` (was chords-2 at this doc's writing, chords-3 then 6e8d454) (verifier fixes below; `sync --check` works without EAR_ENGINE_DIR once the tag is on origin), `src/vendor/ear-engine/chords/`.

## What runs
- `src/audio/engineChords.ts`: `EngineChordDetector`, a drop-in for `ChordDetector` (same options, `processFrame`, `setOffset`,
  `setRestrict`, same `ChordEvent`/`LevelEvent`). The built-in detector keeps running underneath for the level meter, noise
  floor and chroma (so `usePassiveRefine`/signal meter are untouched); only the chord decision comes from
  `ChordVerifier`; the strum flag (attack rise/level) stays the built-in detector's. The verifier's own strike detector fires on
  swells inside a ringing chord: first draft used it and Chord Perfect read 14 for 12 in the browser suite, with target = the drill's expected chord and pool = `restrictTo`.
- Drills set the target: Chord Perfect (each block's chord), One-Minute Changes and Chord Rotation (the *next* chord, once the
  opening chord has been heard; before that there is no target and the built-in events pass through). Onboarding ChordsScreen
  has no target, so it is unchanged.
- Verdict mapping: accept -> `onChord` + level frames carry the target; reject -> level chord `'?'` (a strum that was something
  else); partial / unclear -> chord `null` ("not yet", never counted as wrong). No new UI: nothing draws `partial`.
- Capo: `offset` becomes `targetFromName(..., { capo })`; tested at capo 2 and 3 (offset 0 does not accept a capo'd shape).
- Sustain accepts are held 0.2 s and cancelled by a strike right behind their window **inside ear-engine chords-2**
  (`sustainHoldSec`); the adapter no longer holds them (no double hold). `setTarget` there cancels in-flight checks; the adapter
  also drops verdicts whose strike began > 0.15 s before the last retarget.
- Strike accepts reach `onChord` only if the built-in detector saw that strike (strum flag, or its own chord event for the
  target, within -0.25 s/+0.35 s of the onset). Otherwise parked, dropped after 0.35 s (`phantomDrops`). Without this a
  restrum-with-lift read as the other chord. Sustain accepts are not gated. An accept that lands before the built-in flag
  survives it (`heldOnset`), so Chord Perfect with a lift ring at 1 s counts 12/12.
- Verifier pool = drill chords + A Am C D Dm E Em F G (capo-transposed), so an off-pair chord is not forced onto the pair.
  The built-in detector keeps the drill's `restrictTo`.
- **Passive calibration bypass:** the engine's label and confidence never reach calibration. Level `margin` is the built-in
  detector's, and only while it agrees with the target; otherwise 0. Calibration learns from the built-in path only.
- Per frame the adapter allocates nothing but what ChordVerifier itself returns; `dispose()` (called from `ChordCapture.stop`)
  drops handlers and verifier.

## Flag
`src/lib/engineChords.ts`: `ENGINE_CHORDS_DEFAULT = true`; `localStorage['df.engineChords'] = '0'|'1'` overrides.
Rollback = set the default false (or the key to '0'). Chosen at mic-start, logged in the diagnostics export
('chord path: ...').

## OR-fusion decision: engine only
Tested headlessly (ear-engine bench, DF 9-chord pool, leave-one-player-out GuitarSet, DF detector *uncalibrated*; script kept
out of the repo): accept if either path accepts.

| set | accept engine / DF / OR | false-accept (wrong targets) engine / DF / OR |
|---|---|---|
| pure strums (n=244) | 0.975 / 0.885 / 0.988 | 0.0041 / 0.0092 / **0.0128** |
| all incl. comping (n=505) | 0.695 / 0.703 / 0.820 | 0.0173 / 0.0304 / **0.0421** |

(pooled numbers; per-player means in the bench are 0.962 vs 0.860 pure.) OR stays under 0.015 only on pure strums and
triples FA on comping (per-player up to 0.056). Rule was "<= 0.015", so: no fusion. Limitation: DF was measured uncalibrated;
a per-guitar-calibrated DF was not measurable on that data.

## m6 review fixes (chords-3)
- **Stuck learner.** A strum held back for a ringing chord tone (every suspect is an extra string that is a tone of the target: C/Am/D/Dm over an
  open bass string) is counted after 3 such strums in a row on that chord (2 in Chord Rotation, which meets a chord once per lap); the hint stays,
  reading "Got it · next time mute the low E string". A wrong fret / wrong chord is never forgiven. A silent hold (no named wrong string; verdict `partial` — including a
  partial whose only finding is missing/weak strings — or `unclear`, never `reject`; built-in detector reads the target) counts toward the same rule, reset by any named non-chord-tone fault. (Letting `reject`s through counted wrong
  chords: exp2 0 -> 53, exp1 8 -> 200.)
- **Alternative grips** accepted without hint (ear-engine `ALTERNATE_SHAPES`, chord tones + right bass only): G 320003 3x0003 320033 3x0033;
  C x32010 332010; D xx0232 200232; A x02220 002220; Am x02210 002210. Same in Chord Perfect and Rotation.
- **Tuning.** The engine searches a global offset (+-40 c); all open chords pass at +-30 c.
- **Rotation pace.** A suspect that is a note of the previous accepted chord is ignored for RING_OVER_SEC (1.3 s) after a change.
- **a11y.** Always-mounted `role=status aria-live=polite` sr-only region; only its text changes.

## m7 review fixes
- **Never reject -> accept.** The Rotation ring-over path no longer takes a `reject` (it let parallel chords through: A for Am, Dm for D, E for Em,
  G for D, Dm for F; rotadv wrong-chord credits 42/350 -> 0/350). Regression tests in `engineShapes.test.mjs`.
- **Ring-over is narrower.** A wrong-note suspect counts as the old chord ringing only on an OPEN string of the previous shape (a fretted note dies with the finger).
- `stuckAfter` is passed explicitly (Chord Rotation: `STUCK_AFTER_ROTATION`), not inferred from `target == null`. Hint live region alternates a zero-width space so a repeated hint is re-announced.
- **Not fixed (measured, rejected):** accepting `unclear/ambiguous` when the built-in detector reads the target recovers weak-string D/G (97 -> 101/108 vs main 106) but raises confusable credit (D maj7 2 -> 8 of 12). Silent hold-backs in Chord Perfect with a weak string / nylon stay a known cost of the veto.

## Known limits
- `partial` and per-string `missing/weak` are unused (weak P/R 0.42/0.65).
- Comping/all set accept is 0.68-0.70 for both paths; no gain there, only fewer false accepts.
- `unclear` strums just don't count; a player on a very quiet guitar sees "not heard yet".
