import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { createStarterRoutine } from '../data/starterRoutine';
import { guardedStorage } from './persistence';
import { mergeLessonJournals, withArrival, type LessonStand } from './lessonJournal';
import type { Routine, DailyLog, Task } from '../types';
import {
  applyMeasurements,
  applyStated,
  applyTime,
  blankLog,
  clearRecord,
  settle,
  type DrillMeasurement,
  type TimedOutcome,
} from './completion';
import {
  captureDrillKeyAliases,
  mergeDrillKeyAliases,
  resolveDrillLogs,
} from '../lib/drillKeys';
import { mergeTaskSplits, splitRoutines, type TaskSplits } from '../lib/taskSplit';
import type { Song } from '../data/songs';
import type { StrumPattern } from '../data/strumPatterns';
import type { CalibrationData, ChordCalibration } from '../audio/calibration';
import type { AccentLevel, MeterId } from '../audio/meter';
import type { ModulePlan, ModuleUpdateRecord } from '../lib/moduleRoutine';
import { lessonOrder, planModuleUpdate, updateTarget } from '../lib/moduleRoutine';
import type { ReminderSettings } from '../lib/reminders';
import { mergeNoteMaps, recordFind, recordShown, type NoteMap } from '../lib/noteFinder';
import { applyAnswers, mergeRecall, type Answer, type RecallState } from '../lib/recall';
import {
  activeProfileOf,
  makeProfile,
  newProfileId,
  nextProfileLabel,
  profilesOf,
  type ChordProfile,
} from '../lib/chordProfiles';

// New visitors start with an editable practice list, not a setup wizard.
// Persisted accounts are never reseeded, even when intentionally empty.
const defaultRoutines: Routine[] = [createStarterRoutine()];

const getTodayString = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
};

// Monotonic-ish wall clock used to stamp the last local mutation, so cloud sync
// can do last-write-wins and never clobber un-uploaded local changes.
const now = () => Date.now();

export interface CoachStepResult {
  title: string;
  value: number | null;
  unit: string;
  // Whether this step earned its task a completion. Optional so a session saved
  // by an older build still resumes; absent means the step was not judged.
  done?: boolean;
}

// In-progress coached session, persisted so an interruption (pause, close, or
// reload) can be resumed from where it left off.
export interface CoachProgress {
  routineId: string;
  /**
   * The day the session started, and the day everything it records is filed
   * under. Not "the day it is now": a session begun at 23:50 keeps this date
   * through the whole of the next hour, because the alternative is a
   * measurement on one date and a settle on the next, which settles nothing.
   */
  date: string;
  index: number;
  results: CoachStepResult[];
  /**
   * Epoch ms of when the session started, which is what decides whether it is
   * still the same sitting. The calendar date cannot answer that: it says a
   * session paused at 23:50 is stale ten minutes later and one paused at 00:10
   * is fresh all day. Absent on progress saved by an older build, which falls
   * back to the date it carries.
   */
  startedAt?: number;
  /**
   * The tasks a Quick path ran, when it was one. Absent means the whole
   * routine. A paused session resumes only into the same selection, so a
   * three-task Quick path never comes back as the full routine at segment 3.
   */
  taskIds?: string[];
}

/**
 * Which of two saved sessions is the one still being played, local or cloud.
 *
 * The merge used to take the cloud's answer outright: `data.coachProgress ??
 * null`. Every other field in the snapshot falls back to the local copy, and
 * this one alone threw it away, so a session paused mid-routine on this device
 * was deleted by the next write from any other device — which carries no
 * session of its own precisely because the session is here. Nothing else holds
 * the segment index or the results so far, so there is no recovering it.
 *
 * A session is replaced only by a session, and the later one wins: `startedAt`
 * when both builds wrote one, the date they are filed under otherwise. What
 * this deliberately does not do is treat the absence of a remote session as a
 * finish. A session completed on the laptop therefore lingers on the phone
 * until it is finished or abandoned there, which costs one dismissal; the
 * alternative cost a live session.
 */
function laterSession(
  local: CoachProgress | null | undefined,
  remote: CoachProgress | null | undefined,
): CoachProgress | null {
  if (!remote) return local ?? null;
  if (!local) return remote;
  if (local.startedAt !== undefined && remote.startedAt !== undefined) {
    return remote.startedAt > local.startedAt ? remote : local;
  }
  return remote.date > local.date ? remote : local;
}

