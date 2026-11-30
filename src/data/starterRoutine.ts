import type { Routine } from '../types';

// The owner's saved Module 6 task list, not their account or practice record.
// Each account owns a deep copy and can change or remove any of it.
const starter: Routine = {
  "description": "G chord work, chord changes, 6/8 strumming, picking and songs.",
  "chords": [
    "A",
    "D",
    "E",
    "Am",
    "Em",
    "G",
    "C"
  ],
  "tasks": [
    {
      "title": "Spider Exercises",
      "description": "1st fret start. Low E to high E.",
      "id": "t1",
      "duration": "3"
    },
    {
      "id": "m6-alternate-picking",
      "source": "module",
      "drill": {
        "durationSec": 60,
        "kind": "alternate-picking",
        "bpm": 90
      },
      "title": "Alternate Picking"
    },
    {
      "id": "m6-g-perfect",
      "title": "G Chord Perfect",
      "source": "module",
      "drill": {
        "durationSec": 120,
        "kind": "chord-trainer",
        "chords": [
          "G"
        ]
      },
      "description": "Two-finger G first. Three-finger alternative: add finger 1 on string 5, fret 2."
    },
    {
      "id": "m6-d-perfect",
      "source": "carry",
      "title": "D Chord Perfect",
      "drill": {
        "kind": "chord-trainer",
        "durationSec": 60,
        "chords": [
          "D"
        ]
      }
    },
    {
      "id": "m6-changes:G>C",
      "title": "Module 6 Changes · G ↔ C",
      "group": {
        "id": "m6-changes",
        "title": "Module 6 Changes"
      },
      "source": "module",
      "drill": {
        "chords": [
          "G",
          "C"
        ],
        "pairs": [
          {
            "to": "C",
            "from": "G"
          }
        ],
        "durationSec": 60,
        "kind": "one-minute-changes"
      }
    },
    {
      "source": "module",
      "id": "m6-changes:G>D",
      "drill": {
        "pairs": [
          {
            "from": "G",
            "to": "D"
          }
        ],
        "durationSec": 60,
        "kind": "one-minute-changes",
        "chords": [
          "G",
          "D"
        ]
      },
      "title": "Module 6 Changes · G ↔ D",
      "group": {
        "title": "Module 6 Changes",
        "id": "m6-changes"
      }
    },
    {
      "source": "module",
      "drill": {
        "kind": "one-minute-changes",
        "chords": [
          "C",
          "D"
        ],
        "pairs": [
          {
            "to": "D",
            "from": "C"
          }
        ],
        "durationSec": 60
      },
      "id": "m6-changes:C>D",
      "group": {
        "id": "m6-changes",
        "title": "Module 6 Changes"
      },
      "title": "Module 6 Changes · C ↔ D"
    },
    {
      "group": {
        "title": "Module 6 Changes",
        "id": "m6-changes"
      },
      "title": "Module 6 Changes · Am ↔ D",
      "source": "module",
      "drill": {
        "kind": "one-minute-changes",
        "durationSec": 60,
        "pairs": [
          {
            "from": "Am",
            "to": "D"
          }
        ],
        "chords": [
          "Am",
          "D"
        ]
      },
      "id": "m6-changes:Am>D"
    },
    {
      "id": "starter-changes:C>Em",
      "drill": {
        "pairs": [
          {
            "to": "Em",
            "from": "C"
          }
        ],
        "chords": [
          "C",
          "Em"
        ],
        "kind": "one-minute-changes",
        "durationSec": 60
      },
      "description": "Keep C ↔ Em steady as C settles. Release together, land together and let every string ring.",
      "duration": "1",
      "group": {
        "title": "Module 5 Changes",
        "id": "starter-changes"
      },
      "title": "Module 5 Changes · C ↔ Em"
    },
    {
      "drill": {
        "patterns": [
          "68.D-D-D-D-D-D-",
          "68.D--UD-D--UD-",
          "68.D--UD-D--UDU"
        ],
        "kind": "strum-pattern",
        "durationSec": 120,
        "bpm": 110
      },
      "title": "6/8 Strumming",
      "id": "m6-six-eight",
      "source": "module"
    },
    {
      "id": "m6-fade-into-you",
      "source": "module",
      "title": "Song: Fade Into You",
      "drill": {
        "songId": "fade-into-you",
        "kind": "song"
      }
    },
    {
      "id": "m6-stand-by-me",
      "title": "Song: Stand By Me",
      "drill": {
        "kind": "song",
        "songId": "stand-by-me"
      },
      "source": "module"
    }
  ],
  "module": "bg1-m6",
  "name": "Module 6 · G, 6/8 & picking",
  "id": "starter-module6",
  "isDefault": true
};

export const createStarterRoutine = (): Routine => structuredClone(starter);
