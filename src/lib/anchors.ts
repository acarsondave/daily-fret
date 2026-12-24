// Whether two chords share an anchor finger, read off the shapes. An anchor (Justin's term) is the
// same finger on the same string and fret in both; the same fret with another finger does not count.
// Checked rather than assumed: A, D and E have no shared finger, so naming an anchor for that ring
// would ask for a technique the shapes do not allow.

import { getChordShape } from '../data/chordShapes';

export interface Anchor {
  /** String index, low E first, matching ChordShape.frets. */
  string: number;
  fret: number;
  /** 1 index, 2 middle, 3 ring, 4 little. */
  finger: number;
}

/** Fingers that stay exactly where they are between two shapes, low string first. */
export function anchorsBetween(from: string, to: string): Anchor[] {
  const a = getChordShape(from);
  const b = getChordShape(to);
  if (!a || !b || from === to) return [];
  const out: Anchor[] = [];
  for (let string = 0; string < a.frets.length; string++) {
    const fret = a.frets[string];
    const finger = a.fingers[string];
    // Open and muted strings are not anchors. Nothing is being held down, so
    // nothing is staying put.
    if (fret <= 0 || finger <= 0) continue;
    if (b.frets[string] !== fret || b.fingers[string] !== finger) continue;
    out.push({ string, fret, finger });
  }
  return out;
}

/**
 * The strongest anchored change inside a set of shapes, or null when there is
 * none.
 *
 * Strongest means the most fingers staying down, then the earlier pair in the
 * order given, so the answer does not depend on the order chords were ticked in.
 */
export function bestAnchoredPair(
  chords: readonly string[],
): { from: string; to: string; anchors: Anchor[] } | null {
  let best: { from: string; to: string; anchors: Anchor[] } | null = null;
  for (let i = 0; i < chords.length; i++) {
    for (let j = i + 1; j < chords.length; j++) {
      const anchors = anchorsBetween(chords[i], chords[j]);
      if (!anchors.length) continue;
      if (!best || anchors.length > best.anchors.length) {
        best = { from: chords[i], to: chords[j], anchors };
      }
    }
  }
  return best;
}

const FINGER_NAMES = ['', 'first', 'second', 'third', 'little'] as const;
/** Strings low to high, as a player names them. */
const STRING_NAMES = ['low E', 'A', 'D', 'G', 'B', 'high E'] as const;

/**
 * Names the finger and string, which is what a player can check without looking. A noun phrase only:
 * an anchor belongs to one change (a ring of three may have it on one leg), and the caller names it.
 */
export function describeAnchors(anchors: readonly Anchor[]): string {
  const named = anchors.map(
    (a) =>
      `your ${FINGER_NAMES[a.finger] ?? 'anchor'} finger on the ${STRING_NAMES[a.string] ?? 'same'} string`,
  );
  if (!named.length) return '';
  // "or" rather than "and": every call site so far puts this after "without",
  // where "and" reads as permission to lift one of them.
  return named.join(' or ');
}