export interface UserData {
  routines: Routine[];
  dailyLogs: Record<string, DailyLog>;
  activeRoutineId: string;
  // Last chord pair practiced, so the changes drill reopens on it instead of
  // resetting to A/D every time.
  lastPair?: { from: string; to: string };
  coachProgress?: CoachProgress | null;
  // User's own strum patterns (built-ins live in code; these are the custom ones).
  strumPatterns?: StrumPattern[];
  // YouTube link per song id, used by the real-play pass to stream the actual
  // recording. Set once by the user; persisted so it just plays next time.
  songLinks?: Record<string, string>;
  // Charts the user wrote themselves. The built-in seven live in code and can
  // never cover what someone is actually learning this week, so these sit
  // alongside them and every consumer reads the merged list
  // (src/lib/songCatalog.ts) rather than the constant.
  userSongs?: Song[];
  // The single calibration this app stored before it understood that people own
  // more than one guitar. Read once by src/lib/chordProfiles.ts to migrate it
  // into the list below, and never written again.
  chordCalibration?: ChordCalibration;
  // Per-guitar learned chord fingerprints (src/audio/calibration.ts). Absent
  // until the user calibrates; the detector falls back to built-in templates.
  chordProfiles?: ChordProfile[];
  // Which guitar is in the room. Falls back to the first profile when stale.
  activeProfileId?: string;
  // Last metronome tempo the user set by hand, used as the manual fallback and
  // whenever there is no prescription to derive a tempo from.
  metronomeBpm?: number;
  // Whether coached drills set the tempo (and start the click) themselves from
  // the player's own results. Defaults on; absent means never chosen.
  metronomeAuto?: boolean;
  // The time signature the click plays when nothing prescribes one, and the
  // weight the player has given each beat of each meter (src/audio/meter.ts).
  // Absent means 4/4 and the default accents.
  metronomeMeter?: MeterId;
  metronomeAccents?: Partial<Record<MeterId, AccentLevel[]>>;
  // The reversible application receipt, not the durable archive. Undo leaves
  // an explicit tombstone so Firestore's recursive merge cannot revive it.
  moduleUpdates?: Record<string, ModuleUpdateRecord>;
  // Append-only local-first module snapshots. Accept saves the prior routine;
  // Undo saves the outgoing routine (including edits made since acceptance).
  // Each snapshot is committed in the SAME persisted account as its routine
  // change, and travels in the same Firestore user-document upload. This does
  // not depend on the debounced routineArchive subcollection writer, which
  // cannot see intermediate offline versions. No archive browsing UI yet.
  moduleRoutineArchive?: Record<string, {
    module: string;
    reason: 'accept' | 'undo';
    at: number;
    snapshot: Routine;
  }>;
  // Skills the learner has said they have, for the ones the app cannot hear:
  // posture, reading tab, knowing what a time signature is. Never used to
  // override a measurement, only to fill the gap where there will never be one.
  // See src/lib/progression.ts.
  claimedSkills?: string[];
  // Where the learner says they are in their course, as a curriculum lesson
  // code. Set in onboarding, moved on by hand. Absent means never asked.
  currentLesson?: string;
  /**
   * Every lesson this account has stood on, in the order it reached them.
   *
   * `currentLesson` is one overwritten string, so on its own the app can say
   * where you are and can never say how you got here: the day you left module 3
   * is gone the moment you set module 4. That makes the long look back a
   * snapshot rather than a path, and unlike everything else here the missing
   * days cannot be recovered later. Hence a journal, appended to rather than
   * replaced.
   *
   * One entry per arrival, never per set: moving back and forth between two
   * lessons in an afternoon is one journey, not four.
   */
  lessonJournal?: LessonStand[];
  // Mirrors chord diagrams. A left-handed player reading a right-handed chord
  // box has to flip every shape in their head before their hand can use it.
  leftHanded?: boolean;
  // Drill a song's own strum before the song in a coached session. Absent is
  // off: the author asked for a song task to go straight to the song.
  songStrumWarmup?: boolean;
  // Which fret the capo is on, 0 for none. The detector matches pitch-class
  // templates, so a capo transposes everything it hears and every drill would
  // silently stop counting without this. Absent means none.
  capoFret?: number;
  // When to be reminded to practise, and how. Absent until the user sets one;
  // there is no default reminder, because an app that starts notifying you
  // without being asked is one you turn off rather than tune.
  reminder?: ReminderSettings;
  /**
   * The neck, as the note finder has filled it in.
   *
   * One entry per position the drill named and was answered at, keyed
   * `string:fret` (src/lib/noteFinder.ts). Not a daily log and deliberately not
   * keyed by day: what a position is worth is the accumulation of every time it
   * was asked, and the note circle draws it as a record that grows over months.
   *
   * What it records is exactly what the app can stand behind: the prompt named
   * this position and the note that position makes came back. A microphone
   * cannot see which string a pitch came off, so this is never a claim that the
   * finger went here. An answer played while the drill had it lit on the neck is
   * counted separately again, under `shown`, and never moves the standing.
   */
  noteMap?: NoteMap;
  /**
   * What the question drills remember, one record per item (src/lib/recall.ts).
   * Keyed by item id (`next:C#`, `ear:P5:up:mid`), never by task, so a rebuilt
   * routine keeps every schedule. Merged per item by last-answered.
   */
  recall?: RecallState;
  // What a task id used to mean, for the two drills that once filed their
  // results under one.
  //
  // Chord Perfect and the anchor rotation wrote their numbers under the id of
  // the task they were launched from, so renaming, rebuilding or regenerating a
  // routine orphaned every one of them. They are keyed by what was played now
  // (src/lib/drillKeys.ts), and this map is the only thing left that can say
  // what a given task id was drilling. It is captured from the routines the
  // first time this build loads them and is append-only after that, because the
  // task an entry describes may already be gone by the time anything asks.
  //
  // Nothing rewrites a day. Old logs are read through this map and stay on disk
  // exactly as they were recorded.
  drillKeyAliases?: Record<string, string>;
  /**
   * What each combined task became when it was split into atomic ones
   * (src/lib/taskSplit.ts): parent task id -> the part ids, append-only.
   *
   * Old days are never rewritten. A day that completed "Chord Speed Training"
   * reads as having completed each of its three pairs through this map, which
   * is what keeps streaks, history and the day's list whole across the split.
   */
  taskSplits?: TaskSplits;
  /**
   * The last Quick path chosen, per routine: the task ids selected, in routine
   * order. Remembered so the days that want the same short session again are
   * one tap, and kept per routine because a selection only means something
   * against the tasks it was made from.
   */
  quickPaths?: Record<string, string[]>;
  // Epoch ms of the last local mutation to this account. Drives conflict
  // resolution against the cloud copy. Older/legacy data defaults to 0.
  updatedAt: number;
}

const defaultUserData: UserData = {
  routines: defaultRoutines,
  dailyLogs: {},
  activeRoutineId: defaultRoutines[0].id,
  strumPatterns: [],
  songLinks: {},
  userSongs: [],
  updatedAt: 0,
};

/** One position the drill got an answer at, as it reports it to the store. */
export interface NoteFindReport {
  stringPosition: number;
  fret: number;
  /** How long the find took, in milliseconds. */
  ms: number;
  /**
   * True when the answer was lit on the neck as it was played.
   *
   * A placement against a light and a recall from memory are different facts
   * about a player, so they are filed apart and only the second of them ever
   * moves what the neck claims the player knows.
   */
  shown: boolean;
}

