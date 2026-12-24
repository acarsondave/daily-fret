// Turns a song's strumming into a deck for the pattern drill, so the strum can be learned before the
// song without copying it into a task. The deck goes through the same matcher, passes and standing
// rule as any other.

import type { Song } from '../data/songs';
import {
  EIGHTHS,
  MIN_GRADED_STROKE_GAP_MS,
  SIXTEENTHS,
  gradableCeilingBpm,
  parsePattern,
  writePattern,
  type SlotResolution,
} from './strumPattern';

/**
 * A song's strum block runs 90 s, against 180 for the ladder block: a song deck is usually one card,
 * and at drilled tempos this is four or five goes of four passes. It also keeps the wait before the
 * song short.
 */
export const SONG_STRUM_SECONDS = 90;

/**
 * Transcribed phrases first, else the chart's one-bar `strum`, but only if the matcher can read it:
 * most `strum` fields are arrow art for a chart cell ("DD"), not a bar of eighth-note slots.
 * Unreadable ones are dropped here so the deck holds only what can be scored.
 */
export function songStrumPatterns(song: Song | undefined): string[] {
  if (!song) return [];
  const written = (song.strumPatterns ?? [])
    // The grid travels with the string, because the string is the whole of what
    // reaches the drill and the history key. See `writePattern`.
    .map((s) => writePattern(s.pattern, s.slotsPerBeat ?? EIGHTHS, s.beatsPerBar))
    .filter((p) => parsePattern(p) !== null);
  if (written.length) return [...new Set(written)];
  return parsePattern(song.strum) !== null ? [song.strum] : [];
}

/**
 * Whether every card is on the same grid (slot size and bar). One click serves the whole deck, so
 * mixing grids changes the strokes per beat and the drill stops testing a switch between patterns.
 * A song block is one card today; this guards decks built from more than one source.
 */
export function deckIsOneGrid(deck: readonly string[]): boolean {
  // A grid is the slot size and the bar together: 6/8 and 4/4 eighths are not
  // one grid, because the click under them is counted differently.
  const grids = new Set(
    deck
      .map((p) => parsePattern(p))
      .filter((p) => p !== null)
      .map((p) => `${p.slotsPerBeat as SlotResolution}/${p.beatsPerBar}`),
  );
  return grids.size <= 1;
}

/**
 * Fastest click for a sixteenth-note pattern, derived from the detector. The analyser cannot report
 * two strums closer than MIN_STRUM_GAP_MS (src/audio/timing.ts): at 75 BPM a sixteenth slot is 200 ms,
 * exactly that floor, and a clean take of Get Lucky scored 20% with two thirds of strokes missing.
 * `strokesTooCloseToHear` in ./strumPattern still checks each pattern.
 * Do not change `IN_TIME_MS` to compensate: it changes what every stored score means.
 */
export const SIXTEENTH_MAX_BPM = Math.floor(
  60000 / (MIN_GRADED_STROKE_GAP_MS * SIXTEENTHS),
);

/**
 * The tempo a deck can be held at so every card can be scored. It uses each pattern's closest pair of
 * strokes (gradableCeilingBpm), not its grid: `16.D---D---D---D---` has a beat between strokes, while
 * `DUDUDUDU` runs out of room on eighths. Slowing the click beats refusing to score.
 * `strokesTooCloseToHear` still covers a player raising the click mid-run.
 */
export function cappedTempo(deck: readonly string[], bpm: number): number {
  const ceiling = deck.reduce((lowest, source) => {
    const pattern = parsePattern(source);
    return pattern ? Math.min(lowest, gradableCeilingBpm(pattern)) : lowest;
  }, Infinity);
  return Number.isFinite(ceiling) ? Math.min(bpm, ceiling) : bpm;
}

/**
 * Whether a song has strumming the drill can practise.
 *
 * Its own function because two callers ask the question without wanting the
 * answer: the coached session, deciding whether to run the block at all, and the
 * routine, working out how many minutes a song task really takes.
 */
export const songHasStrum = (song: Song | undefined): boolean =>
  songStrumPatterns(song).length > 0;

/**
 * Display name for a pattern that came from a song, or null. It has no entry in strumPatterns.ts.
 * The song's title, unless the phrase is named itself, as songs with several phrases must do.
 */
export function songPatternName(pattern: string, songs: readonly Song[]): string | null {
  for (const song of songs) {
    for (const strum of song.strumPatterns ?? []) {
      // Both forms of the string are accepted, only here. Cards and history use the grid-marked form
      // (`16.D--UX--U-U-UDUDU`), but older runs are filed under bare slots. They are different exercises
      // and keys that share a name.
      if (
        writePattern(strum.pattern, strum.slotsPerBeat ?? EIGHTHS, strum.beatsPerBar) === pattern
        || strum.pattern === pattern
      ) {
        return strum.name ?? song.title;
      }
    }
  }
  return null;
}
