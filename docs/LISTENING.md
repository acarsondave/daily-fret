# What the app can hear

Daily Fret uses [ear-engine](https://github.com/acarsondave/ear-engine) for pitch and chords, and its own code for strum timing. One rule runs through all of it: telling someone a wrong chord was right costs more trust than missing a right one.

## Chords

`src/audio/engineChords.ts` wraps ear-engine's `ChordVerifier`. A drill says which chord it expects, and the verifier answers for each strum:

| Answer | What the drill does |
|---|---|
| accept | Counts it |
| reject | Shows that another chord was heard |
| partial or unclear | Nothing. It is never counted as wrong. |

The older built-in detector still runs beside it. It drives the level meter and confirms that a strum happened, so a chord that only swells while ringing is not counted twice.

Counting a chord when either detector accepts it was tried and dropped. On recordings of real players it accepted more right chords in running playing (0.82 against 0.70), but wrong ones went from 1.7% to 4.2%.

Some choices that may look odd in the code:

- **Other grips count**, such as G as `320033` or C as `332010`.
- **An open string that belongs to the chord** gets a hint, not a count. After three such strums in a row the chord counts and the hint stays, so nobody gets stuck. A wrong fret is never forgiven this way.
- **After a change, notes from the last chord may still ring.** For 1.3 seconds they are ignored if they come from an open string.

Known limits: a very quiet guitar shows "not heard yet", and a weak string on D or G is sometimes held back.

## Pitch

The tuner, note finder and ear training use ear-engine's `PitchTracker` through `src/audio/enginePitch.ts`. In the tests, every string in every tuning reads within 1 cent. For singing, a fourth or fifth counts in any octave on the right side of the root. An octave has to be exact.

## Timing

`src/audio/timing.ts` splits the sound in two. The click sits between 2 and 5 kHz, where a strummed guitar is weakest, so the app can hear both and measure one against the other.

- The click has to reach the microphone. On headphones the drill says it can't measure.
- Two strums closer than 0.2 seconds count as one. That limits full 6/8 patterns to 126 eighth notes a minute.
- It can't tell a down-strum from an up-strum, or hear pick angle or accents. Arrows on screen are cues, not something the app checks.

## Turning it off

To compare with the older detectors on one device, set `df.engineChords` or `df.earEngine` to `0` in the browser's local storage. The defaults are in `src/lib/engineChords.ts` and `src/lib/earEngine.ts`.

## Updating ear-engine

ear-engine is copied into `src/vendor/ear-engine`, because npm can't install one package out of its workspace from git. `VENDOR.json` names the exact commit.

```sh
node scripts/sync-ear-engine.mjs <tag-or-commit>
node scripts/sync-ear-engine.mjs <tag-or-commit> --check
```

The second command only compares.