interface AppState {
  accounts: Record<string, UserData>;
  currentAccountId: string; // 'anonymous' or firebase UID
  /**
   * Accounts that are empty placeholders: this device made them for a uid it
   * had never held and no cloud read has completed since. Persisted, so a
   * reload while offline still knows. Never uploaded (it is not on UserData).
   */
  unresolvedAccounts: Record<string, true>;

  // Actions
  switchAccount: (uid: string) => void;
  syncFromRemote: (uid: string, data: Partial<UserData>) => void;
  /**
   * A cloud read for `uid` completed with a document. An unresolved placeholder
   * is discarded first, so nothing made on it can outrank the saved account.
   */
  applyCloudSnapshot: (uid: string, data: Partial<UserData>) => void;
  /** A cloud read for `uid` completed (document or not). */
  markResolved: (uid: string) => void;

  addRoutine: (routine: Routine) => void;
  updateRoutine: (routineId: string, updates: Partial<Routine>) => void;
  deleteRoutine: (routineId: string) => void;
  addTask: (routineId: string, task: Task) => void;
  updateTask: (routineId: string, taskId: string, updates: Partial<Task>) => void;
  deleteTask: (routineId: string, taskId: string) => void;
  restoreTask: (routineId: string, task: Task, index: number) => void;
  restoreRoutine: (routine: Routine, index: number) => void;
  moveTask: (routineId: string, taskId: string, direction: 'up' | 'down') => void;

  saveFeedback: (date: string, feedback: string) => void;
  // The four doors onto a day's record. Nothing else writes completion, and the
  // rules they apply live in ./completion.ts rather than in any call site.
  //
  // A drill run reported its numbers, each under the key naming what was
  // played. Zero is recorded as an attempt the app could not hear, never as a
  // result. Does not complete the task on its own.
  recordMeasurements: (date: string, taskId: string, results: readonly DrillMeasurement[]) => void;
  // A timer for this task ran. Reaching the end is what earns the completion.
  recordTime: (date: string, taskId: string, outcome: TimedOutcome) => void;
  // This task is finished with for now: complete it if the evidence supports it.
  settleTask: (date: string, taskId: string) => void;
  // The user's own word, kept as their word.
  markTaskDone: (date: string, taskId: string) => void;
  // Take today's claim back. Leaves measured numbers alone.
  clearTaskRecord: (date: string, taskId: string) => void;
  setActiveRoutine: (routineId: string) => void;
  setLastPair: (from: string, to: string) => void;
  // Remember a Quick path selection for a routine.
  setQuickPath: (routineId: string, taskIds: string[]) => void;
  saveCoachProgress: (progress: CoachProgress) => void;
  clearCoachProgress: () => void;
  addStrumPattern: (pattern: StrumPattern) => void;
  removeStrumPattern: (id: string) => void;
  setSongLink: (songId: string, url: string) => void;
  // Insert or replace a user-written chart by id, so the editor can save an
  // edit and a new song through one door.
  saveUserSong: (song: Song) => void;
  deleteUserSong: (songId: string) => void;
  // Write a freshly fitted set (guided flow or a passive-refine merge) into the
  // guitar currently selected, creating the first profile if there is none.
  setChordCalibration: (chords: CalibrationData, label?: string) => void;
  // Forget the selected guitar's calibration and fall back to the next one.
  clearChordCalibration: () => void;
  // Start a profile for another instrument and switch to it. It holds no
  // fingerprints until that guitar is actually calibrated.
  addChordProfile: (label?: string) => void;
  setActiveChordProfile: (id: string) => void;
  renameChordProfile: (id: string, label: string) => void;
  deleteChordProfile: (id: string) => void;
  setMetronomeBpm: (bpm: number) => void;
  setMetronomeAuto: (auto: boolean) => void;
  setMetronomeMeter: (meter: MeterId) => void;
  acceptModuleUpdate: (plan: ModulePlan) => void;
  snoozeModuleUpdate: (plan: ModulePlan, until: number) => void;
  undoModuleUpdate: (plan: ModulePlan) => void;
  setMetronomeAccents: (meter: MeterId, accents: AccentLevel[]) => void;
  setCapoFret: (fret: number) => void;
  setLeftHanded: (left: boolean) => void;
  setSongStrumWarmup: (on: boolean) => void;
  setSkillClaimed: (skillId: string, claimed: boolean) => void;
  setCurrentLesson: (code: string | null) => void;
  setReminder: (reminder: ReminderSettings | null) => void;
  // One run of the note finder's correct finds, folded into the neck map. Takes
  // the whole run rather than a call per find, so a sixty-second run is one
  // write and one sync rather than a dozen.
  recordNoteFinds: (finds: readonly NoteFindReport[]) => void;
  // One run of a question drill: each first-try answer moves its item's schedule.
  recordRecall: (answers: ReadonlyArray<{ id: string } & Answer>) => void;
  // One finished question-drill run as a single write: the score, the schedule
  // and (when `complete`) the task's tick, so one run is one updatedAt bump and
  // one sync rather than three.
  recordRecallRun: (
    date: string,
    taskId: string,
    results: readonly DrillMeasurement[],
    answers: ReadonlyArray<{ id: string } & Answer>,
    complete: boolean,
  ) => void;
  // Records that today's nudge has been shown, so a missed day is mentioned
  // once rather than on every visit.
  markNudged: (date: string) => void;
}

/**
 * Point remembered Quick path selections at the parts of any task since split.
 *
 * Only an id the routine no longer holds is expanded. Task ids are not unique
 * across routines (a copied routine keeps its ids), so a split recorded for one
 * routine's task must not rewrite a selection in another where that id still
 * names a task of its own. Returns the same object when nothing changed.
 */
