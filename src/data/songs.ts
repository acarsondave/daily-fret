// Chord-only song catalog for the play-along drill: Learn (advance on each strummed chord), then Real
// play (the YouTube recording with lyrics, ungraded). To add a song, copy an entry:
//   id/title/artist/level  unique slug and display   chords  distinct chords: A C D E G Am Dm Em F
//   strum      default per bar, D (down) / U (up) / - (rest), e.g. 'DDDD'
//   sections   in order, each { label, steps }; one step is one bar: s(chord, lyric?, strum?)
//   atSeconds  optional per section: its first downbeat in the recording, tapped in the song editor.
//              With all sections anchored (plus `endSeconds`) the chart scrolls with the record.

/**
 * One slot of arrow art: a down, an up, a percussive slap, or nothing.
 *
 * `X` reads the same way it does in tab and in the pattern matcher: the stroke
 * happens and the strings are dead. It used to fall through to a rest here,
 * which drew the one stroke in Get Lucky that carries the groove as a slot with
 * nothing in it.
 */
import { CLICKS, SIXTEENTHS, type SlotResolution } from '../lib/strumPattern';

export type StrumDir = 'D' | 'U' | 'X' | '-';

export interface SongStepDef {
  chord: string; // the chord we detect for this bar
  strum?: string; // overrides the song default for this bar
  lyric?: string; // word(s) sung starting on this chord (karaoke sync)
  tag?: string; // small label above the cell, e.g. "riff"
}

export interface SongSection {
  label: string;
  steps: SongStepDef[];
  // The section's first downbeat in the linked recording. Each section has its own anchor because one
  // tempo and offset drift: half a percent of error is over a bar by the last chorus, but only about a
  // tenth of a second within a section. Without anchors the song falls back to plain video and says so.
  atSeconds?: number;
  // Beats in a bar through this section, when it differs from the song's.
  beatsPerBar?: number;
}

/**
 * A strumming phrase the pattern matcher can score: whole bars of eighth-note slots
 * (src/lib/strumPattern.ts). Separate from {@link Song.strum}, which is one chart bar's arrows; a
 * song's real strumming is often longer than that.
 */
export interface SongStrum {
  /** D, U, X (a percussive slap) and `-` for a slot the arm passes through. */
  pattern: string;
  /**
   * How finely the phrase divides the beat: 2 for eighths (the default when absent), 4 for sixteenths.
   * The grid is a reading of the record and easy to change: the matcher, drill, drawn count and history
   * key all read it from the pattern.
   */
  slotsPerBeat?: SlotResolution;
  /**
   * Clicks in one bar of this phrase, when it is not four. Six for a 6/8 song,
   * whose click runs eighth notes. Travels onto the drill's string as the `68.`
   * mark (src/lib/strumPattern.ts), so a 6/8 phrase can never be scored against
   * a bar of four.
   */
  beatsPerBar?: number;
  /**
   * What to call it. The song's own title when it has one phrase, which is the
   * usual case; named individually where a song needs more than one, because a
   * deck of two cards both labelled "Get Lucky" tells the player nothing.
   */
  name?: string;
}

export interface Song {
  id: string;
  title: string;
  artist: string;
  // Carried by the built-in charts, shown nowhere. Optional so a written song
  // does not have to answer a question the app never asks.
  level?: 'Beginner' | 'Easy';
  strum: string;
  chords: string[];
  sections: SongSection[];
  youtubeId?: string; // default recording for the real-play pass (user can override)
  bpm?: number; // the record's tempo, used to preload the metronome
  // Where the song actually starts in the linked video, so the real-play pass
  // doesn't open on a minute of intro before there's anything to play.
  startSeconds?: number;
  // Beats in a bar, when the song is not in four. A section may override it.
  beatsPerBar?: number;
  // Where the last charted bar finishes in the recording. The final section has
  // no following anchor to interpolate towards, so it is given one explicitly
  // rather than guessed at from the nominal tempo.
  endSeconds?: number;
  // The strumming this song asks the hand to own, as phrases the drill can
  // score. Absent means the chart's own `strum` is the only thing written down,
  // which is enough to draw and not always enough to practise.
  strumPatterns?: SongStrum[];
  // Fret the capo has to be on for these shapes to match the linked recording.
  //
  // A beginner chart is often written in an easier key than the record: Sing is
  // played open in Em and Am against a record in G sharp minor, and Get Lucky is
  // played in A minor against a record in B minor. Both were true before this
  // field existed and both were recorded only in a code comment, which is a note
  // to whoever reads the file and not to the person holding the guitar. Absent
  // means the chart is in the record's own key.
  capo?: number;
  /** Material differences from the linked recording, shown before play. */
  arrangementNote?: string;
  /**
   * A lesson for this song, as a YouTube id: a way to learn it, never something
   * to play along to. A tutorial does not keep time with a bar chart, so it is
   * only ever offered as a link, and `youtubeId` stays the record.
   */
  lessonYoutubeId?: string;
}

