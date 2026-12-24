// One recording, from opening the camera to the file being on disk. Nothing here may throw into a
// drill: every failure arrives at `onFailure`, the camera is given back and the drill goes on. The
// lifecycle is explicit because MediaRecorder doesn't report the two common failures, a camera
// unplugged and a phone locking.

import { awaitLiveMicTrack } from '../audio/liveMic';
import { nudgeOutputAudio } from '../audio/outputContext';
import { openCameraPreview } from './cameraDevice';
import { RecordingError, describeCameraFailure, describeStorageFailure } from './failure';
import { measureVideoSize } from './measure';
import { chooseMimeType, extensionFor, presetFor } from './quality';
import { deleteRecording, preferredStore, readRecording, type RecordingSink } from './storage';
import type {
  Recording,
  RecordingEnd,
  RecordingKind,
  RecordingLocation,
  RecordingQuality,
  StorageBackend,
  TechniqueView,
} from './types';

/**
 * How long one clip may run. Twelve minutes at Detail is about 280 MB, roughly what the IndexedDB
 * fallback can hold in memory on a phone. Drills and timed blocks are far shorter, so only a
 * session left open reaches it.
 */
export const MAX_CLIP_MS = 12 * 60 * 1000;

/** Chunk interval. Small enough to bound the fallback's buffer, large enough
 *  that the disk is not written to on every animation frame. */
const TIMESLICE_MS = 2000;

/** A track flickers muted when a camera warms up; only a sustained one counts. */
const MUTE_GRACE_MS = 1500;

/**
 * How long to let a microphone that is already opening finish opening.
 *
 * Only ever spent when a drill's own getUserMedia is genuinely in flight, and
 * the wait ends the moment that track is registered rather than running the
 * clock out. Two seconds is well past a local permission-already-granted open
 * (measured at roughly 400ms) and short enough that a getUserMedia which never
 * settles costs the footage two seconds of its start rather than all of it.
 */
const MIC_HANDOVER_MS = 2000;

export interface CaptureRequest {
  sessionId: string;
  kind: RecordingKind;
  date: string;
  taskId: string | null;
  routineId: string | null;
  label: string;
  view?: TechniqueView;
  quality: RecordingQuality;
  cameraId: string | null;
  /** Starred at birth, which is how a technique check becomes prune-proof. */
  starred?: boolean;
  /** Stop on its own after this long. Capped by MAX_CLIP_MS either way. */
  durationMs?: number;
  /**
   * A camera the caller already has open and will close itself. The technique
   * check frames each shot on a live preview and then records from that same
   * stream, so the picture never blinks between framing and rolling.
   */
  videoStream?: MediaStream;
}

export interface CaptureEvents {
  /** The camera is live. Handed the stream so a surface can show the shot. */
  onLive?: (stream: MediaStream) => void;
  /** Fired once, with the reason. The recorder has already cleaned up. */
  onFailure?: (error: RecordingError) => void;
  /** Fired when a running recording ends itself rather than being stopped. */
  onEnded?: (reason: RecordingEnd) => void;
}

export type RecorderPhase = 'idle' | 'opening' | 'recording' | 'saving';

const newId = (): string =>
  typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

// The browser's own voice processing is built for speech and takes a guitar
// apart: gain riding flattens dynamics, noise suppression reads a decaying
// chord as room noise. Same settings as the detector's capture, for the same
// reason. Only used when no microphone is already open to clone from.
const RECORDER_AUDIO: MediaTrackConstraints = {
  echoCancellation: false,
  noiseSuppression: false,
  autoGainControl: false,
};

export class PracticeRecorder {
  private phase: RecorderPhase = 'idle';
  private recorder: MediaRecorder | null = null;
  private stream: MediaStream | null = null;
  private ownsVideo = true;
  private sink: RecordingSink | null = null;
  private detach: (() => void) | null = null;
  private limitTimer: number | null = null;
  private muteTimer: number | null = null;
  private endedBy: RecordingEnd = 'complete';
  private startedAt = 0;
  private request: CaptureRequest | null = null;
  private events: CaptureEvents = {};
  private mimeType = '';
  private key = '';
  private backend: StorageBackend = 'opfs';
  private size = { width: 0, height: 0 };
  private hasAudio = false;
  private settled = false;