function remapQuickPaths(
  paths: Record<string, string[]> | undefined,
  splits: TaskSplits | undefined,
  routines: readonly Routine[],
): Record<string, string[]> | undefined {
  if (!paths || !splits) return paths;
  let out: Record<string, string[]> | undefined;
  for (const [routineId, ids] of Object.entries(paths)) {
    const held = new Set(routines.find((r) => r.id === routineId)?.tasks.map((t) => t.id) ?? []);
    const stale = (id: string) => !held.has(id) && !!splits[id];
    if (!ids.some(stale)) continue;
    const expand = (id: string): string[] => (stale(id) ? splits[id].flatMap(expand) : [id]);
    out ??= { ...paths };
    out[routineId] = [...new Set(ids.flatMap(expand))];
  }
  return out ?? paths;
}

/**
 * An account with no combined task left in it.
 *
 * Run at every door a routine comes in through: the copy on disk, a cloud read,
 * and each local write. Returns the account itself when there was nothing to
 * split, so the no-op costs no write and no sync.
 */
export function withAtomicTasks(acc: UserData): UserData {
  const { routines, splits } = splitRoutines(acc.routines ?? [], acc.taskSplits);
  if (routines === acc.routines && splits === acc.taskSplits) {
    const paths = remapQuickPaths(acc.quickPaths, acc.taskSplits, acc.routines ?? []);
    return paths === acc.quickPaths ? acc : { ...acc, quickPaths: paths };
  }
  return {
    ...acc,
    routines,
    taskSplits: splits,
    quickPaths: remapQuickPaths(acc.quickPaths, splits, routines),
  };
}