const s = (chord: string, lyric?: string, strum?: string): SongStepDef => ({
  chord,
  ...(lyric ? { lyric } : {}),
  ...(strum ? { strum } : {}),
});

// The Wild Thing turnaround riff (chart shows "G A G A"). It's played as a quick
// open-string-into-A figure: four down-strums (open, A, open, A). We can't detect
// the open strings, so we target A — strumming the A inside the riff counts it. It
// stays one joined cell, and in a verse it's played first, then you sing over A.
const riff = (): SongStepDef => ({ chord: 'A', strum: 'DDDD', tag: 'riff' });

// --- Wild Thing (The Troggs) ---
// No G chord: the "G A G A" turnaround is the open-into-A riff (see `riff`).
const WT_CHORUS: SongStepDef[] = [
  s('A'), s('D'), s('E'), s('D'),
  s('A'), s('D'), s('E'), s('D'),
  s('D'), s('A'), s('D'),
  s('E'), s('D'),
  s('A'), s('D'), s('E'),
];
const ade = (n: number): SongStepDef[] => {
  const out: SongStepDef[] = [];
  for (let i = 0; i < n; i++) out.push(s('A'), s('D'), s('E'), s('D'));
  return out;
};

const wildThing: Song = {
  id: 'wild-thing',
  title: 'Wild Thing',
  artist: 'The Troggs',
  level: 'Beginner',
  strum: 'DD',
  // 103. The databases print about 206 for this record; that is the eighth-note
  // count, and the A-D-E vamp is one chord a bar at half of it.
  bpm: 103,
  chords: ['A', 'D', 'E'],
  youtubeId: 'gSWInYFVksg',
  sections: [
    // Prelude — the A-D-E vamp played before the singing starts.
    { label: 'Intro', steps: [s('A'), s('D'), s('E', undefined, 'DDDDDD')] },
    { label: 'Chorus', steps: WT_CHORUS },
    {
      // Each line: play the riff, then sing over A.
      label: 'Verse 1',
      steps: [
        riff(), s('A'),
        riff(), s('A'),
        riff(), s('A'),
        s('A'),
      ],
    },
    { label: 'Interlude', steps: ade(2) },
    { label: 'Chorus', steps: WT_CHORUS },
    { label: 'Interlude', steps: [...ade(3), s('A'), s('D'), s('E')] },
    {
      label: 'Verse 2',
      steps: [
        riff(), s('A'),
        riff(), s('A'),
        riff(), s('A'),
        s('A'),
      ],
    },
    { label: 'Interlude', steps: [...ade(1), s('A'), s('D'), s('E', undefined, 'DDDDDD')] },
    {
      label: 'Chorus',
      steps: [
        ...WT_CHORUS,
        s('A'), s('D'), s('E'),
        s('A'), s('D'), s('E'),
      ],
    },
  ],
};

const threeLittleBirds: Song = {
  id: 'three-little-birds',
  title: 'Three Little Birds',
  artist: 'Bob Marley',
  level: 'Beginner',
  strum: 'DDUUDU',
  bpm: 74,
  chords: ['A', 'D', 'E'],
  sections: [
    { label: 'Chorus', steps: [s('A'), s('A'), s('D'), s('A'), s('E'), s('A')] },
    { label: 'Verse', steps: [s('A'), s('A'), s('D'), s('A'), s('E'), s('A')] },
    { label: 'Chorus', steps: [s('A'), s('A'), s('D'), s('A'), s('E'), s('A')] },
  ],
};