  get state(): RecorderPhase {
    return this.phase;
  }

  get running(): boolean {
    return this.phase === 'recording';
  }

  /**
   * Open the camera and roll.
   *
   * Resolves once the recorder is running, or rejects with a RecordingError
   * that has already been reported to `onFailure`. Callers that treat recording
   * as a passenger can ignore the rejection entirely; the ones that are showing
   * a camera on screen (settings, the technique check) want it.
   */
  async start(request: CaptureRequest, events: CaptureEvents = {}): Promise<void> {
    if (this.phase !== 'idle') {
      throw new RecordingError('failed', 'A recording is already running.');
    }
    this.phase = 'opening';
    this.request = request;
    this.events = events;
    this.settled = false;
    this.endedBy = 'complete';

    try {
      await this.open(request);
    } catch (err) {
      const failure =
        err instanceof RecordingError ? err : describeCameraFailure(err);
      await this.teardown();
      this.phase = 'idle';
      events.onFailure?.(failure);
      throw failure;
    }
  }

  private async open(request: CaptureRequest): Promise<void> {
    if (typeof MediaRecorder === 'undefined') {
      throw new RecordingError('unsupported', 'This browser cannot record video.');
    }
    const mimeType = chooseMimeType();
    if (!mimeType) {
      throw new RecordingError('no-codec', 'This browser will not write any video format the app can read.');
    }
    this.mimeType = mimeType;

    const preset = presetFor(request.quality);

    // The camera. Either one the caller is already showing, or our own.
    if (request.videoStream) {
      this.stream = new MediaStream(request.videoStream.getVideoTracks());
      this.ownsVideo = false;
    } else {
      this.stream = await openCameraPreview(request.cameraId, preset.width, preset.height);
      this.ownsVideo = true;
    }

    const stream = this.stream;
    const videoTrack = stream.getVideoTracks()[0];
    if (!videoTrack) {
      throw new RecordingError('no-camera', 'The camera opened but produced no picture.');
    }
    const settings = videoTrack.getSettings();
    this.size = { width: settings.width ?? preset.width, height: settings.height ?? preset.height };

    await this.attachAudio();

    // Whether this open still owns the camera it started with.
    //
    // The microphone handover above is the longest await in here, and a surface
    // can be dismissed part-way through it: the technique check calls cancel()
    // straight from its unmount rather than queueing it, so teardown runs while
    // this is still going and `this.stream` is already null. Carrying on from
    // there opens a file that nothing will ever close and hands MediaRecorder a
    // stream that no longer exists.
    if (this.stream !== stream) {
      throw new RecordingError('failed', 'The recording was stopped before the camera finished opening.');
    }

    // Opening a camera can take the audio route and silence the click, the coach and the cues,
    // sometimes without a statechange. So this asks for playback back. It is here and not in
    // attachAudio because that returns early when it borrows a drill's open microphone, which is
    // every coached drill.
    nudgeOutputAudio();
    this.events.onLive?.(this.stream);

    // The file is opened before the recorder starts, so a disk that is already
    // full is reported as "no room" before any footage exists to lose.
    const store = preferredStore();
    this.backend = store.backend;
    this.key = `${newId()}.${extensionFor(mimeType)}`;
    try {
      // The disk filling mid-take is reported the moment a write fails rather
      // than at close(): the recorder stops, the clip is filed with what did
      // land, and it says storage ran out. Left until close(), the camera would
      // carry on filming into a file that had stopped accepting bytes.
      this.sink = await store.open(this.key, () => this.failStorage());
    } catch (err) {
      throw describeStorageFailure(err);
    }

    const recorder = new MediaRecorder(this.stream, {
      mimeType,
      videoBitsPerSecond: preset.videoBitsPerSecond,
      audioBitsPerSecond: preset.audioBitsPerSecond,
    });
    this.recorder = recorder;
    recorder.ondataavailable = (event) => {
      if (event.data.size > 0) this.sink?.write(event.data);
    };
    recorder.onerror = () => {
      // MediaRecorder's error event carries a DOMException on a property TS
      // does not model; the useful part is that it stopped, and why is almost
      // always the disk.
      this.finishBecause('storage-full');
    };

    this.watchDevice(videoTrack);
    recorder.start(TIMESLICE_MS);
    this.startedAt = Date.now();
    this.phase = 'recording';

    // A clip that has run its length stops itself rather than waiting to be
    // told. A caller that has navigated away, or a technique check whose timer
    // was throttled by a background tab, must not leave a camera rolling.
    const asked = request.durationMs;
    const limit = Math.min(asked ?? MAX_CLIP_MS, MAX_CLIP_MS);
    this.limitTimer = window.setTimeout(() => {
      this.limitTimer = null;
      // Reaching a length the caller asked for is a complete take. Reaching the
      // hard cap is not, and the clip says which. finishBecause stops the
      // recorder and hands the camera back; the file stays open for stop().
      this.finishBecause(asked !== undefined && asked <= MAX_CLIP_MS ? 'complete' : 'time-limit');
    }, limit);
  }

