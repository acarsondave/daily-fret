import type { Routine, Task, TimedBlock } from '../types';
import { SONGS, type Song } from '../data/songs';
import { chordPairs, routineChords } from './pairs';
import { findSong } from './songCatalog';
import { SONG_STRUM_SECONDS, songStrumPatterns } from './songStrum';

// A coached session flattens a routine into an ordered list of runnable
// segments: chord-change tasks expand across the routine's pairs, the chord
// trainer is seeded with the routine's chords, and any plain task becomes a
// timed block. This is what lets one "Coached" tap run the whole day.
//
// Every segment also says what the coach announces it as and which exercise it
// belongs to. A task is atomic now (lib/taskSplit.ts), so three pairs that used
// to be one task are three tasks, and without these the session would name
// "Chord Speed Training" three times over and rest a full minute between two
// halves of one strumming exercise.
export interface SegmentMeta {
  /** What the coach says before it. Consecutive segments saying the same are announced once. */
  announce: string;
  /** The exercise it is part of: the task's group, or the task itself. */
  group: string;
}

export type CoachSegment = SegmentMeta & (
  | { kind: 'changes'; taskId: string; title: string; from: string; to: string; seconds: number }
  | { kind: 'trainer'; taskId: string; title: string; chords: string[]; seconds: number }
  | { kind: 'rotation'; taskId: string; title: string; chords: string[]; seconds: number }
  | { kind: 'song'; taskId: string; title: string; songId: string }
  | { kind: 'timing'; taskId: string; title: string; seconds: number; bpm?: number }
  | { kind: 'picking'; taskId: string; title: string; seconds: number; bpm?: number }
  | {
      kind: 'patterns';
      taskId: string;
      title: string;
      seconds: number;
      bpm?: number;
      /** The deck to deal from. Absent takes the opening rungs of the ladder. */
      patterns?: string[];
      /** Bars each dealt pattern is played for. */
      bars?: number;
    }
  | {
      kind: 'finder';
      taskId: string;
      title: string;
      seconds: number;
      /** A rung pinned by the routine. Absent lets the drill read its own history. */
      rungId?: string;
    }
  | {
      kind: 'circle';
      taskId: string;
      title: string;
      seconds: number;
      families?: string[];
      lesson?: { title: string; url: string };
    }
  | {
      kind: 'ear';
      taskId: string;
      title: string;
      seconds: number;
      mode?: 'name' | 'sing';
      intervals?: string[];
      directions?: string[];
      lesson?: { title: string; url: string };
    }
  | { kind: 'timed'; taskId: string; title: string; description?: string; seconds: number; pattern?: string; bpm?: number });

// Parse a free-form duration label ("5 mins", "2-3 mins", "90s") into seconds.
// Durations are now captured as plain minute numbers ("5"), but legacy labels
// still parse so older saved routines keep working.
//
// The unit is read from the word attached to the number rather than from
// anywhere in the string. The old test was /\bs(ec)?\b/, and a word boundary
// never falls between a digit and the s written against it, so "90s" and
// "30 seconds" both came back as minutes and clamped to the half-hour ceiling:
// a ninety-second warm-up turned into a thirty-minute block, in the two spellings
// the comment above names as supported.
const SECONDS_UNIT = /^s(ec|ecs|econd|econds)?$/i;

export function parseDuration(label: string | undefined): number {
  if (label == null || label === '') return 180;
  // Synced data may carry a bare number (minutes); never crash on it.
  const m = String(label).match(/(\d+)\s*([a-z]*)/i);
  if (!m) return 180;
  const n = parseInt(m[1], 10);
  const seconds = SECONDS_UNIT.test(m[2]) ? n : n * 60;
  return Math.min(1800, Math.max(15, seconds));
}

// Keep only the minute digits a user types, so the stored value is unambiguous
// ("5") and the UI can append the "mins" label optimistically.
export function sanitizeMinutes(raw: string): string {
  return raw.replace(/\D/g, '').replace(/^0+(?=\d)/, '').slice(0, 3);
}

// Render a stored duration for display: numeric minutes get a "min(s)" suffix;
// legacy free-form text is shown as-is.
export function formatDuration(duration: string | undefined): string | null {
  if (duration == null || duration === '') return null;
  // Synced data may carry a bare number (minutes); never crash on it.
  const trimmed = String(duration).trim();
  if (!trimmed) return null;
  if (/^\d+$/.test(trimmed)) {
    const n = parseInt(trimmed, 10);
    return `${n} min${n === 1 ? '' : 's'}`;
  }
  return trimmed;
}