const badMoonRising: Song = {
  id: 'bad-moon-rising',
  title: 'Bad Moon Rising',
  artist: 'Creedence Clearwater Revival',
  level: 'Easy',
  strum: 'DDUUDU',
  // 90, which is the half-time count of the 179 the databases print. The count
  // that matters here is the one this chart is written in: one chord a bar.
  bpm: 90,
  chords: ['D', 'A', 'G'],
  sections: [
    { label: 'Verse', steps: [s('D'), s('A'), s('G'), s('D')] },
    { label: 'Chorus', steps: [s('G'), s('D'), s('A'), s('G'), s('D')] },
    { label: 'Verse', steps: [s('D'), s('A'), s('G'), s('D')] },
  ],
};

const knockinHeaven: Song = {
  id: 'knockin-on-heavens-door',
  title: "Knockin' on Heaven's Door",
  artist: 'Bob Dylan',
  level: 'Easy',
  strum: 'DDUUDU',
  bpm: 140,
  chords: ['G', 'D', 'Am', 'C'],
  sections: [
    { label: 'Verse', steps: [s('G'), s('D'), s('Am'), s('Am'), s('G'), s('D'), s('C'), s('C')] },
    { label: 'Verse', steps: [s('G'), s('D'), s('Am'), s('Am'), s('G'), s('D'), s('C'), s('C')] },
    { label: 'Chorus', steps: [s('G'), s('D'), s('C'), s('C'), s('G'), s('D'), s('C'), s('C')] },
  ],
};

// --- I Belong to You (Lenny Kravitz) --- two chords, Am and Em (JustinGuitar
// SG-026). Chart transcribed from the Ultimate Guitar sheets (record is in Cm/Gm;
// this is that pattern in open Am/Em). Slow ballad — start with a couple of downs
// per bar and funk it up once it's comfortable. Capo 3 to match the actual record.
const iBelongToYou: Song = {
  id: 'i-belong-to-you',
  title: 'I Belong to You',
  artist: 'Lenny Kravitz',
  level: 'Beginner',
  strum: 'DD',
  bpm: 87,
  chords: ['Am', 'Em'],
  youtubeId: 'ucvLuGgsGS8',
  sections: [
    { label: 'Intro', steps: [s('Am'), s('Em')] },
    {
      label: 'Verse 1',
      steps: [
        s('Am'),
        s('Em'),
        s('Am'),
        s('Em'),
      ],
    },
    {
      label: 'Chorus',
      steps: [
        s('Am'),
        s('Em'),
        s('Am'),
        s('Em'), s('Am'), s('Em'),
      ],
    },
    {
      label: 'Verse 2',
      steps: [
        s('Am'),
        s('Em'),
        s('Am'),
        s('Em'),
        s('Am'),
        s('Em'),
        s('Am'),
        s('Em'),
      ],
    },
    {
      label: 'Chorus',
      steps: [
        s('Am'),
        s('Em'),
        s('Am'),
        s('Em'), s('Am'), s('Em'),
      ],
    },
    { label: 'Solo', steps: [s('Am'), s('Em'), s('Am'), s('Em')] },
    {
      label: 'Chorus',
      steps: [
        s('Am'),
        s('Em'),
        s('Am'),
        s('Em'),
      ],
    },
    { label: 'Outro', steps: [s('Em')] },
  ],
};