  /**
   * Guitar audio, from the microphone that is already open where there is one. A song play-along
   * opens its own. If that is refused, the clip is filmed silent and says so.
   */
  private async attachAudio(): Promise<void> {
    const stream = this.stream;
    if (!stream) return;

    // Waited for rather than sampled. A coached session mounts the drill and the
    // recording in the same commit, and the drill's getUserMedia had not yet
    // resolved when this asked: the recorder then opened a second audio session
    // against the same microphone, which is what liveMic.ts exists to prevent
    // and what drops the drill's own capture on iOS. Costs nothing when no
    // microphone is opening, which is every timed block and every song.
    const live = await awaitLiveMicTrack(MIC_HANDOVER_MS);
    // Checked after every await in here, and it is not defensive tidying: a
    // track added to a stream this recorder has already given up is a track
    // nothing will ever stop, so the microphone stays open with its light on
    // for the life of the page. Exiting the technique check while the handover
    // is in flight does exactly that.
    if (this.stream !== stream) return;
    if (live) {
      stream.addTrack(live.clone());
      this.hasAudio = true;
      return;
    }

    try {
      const audio = await navigator.mediaDevices.getUserMedia({ audio: RECORDER_AUDIO });
      if (this.stream !== stream) {
        for (const track of audio.getTracks()) track.stop();
        return;
      }
      const track = audio.getAudioTracks()[0];
      if (track) {
        stream.addTrack(track);
        this.hasAudio = true;
      }
    } catch {
      // Deliberate, and the only swallowed failure in this file. The camera is
      // already open and the drill is about to start; refusing to film because
      // the microphone said no would trade the whole feature for half of it.
      // `hasAudio: false` on the clip is what the review surface reads.
      this.hasAudio = false;
    }
  }

  /**
   * The two ways a recording dies without saying so.
   *
   * `ended` is the cable coming out, or the camera being claimed by another
   * app. `muted` for longer than a warm-up flicker is what a phone locking or a
   * tab being buried looks like from in here: the track is still live and every
   * frame it hands over is black. Both stop the recording and keep what was
   * filmed up to that point.
   */
  private watchDevice(track: MediaStreamTrack): void {
    const clearMute = () => {
      if (this.muteTimer !== null) {
        clearTimeout(this.muteTimer);
        this.muteTimer = null;
      }
    };
    const onEnded = () => this.finishBecause('device-lost');
    const onMute = () => {
      clearMute();
      this.muteTimer = window.setTimeout(() => {
        this.muteTimer = null;
        this.finishBecause(document.hidden ? 'hidden' : 'device-lost');
      }, MUTE_GRACE_MS);
    };
    track.addEventListener('ended', onEnded);
    track.addEventListener('mute', onMute);
    track.addEventListener('unmute', clearMute);
    this.detach = () => {
      track.removeEventListener('ended', onEnded);
      track.removeEventListener('mute', onMute);
      track.removeEventListener('unmute', clearMute);
      clearMute();
      this.detach = null;
    };
  }

  /**
   * A write failed, so there is no point filming any more of this.
   *
   * Chunks that arrive after the sink has failed are dropped, so a recorder
   * left running here is a camera, an encoder and a battery spent producing
   * nothing.
   */
  private failStorage(): void {
    this.finishBecause('storage-full');
  }