/**
 * The timed blocks a non-drill task is made of.
 *
 * A task with no blocks is one block: itself. Stated once here because the
 * coached session and a task launched straight from the day's list have to run
 * the same thing, and the day's record is only honest if the timer that earned a
 * completion is the same timer either way.
 */
export function timedBlocks(task: Task): TimedBlock[] {
  if (task.blocks?.length) {
    return task.blocks.map((block) => ({ ...block, bpm: block.bpm ?? task.bpm }));
  }
  return [
    {
      id: task.id,
      label: task.title,
      durationSec: parseDuration(task.duration),
      note: task.description,
      bpm: task.bpm,
    },
  ];
}

/**
 * Whole minutes one task will take, or 0 for one that has no length.
 *
 * Whole minutes because the number is drawn as well as printed: first run shows
 * the session as one stroke per minute, and a total that did not equal the
 * strokes beside it would be the drawing and the caption disagreeing in public.
 * Rounding per task and summing is therefore the definition, not an
 * approximation of one.
 *
 * A song play-along comes back as 0. It runs until the record ends and the
 * routine does not get to say how long that is; the block it replaced claimed
 * five minutes, which was a number nobody had measured.
 */
export function taskMinutes(task: Task): number {
  // Read through the same parser the timer runs on. `Number("5 mins")` is NaN,
  // and routines saved before durations were bare digits still say that.
  if (task.duration) return Math.max(1, Math.round(parseDuration(task.duration) / 60));
  if (task.blocks?.length) {
    const seconds = task.blocks.reduce((total, b) => total + b.durationSec, 0);
    return seconds > 0 ? Math.max(1, Math.round(seconds / 60)) : 0;
  }
  const drill = task.drill;
  if (!drill) return 0;
  if (drill.kind === 'song') return 0;
  const seconds =
    drill.kind === 'one-minute-changes'
      ? (drill.pairs?.length ?? 1) * (drill.durationSec ?? 60)
      : drill.kind === 'chord-trainer'
        ? (drill.durationSec ?? 90)
        : (drill.durationSec ?? 60);
  return Math.max(1, Math.round(seconds / 60));
}

/**
 * The runnable segments of a routine, in the order the session plays them.
 *
 * `songs` is the catalogue to look song tasks up in, which is the built-in
 * charts plus whatever the player has written (hooks/useSongs.ts). It has a
 * default so the pure tests and any caller with no account in hand still get the
 * shipped charts, but a caller that has the real catalogue must pass it, or a
 * chart the player wrote themselves would quietly lose its strum block.
 */
export interface SegmentOptions {
  /**
   * Drill a song's own strum before the song. Off unless the player turns it on
   * in Settings: the author asked on 2026-10-15 for a song task to go straight to
   * the song, since the routine already has its strumming tasks.
   */
  songStrumWarmup?: boolean;
}