// --- Sing (Ed Sheeran) --- two chords, Em and Am (JustinGuitar SG-031). Chart
// transcribed from the Ultimate Guitar sheets, which play it open in Em/Am with a
// capo on 4 to match the record (key G#m). Funky 120bpm groove — start one strum
// per bar, then build toward the DDUUDU feel.
const singEdSheeran: Song = {
  id: 'sing-ed-sheeran',
  title: 'Sing',
  artist: 'Ed Sheeran',
  level: 'Easy',
  strum: 'DDUUDU',
  capo: 4,
  bpm: 120,
  chords: ['Em', 'Am'],
  youtubeId: 'tlYcUqEPN58',
  sections: [
    { label: 'Intro', steps: [s('Em'), s('Em')] },
    {
      label: 'Verse 1',
      steps: [
        s('Em'),
        s('Am'),
        s('Em'),
        s('Am'),
      ],
    },
    {
      label: 'Pre-Chorus',
      steps: [
        s('Em'),
        s('Am'),
        s('Em'),
        s('Am'),
      ],
    },
    {
      label: 'Chorus',
      steps: [s('Em'), s('Am'), s('Em')],
    },
    {
      label: 'Verse 2',
      steps: [
        s('Em'),
        s('Am'),
        s('Em'),
        s('Am'),
      ],
    },
    {
      label: 'Pre-Chorus',
      steps: [
        s('Em'),
        s('Am'),
        s('Em'),
        s('Am'),
      ],
    },
    {
      label: 'Chorus',
      steps: [s('Em'), s('Am'), s('Em')],
    },
    {
      label: 'Bridge',
      steps: [
        s('Em'),
        s('Am'),
        s('Em'),
        s('Am'),
      ],
    },
    {
      label: 'Chorus',
      steps: [
        s('Em'),
        s('Am'),
        s('Em'),
        s('Am'),
      ],
    },
  ],
};

// --- 505 (Arctic Monkeys) --- two chords the whole way through, Dm and Em,
// alternating every two bars. Transcribed from the Ultimate Guitar chart. That
// chart also prints an E diagram, but E never appears in the progression, so the
// song is charted with what it actually plays.
//
// The record moves between a slow section (one strum, let it ring for two bars)
// and a fast section (straight eighths). Verse 3 onward is the fast half, and
// the chart's Dm*/Em* are the same two chords played up the neck; open Dm and Em
// are the right shapes to learn them on.
const FAST = 'DUDUDUDU';
const dmEm = (n: number, strum?: string): SongStepDef[] => {
  const out: SongStepDef[] = [];
  for (let i = 0; i < n; i++) out.push(s('Dm', undefined, strum), s('Em', undefined, strum));
  return out;
};

const fiveOhFive: Song = {
  id: '505-arctic-monkeys',
  title: '505',
  artist: 'Arctic Monkeys',
  level: 'Beginner',
  strum: 'D',
  chords: ['Dm', 'Em'],
  youtubeId: 'd8CR8fSTm-Y',
  bpm: 140,
  startSeconds: 50,
  sections: [
    { label: 'Intro', steps: dmEm(2) },
    {
      label: 'Chorus',
      steps: [
        s('Dm'),
        s('Em'),
        s('Dm'),
        s('Em'),
        s('Dm'),
        s('Em'),
        s('Dm'), s('Em'),
      ],
    },
    {
      label: 'Verse 1',
      steps: [
        s('Dm'),
        s('Em'),
        s('Dm'),
        s('Em'),
        s('Dm'),
        s('Em'),
      ],
    },
    { label: 'Instrumental', steps: dmEm(1) },
    {
      label: 'Verse 2',
      steps: [
        s('Dm'),
        s('Em'),
        s('Dm'),
        s('Em'),
        s('Dm'),
        s('Em'),
        s('Dm'),
        s('Em'),
      ],
    },
    {
      label: 'Chorus',
      steps: [
        s('Dm'),
        s('Em'),
        s('Dm'),
        s('Em'),
        s('Dm'),
        s('Em'),
        s('Dm'), s('Em'),
      ],
    },
    { label: 'Interlude', steps: dmEm(4) },
    {
      label: 'Verse 3 (fast)',
      steps: [
        s('Dm', undefined, FAST),
        s('Em', undefined, FAST),
        s('Dm', undefined, FAST),
        s('Em', undefined, FAST),
        s('Dm', undefined, FAST),
        s('Em', undefined, FAST),
        s('Dm', undefined, FAST),
        s('Em', undefined, FAST),
      ],
    },
    {
      label: 'Chorus (fast)',
      steps: [
        s('Dm', undefined, FAST),
        s('Em', undefined, FAST),
        s('Dm', undefined, FAST),
        s('Em', undefined, FAST),
        s('Dm', undefined, FAST),
        s('Em', undefined, FAST),
        s('Dm', undefined, FAST),
        s('Em', undefined, FAST),
      ],
    },
    { label: 'Solo', steps: dmEm(4, FAST) },
    { label: 'Outro', steps: dmEm(2, FAST) },
  ],
};