export const useStore = create<AppState>()(
  persist(
    (set, get) => {
      // Apply a local mutation to the current account and stamp it as the most
      // recent write. Centralised so every action participates in last-write-wins.
      const mutate = (
        state: AppState,
        updater: (acc: UserData) => UserData,
      ): Partial<AppState> => {
        const accId = state.currentAccountId;
        const acc = state.accounts[accId] ?? defaultUserData;
        // Every write passes through the split, so no door (the task editor, a
        // restored routine, a routine rebuilt from history) can leave a
        // combined task behind.
        return {
          accounts: {
            ...state.accounts,
            [accId]: { ...withAtomicTasks(updater(acc)), updatedAt: now() },
          },
        };
      };

      // Run one of the completion rules over a day's log, creating the day if
      // this is the first thing recorded on it. A rule that changes nothing
      // returns the same log, and then so does this, so an idempotent settle
      // does not churn the account.
      const writeLog = (
        acc: UserData,
        date: string,
        rule: (log: DailyLog) => DailyLog,
      ): UserData => {
        const existing = acc.dailyLogs[date];
        const next = rule(existing ?? blankLog(date, acc.activeRoutineId));
        if (existing && next === existing) return acc;
        return { ...acc, dailyLogs: { ...acc.dailyLogs, [date]: next } };
      };

      return {
        accounts: {
          anonymous: structuredClone(defaultUserData),
        },
        currentAccountId: 'anonymous',
        unresolvedAccounts: {},

        applyCloudSnapshot: (uid, data) => {
          set((state) => {
            if (!state.unresolvedAccounts[uid]) return state;
            const accounts = { ...state.accounts };
            delete accounts[uid];
            return { accounts };
          });
          get().syncFromRemote(uid, data);
          get().markResolved(uid);
        },

        markResolved: (uid) => set((state) => {
          if (!state.unresolvedAccounts[uid]) return state;
          const unresolvedAccounts = { ...state.unresolvedAccounts };
          delete unresolvedAccounts[uid];
          return { unresolvedAccounts };
        }),

        switchAccount: (uid) => set((state) => {
          if (!state.accounts[uid]) {
            // A uid this device has never held is unresolved until its cloud
            // read lands: start it empty (the list shows its loading shape) so
            // nothing editable can outrank the saved cloud copy. A genuinely
            // new account is seeded from the guest starter by firebaseSync.
            return {
              currentAccountId: uid,
              unresolvedAccounts: { ...state.unresolvedAccounts, [uid]: true as const },
              accounts: {
                ...state.accounts,
                [uid]: { ...structuredClone(defaultUserData), routines: [], activeRoutineId: '' },
              },
            };
          }
          return { currentAccountId: uid };
        }),

        // Reconcile a remote/cloud snapshot into a local account using
        // last-write-wins: a strictly-newer local copy is preserved so a stale
        // cloud read (e.g. before a debounced upload landed) never wipes recent
        // local edits. Equal/newer remote data is applied.
        syncFromRemote: (uid, data) => set((state) => {
          const local = state.accounts[uid];
          const remoteUpdatedAt = data.updatedAt ?? 0;
          const localUpdatedAt = local?.updatedAt ?? 0;

          if (local && localUpdatedAt > remoteUpdatedAt) {
            // LWW applies to mutable state, not immutable recovery snapshots.
            // The initial reconcile can upload this whole account afterwards;
            // preserve archive entries from the older cloud copy first.
            const incoming = Object.keys(data.moduleRoutineArchive ?? {})
              .some((id) => !local.moduleRoutineArchive?.[id]);
            // Recall is per item, not per account: the other device may have
            // answered items this one never saw, or answered shared ones later.
            const recall = mergeRecall(local.recall, data.recall);
            const recallChanged = recall !== (local.recall ?? recall) || (!local.recall && Object.keys(recall).length > 0);
            if (incoming || recallChanged) return {
              accounts: {
                ...state.accounts,
                [uid]: {
                  ...local,
                  ...(incoming ? { moduleRoutineArchive: { ...data.moduleRoutineArchive, ...local.moduleRoutineArchive } } : {}),
                  ...(recallChanged ? { recall } : {}),
                },
              },
            };
            return state;
          }

          // An explicit empty list is a saved choice, not missing data.
          const routines = data.routines ?? local?.routines ?? structuredClone(defaultUserData.routines);

          const merged: UserData = {
            routines,
            dailyLogs: data.dailyLogs ?? local?.dailyLogs ?? {},
            activeRoutineId:
              data.activeRoutineId ??
              (data.routines ? data.routines[0]?.id ?? '' : undefined) ??
              local?.activeRoutineId ??
              defaultUserData.activeRoutineId,
            lastPair: data.lastPair ?? local?.lastPair,
            coachProgress: laterSession(local?.coachProgress, data.coachProgress),
            strumPatterns: data.strumPatterns ?? local?.strumPatterns ?? [],
            songLinks: data.songLinks ?? local?.songLinks ?? {},
            userSongs: data.userSongs ?? local?.userSongs ?? [],
            chordCalibration: data.chordCalibration ?? local?.chordCalibration,
            chordProfiles: data.chordProfiles ?? local?.chordProfiles,
            activeProfileId: data.activeProfileId ?? local?.activeProfileId,
            metronomeBpm: data.metronomeBpm ?? local?.metronomeBpm,
            metronomeAuto: data.metronomeAuto ?? local?.metronomeAuto,
            metronomeMeter: data.metronomeMeter ?? local?.metronomeMeter,
            metronomeAccents: data.metronomeAccents ?? local?.metronomeAccents,
            moduleUpdates: data.moduleUpdates ?? local?.moduleUpdates,
            moduleRoutineArchive: { ...data.moduleRoutineArchive, ...local?.moduleRoutineArchive },
            capoFret: data.capoFret ?? local?.capoFret,
            claimedSkills: data.claimedSkills ?? local?.claimedSkills ?? [],
            leftHanded: data.leftHanded ?? local?.leftHanded,
            songStrumWarmup: data.songStrumWarmup ?? local?.songStrumWarmup,
            currentLesson: data.currentLesson ?? local?.currentLesson,
            // Unioned rather than picked, like the note map below and for the
            // same reason: each device appends its own arrivals, so neither
            // copy is a superset and taking one outright would drop days that
            // no later write can reconstruct.
            lessonJournal: mergeLessonJournals(local?.lessonJournal, data.lessonJournal),
            reminder: data.reminder ?? local?.reminder,
            // Unioned per position rather than picked, for the same reason the
            // aliases below are: each device asks its own questions, so neither
            // copy is a superset and taking one outright would forget frets the
            // other was the one to ask about.
            noteMap: mergeNoteMaps(local?.noteMap, data.noteMap),
            // Per item, the later answer wins: each device asks its own questions.
            recall: mergeRecall(local?.recall, data.recall),
            // Unioned rather than picked, then topped up from whatever routines
            // won the merge. Each device captures its own aliases, so the cloud
            // copy and the local one can each hold task ids the other has never
            // seen, and dropping either side would orphan the numbers filed
            // under it. Nothing here can overwrite an entry.
            drillKeyAliases: captureDrillKeyAliases(
              routines,
              mergeDrillKeyAliases(local?.drillKeyAliases, data.drillKeyAliases),
            ),
            // Unioned, like the aliases above: each device records the splits
            // it made, and a day completed on either has to read through both.
            taskSplits: mergeTaskSplits(local?.taskSplits, data.taskSplits),
            quickPaths: data.quickPaths ?? local?.quickPaths,
            updatedAt: remoteUpdatedAt,
          };

          // A routine can arrive combined from a build that predates the split.
          // Split here as well, keeping the remote stamp: this is derived, not
          // an edit, and must not win a last-write-wins race it did not enter.
          return {
            accounts: { ...state.accounts, [uid]: withAtomicTasks(merged) },
          };
        }),

        addRoutine: (routine) => set((state) => {
          const acc = state.accounts[state.currentAccountId];
          if (acc.routines.length >= 10) {
            alert('Maximum limit of 10 routines reached.');
            return state;
          }
          return mutate(state, (a) => ({
            ...a,
            routines: [...a.routines, routine],
            activeRoutineId: a.routines.length === 0 ? routine.id : a.activeRoutineId,
          }));
        }),

        updateRoutine: (routineId, updates) => set((state) =>
          mutate(state, (a) => ({
            ...a,
            routines: a.routines.map((r) =>
              r.id === routineId ? { ...r, ...updates } : r,
            ),
          })),
        ),

        deleteRoutine: (routineId) => set((state) => {
          const acc = state.accounts[state.currentAccountId];
          if (acc.routines.length <= 1) {
            alert('You must have at least one routine.');
            return state;
          }
          return mutate(state, (a) => {
            const updatedRoutines = a.routines.filter((r) => r.id !== routineId);
            return {
              ...a,
              routines: updatedRoutines,
              activeRoutineId:
                a.activeRoutineId === routineId
                  ? updatedRoutines[0].id
                  : a.activeRoutineId,
            };
          });
        }),

        addTask: (routineId, task) => set((state) =>
          mutate(state, (a) => ({
            ...a,
            routines: a.routines.map((r) =>
              r.id === routineId ? { ...r, tasks: [...r.tasks, task] } : r,
            ),
          })),
        ),

        updateTask: (routineId, taskId, updates) => set((state) =>
          mutate(state, (a) => ({
            ...a,
            routines: a.routines.map((r) =>
              r.id !== routineId
                ? r
                : {
                    ...r,
                    tasks: r.tasks.map((t) =>
                      t.id === taskId ? { ...t, ...updates } : t,
                    ),
                  },
            ),
          })),
        ),

        // Put a task back where it was, not on the end. A routine's order is
        // the sequence Coached mode plays, so restoring to the wrong position
        // has quietly rewritten the session rather than undone a delete.
        restoreTask: (routineId, task, index) => set((state) =>
          mutate(state, (a) => ({
            ...a,
            routines: a.routines.map((r) => {
              if (r.id !== routineId) return r;
              if (r.tasks.some((t) => t.id === task.id)) return r;
              const tasks = [...r.tasks];
              tasks.splice(Math.max(0, Math.min(index, tasks.length)), 0, task);
              return { ...r, tasks };
            }),
          })),
        ),

        restoreRoutine: (routine, index) => set((state) =>
          mutate(state, (a) => {
            if (a.routines.some((r) => r.id === routine.id)) return a;
            const routines = [...a.routines];
            routines.splice(Math.max(0, Math.min(index, routines.length)), 0, routine);
            return { ...a, routines };
          }),
        ),

        deleteTask: (routineId, taskId) => set((state) =>
          mutate(state, (a) => ({
            ...a,
            routines: a.routines.map((r) =>
              r.id !== routineId
                ? r
                : { ...r, tasks: r.tasks.filter((t) => t.id !== taskId) },
            ),
          })),
        ),

        // Reorder a task within its routine. Order is meaningful: it's the exact
        // sequence Coached mode plays through, so swapping neighbours lets the
        // user shape the guided session.
        moveTask: (routineId, taskId, direction) => set((state) =>
          mutate(state, (a) => ({
            ...a,
            routines: a.routines.map((r) => {
              if (r.id !== routineId) return r;
              const idx = r.tasks.findIndex((t) => t.id === taskId);
              if (idx < 0) return r;
              const swapWith = direction === 'up' ? idx - 1 : idx + 1;
              if (swapWith < 0 || swapWith >= r.tasks.length) return r;
              const tasks = [...r.tasks];
              [tasks[idx], tasks[swapWith]] = [tasks[swapWith], tasks[idx]];
              return { ...r, tasks };
            }),
          })),
        ),

        saveFeedback: (date, feedback) => set((state) => {
          const acc = state.accounts[state.currentAccountId];
          if (!acc.dailyLogs[date]) return state;
          return mutate(state, (a) => ({
            ...a,
            dailyLogs: {
              ...a.dailyLogs,
              [date]: { ...a.dailyLogs[date], feedback },
            },
          }));
        }),

        recordMeasurements: (date, taskId, results) =>
          set((state) => mutate(state, (a) => writeLog(a, date, (log) =>
            applyMeasurements(log, taskId, results, now())))),

        recordTime: (date, taskId, outcome) =>
          set((state) => mutate(state, (a) => writeLog(a, date, (log) =>
            applyTime(log, taskId, outcome, now())))),

        settleTask: (date, taskId) =>
          set((state) => mutate(state, (a) => writeLog(a, date, (log) => settle(log, taskId)))),

        markTaskDone: (date, taskId) =>
          set((state) => mutate(state, (a) => writeLog(a, date, (log) =>
            settle(applyStated(log, taskId, now()), taskId)))),

        clearTaskRecord: (date, taskId) =>
          set((state) => mutate(state, (a) => writeLog(a, date, (log) => clearRecord(log, taskId)))),

        setActiveRoutine: (routineId) => set((state) =>
          mutate(state, (a) => ({ ...a, activeRoutineId: routineId })),
        ),

        setLastPair: (from, to) => set((state) =>
          mutate(state, (a) => ({ ...a, lastPair: { from, to } })),
        ),

        setQuickPath: (routineId, taskIds) => set((state) =>
          mutate(state, (a) => ({ ...a, quickPaths: { ...a.quickPaths, [routineId]: taskIds } })),
        ),

        saveCoachProgress: (progress) => set((state) =>
          mutate(state, (a) => ({ ...a, coachProgress: progress })),
        ),

        clearCoachProgress: () => set((state) =>
          mutate(state, (a) => ({ ...a, coachProgress: null })),
        ),

        addStrumPattern: (pattern) => set((state) =>
          mutate(state, (a) => ({ ...a, strumPatterns: [...(a.strumPatterns ?? []), pattern] })),
        ),

        removeStrumPattern: (id) => set((state) =>
          mutate(state, (a) => ({ ...a, strumPatterns: (a.strumPatterns ?? []).filter((p) => p.id !== id) })),
        ),

        setSongLink: (songId, url) => set((state) =>
          mutate(state, (a) => ({ ...a, songLinks: { ...(a.songLinks ?? {}), [songId]: url } })),
        ),

        saveUserSong: (song) => set((state) =>
          mutate(state, (a) => {
            const songs = a.userSongs ?? [];
            const at = songs.findIndex((s) => s.id === song.id);
            // Edited in place rather than appended, so a save never reorders
            // the list under someone who is part-way through writing it.
            if (at >= 0) {
              const next = songs.slice();
              next[at] = song;
              return { ...a, userSongs: next };
            }
            return { ...a, userSongs: [...songs, song] };
          }),
        ),

        deleteUserSong: (songId) => set((state) =>
          mutate(state, (a) => ({
            ...a,
            userSongs: (a.userSongs ?? []).filter((s) => s.id !== songId),
            // The link belonged to that chart. Leaving it behind would hand the
            // next song to claim the id someone else's recording.
            songLinks: Object.fromEntries(
              Object.entries(a.songLinks ?? {}).filter(([id]) => id !== songId),
            ),
          })),
        ),

        // Every calibration write goes through here, and every one of them
        // normalises the account onto the profile list first. That is what
        // retires the legacy single-calibration field: it is read on the way in
        // and dropped on the way out, so there is only ever one source of truth
        // for what the detector is listening with.
        setChordCalibration: (chords, label) => set((state) =>
          mutate(state, (a) => {
            const ts = now();
            const profiles = profilesOf(a);
            const active = activeProfileOf(a);
            const next: ChordProfile = active
              ? { ...active, label: label ?? active.label, updatedAt: ts, chords }
              : makeProfile(newProfileId(profiles), label ?? nextProfileLabel(profiles), chords, ts);
            const merged = active
              ? profiles.map((p) => (p.id === active.id ? next : p))
              : [...profiles, next];
            const updated = { ...a, chordProfiles: merged, activeProfileId: next.id };
            delete updated.chordCalibration;
            return updated;
          }),
        ),

        clearChordCalibration: () => set((state) =>
          mutate(state, (a) => {
            const active = activeProfileOf(a);
            if (!active) return a;
            const remaining = profilesOf(a).filter((p) => p.id !== active.id);
            const updated = {
              ...a,
              chordProfiles: remaining,
              activeProfileId: remaining[0]?.id,
            };
            delete updated.chordCalibration;
            return updated;
          }),
        ),

        addChordProfile: (label) => set((state) =>
          mutate(state, (a) => {
            const profiles = profilesOf(a);
            const profile = makeProfile(
              newProfileId(profiles),
              label?.trim() || nextProfileLabel(profiles),
              {},
              now(),
            );
            const updated = {
              ...a,
              chordProfiles: [...profiles, profile],
              activeProfileId: profile.id,
            };
            delete updated.chordCalibration;
            return updated;
          }),
        ),

        setActiveChordProfile: (id) => set((state) =>
          mutate(state, (a) => {
            const profiles = profilesOf(a);
            if (!profiles.some((p) => p.id === id)) return a;
            const updated = { ...a, chordProfiles: profiles, activeProfileId: id };
            delete updated.chordCalibration;
            return updated;
          }),
        ),

        renameChordProfile: (id, label) => set((state) =>
          mutate(state, (a) => {
            const trimmed = label.trim();
            // A nameless guitar in a list of guitars is worse than the default
            // name it replaced, so an empty rename is simply not a rename.
            if (!trimmed) return a;
            const updated = {
              ...a,
              chordProfiles: profilesOf(a).map((p) =>
                p.id === id ? { ...p, label: trimmed, updatedAt: now() } : p,
              ),
            };
            delete updated.chordCalibration;
            return updated;
          }),
        ),

        deleteChordProfile: (id) => set((state) =>
          mutate(state, (a) => {
            const remaining = profilesOf(a).filter((p) => p.id !== id);
            const updated = {
              ...a,
              chordProfiles: remaining,
              activeProfileId:
                a.activeProfileId === id ? remaining[0]?.id : a.activeProfileId,
            };
            delete updated.chordCalibration;
            return updated;
          }),
        ),

        setMetronomeBpm: (bpm) => set((state) =>
          mutate(state, (a) => ({ ...a, metronomeBpm: bpm })),
        ),

        setMetronomeAuto: (auto) => set((state) =>
          mutate(state, (a) => ({ ...a, metronomeAuto: auto })),
        ),

        acceptModuleUpdate: (plan) => set((state) =>
          mutate(state, (a) => {
            const target = updateTarget(a);
            if (!target || target.module === plan.id || a.moduleUpdates?.[plan.id]?.outcome === 'accepted') return a;
            const { routine } = planModuleUpdate(target, plan, a.dailyLogs);
            // Reaching the module's last lesson is what accepting says; never
            // move a player backwards who is already further on. A revision
            // corrects a routine and says nothing about where he is.
            const lesson =
              plan.revises || lessonOrder(a.currentLesson) >= lessonOrder(plan.lastLesson)
                ? a.currentLesson
                : plan.lastLesson;
            return {
              ...a,
              routines: a.routines.map((r) => (r.id === target.id ? routine : r)),
              moduleRoutineArchive: {
                ...a.moduleRoutineArchive,
                [crypto.randomUUID()]: { module: plan.id, reason: 'accept', at: Date.now(), snapshot: target },
              },
              activeRoutineId: target.id,
              currentLesson: lesson,
              lessonJournal:
                lesson !== a.currentLesson
                  ? withArrival(a.lessonJournal, a.currentLesson, lesson!, getTodayString())
                  : a.lessonJournal,
              moduleUpdates: {
                ...a.moduleUpdates,
                [plan.id]: { outcome: 'accepted', at: Date.now(), previous: target },
              },
            };
          }),
        ),

        snoozeModuleUpdate: (plan, until) => set((state) =>
          mutate(state, (a) => a.moduleUpdates?.[plan.id]?.outcome === 'accepted' ? a : ({
            ...a,
            moduleUpdates: { ...a.moduleUpdates, [plan.id]: { outcome: 'snoozed', at: Date.now(), until } },
          })),
        ),

        undoModuleUpdate: (plan) => set((state) =>
          mutate(state, (a) => {
            const record = a.moduleUpdates?.[plan.id];
            const previous = record?.previous;
            if (record?.outcome !== 'accepted' || !previous) return a;
            const current = a.routines.find((r) => r.id === previous.id);
            // Do not consume recovery information when its target was deleted.
            if (!current) return a;

            // Undo restores the exact routine, not a merge of two task lists.
            // Later edits are recoverable in the archive, not silently lost.
            // Logs, aliases, split history and lesson arrivals are not undone.
            return {
              ...a,
              routines: a.routines.map((r) => (r.id === previous.id ? previous : r)),
              moduleRoutineArchive: {
                ...a.moduleRoutineArchive,
                [crypto.randomUUID()]: { module: plan.id, reason: 'undo', at: Date.now(), snapshot: current },
              },
              // Deleting the key locally is insufficient: cloud uploads use
              // setDoc(merge:true), which would retain the accepted receipt.
              moduleUpdates: { ...a.moduleUpdates, [plan.id]: { outcome: 'undone', at: Date.now() } },
            };
          }),
        ),

        setMetronomeMeter: (meter) => set((state) =>
          mutate(state, (a) => ({ ...a, metronomeMeter: meter })),
        ),

        setMetronomeAccents: (meter, accents) => set((state) =>
          mutate(state, (a) => ({
            ...a,
            metronomeAccents: { ...a.metronomeAccents, [meter]: accents },
          })),
        ),

        setSongStrumWarmup: (on) => set((state) =>
          mutate(state, (a) => ({ ...a, songStrumWarmup: on })),
        ),

        // Clamped rather than trusted: an out-of-range offset would shift the
        // chroma into nonsense and every drill would stop counting with no
        // visible cause.
        setLeftHanded: (left) => set((state) =>
          mutate(state, (a) => ({ ...a, leftHanded: left })),
        ),

        recordRecall: (answers) => set((state) => {
          if (!answers.length) return state;
          return mutate(state, (a) => ({ ...a, recall: applyAnswers(a.recall, answers, now()) }));
        }),

        recordRecallRun: (date, taskId, results, answers, complete) =>
          set((state) => mutate(state, (a) => {
            const logged = writeLog(a, date, (log) => {
              const measured = applyMeasurements(log, taskId, results, now());
              return complete ? settle(measured, taskId) : measured;
            });
            return answers.length ? { ...logged, recall: applyAnswers(logged.recall, answers, now()) } : logged;
          })),

        recordNoteFinds: (finds) => set((state) => {
          if (!finds.length) return state;
          return mutate(state, (a) => {
            const at = now();
            let map = a.noteMap ?? {};
            for (const find of finds) {
              map = find.shown
                ? recordShown(map, find.stringPosition, find.fret, at)
                : recordFind(map, find.stringPosition, find.fret, find.ms, at);
            }
            return { ...a, noteMap: map };
          });
        }),

        setSkillClaimed: (skillId, claimed) => set((state) =>
          mutate(state, (a) => {
            const current = a.claimedSkills ?? [];
            if (claimed === current.includes(skillId)) return a;
            return {
              ...a,
              claimedSkills: claimed
                ? [...current, skillId]
                : current.filter((id) => id !== skillId),
            };
          }),
        ),

        setCurrentLesson: (code) => set((state) =>
          mutate(state, (a) => {
            const next = { ...a };
            if (code) next.currentLesson = code;
            else delete next.currentLesson;
            // The journal records arrivals, so nothing is written unless the
            // lesson actually changed. Re-confirming today's lesson, which the
            // Journey panel can do on any visit, is not an arrival.
            if (code) {
              next.lessonJournal = withArrival(
                a.lessonJournal, a.currentLesson, code, getTodayString(),
              );
            }
            return next;
          }),
        ),

        setReminder: (reminder) => set((state) =>
          mutate(state, (a) => {
            const next = { ...a };
            if (reminder) next.reminder = reminder;
            else delete next.reminder;
            return next;
          }),
        ),

        markNudged: (date) => set((state) =>
          mutate(state, (a) =>
            a.reminder ? { ...a, reminder: { ...a.reminder, lastNudge: date } } : a,
          ),
        ),

        setCapoFret: (fret) => set((state) =>
          mutate(state, (a) => ({ ...a, capoFret: Math.max(0, Math.min(11, Math.round(fret))) })),
        ),
      };
    },
    {
      name: 'daily-fret-storage',
      // Every write runs synchronously inside the click that caused it, so an
      // unguarded one throws out of the handler where nothing catches it. See
      // ./persistence.ts: a refused write becomes state the header can show
      // rather than an exception nobody sees.
      storage: createJSONStorage(() => guardedStorage(() => localStorage)),
      // Snapshot what every task drills the moment the routines come back off
      // disk, before anything the user does can edit that connection away. This
      // is the migration's one write, and it deliberately does not touch
      // `updatedAt`: it is derived knowledge rather than an edit, and stamping
      // it as one would let a device that has just woken up win a
      // last-write-wins merge against another device's newer practice.
      merge: (persisted, current) => {
        const state = { ...current, ...(persisted as Partial<AppState>) };
        const accounts: Record<string, UserData> = {};
        // Storage that has lost its accounts is storage this cannot repair, and
        // throwing here would leave the app on the loader with no way back in.
        for (const [id, stored] of Object.entries(state.accounts ?? current.accounts)) {
          // Aliases first, from the routines as they were stored: they describe
          // the combined tasks the old numbers were filed under. Then the split,
          // which is the migration's other write and, like the first, leaves
          // `updatedAt` alone (see withAtomicTasks).
          const aliases = captureDrillKeyAliases(stored.routines ?? [], stored.drillKeyAliases);
          const acc = aliases === stored.drillKeyAliases ? stored : { ...stored, drillKeyAliases: aliases };
          accounts[id] = withAtomicTasks(acc);
        }
        return { ...state, accounts };
      },
    },
  ),
);