  /**
   * Stop filming and give the camera back, keeping the file open.
   *
   * Split out of teardown() because it runs at a different moment: this happens
   * while a clip is still going to be filed, so everything the recording was
   * holding on the device is released and nothing stop() needs to write the row
   * is touched. Idempotent, because both endings arrive here.
   */
  private releaseCamera(): void {
    if (this.limitTimer !== null) {
      clearTimeout(this.limitTimer);
      this.limitTimer = null;
    }
    this.detach?.();
    const recorder = this.recorder;
    if (recorder && recorder.state !== 'inactive') {
      try {
        // Flushes the final chunk, so a caller's own stop() finds an inactive
        // recorder and only has to close the file.
        recorder.stop();
      } catch {
        // Already stopped by the browser. What landed is still ours.
      }
    }
    // Only what this recorder opened. A preview the technique check is still
    // showing belongs to the technique check, and stopping it here would blank
    // the screen between two of the three angles.
    const stream = this.stream;
    this.stream = null;
    if (stream) {
      for (const track of stream.getTracks()) {
        if (track.kind === 'video' && !this.ownsVideo) continue;
        track.stop();
      }
    }
  }

  /**
   * A running recording ending on its own: a locked phone, a full disk or a clip at its length.
   * stop() still closes the file and writes the row; this records why. It also gives the camera
   * back at once, because `onEnded` removes the "Recording" pill, and nobody may be filmed without
   * seeing it.
   */
  private finishBecause(reason: RecordingEnd): void {
    if (this.phase !== 'recording') return;
    this.endedBy = reason;
    this.releaseCamera();
    if (reason === 'hidden') {
      this.report(new RecordingError('device-lost', 'The camera stopped when the screen or the tab went away.'));
    } else if (reason === 'storage-full') {
      this.report(new RecordingError('quota', 'There was no room left to keep going.'));
    } else if (reason === 'device-lost') {
      this.report(new RecordingError('device-lost', 'The camera disconnected part-way through.'));
    }
    this.events.onEnded?.(reason);
  }

  /**
   * Stop, and hand back the finished clip.
   *
   * Null means there is nothing worth keeping: no recording was running, or it
   * produced no bytes. A zero-byte file in the library would be a broken
   * thumbnail the player has to open to discover is nothing.
   */
  async stop(): Promise<Recording | null> {
    if (this.phase !== 'recording' && this.phase !== 'opening') {
      await this.teardown();
      return null;
    }
    const request = this.request;
    const recorder = this.recorder;
    this.phase = 'saving';

    const durationMs = this.startedAt ? Date.now() - this.startedAt : 0;

    if (recorder && recorder.state !== 'inactive') {
      await new Promise<void>((resolve) => {
        recorder.onstop = () => resolve();
        try {
          recorder.stop();
        } catch {
          // Already stopped by the browser (device gone). Nothing to wait for.
          resolve();
        }
      });
    }

    // Nothing may reach the file after this point. onstop is fired after the
    // last dataavailable, so by here every chunk is in; detaching makes a late
    // one from a browser that disagrees impossible rather than merely handled.
    if (recorder) recorder.ondataavailable = null;

    let bytes = 0;
    let failure: RecordingError | null = null;
    if (this.sink) {
      try {
        bytes = await this.sink.close();
      } catch (err) {
        failure = err instanceof RecordingError ? err : describeStorageFailure(err);
        await this.sink.abort();
      }
    }

    const store = this.sink;
    this.sink = null;
    await this.teardown();
    this.phase = 'idle';

    if (failure) {
      this.report(failure);
      // And the file with it. close() seals the sink before it throws, so the
      // abort() above finds it already sealed and leaves the file where it is.
      // There is nothing in it worth keeping either way: close() only throws
      // when no bytes were ever committed.
      if (store) await deleteRecording({ backend: this.backend, key: this.key }).catch(() => {});
      return null;
    }
    // Nothing worth keeping, so nothing is left behind either. Leaving a drill
    // while the camera was still opening got as far as creating the file and no
    // further, and the empty file then sat in the directory with no index row
    // pointing at it: invisible to the library, invisible to "delete all
    // recordings" until it swept the whole directory, and counting against the
    // quota the whole time.
    if (!request || !store || bytes === 0) {
      if (store) await deleteRecording({ backend: this.backend, key: this.key }).catch(() => {});
      return null;
    }

    const location = { backend: this.backend, key: this.key };
    // The camera's own account of its size is not good enough (see ./measure.ts).
    // Asked of the finished file, and only after it is safely written: a
    // measurement that fails leaves the negotiated size in place rather than
    // costing the player the clip, which is the one thing this file never does.
    const size = await this.measureSaved(location);

    return {
      id: newId(),
      sessionId: request.sessionId,
      kind: request.kind,
      date: request.date,
      taskId: request.taskId,
      routineId: request.routineId,
      label: request.label,
      view: request.view,
      startedAt: this.startedAt,
      durationMs,
      bytes,
      mimeType: this.mimeType,
      quality: request.quality,
      width: size.width,
      height: size.height,
      hasAudio: this.hasAudio,
      starred: request.starred ?? false,
      endedBy: this.endedBy,
      location,
    };
  }