// --- Get Lucky (Daft Punk) ---
// On JustinGuitar's Module 5 song list: Am, C, Em, D on a loop.
// The record is in B minor and these shapes are a whole tone down, so capo 2 is required (the chord
// sheet: "Capo: 2nd fret. Key: Bm", without capo Bm7, D, F#m7, E).
// One chord per bar as the sheet notates it, though Justin's lesson text says half a bar.
// No anchors: no recording is linked, and a guessed anchor would put the chart on the wrong chord.
const gl = (chord: string, lyric?: string): SongStepDef => s(chord, lyric);
const glLoop = (times: number): SongStepDef[] => {
  const out: SongStepDef[] = [];
  for (let i = 0; i < times; i += 1) out.push(s('Am'), s('C'), s('Em'), s('D'));
  return out;
};

const getLucky: Song = {
  id: 'get-lucky',
  title: 'Get Lucky',
  artist: 'Daft Punk',
  level: 'Beginner',
  // Strum source: Marty Schwartz's lesson (youtube.com/watch?v=eAIrWJZY9Ck), transcribed as
  //   DOWN - UP DOWN(slap) - - UP UP - UP DOWN UP DOWN UP
  // The arm goes down on even slots and up on odd ones, so those fourteen symbols need exactly two rests
  // to give sixteen slots: D--UX--U-U-UDUDU (tests/songs.test.mjs re-derives this). They are sixteenths,
  // not two bars of eighths: the slap lands on beat two and the chord changes once a bar.
  // The drill's slot is an eighth, so its click is twice the song tempo (232 for 116; the max is 240).
  // `X` is a percussive slap; muting is not verified. `strum` is one chart bar; the full phrase is in
  // `strumPatterns`, which the drill reads.
  strum: 'D--UX--U',
  strumPatterns: [{ pattern: 'D--UX--U-U-UDUDU', slotsPerBeat: SIXTEENTHS }],
  capo: 2,
  bpm: 116,
  chords: ['Am', 'C', 'Em', 'D'],
  sections: [
    { label: 'Intro', steps: glLoop(2) },
    {
      // The verse comes in on a D, ahead of the loop's own Am.
      label: 'Verse 1',
      steps: [
        gl('D'),
        gl('Am'),
        gl('C'), gl('Em'),
        gl('D'), gl('Am'),
        gl('C'), gl('Em'), gl('D'),
      ],
    },
    {
      label: 'Pre-chorus',
      steps: [
        gl('Am'), gl('C'),
        gl('Em'), gl('D'),
        gl('Am'), gl('C'),
        gl('Em'), gl('D'),
      ],
    },
    {
      label: 'Chorus',
      steps: [
        gl('Am'),
        gl('C'),
        gl('Em'),
        gl('D'),
        gl('Am'),
        gl('C'),
        gl('Em'),
        gl('D'),
        ...glLoop(1),
      ],
    },
    {
      label: 'Verse 2',
      steps: [
        gl('D'),
        gl('Am'),
        gl('C'), gl('Em'),
        gl('D'), gl('Am'),
        gl('C'), gl('Em'), gl('D'),
      ],
    },
    {
      label: 'Pre-chorus',
      steps: [
        gl('Am'), gl('C'),
        gl('Em'), gl('D'),
        gl('Am'), gl('C'),
        gl('Em'), gl('D'),
      ],
    },
    {
      label: 'Chorus',
      steps: [
        gl('Am'),
        gl('C'), gl('Em'), gl('D'),
        gl('Am'),
        gl('C'), gl('Em'), gl('D'),
        ...glLoop(1),
      ],
    },
    { label: 'Outro', steps: glLoop(3) },
  ],
};

