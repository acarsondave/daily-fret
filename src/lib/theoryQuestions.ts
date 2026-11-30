// The questions behind the note-circle drill (Practical Music Theory, "Notes,
// Sharps & Flats & Octaves"). Every question is an item with a stable id, so the
// scheduler in recall.ts can remember it, and every answer is computed from the
// circle arithmetic in noteCircle.ts rather than listed.
//
// Sharps are the app's house spelling. A flat appears only as the answer to an
// enharmonic question, and E-sharp, B-sharp, C-flat and F-flat appear nowhere:
// the course teaches that there is no note between B and C or E and F.

import { DEFAULT_TUNING_ID, getTuning } from '../audio/tuning';
import { SEMITONES_IN_OCTAVE, CIRCLE_ORDER, flatName, isSharp, pitchClass, sharpName, type PitchClass } from './noteCircle';

export type TheoryFamily =
  | 'next'
  | 'previous'
  | 'semitone'
  | 'tone'
  | 'enharmonic'
  | 'gap'
  | 'string-name'
  | 'string-number'
  | 'recite-forward'
  | 'recite-backward';

export const THEORY_FAMILIES: readonly { id: TheoryFamily; label: string }[] = [
  { id: 'next', label: 'Next note' },
  { id: 'previous', label: 'Previous note' },
  { id: 'semitone', label: 'Semitones' },
  { id: 'tone', label: 'Tones' },
  { id: 'enharmonic', label: 'Sharps and flats' },
  { id: 'gap', label: 'B–C and E–F' },
  { id: 'string-name', label: 'String names' },
  { id: 'string-number', label: 'String numbers' },
  { id: 'recite-forward', label: 'Circle forwards' },
  { id: 'recite-backward', label: 'Circle backwards' },
];

/** What a routine that does not choose gets: everything except the long recitals. */
export const DEFAULT_THEORY_FAMILIES: readonly TheoryFamily[] = [
  'next', 'previous', 'semitone', 'tone', 'enharmonic', 'gap', 'string-name', 'string-number',
];

export const THEORY_FAMILY_IDS = new Set<string>(THEORY_FAMILIES.map((f) => f.id));

export type Tray = 'sharp' | 'flat' | 'yesno' | 'letters' | 'strings';

export interface TrayOption {
  value: string;
  label: string;
}

export interface TheoryQuestion {
  id: string;
  family: TheoryFamily;
  prompt: string;
  tray: Tray;
  /** The value of the one right button; for a recital, the first of `sequence`. */
  answer: string;
  /** Recitals: every note to tap, in order. */
  sequence?: string[];
  /** Milliseconds a fluent answer takes. Slower than this is right but not yet known. */
  slowMs: number;
}

const NATURAL_PCS: PitchClass[] = [0, 2, 4, 5, 7, 9, 11];
const FLAT_SIGN = '♭';

/** The twelve buttons of a tray. The flat tray spells the five accidentals as flats. */
export function trayOptions(tray: Tray): TrayOption[] {
  if (tray === 'yesno') return [{ value: 'yes', label: 'Yes' }, { value: 'no', label: 'No' }];
  if (tray === 'strings') return [6, 5, 4, 3, 2, 1].map((n) => ({ value: String(n), label: String(n) }));
  if (tray === 'letters') return ['E', 'A', 'D', 'G', 'B'].map((n) => ({ value: n, label: n }));
  // From A, the order the circle is recited in.
  return CIRCLE_ORDER.map((pc) => {
    const name = tray === 'flat' && isSharp(pc) ? (flatName(pc) as string) : sharpName(pc);
    return { value: name, label: name };
  });
}

const pcOf = (id: string): PitchClass => {
  const pc = CIRCLE_ORDER.find((p) => sharpName(p) === id);
  if (pc === undefined) throw new Error(`not a note: ${id}`);
  return pc;
};

/** The string table the string questions read: standard tuning, string 6 down to 1. */
export function openStrings(): { position: number; name: string; spoken: string }[] {
  return [...getTuning(DEFAULT_TUNING_ID).strings]
    .sort((a, b) => b.position - a.position)
    .map((s) => ({ position: s.position, name: s.name, spoken: s.label }));
}