  /**
   * The clip as it stands, as a row that can be filed at once, for when the page closes mid-take.
   * stop() is asynchronous and would not finish. The bytes are already on disk, and without a row
   * they can't be seen, played or deleted. `endedBy` says interrupted, the duration is the elapsed
   * time and the size is what the camera negotiated. Null when nothing is on disk.
   */
  snapshotForInterruption(): Recording | null {
    if (this.phase !== 'recording') return null;
    const request = this.request;
    const bytes = this.sink?.bytesFlushed() ?? 0;
    if (!request || bytes === 0) return null;

    return {
      id: newId(),
      sessionId: request.sessionId,
      kind: request.kind,
      date: request.date,
      taskId: request.taskId,
      routineId: request.routineId,
      label: request.label,
      view: request.view,
      startedAt: this.startedAt,
      durationMs: this.startedAt ? Date.now() - this.startedAt : 0,
      bytes,
      mimeType: this.mimeType,
      quality: request.quality,
      width: this.size.width,
      height: this.size.height,
      hasAudio: this.hasAudio,
      starred: request.starred ?? false,
      endedBy: 'interrupted',
      location: { backend: this.backend, key: this.key },
    };
  }

  /**
   * The size of the clip that was just written, measured rather than assumed.
   *
   * Falls back to what the track negotiated, which is the only fallback in this
   * file and is deliberate: by the time this runs the footage is already safely
   * on disk, and refusing to file a clip because its dimensions could not be
   * confirmed would throw away a recording over a label.
   */
  private async measureSaved(location: RecordingLocation): Promise<{ width: number; height: number }> {
    try {
      const measured = await measureVideoSize(await readRecording(location));
      if (measured) return measured;
    } catch {
      // Unreadable straight after writing is worth knowing about, but not at the
      // cost of the clip: the index keeps the negotiated size and the library
      // will report the file as missing if it really is.
    }
    return this.size;
  }

  /** Stop and keep nothing. Used when a surface is dismissed mid-capture. */
  async cancel(): Promise<void> {
    const recorder = this.recorder;
    if (recorder && recorder.state !== 'inactive') {
      recorder.onstop = null;
      try {
        recorder.stop();
      } catch {
        /* already stopped */
      }
    }
    await this.sink?.abort();
    this.sink = null;
    await this.teardown();
    this.phase = 'idle';
  }

  private report(failure: RecordingError): void {
    if (this.settled) return;
    this.settled = true;
    this.events.onFailure?.(failure);
  }

  private async teardown(): Promise<void> {
    this.releaseCamera();
    if (this.recorder) {
      this.recorder.ondataavailable = null;
      this.recorder.onerror = null;
      this.recorder = null;
    }

    // A sink still held here belongs to a start() that threw between opening the file and
    // recording. It has to be aborted: `markWriting` still names its key, so findOrphans() would
    // skip the file and it would never be reclaimed.
    const sink = this.sink;
    this.sink = null;
    if (sink) await sink.abort().catch(() => {});
  }
}
