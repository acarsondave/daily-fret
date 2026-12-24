// Strum patterns: D (down), U (up), - (the arm passes without striking). Users add their own, stored on
// the account. A block keeps the pattern string, so deleting a saved pattern breaks no task.
// Every rung is one bar of eight eighth-note slots, or two bars (16).
// The order is the learning order, one new difficulty per rung: more up strums (rungs 1-5), a missing
// down (6-10), two silent slots (8-10), longer than a bar (11). The drill's four-card deck follows it
// (src/lib/patternDeck.ts). Based on Justin's "Guitar Strumming Tips" and "Exploring Strumming".
// No rung leaves beat one silent, and none uses `X`, which Module 5 does not teach.
// A song's own strumming belongs on the song (`strumPatterns` in songs.ts), not on this ladder.

export interface StrumPattern {
  id: string;
  name: string;
  pattern: string;
  /** What this rung adds over the one before it. Shown where a player is choosing. */
  adds?: string;
}

export const BUILTIN_PATTERNS: StrumPattern[] = [
  {
    id: 'all-downs',
    name: 'All downs',
    pattern: 'D-D-D-D-',
    adds: 'The pendulum. Four downs, and the arm still travels through the offbeats.',
  },
  {
    id: 'last-up',
    name: 'One up',
    // Deliberately the last slot rather than an easier one. The "and" of four is
    // where a beginner's arm stops early, because the bar feels finished, and
    // every pattern below inherits the problem. Meeting it on a bar with one up
    // in it is cheaper than meeting it inside Old Faithful.
    pattern: 'D-D-D-DU',
    adds: 'One up strum, on the last slot, which is the one that gets dropped.',
  },
  {
    id: 'straight-eighths',
    name: 'Straight eighths',
    pattern: 'DUDUDUDU',
    adds: 'Every slot sounds. Nothing to choose, so all of it is evenness.',
  },
  {
    id: 'd-du-du-d',
    name: 'D DU DU D',
    pattern: 'D-DUDUD-',
    adds: 'The first pattern that leaves slots out while the arm keeps going.',
  },
  {
    // The same half-bar figure twice, which is why it sits here: no busier than
    // the rung above and asking for one thing that rung does not, which is the
    // last slot of the bar with all four downs still under it. That is rung
    // two's problem again, met inside a pattern rather than on its own.
    id: 'down-down-up',
    name: 'Down, down-up',
    pattern: 'D-DUD-DU',
    adds: 'The up moves to the end of the bar, where the arm wants to stop.',
  },
  {
    // Justin's, counted "1 2 + + 4": take D DU DU D and drop the down strum on
    // beat 3 while keeping the up after it. The hand still travels through the
    // missing down, which is the whole point of it.
    id: 'old-faithful',
    name: 'Old faithful',
    pattern: 'D-DU-UD-',
    adds: 'A missing down strum, with the up after it kept.',
  },
  {
    id: 'old-faithful-open',
    name: 'Old faithful, open',
    pattern: 'D-DU-UDU',
    adds: 'The final up comes back. This is the bar most pop songs are strummed on.',
  },
  {
    // Beat four gone takes two silent slots with it, and they are the two just
    // before the bar line, which is exactly where a beginner's arm stops. Every
    // rung above leaves at most one slot silent at a time.
    id: 'nothing-on-four',
    name: 'Nothing on four',
    pattern: 'D-DUDU--',
    adds: 'Two silent slots in a row, at the end of the bar.',
  },
  {
    // The same gap moved inside the bar, where there is no bar line to lean on
    // coming out of it. The up on the "and" of one is new as well, and it is the
    // only way into the gap that keeps the arm honest.
    id: 'nothing-on-two',
    name: 'Nothing on two',
    pattern: 'DU--DUDU',
    adds: 'The gap moves into the middle of the bar, with an up strum leading in.',
  },
  {
    // Old faithful with beat two taken out as well. Two down strums left in the
    // whole bar, and they are the two that hold it together.
    id: 'nothing-on-two-or-three',
    name: 'Nothing on two or three',
    pattern: 'D--U-UD-',
    adds: 'Two down strums left out at once, and the offbeats between them kept.',
  },
  {
    // Rungs six and seven joined, which is the exercise "Exploring Strumming"
    // describes: hold the pattern, then let the repeat change. Built from two
    // bars the player already owns, so the only new thing is the length.
    id: 'old-faithful-varied',
    name: 'Old faithful, varied',
    pattern: 'D-DU-UD-D-DU-UDU',
    adds: 'Two bars. The same pattern, opening up on the repeat.',
  },
];

/**
 * The 6/8 ladder, from B1-604.
 *
 * Its own list rather than more rungs on the 4/4 ladder, because a 6/8 bar is a
 * different bar: the 4/4 deck must never deal one into a 4/4 click, and the
 * working deck walks the 4/4 ladder as the player's long-term strumming
 * standing. Counted on the eighth-note click, 1 + 2 + 3 + 4 + 5 + 6 +.
 */
export const SIX_EIGHT_PATTERNS: StrumPattern[] = [
  {
    id: 'six-eight-downs',
    name: '6/8 downs',
    // Justin's first step: one down per beat, counting out loud, the weight on
    // one and a lighter weight on four.
    pattern: '68.D-D-D-D-D-D-',
    adds: 'Six downs, the weight on 1 and a lighter weight on 4.',
  },
  {
    id: 'six-eight-justin',
    name: '6/8 pattern',
    // "Skip beats 2 and 5 and hit some up strums in between": D on 1, the arm
    // passes 2, up before 3, D on 3, D on 4, passes 5, up before 6, D on 6.
    pattern: '68.D--UD-D--UD-',
    adds: 'Beats 2 and 5 skipped, with an up strum after each.',
  },
  {
    id: 'six-eight-extra-up',
    name: '6/8 with the last up',
    // The variation he suggests once it is comfortable: an up after beat 6.
    pattern: '68.D--UD-D--UDU',
    adds: 'An extra up strum after beat 6, leading into the next bar.',
  },
];

// Find a pattern's display name by its string, across built-ins + custom.
export function patternName(pattern: string, custom: StrumPattern[]): string | undefined {
  const all = [...BUILTIN_PATTERNS, ...SIX_EIGHT_PATTERNS, ...custom];
  return all.find((p) => p.pattern === pattern)?.name;
}