/** Every item id a family can ask, in a stable order. */
export function itemsOf(family: TheoryFamily): string[] {
  const notes = CIRCLE_ORDER.map(sharpName);
  switch (family) {
    case 'next':
    case 'previous':
    case 'recite-forward':
    case 'recite-backward':
      return notes.map((n) => `${family}:${n}`);
    case 'semitone':
    case 'tone':
      return notes.flatMap((n) => [`${family}:up:${n}`, `${family}:down:${n}`]);
    case 'enharmonic':
      return CIRCLE_ORDER.filter(isSharp).flatMap((pc) => [
        `enharmonic:${sharpName(pc)}`,
        `enharmonic:${flatName(pc)}`,
      ]);
    case 'gap':
      return NATURAL_PCS.map((pc) => `gap:${sharpName(pc)}`);
    case 'string-name':
    case 'string-number':
      return openStrings().map((s) => `${family}:${s.position}`);
  }
}

export function poolOf(families: readonly string[] | undefined): string[] {
  const chosen = (families ?? []).filter((f): f is TheoryFamily => THEORY_FAMILY_IDS.has(f));
  const use = chosen.length ? chosen : [...DEFAULT_THEORY_FAMILIES];
  return use.flatMap(itemsOf);
}

export const familyOfItem = (id: string): TheoryFamily => id.slice(0, id.indexOf(':')) as TheoryFamily;

const next = (pc: PitchClass, by: number) => pitchClass(pc + by);

/** The question an item id stands for. Throws on an id this build cannot read. */
export function questionFor(id: string): TheoryQuestion {
  const [family, ...rest] = id.split(':') as [TheoryFamily, ...string[]];
  const base = { id, family } as const;
  switch (family) {
    case 'next':
    case 'previous': {
      const pc = pcOf(rest[0]);
      const by = family === 'next' ? 1 : -1;
      return {
        ...base, tray: 'sharp', slowMs: 3500,
        prompt: `${family === 'next' ? 'After' : 'Before'} ${rest[0]}`,
        answer: sharpName(next(pc, by)),
      };
    }
    case 'semitone':
    case 'tone': {
      const dir = rest[0] as 'up' | 'down';
      const pc = pcOf(rest[1]);
      const size = family === 'tone' ? 2 : 1;
      return {
        ...base, tray: 'sharp', slowMs: 4500,
        prompt: `A ${family} ${dir} from ${rest[1]}`,
        answer: sharpName(next(pc, dir === 'up' ? size : -size)),
      };
    }
    case 'enharmonic': {
      const given = rest[0];
      if (given.includes(FLAT_SIGN)) {
        // Db is the note above C, so the sharp it equals is the note below D.
        const letter = given[0];
        const pc = CIRCLE_ORDER.find((p) => sharpName(p)[0] === letter && !isSharp(p)) as PitchClass;
        return { ...base, tray: 'sharp', slowMs: 4500, prompt: `${given} is also`, answer: sharpName(next(pc, -1)) };
      }
      return { ...base, tray: 'flat', slowMs: 4500, prompt: `${given} is also`, answer: flatName(pcOf(given)) as string };
    }
    case 'gap': {
      const pc = pcOf(rest[0]);
      const hasSharp = isSharp(next(pc, 1));
      return {
        ...base, tray: 'yesno', slowMs: 3500,
        prompt: `A note between ${rest[0]} and ${sharpName(next(pc, 2 - (hasSharp ? 0 : 1)))}?`,
        answer: hasSharp ? 'yes' : 'no',
      };
    }
    case 'string-name': {
      const s = openStrings().find((x) => String(x.position) === rest[0]);
      if (!s) throw new Error(`no such string: ${rest[0]}`);
      return { ...base, tray: 'letters', slowMs: 3500, prompt: `String ${s.position}`, answer: s.name };
    }
    case 'string-number': {
      const s = openStrings().find((x) => String(x.position) === rest[0]);
      if (!s) throw new Error(`no such string: ${rest[0]}`);
      return { ...base, tray: 'strings', slowMs: 3500, prompt: `${s.spoken} string`, answer: String(s.position) };
    }
    case 'recite-forward':
    case 'recite-backward': {
      const start = pcOf(rest[0]);
      const by = family === 'recite-forward' ? 1 : -1;
      const sequence = Array.from({ length: SEMITONES_IN_OCTAVE - 1 }, (_, i) => sharpName(next(start, by * (i + 1))));
      return {
        ...base, tray: 'sharp', slowMs: 1800 * sequence.length,
        prompt: `${family === 'recite-forward' ? 'Forwards' : 'Backwards'} from ${rest[0]}`,
        answer: sequence[0], sequence,
      };
    }
    default:
      throw new Error(`unknown question: ${id}`);
  }
}