// --- Module 6 songs: Fade Into You and Stand By Me. Chords only, no lyrics, by rule. ---
// Fade Into You: 6/8 counted on the eighth-note click (accents 1 and 4), so `bpm` is three times the
// dotted-quarter figure sites quote. From UG chords 910099 (ver 2, torilynn): capo 2, G D Am with C on
// the chorus turn, 157 BPM; checked against UG 945178, Songsterr s12522, Hooktheory and the record
// (127 bars, first downbeat 0.51 s). Strum `D-DUDU` is that sheet's; JustinGuitar B1-604 `D--UD-D--UD-`
// stays the Module 6 "6/8 Strumming" task.
// This Year's Love (David Gray) is retired but kept so old routines and days still resolve. Sources:
// JustinGuitar BS-309, UG 69812, Songsterr s32940, Hooktheory. Bb7 is simplified to A, Cadd9/Dsus2 to C/D.
const SIX_EIGHT_STRUM = 'D--UD-D--UD-';
const FADE_STRUM = 'D-DUDU';
const fiy = (): SongStepDef[] => [s('G'), s('D'), s('Am'), s('Am')];
const fiyTurn = (): SongStepDef[] => [s('G'), s('D'), s('Am'), s('C')];
const times = (n: number, make: () => SongStepDef[]): SongStepDef[] =>
  Array.from({ length: n }, make).flat();

const fadeIntoYou: Song = {
  id: 'fade-into-you',
  title: 'Fade Into You',
  artist: 'Mazzy Star',
  level: 'Beginner',
  strum: FADE_STRUM,
  strumPatterns: [{ pattern: FADE_STRUM, slotsPerBeat: CLICKS, beatsPerBar: 6, name: 'Fade Into You' }],
  beatsPerBar: 6,
  capo: 2,
  // 157, not 156: the chord sheet, Songsterr and the record all say 157. A bar of the
  // record measures 2.288 s; at 156 the chart fell a whole bar behind by the end.
  bpm: 157,
  chords: ['G', 'D', 'Am', 'C'],
  // Album audio from the official Mazzy Star channel; the VEVO video is a
  // shorter edit that will not line up with a full chart. Replaceable in-app.
  youtubeId: 'avv2IIdDnnk',
  // John McNicholas Guitar, "Easy Capo Version, No Barre Chords".
  lessonYoutubeId: 'iDdUpxZQhpc',
  sections: [
    { label: 'Intro', steps: times(2, fiy) },
    { label: 'Verse 1', steps: times(8, fiy) },
    { label: 'Chorus', steps: [...times(2, fiy), ...fiyTurn(), ...fiy()] },
    { label: 'Solo', steps: [...times(2, fiy), ...fiyTurn(), ...fiy()] },
    { label: 'Verse 2', steps: times(4, fiy) },
    { label: 'Chorus', steps: [...times(2, fiy), ...fiyTurn(), ...times(3, fiy), ...fiyTurn(), ...fiy()] },
    { label: 'Outro', steps: [...fiy(), s('G'), s('D'), s('Am')] },
  ],
};

const tylRun = (): SongStepDef[] => [s('C'), s('D'), s('C'), s('D'), s('C'), s('D')];
const tylClimb = (): SongStepDef[] => [s('G'), s('G'), s('Em'), s('Em'), s('A'), s('C'), s('C')];

