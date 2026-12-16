// What a quality drill says when the engine held a strum back for one string (reason 'wrong-string').
// Strings are numbered 6 = low E ... 1 = high e. The copy stays one short line; a string is named only when the engine is
// confident about WHICH one (HINT_NAME_AT), otherwise the line is the generic "check your strings".

import type { StringHint } from '../audio/detector';
import { STRING_NAMES } from '../audio/engineChords';
import { getChordShape } from '../data/chordShapes';

/** A suspect string is named in the hint from this confidence up. */
export const HINT_NAME_AT = 0.9;
/** How long the hint stays up unless the next placement or chord clears it first. */
export const HINT_SHOW_MS = 2600;

/** Suspect strings 6 and 5 (low E, A) ringing when the chord's shape starts on a higher string: the strum began too low. */
const STRUM_START_SUSPECTS = new Set([5, 6]);
/** From this confidence a "start the strum lower down" extra is believed (a named string, HINT_NAME_AT, is a stricter bar). */
export const STRUM_START_AT = 0.5;

/**
 * The string a chord's displayed shape starts on, when it mutes the strings below it and the engine heard an unwanted low E / A:
 * the player's strum began on a muted string (Dm, D, and any chord whose bass is the D or A string). Null = not this fault.
 * 7 Dec 2026: Dm kept failing with 5:extra / 6:extra (the strum started on the A or low E string).
 */
export function strumStartString(h: StringHint): number | null {
  const shape = getChordShape(h.chord);
  if (!shape) return null;
  const first = shape.frets.findIndex((f) => f >= 0); // index 0 = string 6
  if (first < 1) return null; // starts on the low E: nothing below it to blame
  const lowExtra = h.suspects.some((x) => x.kind === 'extra' && STRUM_START_SUSPECTS.has(x.string) && x.string > 6 - first && x.confidence >= STRUM_START_AT);
  return lowExtra ? 6 - first : null;
}

export function stringHintText(h: StringHint): string {
  const startAt = strumStartString(h);
  if (startAt !== null) {
    const from = STRING_NAMES[startAt];
    return h.accepted ? `Got it · next time start the strum from the ${from} string` : `Start the strum from the ${from} string`;
  }
  const top = h.suspects[0];
  const name = top && top.confidence >= HINT_NAME_AT ? STRING_NAMES[top.string] : undefined;
  if (h.accepted) {
    // Counted anyway: the player has hit the same fault repeatedly. Say what to fix, not that they failed.
    if (!name) return 'Got it · check your strings next time';
    // counted, but the engine measured this string out of tune (nearer the right note than the next one): ask for a tune-up
    if (top!.kind === 'detuned') return `Got it · tune the ${name} string`;
    return top!.kind === 'extra' ? `Got it · next time mute the ${name} string` : `Got it · next time check the ${name} string`;
  }
  if (!name) return 'Almost · check your strings';
  return top!.kind === 'extra' ? `Almost · mute the ${name} string` : `Almost · check the ${name} string`;
}

/** The fret shapes a drill DISPLAYS for these chords, for the engine to verify exactly. Chords with no diagram are left out (any voicing). */
export function displayedShapes(chords: readonly string[], grip?: 'two-finger'): Record<string, readonly number[]> {
  const out: Record<string, readonly number[]> = {};
  for (const c of chords) {
    const s = getChordShape(c, grip);
    if (s) out[c] = s.frets;
  }
  return out;
}