// Flush the alias capture that `merge` just did in memory.
//
// Zustand only writes the persisted copy when something changes the state, so
// without this the map would sit in memory until the user's next edit and a
// session where nothing else was written would lose it. That is precisely the
// session that matters: the map has to outlive the routines it was read from.
// Each account object keeps its identity, so this writes the file without
// looking like an edit to the cloud sync watching for one.
useStore.setState((state) => ({ accounts: state.accounts }));

// Selector hook for convenience. Subscribes to *only* the current account slice
// (not the whole store) so unrelated state changes don't re-render every
// consumer — and the slice reference is stable until that account mutates.
export const useUserData = () =>
  useStore((s) => s.accounts[s.currentAccountId] ?? defaultUserData);

/**
 * The practice logs with every result under the key it would be written under
 * today.
 *
 * The stored days are untouched; this is a read adapter over them (see
 * src/lib/drillKeys.ts). Every analysis of the history goes through here rather
 * than through `useUserData().dailyLogs`, because a reader that skips it sees
 * the last few months of Chord Perfect and anchor-rotation numbers as belonging
 * to task ids and therefore to nothing.
 */
export const drillLogsOf = (acc: UserData): Record<string, DailyLog> =>
  resolveDrillLogs(acc.dailyLogs, acc.drillKeyAliases);

export const useDrillLogs = (): Record<string, DailyLog> =>
  useStore((s) => drillLogsOf(s.accounts[s.currentAccountId] ?? defaultUserData));

/**
 * The neck as the note finder has filled it in.
 *
 * Falls back to a shared empty object rather than a fresh one, because a new
 * literal per render is a new reference and would re-render every drawing of the
 * neck on every unrelated store write.
 */
const EMPTY_NOTE_MAP: NoteMap = {};

export const useNoteMap = (): NoteMap =>
  useStore((s) => s.accounts[s.currentAccountId]?.noteMap ?? EMPTY_NOTE_MAP);

const EMPTY_RECALL: RecallState = {};

/** What the question drills remember, for the account in use. */
export const useRecall = (): RecallState =>
  useStore((s) => s.accounts[s.currentAccountId]?.recall ?? EMPTY_RECALL);

export { getTodayString, defaultUserData };
