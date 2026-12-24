# Contributing to Daily Fret

## Report a problem

Open an issue and say what you played, what the app showed, and which browser, device and microphone you used. If a drill miscounted, name the drill and the chords.

Issues are public. Only attach recordings you made yourself.

## Send a change

For anything bigger than a fix, open an issue first so we can agree on it before you spend time.

1. Fork the repo and make a branch.
2. Run `npm ci`, then `npm run dev`.
3. Make one change per pull request. Add a test if you change a rule in `src/lib` or a detector in `src/audio`.
4. Run the checks:

   ```sh
   npm run lint
   npm run build
   npm test
   ```

5. Open the pull request. Say what changed, why, and how you tried it. Add a screenshot if the screen changed.

There is no CI, so the checks you run are the ones that count.

Contributions are released under the project's Apache-2.0 licence.

## Tests

`npm test` runs every suite and takes several minutes, because many of them play simulated guitar through the detectors. To run one, give part of its file name: `npm test -- pitch`.

The browser tests need the app on port 5199:

```sh
npx playwright install chromium
npm run dev -- --port 5199
npm run test:browser   # in a second terminal
```

`npm run test:chords` puts simulated strums through the real chord drill in the browser. Run it if you touch chord detection.

## Things to know

- **Stored practice must survive.** People have months of history in their browser. If you change the saved state, old data has to load without losing anything.
- **A wrong "yes" is worse than a miss.** Don't loosen a detector to make a count go up. Read [docs/LISTENING.md](docs/LISTENING.md) first.
- **Don't edit `src/vendor/ear-engine`.** Change it in [ear-engine](https://github.com/acarsondave/ear-engine), then run `node scripts/sync-ear-engine.mjs <tag-or-commit>`.
- **Don't add lyrics, tabs or lesson text.** New songs hold chords and timing only. Link to the source instead of copying it.
- **Coach voice.** The phrases are in `scripts/coach-phrases.mjs`. New clips need an ElevenLabs key, so leave them out and say in the pull request which phrases are new.
