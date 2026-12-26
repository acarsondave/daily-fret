# Daily Fret

A guitar practice app that listens while you play. You build a short daily routine, and the drills count your chord changes, check your timing and keep your history.

![Today's routine in Daily Fret, with four tasks, a practice streak and the latest numbers](docs/images/today.webp)

It runs in the browser and works without an account. The microphone is analysed on your device, and the app never uploads sound or video.

> [!NOTE]
> Daily Fret is the first version of an idea that has been rebuilt as [Arpely](https://arpely.com). It stays online. Fixes are welcome here. Please open an issue before you start on a large feature.

## What it does

| | |
|---|---|
| **Chord drills** | Chord Perfect counts how often you place a shape cleanly. One-Minute Changes counts switches between two chords. |
| **Rhythm drills** | Strum and picking timing against a click, in 4/4, 3/4 and 6/8. |
| **Coached mode** | Runs your whole routine hands-free, with a spoken coach and rests between drills. |
| **Quick mode** | Runs only the tasks you pick, for days when time is short. |
| **Tuner, note finder and ear training** | Find notes on the neck, and hear or sing intervals. |
| **Play-along songs** | Chord charts that follow a YouTube video. |
| **Progress** | Your numbers per chord pair, over time. |

<p>
  <img src="docs/images/drill.webp" width="49%" alt="The Chord Perfect drill counting placements of an A minor chord">
  <img src="docs/images/progress.webp" width="49%" alt="A chart of chord changes a minute between A and D rising over three weeks">
</p>

The screenshots use sample practice data and a simulated guitar.

## Run it

You need Node 22.18 or newer.

```sh
git clone https://github.com/acarsondave/daily-fret.git
cd daily-fret
npm ci
npm run dev
```

Open the address it prints, allow the microphone and start a drill. Use speakers for the rhythm drills, because the app listens for its own click to know where the beat is.

### Sync between devices (optional)

Practice is saved in the browser. To sync it, create a Firebase project with email and password sign-in and Firestore, then:

1. Copy `.env.example` to `.env` and fill in your web app's config. These values end up in the browser and are not secret.
2. Deploy `firestore.rules`. The rules let each person read and write only their own data.

## How it listens

Pitch and chord detection come from [ear-engine](https://github.com/acarsondave/ear-engine), a separate library copied into `src/vendor`. [docs/LISTENING.md](docs/LISTENING.md) explains what the app can hear, what it can't, and why it would rather miss a chord than praise a wrong one.

## Find your way around

| Path | What is there |
|---|---|
| `src/audio` | Microphone, detectors, click and coach voice |
| `src/components` | Screens and drills |
| `src/lib` | Rules without UI: scoring, tempo, routines, sync |
| `src/store` | Saved state (Zustand) |
| `src/data` | Songs, lessons, skills and the starter routine |
| `tests` | Unit tests, with browser tests in `tests/browser` |

Built with React, TypeScript and Vite.

## Contributing

Bug reports from real guitars are the most useful thing you can send. See [CONTRIBUTING.md](CONTRIBUTING.md).

## Licence

[Apache-2.0](LICENSE). It covers the code. It does not cover the coach voice clips in `public/coach`, or the third-party material below, which keeps its own terms.

## Credits

- The course outline in `src/data/curriculum.ts` comes from [JustinGuitar](https://www.justinguitar.com): lesson titles, their order, links and video ids. The lessons themselves are not in this repo. Daily Fret is not affiliated with JustinGuitar.
- The songs in `src/data/songs.ts` belong to their writers and publishers.
- The fonts are Outfit and Plus Jakarta Sans, under the SIL Open Font License. Their licences are beside them in `public/fonts`.
- The coach's voice was made with [ElevenLabs](https://elevenlabs.io) on its free plan, for non-commercial use. If you reuse the code in something commercial, record your own clips.
- The guitar on the Arpely card is our own render. Its wood is [Rosewood Veneer 1](https://polyhaven.com/a/rosewood_veneer1) from Poly Haven (CC0), and the name on it is set in [Yellowtail](https://fonts.google.com/specimen/Yellowtail) (Apache-2.0).
- ear-engine is Apache-2.0. Its licence and notices are in `src/vendor/ear-engine`.