export function buildSegments(
  routine: Routine | undefined,
  songs: readonly Song[] = SONGS,
  options: SegmentOptions = {},
): CoachSegment[] {
  if (!routine) return [];
  const learned = routineChords(routine);
  const segments: CoachSegment[] = [];

  for (const task of routine.tasks) {
    const kind = task.drill?.kind;
    const group = task.group?.id ?? task.id;
    // The exercise's own name, which is what the coach has a clip for and what
    // the intro shows; the pair is drawn under it.
    const exercise = task.group?.title ?? task.title;
    // Interactive drills run for their own configured length (defaulting to the
    // classic 60s), derived straight from the task's drill config.
    const drillSeconds = task.drill?.durationSec ?? 60;
    if (kind === 'one-minute-changes') {
      // Changes use the task's comfortable chord set (so a freshly-learned
      // chord can stay out of switching practice until you're ready), falling
      // back to the legacy single pair, then the routine's learned chords.
      const changeChords = task.drill?.chords?.length
        ? task.drill.chords
        : task.drill?.chordFrom && task.drill?.chordTo
          ? [task.drill.chordFrom, task.drill.chordTo]
          : learned;
      // Explicit pairs (when set) prescribe the exact transitions; otherwise fall
      // back to every combination of the comfortable chord set.
      const explicit = task.drill?.pairs?.filter((p) => p.from && p.to && p.from !== p.to);
      const pairs = explicit?.length ? explicit : chordPairs(changeChords);
      for (const p of pairs) {
        segments.push({ kind: 'changes', taskId: task.id, title: exercise, announce: exercise, group, from: p.from, to: p.to, seconds: drillSeconds });
      }
    } else if (kind === 'chord-rotation') {
      // Anchor changes: cycle the task's ordered ring (falls back to the routine's
      // learned chords so an unconfigured rotation still runs).
      segments.push({
        kind: 'rotation',
        taskId: task.id,
        title: task.title,
        announce: task.title,
        group,
        chords: task.drill?.chords?.length ? task.drill.chords : learned,
        seconds: drillSeconds,
      });
    } else if (kind === 'chord-trainer') {
      // Trainer reinforces everything learned (or its own explicit pool).
      segments.push({
        kind: 'trainer',
        taskId: task.id,
        title: task.title,
        announce: task.title,
        group,
        chords: task.drill?.chords?.length ? task.drill.chords : learned,
        seconds: drillSeconds,
      });
    } else if (kind === 'strum-timing') {
      // Strum timing runs as its own segment rather than falling through to a
      // plain timer. It has to: the timer branch below would announce it, count
      // it in and then measure nothing, which is exactly the "the app says it
      // heard something it did not" failure the product is built to avoid.
      segments.push({
        kind: 'timing',
        taskId: task.id,
        title: task.title,
        announce: task.title,
        group,
        seconds: drillSeconds,
        bpm: task.drill?.bpm,
      });
    } else if (kind === 'alternate-picking') {
      // Its own segment for the reason timing has one: a plain timer would count
      // the player in and then hear nothing.
      segments.push({
        kind: 'picking',
        taskId: task.id,
        title: task.title,
        announce: task.title,
        group,
        seconds: drillSeconds,
        bpm: task.drill?.bpm,
      });
    } else if (kind === 'strum-pattern') {
      // Its own segment for the same reason timing is: the timer branch below
      // would announce it, count it in and then measure nothing, which is the
      // "the app says it heard something it did not" failure the product exists
      // to avoid.
      segments.push({
        kind: 'patterns',
        taskId: task.id,
        title: task.title,
        announce: task.title,
        group,
        seconds: drillSeconds,
        bpm: task.drill?.bpm,
        patterns: task.drill?.patterns,
        bars: task.drill?.bars,
      });
    } else if (kind === 'note-finder') {
      // Its own segment for the reason timing and patterns are: the timer branch
      // below would announce it, count it in and then measure nothing, which is
      // the "the app says it heard something it did not" failure the product
      // exists to avoid.
      segments.push({
        kind: 'finder',
        taskId: task.id,
        title: task.title,
        announce: task.title,
        group,
        seconds: drillSeconds,
        rungId: task.drill?.rungId,
      });
    } else if (kind === 'note-circle') {
      // A question drill answered by tapping: nothing to count in and nothing
      // for a microphone to hear, so it is its own segment like the finder.
      segments.push({
        kind: 'circle',
        taskId: task.id,
        title: task.title,
        announce: task.title,
        group,
        seconds: drillSeconds,
        families: task.drill?.families,
        lesson: task.lesson,
      });
    } else if (kind === 'interval-ear') {
      segments.push({
        kind: 'ear',
        taskId: task.id,
        title: task.title,
        announce: task.title,
        group,
        seconds: drillSeconds,
        mode: task.drill?.mode,
        intervals: task.drill?.intervals,
        directions: task.drill?.directions,
        lesson: task.lesson,
      });
    } else if (kind === 'song' && task.drill?.songId) {
      // The song's own strumming, drilled immediately before the song.
      //
      // THIS IS THE WHOLE POINT OF IT. Learning a song by owning its strum first
      // is the route the player already trusts, and up to now the app could only
      // support it by having a pattern string copied into a task by hand. A song
      // task already names a song and a song already knows its strumming, so the
      // block needs no configuration at all and arrives in routines that were
      // saved long before this existed.
      //
      // A segment of the song's own task rather than a task of its own,
      // deliberately: a task is a row the player has to have added, and this has
      // to reach a routine already sitting on disk. It is the same shape a timed
      // task with several blocks has always had — one row, several segments.
      //
      // Nothing here grades the song. The play-along below is untouched and
      // still records only that it was played; what gets a score is the strum
      // block, under its own title and under the pattern it dealt.
      const song = findSong(songs, task.drill.songId);
      const patterns = options.songStrumWarmup ? songStrumPatterns(song) : [];
      if (song && patterns.length) {
        segments.push({
          kind: 'patterns',
          taskId: task.id,
          title: `${song.title} strum`,
          announce: `${song.title} strum`,
          group,
          seconds: SONG_STRUM_SECONDS,
          patterns,
          // No tempo stated on purpose. The song's own BPM is the record's, and
          // the click a drill runs at is prescribed from the player's measured
          // history and never above a pace they have proven. Pinning the record's
          // tempo here would be ambition setting the number, which is the one
          // thing this app's tempo rule exists to prevent.
        });
      }
      // Play-along: no fixed length, it ends when the record does.
      segments.push({
        kind: 'song',
        taskId: task.id,
        title: task.title,
        announce: task.title,
        group,
        songId: task.drill.songId,
      });
    } else {
      // Configurable timed task: each block runs as its own segment, announced
      // by its label, so one task (e.g. "Strumming") can hold several patterns.
      // A task with no blocks is a single block covering the whole task.
      for (const block of timedBlocks(task)) {
        segments.push({
          kind: 'timed',
          taskId: task.id,
          title: block.label,
          announce: block.label,
          group,
          description: block.note,
          seconds: block.durationSec,
          pattern: block.pattern,
          bpm: block.bpm,
        });
      }
    }
  }

  return segments;
}