const thisYearsLove: Song = {
  id: 'this-years-love',
  arrangementNote: 'Simplified: A instead of A7; C and D instead of Cadd9 and Dsus2.',
  title: "This Year's Love",
  artist: 'David Gray',
  level: 'Beginner',
  strum: SIX_EIGHT_STRUM,
  strumPatterns: [{ pattern: SIX_EIGHT_STRUM, beatsPerBar: 6, name: "This Year's Love" }],
  beatsPerBar: 6,
  capo: 1,
  bpm: 165,
  chords: ['C', 'D', 'G', 'Em', 'A'],
  youtubeId: 'PdR6GEArgsw',
  sections: [
    { label: 'Intro', steps: [...tylRun(), s('G'), s('Em')] },
    { label: 'Verse 1', steps: [...tylRun(), s('G'), s('Em'), ...tylRun(), ...tylClimb()] },
    { label: 'Verse 2', steps: [...tylRun(), s('G'), s('Em'), ...tylRun(), ...tylClimb()] },
    { label: 'Pre-chorus', steps: [s('C'), s('C'), ...tylClimb()] },
    { label: 'Chorus', steps: [...tylRun(), s('G'), s('Em')] },
    { label: 'Verse 3', steps: [...tylRun(), ...tylClimb()] },
    { label: 'Pre-chorus', steps: tylClimb() },
    {
      label: 'Outro',
      steps: [...tylRun(), s('G'), s('Em'), ...tylRun(), s('G'), s('Em'), ...tylRun(), s('G'), s('G'), s('G')],
    },
  ],
};

// --- Stand By Me (Ben E. King) ---
// UG chords 1724608 (ver 7): 4/4, capo 2, G Em C D sounding as the record's A F#m D E, one chord a bar
// over `G G Em Em C D G G`. STRUM_SBM is the sheet's eighth-note pattern. The lesson linked below
// strums `D XD DU`; the sheet's is kept.
// Checked against the 1961 Atlantic master (175 s, first downbeat 1.03 s, 8 bars of bass intro),
// Songsterr s61064 (88 bars) and Hooktheory (A major, I I vi vi IV V I I).
// `bpm` is 119, not the sheet's 120: the record averages 119.0, and 120 is 1.5 s ahead by bar 73.
// The record fades inside the last cycle; the chart keeps all 88 bars.
const STRUM_SBM = 'D-XU-UX-';
const sbm = (): SongStepDef[] =>
  ['G', 'G', 'Em', 'Em', 'C', 'D', 'G', 'G'].map((chord) => s(chord));

const standByMe: Song = {
  id: 'stand-by-me',
  title: 'Stand By Me',
  artist: 'Ben E. King',
  level: 'Beginner',
  strum: STRUM_SBM,
  strumPatterns: [{ pattern: STRUM_SBM, name: 'Stand By Me' }],
  capo: 2,
  bpm: 119,
  chords: ['G', 'Em', 'C', 'D'],
  youtubeId: 'b-D5yAAXYng',
  // Easy 2 Play Music, "Stand By Me EASY Guitar Tutorial With Chords".
  lessonYoutubeId: 'kvAFzZjGlCg',
  sections: [
    { label: 'Intro', steps: sbm() },
    { label: 'Verse 1', steps: times(2, sbm) },
    { label: 'Chorus', steps: sbm() },
    { label: 'Verse 2', steps: times(2, sbm) },
    { label: 'Chorus', steps: sbm() },
    { label: 'Solo', steps: times(2, sbm) },
    { label: 'Chorus', steps: times(2, sbm) },
  ],
};

export const SONGS: Song[] = [
  wildThing,
  threeLittleBirds,
  badMoonRising,
  knockinHeaven,
  iBelongToYou,
  singEdSheeran,
  fiveOhFive,
  getLucky,
  fadeIntoYou,
  standByMe,
];

/**
 * Charts no longer offered, kept so that nothing which names one breaks.
 *
 * A routine task, a Quick path or a past day can still point at a song after it
 * leaves the catalogue. Looking it up must still find it: the task plays, its
 * history keeps its name, and nothing reads "That song isn't in the catalog."
 * They are never listed, picked or suggested.
 */
export const RETIRED_SONGS: Song[] = [thisYearsLove];

export function getSong(id: string | undefined): Song | undefined {
  if (!id) return undefined;
  return SONGS.find((song) => song.id === id) ?? RETIRED_SONGS.find((song) => song.id === id);
}

export function parseStrum(strum: string): StrumDir[] {
  const out: StrumDir[] = [];
  for (const c of strum) out.push(c === 'D' || c === 'U' || c === 'X' ? c : '-');
  return out;
}