/**
 * How long a paused session stays the same sitting.
 *
 * Twelve hours, so an evening session interrupted at 21:00 is still waiting the
 * next morning and a session from last week is not. The calendar day used to
 * decide this, and it is the wrong instrument: it makes a session paused ten
 * minutes before midnight stale ten minutes later, which is precisely when a
 * practice is most likely to be interrupted and least likely to be finished.
 */
export const RESUME_WINDOW_MS = 12 * 60 * 60 * 1000;

/**
 * Whether a saved coached session is still worth offering back.
 *
 * Takes `now` rather than reading the clock, so the awkward cases (paused at
 * 23:50, reopened at 00:10) can be stated in a test instead of waited for.
 */
export function isResumable(
  progress: { date: string; startedAt?: number },
  now: number,
  today: string,
): boolean {
  // Progress written before sessions carried a start time. The date it holds is
  // the only thing it can be judged on, so it is judged the way it always was.
  if (progress.startedAt === undefined) return progress.date === today;
  const age = now - progress.startedAt;
  return age >= 0 && age < RESUME_WINDOW_MS;
}

/**
 * How long the break after a segment lasts, decided by the segment it follows.
 *
 * It used to be thirty seconds after everything. Measured across thirty-one real
 * sessions, the gap from one drill's finish mark to the next drill's start mark
 * ran 42 to 48 seconds whatever had just happened, which on a nine-task routine
 * is over six minutes of a twenty-minute prescription spent watching a number
 * count down.
 *
 * Cutting it everywhere would have been the wrong repair. A rest is part of the
 * exercise after a counted minute at full effort and dead time after a stretch,
 * so the length is a property of the work that just ended:
 *
 *   changes, rotation   60  A counted minute at full effort. The course's own
 *                           instruction between one-minute-changes attempts is a
 *                           full minute off, and the anchor rotation is the same
 *                           minute over a ring instead of a pair.
 *   trainer             45  Full effort too, but every rep of Chord Perfect
 *                           contains its own lift-off, and the block already runs
 *                           past a hundred seconds.
 *   timing, patterns    20  One strum per click at a fixed tempo. That costs
 *                           concentration rather than the hands.
 *   finder              20  One note at a time with a think in between. The
 *                           hands barely move; what tires is the recall.
 *   circle, ear         20  Recall and listening, no strain in the hands.
 *   song                15  Played to the record, at the record's own pace.
 *   timed                8  A stretch or a block of muted strumming. Long enough
 *                           to reach the neck again and no longer.
 */
const REST_AFTER: Record<CoachSegment['kind'], number> = {
  changes: 60,
  rotation: 60,
  trainer: 45,
  timing: 20,
  picking: 20,
  patterns: 20,
  finder: 20,
  circle: 20,
  ear: 20,
  song: 15,
  timed: 8,
};

/** The exercise a segment belongs to. Segments built before groups existed fall back to their task. */
const exerciseOf = (segment: CoachSegment): string => segment.group ?? segment.taskId;

export function restSecondsAfter(ended: CoachSegment, next: CoachSegment | undefined): number {
  // Nothing follows the last segment, so there is nothing to rest before.
  if (!next) return 0;
  // Two timed blocks of one task are one exercise with a label change halfway
  // through. A full announced rest between "Pattern 1" and "Pattern 2" of the
  // same strumming task interrupts the thing it is meant to sit between.
  // Judged by the exercise rather than the task, because the blocks of a
  // strumming task are separate tasks now and still one exercise.
  if (ended.kind === 'timed' && next.kind === 'timed' && exerciseOf(ended) === exerciseOf(next)) return 0;
  return REST_AFTER[ended.kind];
}

/**
 * Whether a rest is long enough for the coach's second line to land inside it.
 *
 * That line arrives six seconds in, which on an eight-second break is the coach
 * still talking as the next drill is being announced.
 */
export function restIsSpoken(seconds: number): boolean {
  return seconds >= 30;
}
